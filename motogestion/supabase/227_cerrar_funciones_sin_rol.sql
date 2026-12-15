-- ===== 227: diez funciones con llave maestra que no preguntaban quién las llama =====
-- Pedido del dueño (24-nov-2026, «Sí, escríbela»). Sale de la auditoría de solo lectura que se hizo al
-- preparar el rol AUXILIAR de Johan (D-095); no es parte de esa fase.
--
-- EL PROBLEMA, MEDIDO EL 24-NOV con la consulta del dueño:
--   Estas funciones son SECURITY DEFINER: se saltan la RLS. Seis de ellas las podía ejecutar `anon`,
--   o sea CUALQUIERA en internet con la llave pública que va dentro de la app, sin usuario ni clave:
--     · comparar_fotos        → placa, nombre y cifras de plata de casi toda la cartera (las fotos de
--                               las migraciones 170 a 197 siguen guardadas y sus nombres se adivinan).
--     · tomar_foto_plata      → ESCRIBE: borra y vuelve a tomar cualquier foto de «antes y después».
--     · registrar_migracion   → ESCRIBE: anota migraciones como corridas.
--     · siguiente_numero_liquidacion → GASTA folios LIQ- (documento legal: la numeración saltaría).
--     · amortizar_convenio, nombres_subadmins.
--   El `revoke … from public` de las migs 065, 068, 076 y 117 no cerraba `anon`: Supabase le da el
--   permiso directo a `anon`, no a través de PUBLIC.
--   No hay rastro de que alguien las haya usado: 30 fotos, todas nuestras; 0 migraciones anotadas desde
--   la app; 148 folios para 147 liquidaciones. Lo que no se puede saber es si alguien LEYÓ.
--
-- LO QUE HACE (la base viva se comparó contra el repo por la huella md5 del cuerpo: las 10 son iguales):
--   A) comparar_fotos, tomar_foto_plata, registrar_migracion: fuera public, anon y authenticated.
--      Ninguna pantalla las usa. El editor SQL entra como `postgres`, que es el dueño, y las sigue
--      corriendo como siempre (por eso esta misma migración se anota al final).
--   B) siguiente_numero_liquidacion y rodado_pendiente_liquidacion: revisan adentro la MISMA puerta que
--      deja crear una liquidación, que son las dos políticas permisivas de INSERT de `liquidaciones`:
--        · «Liquidaciones: acceso staff de oficina» (026): ADMIN, ADMIN_PRINCIPAL, SECRETARIA, siempre;
--        · «Liquidaciones: iniciar por permiso de accion» (057): puede_accion('iniciar_liquidacion'),
--          y el SUBADMIN solo sobre sus contratos.
--      Quien hoy liquida no nota nada. A cualquier otro la base le contesta «no tiene permiso» y el folio
--      no se gasta (se revisa ANTES del nextval: un folio sacado no se devuelve nunca).
--      Los cuerpos son los de la base viva (huella del 24-nov, que el paso 0 vuelve a revisar); lo
--      único nuevo es el `if` del principio.
--   C) amortizar_convenio y nombres_subadmins: fuera solo `anon` y public. Con sesión siguen igual (las
--      usan el disparador de pagos, el editor de la partitura y 10 pantallas). Sin sesión solo existe el
--      Login, que no llama a ninguna función.
--   NO SE TOCAN: calcular_rodado_por_deuda (ya revisa puede_accion), confirma_el_visitador y
--   motivo_moto_sin_liquidar. A estas dos las llaman las vistas security_invoker validar_ubicacion_cola
--   y motos_sin_liquidar, que corren con los permisos de quien mira: quitarles el permiso rompería
--   «Confirmar ubicación», el contador del menú y el 🔒 del paso 2 del contrato.
--   service_role no se toca. Ningún dato se mueve: no hace falta foto de la plata.
--
-- Con la 226 no choca, en ningún orden: la 226 reescribe puede_accion (el AUXILIAR → false, así que
-- también queda fuera de B) y nombres_subadmins (un `create or replace` conserva los permisos, así que
-- el revoke de C sigue valiendo).
--
-- ── CÓMO DESHACERLA ─────────────────────────────────────────────────────────────────────────────
--   grant execute on function public.comparar_fotos(text, text), public.tomar_foto_plata(text),
--     public.registrar_migracion(integer, text, text) to public, anon, authenticated;
--   grant execute on function public.amortizar_convenio(uuid), public.nombres_subadmins(),
--     public.siguiente_numero_liquidacion() to anon;
--   y volver a correr las dos funciones tal como estaban: 068 (siguiente_numero_liquidacion, en
--   `language sql`) y 191 (rodado_pendiente_liquidacion), sin el `if` del principio.

begin;

-- ── 0) GUARDA: nada se toca si la base no está como se midió el 24-nov ───────────────────────────
do $guarda$
declare v text; v_n int;
begin
  select md5(prosrc) into v from pg_proc where oid = 'public.siguiente_numero_liquidacion()'::regprocedure;
  if v is distinct from 'ea22d458c1990a487c1d2dce09285815' then
    raise exception 'ABORTA: siguiente_numero_liquidacion cambió desde el 24-nov (huella %). No se tocó nada.', v;
  end if;
  select md5(prosrc) into v from pg_proc where oid = 'public.rodado_pendiente_liquidacion(uuid, date)'::regprocedure;
  if v is distinct from '55394a0c59659cde646b44cada92b927' then
    raise exception 'ABORTA: rodado_pendiente_liquidacion cambió desde el 24-nov (huella %). No se tocó nada.', v;
  end if;

  -- Las reglas que dejan CREAR una liquidación tienen que ser exactamente las dos que se copian en B.
  -- Si hubiera otra, alguien que hoy liquida se quedaría sin folio.
  select count(*) into v_n from pg_policies
   where schemaname = 'public' and tablename = 'liquidaciones'
     and permissive = 'PERMISSIVE' and cmd in ('INSERT', 'ALL');
  if v_n <> 2 then
    raise exception 'ABORTA: liquidaciones tiene % reglas permisivas para crear, y se esperaban 2. No se tocó nada.', v_n;
  end if;
  if not exists (
    select 1 from pg_policies
     where schemaname = 'public' and tablename = 'liquidaciones'
       and policyname = 'Liquidaciones: acceso staff de oficina' and cmd = 'ALL'
       and with_check ilike '%mi_rol()%'
       and with_check ilike '%''ADMIN''%' and with_check ilike '%''ADMIN_PRINCIPAL''%'
       and with_check ilike '%''SECRETARIA''%'
       and (select count(*) from regexp_matches(with_check, '''[A-Z_]+''', 'g')) = 3
  ) then
    raise exception 'ABORTA: la regla «Liquidaciones: acceso staff de oficina» no es la esperada (ADMIN, ADMIN_PRINCIPAL, SECRETARIA). No se tocó nada.';
  end if;
  if not exists (
    select 1 from pg_policies
     where schemaname = 'public' and tablename = 'liquidaciones'
       and policyname = 'Liquidaciones: iniciar por permiso de accion' and cmd = 'INSERT'
       and with_check ilike '%puede_accion(''iniciar_liquidacion''%'
       and with_check ilike '%''SUBADMIN''%'
       and with_check ilike '%mis_contratos_subadmin()%'
  ) then
    raise exception 'ABORTA: la regla «Liquidaciones: iniciar por permiso de accion» no es la esperada. No se tocó nada.';
  end if;
end
$guarda$;

-- ── A) LAS TRES HERRAMIENTAS DEL EDITOR SQL ──────────────────────────────────────────────────────
revoke execute on function public.comparar_fotos(text, text) from public, anon, authenticated;
revoke execute on function public.tomar_foto_plata(text) from public, anon, authenticated;
revoke execute on function public.registrar_migracion(integer, text, text) from public, anon, authenticated;

-- ── B) LAS DOS DE LIQUIDACIÓN: la misma puerta que deja crear la liquidación ─────────────────────
-- Antes era `language sql` (068); pasa a plpgsql solo para poder revisar antes del nextval.
create or replace function public.siguiente_numero_liquidacion()
returns text
language plpgsql
security definer
set search_path = public
as $$
begin
  if not (coalesce(public.mi_rol(), '') in ('ADMIN', 'ADMIN_PRINCIPAL', 'SECRETARIA')
          or coalesce(public.puede_accion('iniciar_liquidacion'), false)) then
    raise exception 'No tiene permiso para sacar un folio de liquidación.' using errcode = '42501';
  end if;
  return 'LIQ-' || lpad(nextval('public.liquidaciones_numero_seq')::text, 4, '0');
end;
$$;

revoke execute on function public.siguiente_numero_liquidacion() from public, anon;
grant execute on function public.siguiente_numero_liquidacion() to authenticated;

create or replace function public.rodado_pendiente_liquidacion(p_contrato uuid, p_fecha date)
returns table (rodado_id uuid, numero text, semanas int, monto numeric)
language plpgsql stable security definer set search_path = public as $$
declare r public.rodados_por_deuda; c public.contratos; v_normales int; v_exig int; v_ya int;
begin
  if not (coalesce(public.mi_rol(), '') in ('ADMIN', 'ADMIN_PRINCIPAL', 'SECRETARIA')
          or (coalesce(public.puede_accion('iniciar_liquidacion'), false)
              and (coalesce(public.mi_rol(), '') <> 'SUBADMIN'
                   or p_contrato in (select public.mis_contratos_subadmin())))) then
    raise exception 'No tiene permiso para ver lo rodado de este contrato.' using errcode = '42501';
  end if;
  select * into r from public.rodados_por_deuda where contrato_id = p_contrato and estado = 'vigente' order by created_at desc limit 1;
  if r.id is null then return; end if;
  select * into c from public.contratos where id = p_contrato;
  v_normales := r.total_cajas_despues - r.semanas_a_cobrar;
  v_exig := public.cajas_exigidas(c, p_fecha);
  v_ya := least(greatest(v_exig - v_normales, 0), r.semanas_rodadas);
  rodado_id := r.id; numero := r.numero; semanas := r.semanas_rodadas - v_ya; monto := (r.semanas_rodadas - v_ya) * r.valor_semana;
  return next;
end $$;

revoke execute on function public.rodado_pendiente_liquidacion(uuid, date) from public, anon;
grant execute on function public.rodado_pendiente_liquidacion(uuid, date) to authenticated;

-- ── C) LAS QUE SE QUEDAN IGUAL CON SESIÓN: solo se cierra la puerta de afuera ────────────────────
revoke execute on function public.amortizar_convenio(uuid) from public, anon;
revoke execute on function public.nombres_subadmins() from public, anon;

-- ── 1) PRUEBA ANTES DE GUARDAR ───────────────────────────────────────────────────────────────────
-- Se entra como una persona real de cada rol (sin cambiarle nada), igual que la 215. Cada entrada se
-- deshace sola: lanza un aviso propio y lo atrapa. Si algo no da lo esperado, la migración entera se
-- cancela y no queda nada. El folio solo se pide con quien NO puede sacarlo: un nextval no se devuelve
-- nunca, ni aunque la prueba se deshaga.
do $prueba$
declare
  r record;
  v_folio_antes bigint;
  v_folio_despues bigint;
  v_cualquiera uuid;
  v_contrato uuid;
  v_espera boolean;
  v_paso boolean;
  v_fallas text := '';
  v_probados text := '';
begin
  select last_value into v_folio_antes from public.liquidaciones_numero_seq;
  select id into v_cualquiera from public.contratos order by created_at desc limit 1;

  -- El editor (postgres) sigue pudiendo comparar fotos.
  perform * from public.comparar_fotos('mig227-a', 'mig227-b');

  for r in select distinct on (role) id, role from public.profiles
            where role is not null order by role, created_at loop
    begin
      perform set_config('request.jwt.claim.sub', r.id::text, true);
      perform set_config('request.jwt.claims', json_build_object('sub', r.id, 'role', 'authenticated')::text, true);
      set local role authenticated;

      -- A) Las tres herramientas del editor ya no le abren a nadie de la app.
      begin
        perform * from public.comparar_fotos('mig227-a', 'mig227-b');
        v_fallas := v_fallas || r.role || ' todavía puede usar comparar_fotos. ';
      exception when insufficient_privilege then null;
      end;
      begin
        perform public.tomar_foto_plata('mig227-prueba');
        v_fallas := v_fallas || r.role || ' todavía puede usar tomar_foto_plata. ';
      exception when insufficient_privilege then null;
      end;
      begin
        perform public.registrar_migracion(0, 'mig227-prueba', null);
        v_fallas := v_fallas || r.role || ' todavía puede usar registrar_migracion. ';
      exception when insufficient_privilege then null;
      end;

      -- B) Lo rodado: pasa quien puede crear la liquidación de ese contrato, y nadie más.
      v_contrato := coalesce((select x from public.mis_contratos_subadmin() x limit 1), v_cualquiera);
      v_espera := coalesce(public.mi_rol(), '') in ('ADMIN', 'ADMIN_PRINCIPAL', 'SECRETARIA')
                  or (coalesce(public.puede_accion('iniciar_liquidacion'), false)
                      and (coalesce(public.mi_rol(), '') <> 'SUBADMIN'
                           or v_contrato in (select public.mis_contratos_subadmin())));
      begin
        perform * from public.rodado_pendiente_liquidacion(v_contrato, current_date);
        v_paso := true;
      exception when insufficient_privilege then v_paso := false;
      end;
      if v_paso is distinct from v_espera then
        v_fallas := v_fallas || format('%s: lo rodado %s y debía %s. ', r.role,
          case when v_paso then 'lo dejó pasar' else 'lo frenó' end,
          case when v_espera then 'dejarlo pasar' else 'frenarlo' end);
      end if;
      if r.role in ('ADMIN_PRINCIPAL', 'ADMIN', 'SECRETARIA') and not v_paso then
        v_fallas := v_fallas || r.role || ' perdió lo rodado al liquidar. ';
      end if;

      -- B) El folio: a quien no puede crear liquidaciones, la base no se lo da.
      if not (coalesce(public.mi_rol(), '') in ('ADMIN', 'ADMIN_PRINCIPAL', 'SECRETARIA')
              or coalesce(public.puede_accion('iniciar_liquidacion'), false)) then
        begin
          perform public.siguiente_numero_liquidacion();
          v_fallas := v_fallas || r.role || ' todavía saca folios de liquidación. ';
        exception when insufficient_privilege then null;
        end;
      end if;

      -- Lo que no se tocó sigue andando: la lista de nombres y las dos vistas que corren como quien mira.
      perform count(*) from public.nombres_subadmins();
      if r.role in ('ADMIN_PRINCIPAL', 'ADMIN', 'SECRETARIA', 'SUBADMIN') then
        perform count(*) from public.validar_ubicacion_cola;
        perform count(*) from public.motos_sin_liquidar;
      end if;

      v_probados := v_probados || r.role || ' ';
      raise exception using errcode = 'ZZ227', message = 'deshacer';
    exception when sqlstate 'ZZ227' then null;
    end;
  end loop;
  -- '{}' y no '': registrar_migracion lee estas claims como json (al deshacerse, la prueba las deja en '').
  perform set_config('request.jwt.claims', '{}', true);

  select last_value into v_folio_despues from public.liquidaciones_numero_seq;
  if v_folio_despues <> v_folio_antes then
    v_fallas := v_fallas || format('La prueba gastó %s folios. ', v_folio_despues - v_folio_antes);
  end if;

  -- Las puertas, en el catálogo: sin sesión, ninguna de las diez; con sesión, solo las de B y C y las que no se tocaron.
  for r in select * from (values
      ('public.comparar_fotos(text,text)', false),
      ('public.tomar_foto_plata(text)', false),
      ('public.registrar_migracion(integer,text,text)', false),
      ('public.siguiente_numero_liquidacion()', true),
      ('public.rodado_pendiente_liquidacion(uuid,date)', true),
      ('public.amortizar_convenio(uuid)', true),
      ('public.nombres_subadmins()', true),
      ('public.calcular_rodado_por_deuda(uuid,boolean)', true),
      ('public.confirma_el_visitador(uuid)', true),
      ('public.motivo_moto_sin_liquidar(uuid)', true)
    ) as t(fn, con_sesion) loop
    if has_function_privilege('anon', r.fn, 'EXECUTE') or has_function_privilege('public', r.fn, 'EXECUTE') then
      v_fallas := v_fallas || r.fn || ' sigue abierta sin iniciar sesión. ';
    end if;
    if has_function_privilege('authenticated', r.fn, 'EXECUTE') is distinct from r.con_sesion then
      v_fallas := v_fallas || r.fn || case when r.con_sesion then ' quedó cerrada para el equipo. ' else ' sigue abierta para el equipo. ' end;
    end if;
  end loop;

  if v_fallas <> '' then
    raise exception 'La prueba falló: % No se guardó nada.', v_fallas;
  end if;
  raise notice 'Prueba OK con una persona de cada rol: %', v_probados;
end
$prueba$;

select public.registrar_migracion(227, '227_cerrar_funciones_sin_rol.sql',
  'Cierra 10 funciones con llave maestra: las 3 del editor (fotos de la plata y registro) fuera de la app; folio y rodado de liquidación con la misma puerta que deja crearla; nadie sin sesión en ninguna');

commit;

-- ─── VERIFICACIÓN (solo lectura): sin sesión = false en las 10; con sesión = false solo en las 3 del editor.
-- «otras abiertas sin sesión» lista las demás funciones con llave maestra que alguien sin usuario todavía
-- puede llamar y que NO preguntan quién es: lo esperado es ninguna, y si sale alguna se revisa aparte.
select '1 las diez' as parte,
       p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')' as funcion,
       format('sin sesión=%s · con sesión=%s · revisa_rol=%s',
              has_function_privilege('anon', p.oid, 'EXECUTE') or has_function_privilege('public', p.oid, 'EXECUTE'),
              has_function_privilege('authenticated', p.oid, 'EXECUTE'),
              p.prosrc ~ '(mi_rol|puede_accion|auth\.uid)') as detalle
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace and n.nspname = 'public'
 where p.proname in ('amortizar_convenio', 'calcular_rodado_por_deuda', 'comparar_fotos',
                     'confirma_el_visitador', 'motivo_moto_sin_liquidar', 'nombres_subadmins',
                     'registrar_migracion', 'rodado_pendiente_liquidacion',
                     'siguiente_numero_liquidacion', 'tomar_foto_plata')
union all
select '2 otras abiertas sin sesión', n.nspname || '.' || p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')',
       case when p.prosrc ~ '(mi_rol|puede_accion|auth\.uid)' then 'revisa quién la llama' else '⚠ NO revisa quién la llama' end
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace and n.nspname in ('public', 'zala')
 where p.prosecdef and p.prokind = 'f' and p.prorettype <> 'trigger'::regtype
   and has_schema_privilege('anon', n.oid, 'USAGE')
   and (has_function_privilege('anon', p.oid, 'EXECUTE') or has_function_privilege('public', p.oid, 'EXECUTE'))
   and p.prosrc !~ '(mi_rol|puede_accion|auth\.uid)'
union all
select '3 migración anotada', numero::text, que_hizo from public.migraciones_aplicadas where numero = 227
order by 1, 2;

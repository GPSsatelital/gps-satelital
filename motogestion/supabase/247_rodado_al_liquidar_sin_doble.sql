-- ═══════════════════════════════════════════════════════════════════════════════════════════
-- 247 — EL RODADO POR DEUDA SE COBRA UNA SOLA VEZ AL LIQUIDAR (23-dic-2026, D-120)
--        (pregunta del dueño el 23-dic con la YAL68H; arreglo aprobado el 23-dic: «Arreglar el código —
--        Prueba primero, migración 247 y ventana»; la semana del acuerdo «Cobrarla siempre»)
--
-- EL PEDIDO: «en el botón de "si lo liquido cuánto sale", ¿está teniendo en cuenta el tiempo que se le
-- rodó al final por deuda?». No lo tenía en cuenta. Y al medirlo salió algo peor: la liquidación de
-- verdad lo cobraba DOS VECES.
--
-- EL DEFECTO: D-044 (punto 8) dice que si se va antes de terminar, se le cobra lo rodado sin el recargo.
-- Un rodado junta dos cosas: semanas DEL CONTRATO que debía (`cajas_corridas`) y plata de un acuerdo o
-- de deudas que se volvió semanas al final. La línea «Días que rodó y no pagó» de la liquidación cuenta
-- por CALENDARIO (los días que tuvo la moto, menos lo que pagó): las semanas del contrato que se
-- corrieron ya están ahí. Esta función creía que esa línea cobraba solo «lo exigido» y las volvía a
-- cobrar. Ejemplo, YAL68H (ROD-0002: 3 semanas = 2 del contrato + 1 del acuerdo): la liquidación le
-- cobraba las 3 semanas ($606.000) encima de las 2 que ya iban en los días. Debía ser 1 ($202.000).
--
-- LO QUE HACE: la función da solo las semanas que vinieron del acuerdo o de deudas:
--   semanas = semanas_rodadas − cajas_corridas (nunca menos de 0) · monto = semanas × valor_semana.
--   Se quita también la resta de «lo ya exigido» (v_ya): con la línea de días contada por calendario,
--   esa resta borraba la semana del acuerdo cuando el cliente iba por las últimas semanas del contrato,
--   y esa plata no se cobraba en ningún lado (decisión del dueño: «Cobrarla siempre»).
--   `p_fecha` ya no cambia la cifra; se deja para no romper a quien la llama.
--
-- LO QUE NO CAMBIA: quién puede usarla (el chequeo de rol de la 227, copiado igual), qué rodado lee
-- (el último `vigente` del contrato), lo que devuelve (las mismas 4 columnas), la tabla
-- `rodados_por_deuda`, los rodados (ninguna fila se toca), las liquidaciones ya guardadas (la LIQ-0177
-- se pone al día sola en la app al registrar su revisión de taller; la LIQ-0179 sigue cerrada como
-- quedó), ZALA (`zala.rodado` muestra `monto_rodado` y `monto_a_cobrar`, no esta cifra).
--
-- LO MEDIDO ANTES (23-dic, con la sesión del dueño): 12 rodados vigentes; la resta v_ya da 0 en los 12.
--   ROD-0001 $3.120.000 → $2.535.000 · ROD-0002 $606.000 → $202.000 · ROD-0003 $1.365.000 → $1.170.000
--   ROD-0006 $1.560.000 → $780.000   · ROD-0007 $1.212.000 → $1.010.000 · ROD-0008 $606.000 → $0
--   ROD-0009 $202.000 → $0           · ROD-0010 $1.170.000 → $975.000  · ROD-0011 $606.000 → $0
--   ROD-0012 $2.925.000 → $1.755.000 · ROD-0013 $1.560.000 → $585.000  · ROD-0014 $1.010.000 → $404.000
--   Total: $15.942.000 → $9.416.000 (lo que se habría cobrado de más: $6.526.000).
--
-- LA FUNCIÓN se reescribe solo si la viva es la de la 227 (huella del cuerpo sin contar espacios ni
-- saltos de línea). Si alguien la cambió después, no se toca nada y se avisa.
--
-- LA PRUEBA VA ADENTRO: (1) haciéndose pasar por el ADMIN_PRINCIPAL, cada rodado vigente da lo que debe
-- dar; (2) cada rol entra o se frena igual que con la 227. Todo se deshace. Si algo no da, la migración
-- entera se cancela.
--
-- ORDEN: correr ESTO antes de subir la app (la app vieja sigue funcionando con la función nueva).
--
-- CÓMO DESHACERLA:
--   volver a correr `rodado_pendiente_liquidacion` tal como está en la 227 (sección B), y
--   delete from public.migraciones_aplicadas where numero = 247;
-- ═══════════════════════════════════════════════════════════════════════════════════════════

begin;

-- ── 0) GUARDA: la función viva tiene que ser la de la 227 ──────────────────────────────────────
do $guarda$
declare v text;
begin
  select md5(btrim(regexp_replace(prosrc, '\s+', ' ', 'g'))) into v
    from pg_proc where oid = 'public.rodado_pendiente_liquidacion(uuid, date)'::regprocedure;
  if v is distinct from 'de44ee08cc53579cb0f0e38b7ec7773b' then
    raise exception 'ABORTA: rodado_pendiente_liquidacion no es la de la 227 (huella %). No se tocó nada: avisar.', v;
  end if;
end $guarda$;

-- ── 1) LA FUNCIÓN ────────────────────────────────────────────────────────────────────────────────
create or replace function public.rodado_pendiente_liquidacion(p_contrato uuid, p_fecha date)
returns table (rodado_id uuid, numero text, semanas int, monto numeric)
language plpgsql stable security definer set search_path = public as $$
declare r public.rodados_por_deuda; v_semanas int;
begin
  if not (coalesce(public.mi_rol(), '') in ('ADMIN', 'ADMIN_PRINCIPAL', 'SECRETARIA')
          or (coalesce(public.puede_accion('iniciar_liquidacion'), false)
              and (coalesce(public.mi_rol(), '') <> 'SUBADMIN'
                   or p_contrato in (select public.mis_contratos_subadmin())))) then
    raise exception 'No tiene permiso para ver lo rodado de este contrato.' using errcode = '42501';
  end if;
  select * into r from public.rodados_por_deuda where contrato_id = p_contrato and estado = 'vigente' order by created_at desc limit 1;
  if r.id is null then return; end if;
  -- D-120 (mig 247): las semanas del contrato que se corrieron ya van en «Días que rodó y no pagó» (esa
  -- línea cuenta por calendario). Aquí solo las que vinieron del acuerdo o de deudas, se vaya cuando se vaya.
  v_semanas := greatest(r.semanas_rodadas - r.cajas_corridas, 0);
  rodado_id := r.id; numero := r.numero; semanas := v_semanas; monto := v_semanas * r.valor_semana;
  return next;
end $$;

revoke execute on function public.rodado_pendiente_liquidacion(uuid, date) from public, anon;
grant execute on function public.rodado_pendiente_liquidacion(uuid, date) to authenticated;

-- ── 2) LA PRUEBA, adentro: todo se deshace ───────────────────────────────────────────────────────
do $prueba$
declare
  r record;
  v_esperado jsonb := '{}'::jsonb;
  v_ap uuid;
  v_semanas int;
  v_monto numeric;
  v_cuantos int := 0;
  v_cualquiera uuid;
  v_contrato uuid;
  v_espera boolean;
  v_paso boolean;
  v_fallas text := '';
  v_probados text := '';
begin
  -- Lo que debe dar cada rodado vigente, sacado de la tabla, aparte de la función.
  for r in select contrato_id, numero, greatest(semanas_rodadas - cajas_corridas, 0) as sem, valor_semana
             from public.rodados_por_deuda where estado = 'vigente' loop
    v_esperado := v_esperado || jsonb_build_object(r.contrato_id::text,
      jsonb_build_object('numero', r.numero, 'semanas', r.sem, 'monto', r.sem * r.valor_semana));
  end loop;
  if v_esperado = '{}'::jsonb then
    raise exception 'FALLO-PRUEBA: no hay ningún rodado vigente con qué probar (el 23-dic había 12).';
  end if;

  -- (1) Como el ADMIN_PRINCIPAL: cada rodado vigente da sus semanas del acuerdo o de deudas, y nada más.
  select id into v_ap from public.profiles where role = 'ADMIN_PRINCIPAL' order by created_at limit 1;
  begin
    perform set_config('request.jwt.claim.sub', v_ap::text, true);
    perform set_config('request.jwt.claims', json_build_object('sub', v_ap, 'role', 'authenticated')::text, true);
    set local role authenticated;
    for r in select key::uuid as contrato_id, value from jsonb_each(v_esperado) loop
      v_semanas := null; v_monto := null;
      select p.semanas, p.monto into v_semanas, v_monto
        from public.rodado_pendiente_liquidacion(r.contrato_id, current_date) p;
      if v_semanas is distinct from (r.value->>'semanas')::int or v_monto is distinct from (r.value->>'monto')::numeric then
        v_fallas := v_fallas || format('%s dio %s semanas / $%s y debía %s / $%s. ',
          r.value->>'numero', v_semanas, v_monto, r.value->>'semanas', r.value->>'monto');
      end if;
      v_cuantos := v_cuantos + 1;
    end loop;
    raise exception using errcode = 'ZZ247', message = 'deshacer';
  exception when sqlstate 'ZZ247' then null;
  end;

  -- (2) Los roles: pasa quien puede crear la liquidación de ese contrato, y nadie más (igual que la 227).
  select id into v_cualquiera from public.contratos order by created_at desc limit 1;
  for r in select distinct on (role) id, role from public.profiles
            where role is not null order by role, created_at loop
    begin
      perform set_config('request.jwt.claim.sub', r.id::text, true);
      perform set_config('request.jwt.claims', json_build_object('sub', r.id, 'role', 'authenticated')::text, true);
      set local role authenticated;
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
      v_probados := v_probados || r.role || ' ';
      raise exception using errcode = 'ZZ247', message = 'deshacer';
    exception when sqlstate 'ZZ247' then null;
    end;
  end loop;
  perform set_config('request.jwt.claims', '{}', true);

  if v_fallas <> '' then
    raise exception 'FALLO-PRUEBA: %', v_fallas;
  end if;
  raise notice 'OK: % rodados vigentes dan lo que deben; roles probados: %', v_cuantos, v_probados;
end $prueba$;

select public.registrar_migracion(247, '247_rodado_al_liquidar_sin_doble.sql',
  'Liquidación (D-120): el rodado por deuda se cobra una sola vez. La función da solo las semanas que '
  'vinieron del acuerdo o de deudas (semanas_rodadas − cajas_corridas): las del contrato ya van en los días. '
  'Sin la resta de lo ya exigido. Probada adentro (12 rodados vigentes y cada rol).');

commit;

-- ─── Verificación (solo lectura): una fila ───────────────────────────────────────────────────
-- «antes» es la cuenta vieja hecha a mano (con la resta de lo exigido a hoy); «ahora», la nueva.
select
  (select a.que_hizo from public.migraciones_aplicadas a where a.numero = 247)                    as anotada_247,
  (select position('cajas_corridas' in prosrc) > 0 and position('cajas_exigidas' in prosrc) = 0
     from pg_proc where oid = 'public.rodado_pendiente_liquidacion(uuid, date)'::regprocedure)    as funcion_nueva,   -- true
  count(*)                                                                                        as vigentes,        -- 12
  sum((r.semanas_rodadas - least(greatest(public.cajas_exigidas(c, current_date)
        - (r.total_cajas_despues - r.semanas_a_cobrar), 0), r.semanas_rodadas)) * r.valor_semana) as total_antes,     -- 15942000
  sum(greatest(r.semanas_rodadas - r.cajas_corridas, 0) * r.valor_semana)                         as total_ahora,     -- 9416000
  string_agg(r.numero || ': ' || (greatest(r.semanas_rodadas - r.cajas_corridas, 0) * r.valor_semana)::text,
             ' · ' order by r.numero)                                                             as cada_uno
from public.rodados_por_deuda r
join public.contratos c on c.id = r.contrato_id
where r.estado = 'vigente';

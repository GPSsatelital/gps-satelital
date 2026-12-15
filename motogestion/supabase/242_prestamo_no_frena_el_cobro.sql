-- ═══════════════════════════════════════════════════════════════════════════════════════════
-- NOTA (14-dic, después de correrla): donde dice «D-110» léase D-111. Ese número lo usó al mismo tiempo otra
-- sesión (RLI25H); en la base quedó escrito «D-110» y no se volvió a correr nada solo para cambiarlo.
-- 242 — UN PRÉSTAMO DE REEMPLAZO NO LE FRENA EL COBRO AL DUEÑO DE LA MOTO (D-110, 14-dic-2026)
--        (el dueño revisó la nómina del 30-nov al 6-dic y faltaban placas; aprobó el plan el 14-dic)
--
-- LO QUE SE MIDIÓ ANTES (12-dic, base viva):
--   · La regla de la mig 129 (`contrato_activo_para_el_anterior`) frena el cobro del contrato anterior
--     cuando la moto se le entrega a otro cliente. Pero también salta cuando la moto solo se PRESTA:
--     prestar cambia el `moto_id` del contrato que la pide, y la regla le pone al dueño de la moto un
--     freno con la fecha de entrega del que la pidió (que puede ser de hace meses).
--   · Hay 57 contratos con freno (14-dic). 51 están cancelados o finalizados y todos son entregas
--     reales (IGC58I parece raro, pero es una entrega del 31-oct a un cliente que hoy anda con una
--     prestada). De los 6 vivos (activos o suspendidos), 4 son entregas reales. 2 son préstamos:
--       RML54H: prestada el 26-oct → freno al 9-sep-2025 (el cobro de su dueño quedó en 22 semanas).
--       RLZ98H: prestada el 13-nov al contrato de la RML54H → freno al 21-feb-2026 (sus semanas
--               quedaron en 74 con 80 pagadas: la cuenta decía que pagó 6 de más).
--
-- QUÉ HACE:
--   1. La regla deja pasar sin frenar a nadie el cambio de moto de un contrato que tiene un préstamo
--      activo con esa moto (la que pide prestada, o la suya cuando la devuelve). Se copia de la base
--      viva y se le agrega un pedazo; si el texto esperado no está exactamente una vez, no toca nada.
--   2. Le quita el freno falso a la RLZ98H (contrato suspendido, liquidación sin calcular) y deja la
--      nota en el historial del contrato. La RML54H se corrige aparte, el día que su cliente firme el
--      ruedo del tiempo guardado (plan aprobado el 14-dic).
--
-- QUÉ NO TOCA: ningún pago, ninguna deuda, los 4 frenos de entregas reales, el freno de la RML54H, el
-- motor de reparto ni ninguna pantalla.
--
-- LA PRUEBA VA ADENTRO (y se deshace sola): un préstamo de verdad sobre una moto con contrato NO debe
-- frenar al dueño, y una entrega sin préstamo SÍ debe frenarlo como siempre. Si cualquiera de las dos
-- falla, la migración entera se deshace.
--
-- CÓMO DESHACERLA: volver a correr la sección 3 de la mig 129 (la función sin el pedazo nuevo). El
-- freno de la RLZ98H se vuelve a poner con el «antes» que quedó en `contratos_auditoria`.
-- ═══════════════════════════════════════════════════════════════════════════════════════════

begin;

-- 1. LA REGLA: copiada de la base viva, con el pedazo nuevo ───────────────────────────────────
do $$
declare
  v_def text;
  t_de constant text := 'if new.estado <> ''Activo'' or new.moto_id is null then return new; end if;';
  t_a  constant text := 'if new.estado <> ''Activo'' or new.moto_id is null then return new; end if;
  -- D-110 (mig 242): un préstamo de reemplazo no es entregarle la moto a otro cliente. El contrato que
  -- pide prestado (o el que devuelve la prestada) cambia de moto, pero el dueño de esa moto sigue con
  -- su contrato y su cobro no se frena.
  if exists (select 1 from public.prestamos_reemplazo p
              where p.contrato_id = new.id and p.estado = ''activo''
                and new.moto_id in (p.moto_prestada_id, p.moto_original_id)) then
    return new;
  end if;';
begin
  v_def := pg_get_functiondef('public.contrato_activo_para_el_anterior()'::regprocedure);
  if position('D-110 (mig 242)' in v_def) > 0 then
    raise exception 'La regla ya tiene el arreglo de la 242. No se toco nada.';
  end if;
  if (length(v_def) - length(replace(v_def, t_de, ''))) / length(t_de) <> 1 then
    raise exception 'La regla del freno no es la esperada (cambio desde la mig 129). No se toco nada.';
  end if;
  execute replace(v_def, t_de, t_a);
end $$;

-- 2. LA PRUEBA: préstamo no frena · entrega sí frena ─────────────────────────────────────────
do $prueba$
declare
  v_ap uuid;
  v_dueno record;      -- contrato con moto propia, sin freno ni préstamo (el que NO debe frenarse)
  v_pide record;       -- otro contrato activo, que pide la moto prestada
  v_freno date;
  v_res text;
begin
  select id into v_ap from public.profiles where role = 'ADMIN_PRINCIPAL' order by created_at limit 1;
  if v_ap is null then raise exception 'PRUEBA: no hay ADMIN_PRINCIPAL. No se guardo nada.'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_ap, 'role', 'authenticated')::text, true);

  -- Primero una moto guardada (como las dos de este caso); si no hay, cualquier contrato con moto.
  select c.id, c.moto_id into v_dueno
    from public.contratos c join public.motos m on m.id = c.moto_id
   where c.estado in ('Activo', 'Suspendido') and c.fecha_fin_cobro is null
     and not exists (select 1 from public.prestamos_reemplazo p where p.estado = 'activo'
                      and (p.contrato_id = c.id or p.moto_prestada_id = c.moto_id))
   order by (m.estado = 'Recuperada') desc, c.id
   limit 1;
  select c.id, c.moto_id into v_pide
    from public.contratos c
   where c.estado = 'Activo' and c.moto_id is not null and c.fecha_fin_cobro is null
     and c.id <> v_dueno.id and c.moto_id <> v_dueno.moto_id
     and not exists (select 1 from public.prestamos_reemplazo p where p.estado = 'activo'
                      and (p.contrato_id = c.id or p.moto_prestada_id = c.moto_id))
   order by c.id
   limit 1;
  if v_dueno.id is null or v_pide.id is null then
    raise exception 'PRUEBA: no encontre dos contratos para probar. No se guardo nada.';
  end if;

  -- a) Préstamo: se registra el préstamo y el contrato que pide pasa a la moto del dueño; luego la devuelve.
  begin
    insert into public.prestamos_reemplazo (contrato_id, moto_prestada_id, moto_original_id, tarifa_dia, creado_por)
    values (v_pide.id, v_dueno.moto_id, v_pide.moto_id, 27000, v_ap);
    update public.contratos set moto_id = v_dueno.moto_id where id = v_pide.id;
    update public.contratos set moto_id = v_pide.moto_id where id = v_pide.id;
    select fecha_fin_cobro into v_freno from public.contratos where id = v_dueno.id;
    raise exception 'PRUEBA_A:%', coalesce(v_freno::text, 'sin freno');
  exception when others then
    if sqlerrm not like 'PRUEBA_A:%' then raise; end if;
    v_res := substr(sqlerrm, 10);
  end;
  if v_res <> 'sin freno' then
    raise exception 'PRUEBA: el prestamo le puso freno al dueno de la moto (%). No se guardo nada.', v_res;
  end if;

  -- b) Entrega de verdad (sin préstamo): el dueño anterior SÍ queda frenado, como siempre.
  begin
    update public.contratos set moto_id = v_dueno.moto_id where id = v_pide.id;
    select fecha_fin_cobro into v_freno from public.contratos where id = v_dueno.id;
    raise exception 'PRUEBA_B:%', coalesce(v_freno::text, 'sin freno');
  exception when others then
    if sqlerrm not like 'PRUEBA_B:%' then raise; end if;
    v_res := substr(sqlerrm, 10);
  end;
  if v_res = 'sin freno' then
    raise exception 'PRUEBA: una entrega de verdad ya no frena al anterior. No se guardo nada.';
  end if;

  perform set_config('request.jwt.claims', '{}', true);
end
$prueba$;

-- 3. RLZ98H: SE LE QUITA EL FRENO FALSO ───────────────────────────────────────────────────────
do $rlz$
declare
  v_ap uuid;
  c public.contratos;
  v_n int;
  v_antes int;
  v_despues int;
begin
  select id into v_ap from public.profiles where role = 'ADMIN_PRINCIPAL' order by created_at limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', v_ap, 'role', 'authenticated')::text, true);

  select count(*) into v_n
    from public.contratos k join public.motos m on m.id = k.moto_id
   where m.placa = 'RLZ98H' and k.fecha_fin_cobro = date '2026-02-21';
  if v_n <> 1 then
    raise exception 'RLZ98H: esperaba 1 contrato con freno al 21-feb-2026 y hay %. No se toco nada.', v_n;
  end if;

  select k.* into c
    from public.contratos k join public.motos m on m.id = k.moto_id
   where m.placa = 'RLZ98H' and k.fecha_fin_cobro = date '2026-02-21';

  -- Que el freno sí venga del préstamo del 13-nov al contrato de la RML54H, y no de una entrega.
  if not exists (select 1 from public.prestamos_reemplazo p
                  where p.moto_prestada_id = c.moto_id
                    and p.contrato_id = 'f65f3755-4b97-4631-8074-24c69ccd63c0'::uuid) then
    raise exception 'RLZ98H: no encontre el prestamo que puso el freno. No se toco nada.';
  end if;

  v_antes := public.cajas_exigidas(c, current_date);

  update public.contratos set fecha_fin_cobro = null, motivo_fin_cobro = null where id = c.id;

  select * into c from public.contratos where id = c.id;
  v_despues := public.cajas_exigidas(c, current_date);

  insert into public.contratos_auditoria (contrato_id, campo, valor_anterior, valor_nuevo, editado_por)
  values (c.id, 'Freno del cobro (fecha_fin_cobro)',
          '2026-02-21 · La moto RLZ98H se le entregó a otro cliente el 21/02/2026 · semanas exigidas hoy: ' || v_antes,
          'sin freno · semanas exigidas hoy: ' || v_despues
            || ' — D-110 (mig 242): ese freno lo puso por error el préstamo de la RLZ98H al contrato de la RML54H el 13-nov-2026; no fue una entrega',
          v_ap);

  perform set_config('mig242.resultado', 'RLZ98H sin freno: semanas exigidas hoy ' || v_antes || ' → ' || v_despues, true);
  perform set_config('request.jwt.claims', '{}', true);
end
$rlz$;

select public.registrar_migracion(242, '242_prestamo_no_frena_el_cobro.sql',
  'Un préstamo de reemplazo ya no le frena el cobro al dueño de la moto (D-110, 14-dic); '
  || current_setting('mig242.resultado', true) || '.');

commit;

-- ═══ VERIFICACIÓN (solo lectura) ═══
-- Debe salir UNA fila: la anotación de la 242, regla_nueva en true y 5 frenos en contratos vivos:
-- DQL71I, IGC57I, IGJ79I, IGJ80I (entregas reales) y RML54H (se corrige el día de la firma).
select (select a.que_hizo from public.migraciones_aplicadas a where a.numero = 242) as anotada_242,
       (select position('D-110 (mig 242)' in p.prosrc) > 0
          from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.proname = 'contrato_activo_para_el_anterior') as regla_nueva,
       (select string_agg(coalesce(m.placa, '?') || ' ' || k.fecha_fin_cobro, ' · ' order by m.placa)
          from public.contratos k left join public.motos m on m.id = k.moto_id
         where k.fecha_fin_cobro is not null and k.estado in ('Activo', 'Suspendido')) as frenos_vivos;

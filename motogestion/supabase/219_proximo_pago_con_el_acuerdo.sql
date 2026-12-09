-- ═══════════════════════════════════════════════════════════════════════════════════════════
-- 219 — EL PRÓXIMO PAGO CON EL ACUERDO: UNA SOLA CUENTA, LA DE CARTERA (7-nov-2026)
--        (visto en la DPU45I · pedido del dueño: «Cartera y ZALA hagan la misma cuenta, y que sea
--        la correcta» · «Sí, arranca»)
--
-- QUÉ PASABA. El próximo pago se anunciaba distinto en Cartera y en ZALA, y en los dos mal:
--   · Cartera le sumaba a la semana la cuota pactada COMPLETA del acuerdo, la hubiera o no.
--   · ZALA no le sumaba nada del acuerdo, y anunciaba «próxima cuota» aunque ya se le hubieran
--     exigido todas.
--   NORIS (DPU45I): a su acuerdo de la base ya se le exigieron las 8 cuotas ($308.000) y abonó
--   $300.000. Cartera le anunciaba $242.000 para el lunes 9 (semana + $40.000) y ZALA una cuota del
--   acuerdo para el 9 que no existe. El lunes 9 le toca su semana, $202.000: los $8.000 que debe ya
--   están en lo de HOY. RMZ64H: le queda la novena cuota, que es de $28.000 (lo que resta de los
--   $308.000), y Cartera le anunciaba $35.000.
--   Lo que se COBRA (debe_hoy y su desglose) nunca estuvo mal, y esta migración no lo toca.
--
-- QUÉ CAMBIA. Las tres funciones son espejo de funciones de src/utils/cicloPago.ts. Si se toca una,
-- se toca la otra y se vuelve a correr la prueba espejo (motogestion/scripts/vitrina-espejo.browser.js).
--   1. zala.proxima_cuota_convenio (espejo de proximaCuotaConvenio): vacía cuando ya se le exigieron
--      todas las cuotas del acuerdo.
--   2. zala.cuota_acuerdo_en_fecha, NUEVA (espejo de cuotaAcuerdoEnFecha): lo del acuerdo que se suma
--      al próximo pago. Es la cuenta del arrastre corrida a esa fecha, menos lo que ya tiene cubierto.
--   3. zala.cuenta_contrato (espejo de fechaProximoPago y de Cartera): la fecha del próximo pago
--      respeta hasta dónde cubre el acuerdo y nunca es una fecha pasada (5 suspendidos la tenían
--      atrás, una de ellas en agosto); el monto le suma lo del acuerdo de ESE día. En semanas de más
--      sigue mandando D-026 (mig 175), sin cambios.
--   4. El diccionario de ZALA dice esto mismo.
--
-- MEDIDO EL 7-NOV, antes de correrla, con la prueba espejo: 362 contratos comparados y 149
-- diferencias, todas en estos tres campos (105 en el monto, 39 en la próxima cuota del acuerdo, 5 en
-- la fecha). La parte de la semana ya daba igual en los 362. Después de correrla debe dar 0.
--
-- QUÉ NO CAMBIA: lo que debe hoy y su desglose, el estado, los días de mora, la cola de recolección,
-- las semanas de más, el motor, los pagos y cualquier tabla con plata. Solo cambia lo que la vitrina
-- ANUNCIA. La foto de la plata lo comprueba (debe dar 0).
--
-- CÓMO. Se lee cada función VIVA (pg_get_functiondef) y se le agrega un pedazo después de un renglón
-- que tiene que aparecer exactamente una vez; si no, aborta sin tocar nada (lección de la mig 124).
-- Si ya está puesta (marca «mig 219»), no hace nada. Sin tablas nuevas ni temporales.
--
-- LA PRUEBA VA ADENTRO, con fechas fijas y las filas reales de NORIS y RMZ64H: son los mismos casos
-- de src/utils/proximoPagoConAcuerdo.test.ts, así que da igual el día en que se corra. Si algo no da,
-- se cancela todo y no cambia nada.
--
-- CÓMO DESHACERLA: quitar el renglón «mig 219» de zala.proxima_cuota_convenio y el bloque «mig 219»
-- de zala.cuenta_contrato, y borrar zala.cuota_acuerdo_en_fecha. No toca ningún dato.
-- ═══════════════════════════════════════════════════════════════════════════════════════════

select public.tomar_foto_plata('antes-219') as contratos_fotografiados;

begin;

-- ─── 1. LA PRÓXIMA CUOTA DEL ACUERDO: vacía si ya se le exigieron todas ──────────────────────
do $mig$
declare
  v_def text; v_n int;
  a_ini constant text := 'if cv.id is null or coalesce(cv.cuota_por_periodo, 0) <= 0 then return null; end if;';
  b_ini constant text := a_ini || E'\r\n' ||
    '  -- mig 219: si ya se le exigieron todas las cuotas del acuerdo, no hay próxima cuota.' || E'\r\n' ||
    '  --   Espejo de proximaCuotaConvenio (cicloPago.ts).' || E'\r\n' ||
    '  if cv.deuda_total is not null and zala.periodos_convenio_exigidos(cv, c, p_hoy) * cv.cuota_por_periodo >= cv.deuda_total then return null; end if;';
begin
  v_def := pg_get_functiondef('zala.proxima_cuota_convenio(public.convenios, public.contratos, date)'::regprocedure);
  if position('mig 219' in v_def) > 0 then raise notice 'NADA QUE HACER: la próxima cuota ya está puesta.'; return; end if;
  v_n := (length(v_def) - length(replace(v_def, a_ini, ''))) / length(a_ini);
  if v_n <> 1 then raise exception 'El renglón de entrada de la próxima cuota aparece % veces, se esperaba 1. No se tocó nada.', v_n; end if;
  execute replace(v_def, a_ini, b_ini);
  raise notice 'LISTO: la próxima cuota del acuerdo.';
end
$mig$;

-- ─── 2. LO DEL ACUERDO QUE SE SUMA AL PRÓXIMO PAGO (función nueva) ───────────────────────────
create or replace function zala.cuota_acuerdo_en_fecha(cv public.convenios, c public.contratos, p_abonado numeric, p_hoy date, p_fecha date)
returns numeric language plpgsql stable as $$
-- mig 219. Espejo de cuotaAcuerdoEnFecha (src/utils/cicloPago.ts): lo que para p_fecha se le habrá
-- exigido del acuerdo, menos lo que ya tiene cubierto. Lo cubierto es lo abonado, o lo exigido hasta
-- hoy si debe algo, porque ese pedazo se cobra HOY (debe_hoy) y no se vuelve a anunciar.
declare v_ahora numeric; v_entonces numeric;
begin
  if cv.id is null or p_fecha is null or coalesce(cv.cuota_por_periodo, 0) <= 0 then return 0; end if;
  select a.toca into v_ahora from zala.acuerdo(cv, c, p_abonado, p_hoy) a;
  select a.toca into v_entonces from zala.acuerdo(cv, c, p_abonado, p_fecha) a;
  return greatest(coalesce(v_entonces, 0) - greatest(coalesce(p_abonado, 0), coalesce(v_ahora, 0)), 0);
end $$;
comment on function zala.cuota_acuerdo_en_fecha(public.convenios, public.contratos, numeric, date, date) is
  'mig 219: lo del acuerdo que se suma al próximo pago (p_fecha). Espejo de cuotaAcuerdoEnFecha en cicloPago.ts.';
revoke all on function zala.cuota_acuerdo_en_fecha(public.convenios, public.contratos, numeric, date, date) from public, anon;
grant execute on function zala.cuota_acuerdo_en_fecha(public.convenios, public.contratos, numeric, date, date) to authenticated;
do $g$ begin
  if exists (select 1 from pg_roles where rolname = 'zala_lector') then
    execute 'grant execute on function zala.cuota_acuerdo_en_fecha(public.convenios, public.contratos, numeric, date, date) to zala_lector';
  end if;
end $g$;

-- ─── 3. LA CUENTA DEL CONTRATO: el próximo pago, la misma cuenta de Cartera ──────────────────
do $mig$
declare
  v_def text; v_n int;
  a_prox constant text := 'r_acuerdo_proxima_fecha := zala.proxima_cuota_convenio(cv, c, p_hoy);';
  a_d026 constant text := 'from zala.semana_de_cierre(';
  b_prox constant text := a_prox || E'\r\n' ||
    '  -- mig 219: el próximo pago, la misma cuenta de Cartera (fechaProximoPago y cuotaAcuerdoEnFecha' || E'\r\n' ||
    '  --   en cicloPago.ts). La fecha: hasta donde cubre el acuerdo, si eso no ha pasado; y nunca una' || E'\r\n' ||
    '  --   fecha pasada (cuenta parada): entonces, el próximo día de pago. El monto: su semana más lo' || E'\r\n' ||
    '  --   que ese día le toca del acuerdo. En semanas de más lo pisa D-026, más abajo.' || E'\r\n' ||
    '  if v_cubierto then r_proximo_pago_fecha := v_cubre; end if;' || E'\r\n' ||
    '  if r_proximo_pago_fecha < p_hoy then r_proximo_pago_fecha := zala.proximo_dia_pago(c, p_hoy); end if;' || E'\r\n' ||
    '  if r_proximo_pago_fecha is not null then' || E'\r\n' ||
    '    r_proximo_pago_monto := coalesce(r_proximo_pago_monto, 0) + zala.cuota_acuerdo_en_fecha(cv, c, p_abonado_convenio, p_hoy, r_proximo_pago_fecha);' || E'\r\n' ||
    '  end if;';
begin
  v_def := pg_get_functiondef('zala.cuenta_contrato(public.contratos, public.convenios, numeric, date)'::regprocedure);
  if position('mig 219' in v_def) > 0 then raise notice 'NADA QUE HACER: cuenta_contrato ya anuncia el próximo pago con el acuerdo.'; return; end if;
  v_n := (length(v_def) - length(replace(v_def, a_prox, ''))) / length(a_prox);
  if v_n <> 1 then raise exception 'El renglón de la próxima cuota aparece % veces en cuenta_contrato, se esperaba 1. No se tocó nada.', v_n; end if;
  -- El pedazo nuevo tiene que quedar ANTES del bloque D-026, para que en semanas de más siga mandando él.
  if position(a_d026 in v_def) = 0 or position(a_prox in v_def) > position(a_d026 in v_def) then
    raise exception 'cuenta_contrato no tiene el bloque D-026 después del renglón de la próxima cuota. No se tocó nada.';
  end if;
  execute replace(v_def, a_prox, b_prox);
  raise notice 'LISTO: cuenta_contrato anuncia el próximo pago con el acuerdo.';
end
$mig$;

-- ─── 4. EL DICCIONARIO DE ZALA ───────────────────────────────────────────────────────────────
-- Las tres filas de zala.cliente ya existían (mig 126): cambia lo que significan, se conserva lo que
-- ZALA puede decir y la confirmación del dueño. La de zala.convenios es nueva: la columna existía y
-- nadie la había documentado.
insert into zala.diccionario (vista, columna, significado, valores, zala_lo_dice, confirmado_por_dueno) values
('cliente', 'proximo_pago_fecha',
 'Cuándo es su próximo pago: el día de su próxima semana, el del prorrateo si aún no vence, o el día hasta donde le cubre el acuerdo. Nunca es una fecha pasada: si su cuenta está parada (por ejemplo, contrato suspendido), es el próximo día de pago (mig 219).',
 null, 'sí', true),
('cliente', 'proximo_pago_monto',
 'Cuánto es ese próximo pago: su semana más lo que ESE día le toca del acuerdo. Si ya se le exigieron todas las cuotas del acuerdo, o ese día el acuerdo no cobra, es solo la semana; si es la última cuota, es lo que queda del acuerdo y no la cuota completa. Lo que debe HOY no va acá: va en debe_hoy. En semanas de más es su semana de más (mig 219).',
 null, 'sí', true),
('cliente', 'acuerdo_proxima_fecha',
 'Cuándo cae su próxima cuota del acuerdo. Vacía si ya se le exigieron todas: lo que le falte del acuerdo ya está en acuerdo_falta y en debe_hoy (mig 219).',
 null, 'sí', true),
('convenios', 'proxima_cuota_fecha',
 'Cuándo cae la próxima cuota de este acuerdo. Vacía si ya se le exigieron todas las cuotas (mig 219).',
 null, 'sí', false)
on conflict (vista, columna) do update set
  significado = excluded.significado, valores = excluded.valores, actualizado = now();

-- ─── 5. LA PRUEBA: los casos de proximoPagoConAcuerdo.test.ts, con las filas reales ───────────
-- El abonado va fijo (lo que había entrado al acuerdo ese día) y las fechas también, así que la prueba
-- no depende del día en que se corra. Si algo no da lo esperado, se cancela todo.
do $prueba$
declare
  cN public.contratos; cvN public.convenios;   -- NORIS, DPU45I
  cR public.contratos; cvR public.convenios;   -- RMZ64H
  x public.convenios; vacio public.convenios;
  d date; n numeric; v_pasadas int;
  f text[] := '{}';
begin
  select * into cN  from public.contratos where id = '45fa88c8-966a-4985-8bb5-f1f652bfe116';
  select * into cvN from public.convenios where id = '72172da8-0095-4726-9745-13d41128425f';
  select * into cR  from public.contratos where id = 'f40accfe-8c1c-40ec-9c41-f020f7cb9ed5';
  select * into cvR from public.convenios where id = '2cbca424-d939-4c3d-b899-1119c7da3bd8';
  if cN.id is null or cvN.id is null or cR.id is null or cvR.id is null then
    raise exception 'No se encontraron los contratos o los acuerdos de NORIS (DPU45I) y RMZ64H. No se cambió nada.';
  end if;

  -- La próxima cuota del acuerdo.
  d := zala.proxima_cuota_convenio(cvN, cN, date '2026-11-07');
  if d is not null then f := f || format('NORIS el 7-nov: próxima cuota %s, se esperaba ninguna', d); end if;
  d := zala.proxima_cuota_convenio(cvR, cR, date '2026-11-07');
  if d is distinct from date '2026-11-11' then f := f || format('RMZ64H el 7-nov: próxima cuota %s, se esperaba 2026-11-11', d); end if;
  d := zala.proxima_cuota_convenio(cvN, cN, date '2026-10-01');
  if d is distinct from date '2026-10-05' then f := f || format('NORIS el 1-oct: próxima cuota %s, se esperaba 2026-10-05', d); end if;
  d := zala.proxima_cuota_convenio(cvN, cN, date '2026-10-30');
  if d is distinct from date '2026-11-02' then f := f || format('NORIS el 30-oct: próxima cuota %s, se esperaba 2026-11-02', d); end if;
  x := cvN; x.periodos_exonerados := 1;
  d := zala.proxima_cuota_convenio(x, cN, date '2026-11-07');
  if d is distinct from date '2026-11-09' then f := f || format('NORIS con una cuota rodada: próxima cuota %s, se esperaba 2026-11-09', d); end if;
  x := cvN; x.deuda_total := null;
  d := zala.proxima_cuota_convenio(x, cN, date '2026-11-07');
  if d is distinct from date '2026-11-09' then f := f || format('Acuerdo sin total pactado: próxima cuota %s, se esperaba 2026-11-09', d); end if;

  -- Lo del acuerdo que se suma al próximo pago.
  n := zala.cuota_acuerdo_en_fecha(cvN, cN, 300000, date '2026-11-07', date '2026-11-09');
  if n is distinct from 0 then f := f || format('NORIS el lunes 9: suma %s del acuerdo, se esperaba 0', n); end if;
  n := zala.cuota_acuerdo_en_fecha(cvR, cR, 245000, date '2026-11-07', date '2026-11-11');
  if n is distinct from 28000 then f := f || format('RMZ64H el miércoles 11: suma %s del acuerdo, se esperaba 28000', n); end if;
  n := zala.cuota_acuerdo_en_fecha(cvN, cN, 120000, date '2026-10-01', date '2026-10-05');
  if n is distinct from 40000 then f := f || format('NORIS a mitad del acuerdo: suma %s, se esperaba 40000', n); end if;
  n := zala.cuota_acuerdo_en_fecha(cvN, cN, 280000, date '2026-10-30', date '2026-11-02');
  if n is distinct from 28000 then f := f || format('NORIS, su última cuota: suma %s, se esperaba 28000', n); end if;
  n := zala.cuota_acuerdo_en_fecha(cvN, cN, 130000, date '2026-10-01', date '2026-10-05');
  if n is distinct from 30000 then f := f || format('NORIS con $10.000 adelantados: suma %s, se esperaba 30000', n); end if;
  x := cvN; x.periodos_exonerados := 1;
  n := zala.cuota_acuerdo_en_fecha(x, cN, 300000, date '2026-11-07', date '2026-11-09');
  if n is distinct from 8000 then f := f || format('NORIS con una cuota rodada: suma %s, se esperaba 8000', n); end if;
  x := cvN; x.fecha_primera_cuota := null;
  n := zala.cuota_acuerdo_en_fecha(x, cN, 0, date '2026-09-06', date '2026-09-07');
  if n is distinct from 0 then f := f || format('Día del prorrateo: suma %s del acuerdo, se esperaba 0', n); end if;
  n := zala.cuota_acuerdo_en_fecha(x, cN, 0, date '2026-09-08', date '2026-09-14');
  if n is distinct from 40000 then f := f || format('Primer lunes después del prorrateo: suma %s, se esperaba 40000', n); end if;
  n := zala.cuota_acuerdo_en_fecha(vacio, cN, 300000, date '2026-11-07', date '2026-11-09');
  if n is distinct from 0 then f := f || format('Sin acuerdo: suma %s, se esperaba 0', n); end if;
  n := zala.cuota_acuerdo_en_fecha(cvN, cN, 300000, date '2026-11-07', null);
  if n is distinct from 0 then f := f || format('Sin fecha: suma %s, se esperaba 0', n); end if;

  -- Y en la vitrina de hoy: ningún próximo pago en una fecha pasada (fuera de las semanas de más, que
  -- tienen su propia regla, D-026), y NORIS ya no anuncia una cuota del acuerdo.
  select count(*) into v_pasadas from zala.cliente
   where proximo_pago_fecha < zala.hoy() and not coalesce(en_semanas_de_mas, false);
  if v_pasadas > 0 then f := f || format('%s contratos siguen con el próximo pago en una fecha pasada', v_pasadas); end if;
  select acuerdo_proxima_fecha into d from zala.cliente where contrato_id = cN.id;
  if d is not null then f := f || format('La vitrina de NORIS anuncia una cuota del acuerdo el %s', d); end if;

  if array_length(f, 1) > 0 then
    raise exception 'La prueba de la 219 no dio lo esperado; no se cambió nada. %', array_to_string(f, ' | ');
  end if;
  raise notice 'Prueba de la 219: los 18 casos dieron lo esperado.';
end
$prueba$;

select public.registrar_migracion(219, '219_proximo_pago_con_el_acuerdo.sql',
  'El próximo pago con el acuerdo: ZALA hace la misma cuenta que Cartera (fecha nunca pasada, monto con lo que ese día toca del acuerdo, sin anunciar cuotas que ya no existen)');

commit;

select public.tomar_foto_plata('despues-219');

-- ─── VERIFICACIÓN ────────────────────────────────────────────────────────────────────────────
-- Debe salir:
--   DPU45I · 2026-11-09 · 202000 · (vacío)
--   RMZ64H · 2026-11-11 · 230000 · 2026-11-11
--   y en las dos filas: pesos_movidos 0 y fechas_pasadas 0.
-- (Las cifras de las dos placas son las del 7-nov; si alguno pagó entre tanto, pueden cambiar. Lo que
-- no puede cambiar son las dos últimas columnas.)
select z.placa, z.proximo_pago_fecha, z.proximo_pago_monto, z.acuerdo_proxima_fecha,
       (select count(*) from public.comparar_fotos('antes-219', 'despues-219')) as pesos_movidos,
       (select count(*) from zala.cliente x
         where x.proximo_pago_fecha < zala.hoy() and not coalesce(x.en_semanas_de_mas, false)) as fechas_pasadas
  from zala.cliente z
 where z.placa in ('DPU45I', 'RMZ64H')
 order by z.placa;

-- Limpieza de las fotos (cuando ya se haya visto el 0):
-- delete from public.foto_plata where etiqueta in ('antes-219', 'despues-219');

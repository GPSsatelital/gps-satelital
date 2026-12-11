-- ═══════════════════════════════════════════════════════════════════════════════════════════
-- 241 — LA EVALUACIÓN SEMANAL DICE QUÉ TRANSFERENCIAS NO ALCANZÓ A VER LA FOTO Y CUÁNTAS SEMANAS
--       SEGUIDAS LLEVA CADA MOTO SIN RECOGER (11-dic-2026; dueño: «Entrega 2 de la evaluación»,
--       dibujo aprobado con las mejoras 1 y 2: «Sí, las dos»)
--
-- QUÉ ES: lo que el informe del 1-dic sacó a mano desde la consola, ahora en la base, con las mismas
-- reglas de ese día:
--   1. Transferencia que entró después: de los que les tocaba pagar y el domingo seguían debiendo,
--      las transferencias (no el efectivo de campo) que la foto de esa noche no tenía, porque seguían
--      sin confirmar, se registraron después de la foto o se confirmaron después.
--      · Por supervisor: cuántos de los «parcial» y de los «no pagaron» la tenían y por cuánto
--        (`parc_sc`, `parc_sc_plata`, `nop_sc`, `nop_sc_plata`).
--      · Cuántos con ella cubrían la semana y el acuerdo que debían esa noche (`comp_si`): con eso la
--        pantalla muestra «si se cuentan esas transferencias», aproximado. El % oficial no cambia.
--      · De las que no se recogieron: cuántas tenían una, por cuánto, y cuántas pagaban toda la deuda
--        con ella (`rec_no_tarde`, `rec_no_tarde_plata`, `rec_no_cubre`). Cada una lleva su `tarde`.
--   2. Semanas seguidas: cuántos domingos seguidos, hasta esa semana, la moto quedó en la lista de
--      las que no se recogieron (`seguidas`). Se puede medir desde la semana que tiene la foto de su
--      domingo anterior (la primera foto es del 6-oct: desde la del 12-oct, `seguidas_desde`); la que
--      llega hasta ahí va marcada (`seguidas_mas`) y la pantalla dice «7+».
--
-- QUÉ NO CAMBIA: ninguna cifra que ya daba la función, la lista de las que no se recogieron ni su
-- orden; `evaluacion_semanas()` no se toca. Solo lee: no toca pagos, cuotas, contratos ni la foto de
-- cada noche. Sigue siendo solo para ADMIN_PRINCIPAL y ADMIN (D-093); ZALA no la lee.
--
-- LO QUE NO SABE: el pago no guarda la hora en que lo confirmaron. Se usa la hora en que llenó su
-- primera semana. En una semana vieja, una transferencia que se confirmó tarde y no llenó ninguna
-- semana (fue al acuerdo o a una deuda) ya no se ve: lo de semanas viejas puede salir un poco menos.
--
-- PASO 0 — LA GUARDA: la función de la base tiene que ser la de la 229 (medido el 11-dic: idéntica
-- letra por letra al archivo, huella 686bf44e…). Si no, no se cambia nada.
-- LA PRUEBA, dentro de la misma transacción (entrando como el administrador principal, sin cambiar
-- nada): todas las semanas antes y después. Todo lo de antes tiene que quedar idéntico; las cifras
-- nuevas tienen que cuadrar con su lista, y las semanas seguidas con la lista de la semana anterior.
-- Si algo falla, no queda nada.
--
-- CÓMO DESHACERLA: volver a correr el `create or replace function public.evaluacion_semana` de la
-- 229, tal cual. La pantalla vieja no usa nada de lo nuevo.
-- ═══════════════════════════════════════════════════════════════════════════════════════════

begin;

-- ── 0) LA GUARDA: la función de la base tiene que ser la de la 229 ──────────────────────────
do $guarda$
declare v_cuerpo text;
begin
  select replace(p.prosrc, E'\r', '') into v_cuerpo
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'evaluacion_semana'
     and pg_get_function_identity_arguments(p.oid) = 'p_lunes date';
  if v_cuerpo is null then
    raise exception 'No existe public.evaluacion_semana(date). No se cambió nada.';
  end if;
  if md5(v_cuerpo) <> '686bf44ecb42dd9f5e69156ba37c4f5a' then
    raise exception 'La evaluacion_semana de la base ya no es la de la 229. No se cambió nada. Pásale a Claude lo que da: select pg_get_functiondef(''public.evaluacion_semana(date)''::regprocedure);';
  end if;
end
$guarda$;

-- ── 1) LA FOTO DE ANTES: todas las semanas, como las da hoy la 229 ──────────────────────────
-- Se entra como el administrador principal dentro de un bloque que se deshace solo (lanza un aviso
-- propio y lo atrapa). La foto va en un ajuste de la transacción, no en una tabla.
do $antes$
declare v_ap uuid; w record; v_foto jsonb := '{}'::jsonb;
begin
  select id into v_ap from public.profiles where role = 'ADMIN_PRINCIPAL' order by created_at limit 1;
  if v_ap is null then
    raise exception 'No hay un administrador principal para hacer la prueba. No se cambió nada.';
  end if;
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', v_ap, 'role', 'authenticated')::text, true);
    perform set_config('role', 'authenticated', true);
    for w in select e.lunes from public.evaluacion_semanas() e loop
      v_foto := v_foto || jsonb_build_object(w.lunes::text, public.evaluacion_semana(w.lunes));
    end loop;
    raise exception 'MIG241_FIN';
  exception when others then
    if sqlerrm <> 'MIG241_FIN' then raise; end if;
  end;
  if v_foto = '{}'::jsonb then
    raise exception 'La foto de antes salió vacía. No se cambió nada.';
  end if;
  perform set_config('mig241.antes', v_foto::text, true);
  -- '{}' y no '': lo que lee las claims como json falla con '' (misma trampa de las 212 a la 229).
  perform set_config('request.jwt.claims', '{}', true);
end
$antes$;

-- ── 2) LA FUNCIÓN: la de la 229 tal cual, más lo nuevo (marcado «241») ──────────────────────
create or replace function public.evaluacion_semana(p_lunes date)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_dom_ant  date := p_lunes - 1;     -- el domingo anterior: cómo arrancó la semana
  v_domingo  date := p_lunes + 6;
  v_corte    date;                    -- la noche que cierra: el domingo, o la última foto si va en curso
  v_fin_rec  date;                    -- hasta qué noche una moto «debió recogerse» en esta semana
  v_en_curso boolean;
  v_r        jsonb;
  -- 241: semanas seguidas en la lista de las que no se recogieron.
  v_primer   date;                    -- la primera semana que tiene la foto de su domingo anterior
  v_lun      date;
  v_c        date;
  v_fr       date;
  v_n        int := 0;
  v_lista    text[];
  v_vivas    text[];
  v_seg      jsonb := '{}'::jsonb;    -- placa → cuántas semanas seguidas
  v_mas      text[] := '{}';          -- las que llegan hasta la primera semana medible («7+»)
begin
  if coalesce(public.mi_rol(), '') not in ('ADMIN', 'ADMIN_PRINCIPAL') then
    raise exception 'La evaluación semanal solo la ven el administrador principal y el administrador'
      using errcode = '42501';
  end if;
  if extract(isodow from p_lunes) <> 1 then
    raise exception 'La semana se pide por su lunes: % no es lunes', p_lunes;
  end if;

  select max(fecha) into v_corte from public.cartera_del_dia where fecha between p_lunes and v_domingo;
  if v_corte is null then
    return null;                      -- esa semana no tiene fotos
  end if;
  -- La que entra a Recolección el mismo domingo no cuenta: todavía no daba tiempo de recogerla.
  v_fin_rec  := case when v_corte = v_domingo then v_domingo - 1 else v_corte end;
  v_en_curso := v_domingo >= zala.hoy();

  -- 241. Semanas seguidas: cuántos domingos seguidos, hasta esta semana, cada placa quedó en la lista
  -- de las que no se recogieron. Es la misma cuenta de `entro` y `recol` (abajo), semana por semana
  -- hacia atrás, solo con las placas que siguen en racha. Se mide desde la primera semana que tiene la
  -- foto de su domingo anterior; la que llega hasta ahí (o hasta una semana sin fotos) va en `v_mas`:
  -- puede venir de antes y no se sabe.
  v_primer := (select min(fecha) from public.cartera_del_dia where extract(isodow from fecha) = 7) + 1;
  v_lun := p_lunes;
  loop
    select max(fecha) into v_c from public.cartera_del_dia where fecha between v_lun and v_lun + 6;
    if v_c is null then
      v_mas := coalesce(v_vivas, '{}');
      exit;
    end if;
    v_fr := case when v_c = v_lun + 6 then v_lun + 5 else v_c end;
    select coalesce(array_agg(f.placa order by f.placa), '{}') into v_lista
      from (select placa from public.cartera_del_dia where fecha = v_c group by placa
             having bool_or(estado in ('aldia', 'gabela', 'mora')) and bool_or(para_recoger)) f
     where f.placa in (select placa from public.cartera_del_dia where fecha between v_lun - 1 and v_fr
                        group by fecha, placa
                       having bool_or(para_recoger) and bool_or(estado in ('aldia', 'gabela', 'mora')))
       and (v_vivas is null or f.placa = any(v_vivas));
    exit when cardinality(v_lista) = 0;
    v_n := v_n + 1;
    v_seg := v_seg || (select jsonb_object_agg(x, v_n) from unnest(v_lista) x);
    if v_lun <= v_primer then
      v_mas := v_lista;
      exit;
    end if;
    v_vivas := v_lista;
    v_lun := v_lun - 7;
  end loop;

  with
  s as (select * from public.cartera_del_dia where fecha = v_corte),
  a as (select * from public.cartera_del_dia where fecha = v_dom_ant),

  -- 1 a 3. Asignadas, en la calle y guardadas: por PLACA (una moto con dos contratos cuenta una vez).
  placas as (
    select placa,
           (array_agg(cobrador_id order by (estado in ('aldia', 'gabela', 'mora', 'sin-cuenta')) desc, contrato_id))[1] as sup,
           bool_or(estado in ('aldia', 'gabela', 'mora', 'sin-cuenta')) as en_calle
      from s group by placa),

  -- 4 a 7. Les tocaba pagar: en la calle esa noche, y con día de pago en la semana o debiendo desde
  -- el domingo anterior. Completo = al día esa noche. Parcial = debe, pero pagó algo en la semana.
  tocaba as (
    select s.contrato_id, s.cobrador_id as sup, s.estado,
           exists (select 1 from public.pagos p
                    where p.contrato_id = s.contrato_id and p.estado <> 'Rechazado'
                      and p.tipo_registro in ('normal', 'transferencia', 'campo')
                      and p.fecha between p_lunes and v_corte) as pago
      from s left join a on a.contrato_id = s.contrato_id
     where s.estado in ('aldia', 'gabela', 'mora')
       and (exists (select 1 from public.cartera_del_dia f
                     where f.contrato_id = s.contrato_id and f.paga_ese_dia
                       and f.fecha between p_lunes and v_corte)
            or (a.contrato_id is not null and a.estado <> 'aldia'))),

  -- Cada contrato, noche contra la noche anterior que tenga foto.
  noches as (
    select fecha, lag(fecha) over (order by fecha) as previa
      from (select distinct fecha from public.cartera_del_dia where fecha between p_lunes - 7 and v_corte) d),
  cambios as (
    select c.fecha, c.contrato_id, c.placa, c.estado, c.debe_total,
           p.contrato_id is not null as habia, p.estado as estado_antes, p.debe_total as debe_antes,
           case when s.contrato_id is not null then s.cobrador_id else c.cobrador_id end as sup
      from noches n
      join public.cartera_del_dia c on c.fecha = n.fecha
      left join public.cartera_del_dia p on p.fecha = n.previa and p.contrato_id = c.contrato_id
      left join s on s.contrato_id = c.contrato_id
     where n.fecha between p_lunes and v_corte and n.previa is not null),
  -- 8. Inmovilizadas: pasaron a guardada (retenida) en la semana, una vez por PLACA (229: una moto
  --    con dos contratos guardados, como la XZO72H, contaba dos veces).
  inmov as (
    select distinct on (placa) contrato_id, placa, fecha, sup
      from cambios where estado = 'retenida' and (not habia or estado_antes <> 'retenida')
     order by placa, fecha, contrato_id),
  -- 10. Reentregadas: de guardada (retenida) a la calle.
  reent as (
    select fecha, placa, sup, debe_antes, debe_total as debe_despues
      from cambios where estado_antes = 'retenida' and estado in ('aldia', 'gabela', 'mora')),
  -- 9. Inmovilizadas de antes: guardadas el domingo anterior y todavía esa noche, una vez por PLACA (229).
  ant as (
    select distinct on (s.placa) s.cobrador_id as sup from s join a on a.contrato_id = s.contrato_id
     where s.estado = 'retenida' and a.estado = 'retenida'
     order by s.placa, s.contrato_id),

  -- El supervisor de cada contrato en la última noche de la semana en que aparece.
  ultimo as (
    select distinct on (contrato_id) contrato_id, cobrador_id as sup, placa
      from public.cartera_del_dia where fecha between v_dom_ant and v_corte
     order by contrato_id, fecha desc),
  -- 11. Liquidaciones abiertas en la semana (las anuladas no cuentan).
  liq as (
    select l.numero, (l.created_at at time zone 'America/Bogota')::date as fecha, u.sup, u.placa
      from public.liquidaciones l left join ultimo u on u.contrato_id = l.contrato_id
     where l.anulada_at is null
       and (l.created_at at time zone 'America/Bogota')::date between p_lunes and v_corte),
  -- 12. Referidos que recibieron su moto en la semana (la primera entrega del cliente referido).
  refe as (
    select cl.referido_por_funcionario as sup, m.placa, pc.fecha_entrega as fecha
      from public.clientes cl
      join lateral (select c.fecha_entrega, c.moto_id from public.contratos c
                     where c.cliente_id = cl.id and c.fecha_entrega is not null
                     order by c.fecha_entrega limit 1) pc on true
      left join public.motos m on m.id = pc.moto_id
     where cl.referido_por_funcionario is not null
       and pc.fecha_entrega between p_lunes and v_corte),
  -- Visitas hechas en la semana, para quien la hizo.
  vis as (
    select v.realizada_por as sup from public.visitas v
     where v.realizada_por is not null and v.fecha between p_lunes and v_corte),
  -- 13. Terminaron de pagar: la última semana del contrato se llenó con un pago (no con un acuerdo).
  term as (
    select u.sup from public.cajas_llenadas cj
      join public.contratos c on c.id = cj.contrato_id
      left join ultimo u on u.contrato_id = cj.contrato_id
     where cj.fecha between p_lunes and v_corte and cj.fuente = 'pago'
       and c.total_cajas is not null and cj.caja_numero >= c.total_cajas),
  -- Pagos por confirmar: solo se puede saber HOY.
  pend as (
    select x.sup from public.pagos p
      left join (select contrato_id, cobrador_id as sup from s) x on x.contrato_id = p.contrato_id
     where v_en_curso and p.estado = 'Pendiente'),

  -- Recolección de la semana, por placa.
  por_placa as (
    select fecha, placa,
           bool_or(estado in ('aldia', 'gabela', 'mora')) as en_calle,
           bool_or(estado = 'retenida') as alguna_retenida,
           bool_or(para_recoger) as para_recoger,
           bool_or(con_plazo) as con_plazo,
           (array_agg(cobrador_id order by (estado in ('aldia', 'gabela', 'mora')) desc, contrato_id))[1] as sup,
           -- Días y deuda solo de los contratos que están en la calle (229): el contrato viejo de
           -- la placa (reasignada o guardada) no cuenta.
           max(dias_mora) filter (where estado in ('aldia', 'gabela', 'mora')) as dias_mora,
           max(coalesce(debe_total, 0)) filter (where estado in ('aldia', 'gabela', 'mora')) as debe
      from public.cartera_del_dia where fecha between v_dom_ant and v_corte
     group by fecha, placa),
  -- Debieron recogerse: estaban para recoger alguna noche, del domingo anterior al sábado.
  entro as (
    select distinct on (placa) placa, sup
      from por_placa where para_recoger and en_calle and fecha between v_dom_ant and v_fin_rec
     order by placa, fecha),
  -- Y qué les pasó a la noche que cierra.
  recol as (
    select e.placa,
           case when f.placa is not null then f.sup else e.sup end as sup,
           case when f.placa is null then 'otro'
                when not f.en_calle and f.alguna_retenida then 'recogida'
                when f.en_calle and f.para_recoger then 'no'
                when f.en_calle and f.con_plazo then 'plazo'
                when f.en_calle then 'pago'
                else 'otro' end as como,
           f.dias_mora, f.debe
      from entro e left join por_placa f on f.placa = e.placa and f.fecha = v_corte),

  -- 241. Transferencias que la foto de esa noche no tenía (las reglas del informe del 1-dic): de los
  -- que les tocaba pagar y seguían debiendo, las transferencias no rechazadas con fecha hasta esa noche
  -- que hoy siguen sin confirmar, se registraron después de la foto, llenaron su primera semana después
  -- de la foto, o se registraron ese domingo sin llenar ninguna semana. Solo transferencias: el
  -- efectivo de campo no cuenta. El pago no guarda la hora en que lo confirmaron: en una semana vieja,
  -- la que se confirmó tarde y no llenó ninguna semana ya no se ve.
  trs as (
    select t.contrato_id, t.sup, t.pago, x.placa,
           coalesce(x.debe_cuotas, 0) + coalesce(x.debe_acuerdo, 0) as debe_ca,
           p.id, p.valor, p.estado as estado_pago, p.created_at
      from tocaba t
      join s x on x.contrato_id = t.contrato_id
      join public.pagos p on p.contrato_id = t.contrato_id
     where t.estado <> 'aldia' and p.tipo_registro = 'transferencia' and p.estado <> 'Rechazado'
       and p.fecha <= v_corte),
  caja1 as (
    select cj.pago_id, min(cj.created_at) as primera
      from public.cajas_llenadas cj where cj.pago_id in (select id from trs) group by cj.pago_id),
  -- Un renglón por contrato: cuánta plata le entró así.
  tarde as (
    select r.contrato_id, r.sup, r.pago, r.placa, r.debe_ca, sum(r.valor) as plata
      from trs r
      left join caja1 c on c.pago_id = r.id
      cross join (select max(anotada_el) as hora from s) foto
     where r.estado_pago = 'Pendiente'
        or r.created_at > foto.hora
        or c.primera > foto.hora
        or (c.primera is null and extract(isodow from v_corte) = 7
            and (r.created_at at time zone 'America/Bogota')::date = v_corte)
     group by r.contrato_id, r.sup, r.pago, r.placa, r.debe_ca),
  tarde_placa as (select placa, sum(plata) as plata from tarde group by placa),
  -- Las que no se recogieron, con la transferencia que entró después.
  nr as (
    select x.placa, x.sup, x.debe, coalesce(t.plata, 0) as tarde
      from recol x left join tarde_placa t on t.placa = x.placa where x.como = 'no'),

  gente as (
    select sup from placas union select sup from tocaba union select sup from inmov
    union select sup from reent union select sup from ant union select sup from liq
    union select sup from refe union select sup from vis union select sup from term
    union select sup from pend union select sup from recol),

  filas as (
    select g.sup as id,
           coalesce(pr.nombre, case when g.sup is null then 'SIN SUPERVISOR' else '?' end) as nombre,
           pr.role as rol,
           (select count(*) from placas x where x.sup is not distinct from g.sup) as asig,
           (select count(*) from placas x where x.sup is not distinct from g.sup and x.en_calle) as calle,
           (select count(*) from placas x where x.sup is not distinct from g.sup and not x.en_calle) as guard,
           (select count(*) from tocaba x where x.sup is not distinct from g.sup) as base,
           (select count(*) from tocaba x where x.sup is not distinct from g.sup and x.estado = 'aldia') as comp,
           (select count(*) from tocaba x where x.sup is not distinct from g.sup and x.estado <> 'aldia' and x.pago) as parc,
           (select count(*) from tocaba x where x.sup is not distinct from g.sup and x.estado <> 'aldia' and not x.pago) as nop,
           (select count(*) from inmov x where x.sup is not distinct from g.sup) as inmov,
           (select count(*) from inmov x where x.sup is not distinct from g.sup
               and exists (select 1 from s where s.placa = x.placa and s.estado = 'retenida')) as siguen,
           (select count(*) from ant x where x.sup is not distinct from g.sup) as ant,
           (select count(*) from reent x where x.sup is not distinct from g.sup) as reent,
           case when v_en_curso then (select count(*) from pend x where x.sup is not distinct from g.sup) end as pend,
           (select count(*) from liq x where x.sup is not distinct from g.sup) as liq,
           (select count(*) from refe x where x.sup is not distinct from g.sup) as ref,
           (select count(*) from vis x where x.sup is not distinct from g.sup) as vis,
           (select count(*) from term x where x.sup is not distinct from g.sup) as term,
           -- Cómo cerró: lo que deben los que quedaron en mora, y los que ya estaban para recoger.
           (select coalesce(sum(x.debe_total), 0) from s x where x.cobrador_id is not distinct from g.sup and x.estado = 'mora') as plata,
           (select count(*) from s x where x.cobrador_id is not distinct from g.sup and x.para_recoger) as recoger,
           (select count(*) from recol x where x.sup is not distinct from g.sup) as rec_pas,
           (select count(*) from recol x where x.sup is not distinct from g.sup and x.como = 'recogida') as rec_rec,
           (select count(*) from recol x where x.sup is not distinct from g.sup and x.como = 'pago') as rec_pag,
           (select count(*) from recol x where x.sup is not distinct from g.sup and x.como = 'plazo') as rec_plazo,
           (select count(*) from recol x where x.sup is not distinct from g.sup and x.como = 'no') as rec_no,
           (select count(*) from recol x where x.sup is not distinct from g.sup and x.como = 'otro') as rec_otro,
           (select coalesce(sum(x.debe), 0) from recol x where x.sup is not distinct from g.sup and x.como = 'no') as rec_plata,
           (select count(*) from recol x where x.sup is not distinct from g.sup and x.como = 'no' and x.dias_mora <= 7) as rec_b1,
           (select count(*) from recol x where x.sup is not distinct from g.sup and x.como = 'no' and x.dias_mora between 8 and 14) as rec_b2,
           (select count(*) from recol x where x.sup is not distinct from g.sup and x.como = 'no' and x.dias_mora between 15 and 30) as rec_b3,
           (select count(*) from recol x where x.sup is not distinct from g.sup and x.como = 'no' and x.dias_mora > 30) as rec_b4,
           -- 241. Las transferencias que la foto no tenía: de los que quedaron parcial y de los que no
           -- pagaron (solo si la transferencia es de antes de la semana), y cuántos con ella cubrían
           -- la semana y el acuerdo que debían esa noche.
           (select count(*) from tarde x where x.sup is not distinct from g.sup and x.pago) as parc_sc,
           (select coalesce(sum(x.plata), 0) from tarde x where x.sup is not distinct from g.sup and x.pago) as parc_sc_plata,
           (select count(*) from tarde x where x.sup is not distinct from g.sup and not x.pago) as nop_sc,
           (select coalesce(sum(x.plata), 0) from tarde x where x.sup is not distinct from g.sup and not x.pago) as nop_sc_plata,
           (select count(*) from tarde x where x.sup is not distinct from g.sup and x.plata >= x.debe_ca) as comp_si,
           -- Y de las que no se recogieron: cuántas tenían una, por cuánto, y cuántas pagaban todo con ella.
           (select count(*) from nr x where x.sup is not distinct from g.sup and x.tarde > 0) as rec_no_tarde,
           (select coalesce(sum(x.tarde), 0) from nr x where x.sup is not distinct from g.sup) as rec_no_tarde_plata,
           (select count(*) from nr x where x.sup is not distinct from g.sup and x.tarde > 0 and x.tarde >= x.debe) as rec_no_cubre
      from gente g left join public.profiles pr on pr.id = g.sup)

  select jsonb_build_object(
    'lunes', p_lunes, 'domingo', v_domingo, 'corte', v_corte,
    'completa', v_corte = v_domingo, 'en_curso', v_en_curso, 'meta', 90, 'seguidas_desde', v_primer,
    'supervisores', coalesce((select jsonb_agg(to_jsonb(f) order by f.nombre) from filas f), '[]'::jsonb),
    'inmovilizadas', coalesce((select jsonb_agg(jsonb_build_object('fecha', x.fecha, 'placa', x.placa, 'sup', x.sup,
        'sigue', exists (select 1 from s where s.placa = x.placa and s.estado = 'retenida')) order by x.fecha, x.placa) from inmov x), '[]'::jsonb),
    'reentregas', coalesce((select jsonb_agg(jsonb_build_object('fecha', x.fecha, 'placa', x.placa, 'sup', x.sup,
        'debia', x.debe_antes, 'debe', x.debe_despues) order by x.fecha, x.placa) from reent x), '[]'::jsonb),
    'liquidaciones', coalesce((select jsonb_agg(jsonb_build_object('numero', x.numero, 'fecha', x.fecha, 'placa', x.placa, 'sup', x.sup)
        order by x.fecha, x.numero) from liq x), '[]'::jsonb),
    'referidos', coalesce((select jsonb_agg(jsonb_build_object('fecha', x.fecha, 'placa', x.placa, 'sup', x.sup)
        order by x.fecha, x.placa) from refe x), '[]'::jsonb),
    'no_recogidas', coalesce((select jsonb_agg(jsonb_build_object('placa', x.placa, 'sup', x.sup, 'dias_mora', x.dias_mora, 'debe', x.debe,
        'tarde', coalesce(t.plata, 0), 'seguidas', coalesce((v_seg ->> x.placa)::int, 0), 'seguidas_mas', x.placa = any(v_mas))
        order by x.sup, x.dias_mora desc, x.debe desc, x.placa)
        from recol x left join tarde_placa t on t.placa = x.placa where x.como = 'no'), '[]'::jsonb)
  ) into v_r;

  return v_r;
end $$;

comment on function public.evaluacion_semana(date) is
  'La evaluación semanal de los supervisores (hoja CARTERA RESUMEN EVALUACIÓN), sacada de cartera_del_dia. Solo ADMIN_PRINCIPAL y ADMIN (D-093). Las guardadas se cuentan por placa y los días y la deuda salen del contrato en la calle (229). Las transferencias que la foto no tenía y las semanas seguidas sin recoger (241). Ver 224, 229 y 241.';

-- ── 3) LA PRUEBA: antes contra después, semana por semana ─────────────────────────────────────
do $prueba$
declare
  v_ap uuid; w record; v_l text; v_ant text;
  v_antes jsonb := current_setting('mig241.antes')::jsonb;
  v_despues jsonb := '{}'::jsonb;
  a jsonb; d jsonb; c record;
  v_nuevas text[] := array['parc_sc', 'parc_sc_plata', 'nop_sc', 'nop_sc_plata', 'comp_si',
                           'rec_no_tarde', 'rec_no_tarde_plata', 'rec_no_cubre'];
  v_desde date;
  v_plata numeric := 0; v_repiten int := 0;
begin
  select id into v_ap from public.profiles where role = 'ADMIN_PRINCIPAL' order by created_at limit 1;
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', v_ap, 'role', 'authenticated')::text, true);
    perform set_config('role', 'authenticated', true);
    for w in select e.lunes from public.evaluacion_semanas() e loop
      v_despues := v_despues || jsonb_build_object(w.lunes::text, public.evaluacion_semana(w.lunes));
    end loop;
    raise exception 'MIG241_FIN';
  exception when others then
    if sqlerrm <> 'MIG241_FIN' then raise; end if;
  end;

  if (select array_agg(k order by k) from jsonb_object_keys(v_antes) k)
     is distinct from (select array_agg(k order by k) from jsonb_object_keys(v_despues) k) then
    raise exception 'PRUEBA: las semanas de antes y de después no son las mismas.';
  end if;

  for v_l in select k from jsonb_object_keys(v_antes) k order by k loop
    a := v_antes -> v_l;
    d := v_despues -> v_l;

    -- a) Las fechas y las demás listas: idénticas. Solo se agrega desde cuándo se miden las seguidas.
    if (a - 'supervisores' - 'no_recogidas') is distinct from (d - 'supervisores' - 'no_recogidas' - 'seguidas_desde') then
      raise exception 'PRUEBA %: cambió algo que no se tocó (fechas o listas).', v_l;
    end if;
    v_desde := (d ->> 'seguidas_desde')::date;
    if v_desde is null or extract(isodow from v_desde) <> 1 then
      raise exception 'PRUEBA %: «seguidas_desde» (%) no es un lunes.', v_l, d ->> 'seguidas_desde';
    end if;

    -- b) Los mismos supervisores; a cada uno no le cambia NINGUNA cifra de antes, y tiene las nuevas.
    if (select array_agg(coalesce(s ->> 'id', '-') order by coalesce(s ->> 'id', '-')) from jsonb_array_elements(a -> 'supervisores') s)
       is distinct from
       (select array_agg(coalesce(s ->> 'id', '-') order by coalesce(s ->> 'id', '-')) from jsonb_array_elements(d -> 'supervisores') s) then
      raise exception 'PRUEBA %: la lista de supervisores cambió.', v_l;
    end if;
    for c in
      select sa ->> 'nombre' as nombre, sa, sd
        from jsonb_array_elements(a -> 'supervisores') sa
        join jsonb_array_elements(d -> 'supervisores') sd on coalesce(sd ->> 'id', '-') = coalesce(sa ->> 'id', '-')
    loop
      if (c.sd - v_nuevas) is distinct from c.sa then
        raise exception 'PRUEBA %: a % le cambió una cifra que no se tocó.', v_l, c.nombre;
      end if;
      if (select array_agg(k order by k) from jsonb_object_keys(c.sd) k where not (c.sa ? k))
         is distinct from (select array_agg(k order by k) from unnest(v_nuevas) k) then
        raise exception 'PRUEBA %: a % le faltan o le sobran cifras nuevas.', v_l, c.nombre;
      end if;
      -- c) Las nuevas cuadran entre sí y con las de antes.
      if (c.sd ->> 'parc_sc')::int > (c.sd ->> 'parc')::int
         or (c.sd ->> 'nop_sc')::int > (c.sd ->> 'nop')::int
         or (c.sd ->> 'comp_si')::int > (c.sd ->> 'parc_sc')::int + (c.sd ->> 'nop_sc')::int
         or (c.sd ->> 'rec_no_tarde')::int > (c.sd ->> 'rec_no')::int
         or (c.sd ->> 'rec_no_cubre')::int > (c.sd ->> 'rec_no_tarde')::int
         or (c.sd ->> 'parc_sc_plata')::numeric < 0 or (c.sd ->> 'nop_sc_plata')::numeric < 0
         or ((c.sd ->> 'parc_sc')::int = 0) <> ((c.sd ->> 'parc_sc_plata')::numeric = 0)
         or ((c.sd ->> 'nop_sc')::int = 0) <> ((c.sd ->> 'nop_sc_plata')::numeric = 0) then
        raise exception 'PRUEBA %: a % las transferencias que la foto no tenía no cuadran (parcial %/%, no pagó %/%, completan %, sin recoger %/%).',
          v_l, c.nombre, c.sd ->> 'parc_sc', c.sd ->> 'parc', c.sd ->> 'nop_sc', c.sd ->> 'nop', c.sd ->> 'comp_si',
          c.sd ->> 'rec_no_tarde', c.sd ->> 'rec_no';
      end if;
      -- d) Y con su lista de las que no se recogieron.
      if (c.sd ->> 'rec_no_tarde')::int <> (select count(*) from jsonb_array_elements(d -> 'no_recogidas') g
                                             where coalesce(g ->> 'sup', '-') = coalesce(c.sd ->> 'id', '-') and (g ->> 'tarde')::numeric > 0)
         or (c.sd ->> 'rec_no_tarde_plata')::numeric <> (select coalesce(sum((g ->> 'tarde')::numeric), 0) from jsonb_array_elements(d -> 'no_recogidas') g
                                                          where coalesce(g ->> 'sup', '-') = coalesce(c.sd ->> 'id', '-'))
         or (c.sd ->> 'rec_no_cubre')::int <> (select count(*) from jsonb_array_elements(d -> 'no_recogidas') g
                                               where coalesce(g ->> 'sup', '-') = coalesce(c.sd ->> 'id', '-')
                                                 and (g ->> 'tarde')::numeric > 0 and (g ->> 'tarde')::numeric >= (g ->> 'debe')::numeric) then
        raise exception 'PRUEBA %: a % las transferencias de las que no se recogieron no cuadran con su lista.', v_l, c.nombre;
      end if;
      v_plata := v_plata + (c.sd ->> 'parc_sc_plata')::numeric + (c.sd ->> 'nop_sc_plata')::numeric;
    end loop;

    -- e) La lista de las que no se recogieron: la misma, en el mismo orden, quitándole lo nuevo.
    if coalesce((select jsonb_agg(e - 'tarde' - 'seguidas' - 'seguidas_mas' order by o)
                   from jsonb_array_elements(d -> 'no_recogidas') with ordinality r(e, o)), '[]'::jsonb)
       is distinct from a -> 'no_recogidas' then
      raise exception 'PRUEBA %: la lista de las que no se recogieron cambió.', v_l;
    end if;
    if exists (select 1 from jsonb_array_elements(d -> 'no_recogidas') e
                where coalesce((e ->> 'seguidas')::int, 0) < 1 or (e ->> 'tarde')::numeric < 0
                   or jsonb_typeof(e -> 'seguidas_mas') is distinct from 'boolean') then
      raise exception 'PRUEBA %: una moto sin recoger salió sin semanas seguidas, con transferencia negativa o sin la marca.', v_l;
    end if;

    -- f) Las semanas seguidas cuadran con la lista de la semana anterior: 2 o más ⇔ estaba en ella,
    --    con una semana menos y la misma marca. La primera semana medible: todas 1, y marcadas.
    if v_l::date <= v_desde then
      if exists (select 1 from jsonb_array_elements(d -> 'no_recogidas') e
                  where (e ->> 'seguidas')::int <> 1 or not (e ->> 'seguidas_mas')::boolean) then
        raise exception 'PRUEBA %: en la primera semana medible todas deben tener 1 semana y la marca.', v_l;
      end if;
    else
      v_ant := (v_l::date - 7)::text;
      if v_despues ? v_ant then
        if exists (select 1 from jsonb_array_elements(d -> 'no_recogidas') e
                     left join jsonb_array_elements(v_despues -> v_ant -> 'no_recogidas') p on p ->> 'placa' = e ->> 'placa'
                    where ((e ->> 'seguidas')::int >= 2) <> (p is not null)
                       or (p is not null and ((e ->> 'seguidas')::int <> (p ->> 'seguidas')::int + 1
                                              or (e -> 'seguidas_mas') <> (p -> 'seguidas_mas')))
                       or (p is null and (e ->> 'seguidas_mas')::boolean)) then
          raise exception 'PRUEBA %: las semanas seguidas no cuadran con la lista de la semana del %.', v_l, v_ant;
        end if;
      end if;
    end if;
    v_repiten := v_repiten + (select count(*) from jsonb_array_elements(d -> 'no_recogidas') e where (e ->> 'seguidas')::int >= 2);
  end loop;

  -- g) Y que sí encontró algo: el 1-dic, solo la semana del 23 al 29 tenía $3.713.000.
  if v_plata = 0 then
    raise exception 'PRUEBA: no salió ninguna transferencia que la foto no tuviera; algo quedó mal.';
  end if;
  if v_repiten = 0 then
    raise exception 'PRUEBA: ninguna moto salió con 2 o más semanas seguidas; algo quedó mal.';
  end if;

  perform set_config('mig241.resultado', (select count(*) from jsonb_object_keys(v_antes)) || ' semanas idénticas en lo de antes; transferencias que la foto no tenía: '
    || to_char(v_plata, 'FM999G999G999') || ' en total; ' || v_repiten || ' veces una moto repitió semana sin recoger', true);
  perform set_config('request.jwt.claims', '{}', true);
end
$prueba$;

select public.registrar_migracion(241, '241_evaluacion_transferencias_y_semanas.sql',
  'La evaluación semanal dice qué transferencias no alcanzó a ver la foto del domingo y cuántas semanas seguidas lleva cada moto sin recoger (11-dic): '
  || current_setting('mig241.resultado', true) || '.');

commit;

-- ═══ VERIFICACIÓN (solo lectura) ═══
-- Debe salir UNA fila: la anotación de la 241 y las tres columnas en true.
select (select a.que_hizo from public.migraciones_aplicadas a where a.numero = 241) as anotada_241,
       position('trs as (' in p.prosrc) > 0 as transferencias,
       position('v_seg' in p.prosrc) > 0 as semanas_seguidas,
       position('order by x.sup, x.dias_mora desc, x.debe desc, x.placa' in p.prosrc) > 0 as lista_mismo_orden
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.proname = 'evaluacion_semana';

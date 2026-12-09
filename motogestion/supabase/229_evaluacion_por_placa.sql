-- ═══════════════════════════════════════════════════════════════════════════════════════════
-- 229 — LA EVALUACIÓN SEMANAL CUENTA LAS GUARDADAS POR PLACA, Y LOS DÍAS Y LA DEUDA SALEN SOLO DEL
--       CONTRATO QUE ESTÁ EN LA CALLE (25-nov-2026; dueño: «arreglalos»)
--
-- QUÉ PASABA (medido el 25-nov en las 8 semanas que tienen fotos, del 5-oct al 24-nov):
--   Una placa puede tener dos filas la misma noche en `cartera_del_dia`: el contrato viejo
--   (reasignada o guardada) y el de ahora. La 224 se confundía en tres cifras:
--   1. Guardadas en la semana (`inmov`, y con ella `siguen`): se contaban por CONTRATO. La XZO72H
--      (dos contratos guardados) contó dos veces: Brandon, semana del 9 al 15, 11/8 en vez de 10/7.
--      Pasó también con DQW27I, DPW33I, XZP35H, RNG53H, XZO09H y YAL65H en octubre.
--   2. Guardadas de semanas anteriores (`ant`): igual, por contrato. XZO72H otra vez: Brandon,
--      semana del 16 al 22, 9 en vez de 8 (y RNG53H en la del 26-oct).
--   3. Las que no se recogieron: los días y la deuda tomaban el MAYOR de todos los contratos de la
--      placa, o sea los del contrato viejo. RLZ98H salía con 75 días y $986.000 (eran 5 y $32.000);
--      DQL71I con 33 y $759.000 (eran 5 y $82.000); XZI11H, semana del 26-oct, con 87 y $3.288.500
--      (eran 5 y $78.000).
--
-- QUÉ CAMBIA: solo esos tres pedazos de `evaluacion_semana()`. Todo lo demás de la función es la 224
-- tal cual. `evaluacion_semanas()` no se toca. Ninguna pantalla usa todavía esta función.
--
-- PASO 0 — LA GUARDA: si la función de la base ya no es la de la 224 (huella del cuerpo), no se
-- cambia nada y se pide la definición viva.
-- LA PRUEBA, dentro de la misma transacción (entrando como el administrador principal, sin cambiar
-- nada): se saca la evaluación de TODAS las semanas antes y después. Tiene que quedar idéntico todo,
-- menos esas cifras. Las guardadas, sin placas repetidas, y que cuadren con su lista. La plata de las
-- no recogidas, igual a la suma de su lista. Si algo falla, no queda nada.
--
-- CÓMO DESHACERLA: volver a correr el `create or replace function public.evaluacion_semana` de la 224.
-- ═══════════════════════════════════════════════════════════════════════════════════════════

begin;

-- ── 0) LA GUARDA: la función de la base tiene que ser la de la 224 ──────────────────────────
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
  -- Dos huellas valen: la del archivo de la 224 y la de la 224 que de verdad quedó en la base, que es la
  -- misma sin sus comentarios (medido el 9-dic: 189 líneas, idénticas letra por letra a las del archivo
  -- quitando 18 líneas de comentario y el comentario del final de otras 4). Con la primera sola, esta
  -- migración se frenaba aquí sin hacer nada.
  if md5(v_cuerpo) not in ('c84c868f6a2e4c2e6cbcdc5c585630a4', '5f33f7aa4b770124b0cc2fead9dc62c4') then
    raise exception 'La evaluacion_semana de la base ya no es la de la 224. No se cambió nada. Pásale a Claude lo que da: select pg_get_functiondef(''public.evaluacion_semana(date)''::regprocedure);';
  end if;
end
$guarda$;

-- ── 1) LA FOTO DE ANTES: todas las semanas, como las da hoy la 224 ──────────────────────────
-- Se entra como el administrador principal dentro de un bloque que se deshace solo (lanza un aviso
-- propio y lo atrapa), así que la sesión vuelve a ser la del editor. La foto va en un ajuste de la
-- transacción, no en una tabla.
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
    raise exception 'MIG229_FIN';
  exception when others then
    if sqlerrm <> 'MIG229_FIN' then raise; end if;
  end;
  if v_foto = '{}'::jsonb then
    raise exception 'La foto de antes salió vacía. No se cambió nada.';
  end if;
  perform set_config('mig229.antes', v_foto::text, true);
end
$antes$;

-- ── 2) LA FUNCIÓN CORREGIDA (la 224, con los tres cambios marcados «229») ─────────────────────
create or replace function public.evaluacion_semana(p_lunes date)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_dom_ant  date := p_lunes - 1;     -- el domingo anterior: cómo arrancó la semana
  v_domingo  date := p_lunes + 6;
  v_corte    date;                    -- la noche que cierra: el domingo, o la última foto si va en curso
  v_fin_rec  date;                    -- hasta qué noche una moto «debió recogerse» en esta semana
  v_en_curso boolean;
  v_r        jsonb;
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
           (select count(*) from recol x where x.sup is not distinct from g.sup and x.como = 'no' and x.dias_mora > 30) as rec_b4
      from gente g left join public.profiles pr on pr.id = g.sup)

  select jsonb_build_object(
    'lunes', p_lunes, 'domingo', v_domingo, 'corte', v_corte,
    'completa', v_corte = v_domingo, 'en_curso', v_en_curso, 'meta', 90,
    'supervisores', coalesce((select jsonb_agg(to_jsonb(f) order by f.nombre) from filas f), '[]'::jsonb),
    'inmovilizadas', coalesce((select jsonb_agg(jsonb_build_object('fecha', x.fecha, 'placa', x.placa, 'sup', x.sup,
        'sigue', exists (select 1 from s where s.placa = x.placa and s.estado = 'retenida')) order by x.fecha, x.placa) from inmov x), '[]'::jsonb),
    'reentregas', coalesce((select jsonb_agg(jsonb_build_object('fecha', x.fecha, 'placa', x.placa, 'sup', x.sup,
        'debia', x.debe_antes, 'debe', x.debe_despues) order by x.fecha, x.placa) from reent x), '[]'::jsonb),
    'liquidaciones', coalesce((select jsonb_agg(jsonb_build_object('numero', x.numero, 'fecha', x.fecha, 'placa', x.placa, 'sup', x.sup)
        order by x.fecha, x.numero) from liq x), '[]'::jsonb),
    'referidos', coalesce((select jsonb_agg(jsonb_build_object('fecha', x.fecha, 'placa', x.placa, 'sup', x.sup)
        order by x.fecha, x.placa) from refe x), '[]'::jsonb),
    'no_recogidas', coalesce((select jsonb_agg(jsonb_build_object('placa', x.placa, 'sup', x.sup, 'dias_mora', x.dias_mora, 'debe', x.debe)
        order by x.sup, x.dias_mora desc, x.debe desc, x.placa) from recol x where x.como = 'no'), '[]'::jsonb)
  ) into v_r;

  return v_r;
end $$;

comment on function public.evaluacion_semana(date) is
  'La evaluación semanal de los supervisores (hoja CARTERA RESUMEN EVALUACIÓN), sacada de cartera_del_dia. Solo ADMIN_PRINCIPAL y ADMIN (D-093). Las guardadas se cuentan por placa y los días y la deuda salen del contrato en la calle (229). Ver 224_evaluacion_semanal.sql y 229_evaluacion_por_placa.sql.';

-- ── 3) LA PRUEBA: antes contra después, semana por semana ─────────────────────────────────────
do $prueba$
declare
  v_ap uuid; w record; v_l text;
  v_antes jsonb := current_setting('mig229.antes')::jsonb;
  v_despues jsonb := '{}'::jsonb;
  a jsonb; d jsonb; x jsonb; c record;
  v_cifras int := 0; v_semanas int := 0; v_esta boolean;
  v_pueden text[] := array['inmov', 'siguen', 'ant', 'rec_plata', 'rec_b1', 'rec_b2', 'rec_b3', 'rec_b4'];
  v_bajan  text[] := array['inmov', 'siguen', 'ant', 'rec_plata'];
begin
  -- '{}' y no '': lo que lee las claims como json falla con '' (misma trampa de las 212 a la 227).
  perform set_config('request.jwt.claims', '{}', true);
  select id into v_ap from public.profiles where role = 'ADMIN_PRINCIPAL' order by created_at limit 1;
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', v_ap, 'role', 'authenticated')::text, true);
    perform set_config('role', 'authenticated', true);
    for w in select e.lunes from public.evaluacion_semanas() e loop
      v_despues := v_despues || jsonb_build_object(w.lunes::text, public.evaluacion_semana(w.lunes));
    end loop;
    raise exception 'MIG229_FIN';
  exception when others then
    if sqlerrm <> 'MIG229_FIN' then raise; end if;
  end;

  if (select array_agg(k order by k) from jsonb_object_keys(v_antes) k)
     is distinct from (select array_agg(k order by k) from jsonb_object_keys(v_despues) k) then
    raise exception 'PRUEBA: las semanas de antes y de después no son las mismas.';
  end if;

  for v_l in select k from jsonb_object_keys(v_antes) k order by k loop
    a := v_antes -> v_l;
    d := v_despues -> v_l;
    v_esta := false;

    -- a) Las fechas, las reentregas, las liquidaciones y los referidos: idénticos.
    if (a - 'supervisores' - 'inmovilizadas' - 'no_recogidas') is distinct from (d - 'supervisores' - 'inmovilizadas' - 'no_recogidas') then
      raise exception 'PRUEBA %: cambió algo que no se tocó (fechas, reentregas, liquidaciones o referidos).', v_l;
    end if;

    -- b) Los mismos supervisores, y en cada uno solo cambian las cifras arregladas (y nunca suben).
    if (select array_agg(coalesce(s->>'id', '-') order by coalesce(s->>'id', '-')) from jsonb_array_elements(a->'supervisores') s)
       is distinct from
       (select array_agg(coalesce(s->>'id', '-') order by coalesce(s->>'id', '-')) from jsonb_array_elements(d->'supervisores') s) then
      raise exception 'PRUEBA %: la lista de supervisores cambió.', v_l;
    end if;
    for c in
      select sa->>'nombre' as nombre, k.key, k.value as antes, sd->k.key as despues
        from jsonb_array_elements(a->'supervisores') sa
        join jsonb_array_elements(d->'supervisores') sd on coalesce(sd->>'id', '-') = coalesce(sa->>'id', '-')
        cross join lateral jsonb_each(sa) k
       where k.value is distinct from sd->k.key
    loop
      if not (c.key = any(v_pueden)) then
        raise exception 'PRUEBA %: a % le cambió «%» (% → %), y esa cifra no se tocó.', v_l, c.nombre, c.key, c.antes, c.despues;
      end if;
      if c.key = any(v_bajan) and (c.despues #>> '{}')::numeric > (c.antes #>> '{}')::numeric then
        raise exception 'PRUEBA %: a % le SUBIÓ «%» (% → %); el arreglo solo puede bajarla.', v_l, c.nombre, c.key, c.antes, c.despues;
      end if;
      v_cifras := v_cifras + 1;
      v_esta := true;
    end loop;

    -- c) Las guardadas de la semana: las mismas placas de antes, ninguna repetida.
    if exists (select 1 from jsonb_array_elements(d->'inmovilizadas') g group by g->>'placa' having count(*) > 1) then
      raise exception 'PRUEBA %: una placa sale dos veces en las guardadas de la semana.', v_l;
    end if;
    if (select array_agg(distinct g->>'placa') from jsonb_array_elements(a->'inmovilizadas') g)
       is distinct from (select array_agg(distinct g->>'placa') from jsonb_array_elements(d->'inmovilizadas') g) then
      raise exception 'PRUEBA %: las placas guardadas en la semana no son las mismas de antes.', v_l;
    end if;

    -- d) Las no recogidas: las mismas placas con el mismo supervisor; solo cambian días y deuda.
    if (select array_agg(distinct (g->>'placa') || '|' || coalesce(g->>'sup', '-')) from jsonb_array_elements(a->'no_recogidas') g)
       is distinct from
       (select array_agg(distinct (g->>'placa') || '|' || coalesce(g->>'sup', '-')) from jsonb_array_elements(d->'no_recogidas') g) then
      raise exception 'PRUEBA %: las placas que no se recogieron no son las mismas de antes.', v_l;
    end if;

    -- e) Cada supervisor cuadra con sus listas: guardadas = su lista, plata = la suma de su lista.
    for x in select s from jsonb_array_elements(d->'supervisores') s loop
      if (x->>'inmov')::int <> (select count(*) from jsonb_array_elements(d->'inmovilizadas') g
                                 where coalesce(g->>'sup', '-') = coalesce(x->>'id', '-')) then
        raise exception 'PRUEBA %: a % las guardadas (%) no cuadran con su lista.', v_l, x->>'nombre', x->>'inmov';
      end if;
      if (x->>'rec_plata')::numeric <> (select coalesce(sum((g->>'debe')::numeric), 0) from jsonb_array_elements(d->'no_recogidas') g
                                         where coalesce(g->>'sup', '-') = coalesce(x->>'id', '-')) then
        raise exception 'PRUEBA %: a % la plata de las no recogidas (%) no cuadra con su lista.', v_l, x->>'nombre', x->>'rec_plata';
      end if;
    end loop;

    if v_esta then v_semanas := v_semanas + 1; end if;
  end loop;

  -- f) Y que sí arregló algo: el 25-nov se midieron cambios en las 8 semanas.
  if v_cifras = 0 then
    raise exception 'PRUEBA: no cambió ninguna cifra; el arreglo no hizo efecto.';
  end if;

  perform set_config('mig229.resultado', v_cifras || ' cifras en ' || v_semanas || ' de '
    || (select count(*) from jsonb_object_keys(v_antes)) || ' semanas', true);
  -- Antes de anotar la migración.
  perform set_config('request.jwt.claims', '{}', true);
end
$prueba$;

select public.registrar_migracion(229, '229_evaluacion_por_placa.sql',
  'La evaluación semanal cuenta las guardadas por placa y toma los días y la deuda solo del contrato en la calle (25-nov); cambiaron '
  || current_setting('mig229.resultado', true) || ', todo lo demás quedó idéntico.');

commit;

-- ═══ VERIFICACIÓN (solo lectura) ═══
-- Debe salir UNA fila: la anotación de la 229 con «cambiaron N cifras en M de 8 semanas», y las
-- tres columnas en true.
select (select a.que_hizo from public.migraciones_aplicadas a where a.numero = 229) as anotada_229,
       position('distinct on (placa)' in p.prosrc) > 0 as guardadas_por_placa,
       position('distinct on (s.placa)' in p.prosrc) > 0 as de_antes_por_placa,
       position('filter (where estado in (''aldia'', ''gabela'', ''mora'')) as debe' in p.prosrc) > 0 as deuda_de_la_calle
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.proname = 'evaluacion_semana';

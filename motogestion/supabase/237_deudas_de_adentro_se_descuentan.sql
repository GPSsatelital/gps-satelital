-- ═══════════════════════════════════════════════════════════════════════════════════════════
-- 237 — LAS DEUDAS DE ADENTRO DEL ACUERDO SE DESCUENTAN (7-dic-2026, dueño: «Sí, escríbela»)
--
-- EL DEFECTO. Frenó 4 acuerdos nuevos, los 4 corregidos a mano: RAFAEL (RMM72H) 23-nov, DAIRO
-- (RMY46H) 26-nov, WILLINGTON (DQW26I) 4-dic y JORGE BELLO (RLT88H) 7-dic. Ejemplo: KEINER (RMY50H)
-- firmó el 8-sep un acuerdo de $472.000 = semana #49 $160.000 + deuda del Excel $312.000, lo pagó
-- completo (9 abonos, el último el 25-oct) y la deuda sigue en $312.000. Un acuerdo nuevo se los
-- volvería a pedir.
--
-- LAS TRES CAUSAS (medidas el 7-dic en la base VIVA; las funciones son las de las migs 117 y 128):
--   1. `trg_convenio_amortiza_iu` (mig 116) mira el pago ANTES de que el motor lo reparta. Los pagos
--      llegan con el reparto en cero (los pendientes, siempre) y el motor lo escribe después, en otro
--      UPDATE que no toca `estado`: el disparador ve «$0 al acuerdo» y no descuenta. De 14 deudas de
--      adentro a las que ya les había llegado plata del acuerdo, 13 estaban sin descontar.
--   2. `amortizar_convenio` (mig 117) solo trabaja con el acuerdo 'activo': ni el vencido (que sigue
--      recibiendo plata desde la mig 157) ni el que se acaba de cumplir.
--   3. `convenio_marca_contemplado` (mig 128) le suma al acuerdo NUEVO todas las deudas 'en_convenio'
--      del contrato, también las que quedaron colgadas de un acuerdo viejo. La ventana
--      (`convenio_que_entra`) sí las deja fuera (aviso amarillo): los dos totales no cuadran y la base
--      no deja firmar («Este acuerdo envuelve X… pero se está firmando por Y»).
--
-- QUÉ HACE:
--   1. El descuento corre AL FINAL de la transacción (disparador diferido, igual que
--      `trg_saldo_favor_no_negativo`), cuando el motor ya repartió el pago y ya dejó el acuerdo en su
--      estado final. Así ve igual el efectivo, la transferencia confirmada, el saldo a favor, el
--      rechazo y el borrado.
--   2. `amortizar_convenio` descuenta también en el acuerdo vencido. En el CUMPLIDO solo puede BAJAR
--      una deuda, nunca subirla: 6 contratos liquidados (DPU40I, DPU46I, DQF56I, RLZ95H, XZO72H,
--      YAL65H) cerraron su acuerdo como cumplido con las deudas en 'pagada' aunque la plata del
--      acuerdo no alcanzó, y subirlas las resucitaría. Y cuenta solo la plata de ESE acuerdo (la que
--      entró antes de que se firmara el siguiente del mismo contrato).
--   3. Al firmar, la lista y el cinturón cuentan solo las deudas que entran en ESE acuerdo
--      (`convenio_id = new.id`). Se parcha la función VIVA con `pg_get_functiondef` (lección de la
--      mig 124): una sola línea cambia, todo lo demás queda igual letra por letra.
--   4. LA PRUEBA, sobre clientes reales y dos veces: primero con lo de hoy (tiene que mostrar el
--      defecto) y después con lo nuevo (tiene que dar la cuenta). Se deshace sola.
--
--   NO toca el motor del reparto (`aplicar_pago_confirmado`), ni ningún pago, ni ninguna deuda: las
--   de la flota se corrigen aparte, con su foto y su nota. NO cambia cuánto se le cobra a nadie:
--   Cartera, liquidación, entrega de la moto y el «debe hoy» de ZALA solo cuentan las deudas
--   'pendiente'. Lo que se verá distinto: las deudas «dentro del acuerdo» bajan a medida que el
--   cliente paga, y una deuda colgada de un acuerdo viejo ya no frena la firma de uno nuevo.
--   Medido el 7-dic: en ningún acuerdo activo o vencido la deuda está por DEBAJO de lo que dice su
--   cuenta, así que el recálculo de lo nuevo solo puede bajarlas.
--   ZALA: no hay estado, valor ni cifra nueva (regla de la vitrina: nada que agregar al diccionario);
--   `deudas_dentro_del_convenio` sigue igual y ahora trae el valor que es.
--   `renovarConvenio` (useConvenios.ts) no lo llama ninguna pantalla y no hay acuerdos 'renovado': si
--   algún día se usa, el acuerdo nuevo NO se lleva las deudas del renovado.
--
-- 🕕 Toca cartera: no se corre lunes ni miércoles antes de las 6 p. m.
--
-- ── CÓMO DESHACERLA ─────────────────────────────────────────────────────────────────────────
--   1. Volver a correr el cuerpo de `amortizar_convenio` y de `convenio_amortiza_deudas` de la mig 117.
--   2. En `convenio_marca_contemplado`, quitar « and convenio_id = new.id  -- ★ 237…» (mismo método
--      de abajo, al revés).
--   3. drop trigger if exists trg_convenio_amortiza_fin_iu on public.pagos;
--      drop trigger if exists trg_convenio_amortiza_fin_ud on public.pagos;
--      y volver a crear trg_convenio_amortiza_iu y trg_convenio_amortiza_del como en la mig 116.
-- ═══════════════════════════════════════════════════════════════════════════════════════════

select public.tomar_foto_plata('antes-237') as contratos_fotografiados;

begin;

-- ── 0) Lo vivo tiene que ser lo que se midió el 7-dic. Si no, PARAR sin tocar nada. ──────────
do $guarda$
begin
  if (select md5(prosrc) from pg_proc where oid = 'public.amortizar_convenio(uuid)'::regprocedure)
     is distinct from 'b93af780c630160d1e7e99951aa485f9' then
    raise exception '237 ABORTADA: amortizar_convenio ya no es la de la mig 117 que se midió el 7-dic. NO se tocó nada.';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'public.convenio_amortiza_deudas()'::regprocedure)
     is distinct from 'f723de6cb981ffb4174d59c913e9fe5c' then
    raise exception '237 ABORTADA: convenio_amortiza_deudas ya no es la de la mig 117 que se midió el 7-dic. NO se tocó nada.';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'public.convenio_marca_contemplado()'::regprocedure)
     is distinct from 'e25d8341b52097389564137d286928bf' then
    raise exception '237 ABORTADA: convenio_marca_contemplado ya no es la de la mig 128 que se midió el 7-dic. NO se tocó nada.';
  end if;
  if (select count(*) from pg_trigger
       where tgrelid = 'public.pagos'::regclass
         and tgname in ('trg_convenio_amortiza_iu', 'trg_convenio_amortiza_del')) <> 2 then
    raise exception '237 ABORTADA: los disparadores de la mig 116 no están como se midieron el 7-dic. NO se tocó nada.';
  end if;
end
$guarda$;

-- Aquí se anotan los resultados de la prueba, para verlos al final.
drop table if exists pg_temp.resultado_237;
create temp table resultado_237 (orden int, paso text, resultado text) on commit preserve rows;

-- La huella de los datos que las pruebas tocan: tiene que dar igual antes y después de probar
-- (prueba de que las pruebas no dejan nada guardado).
create or replace function pg_temp.huella_237() returns text language sql as $$
  select md5(
    coalesce((select string_agg(id::text || estado || monto_pendiente::text || coalesce(convenio_id::text, ''), ',' order by id)
                from public.deudas), '') || '|' ||
    coalesce((select string_agg(id::text || estado || coalesce(aplicado_convenio, 0)::text, ',' order by id)
                from public.pagos), '') || '|' ||
    coalesce((select string_agg(id::text || estado || coalesce(partitura::text, ''), ',' order by id)
                from public.convenios), '') || '|' ||
    coalesce((select string_agg(id::text || coalesce(cajas_pagadas, 0)::text || coalesce(caja_actual_pagado, 0)::text
                                || coalesce(ahorro_acumulado, 0)::text, ',' order by id)
                from public.contratos), ''));
$$;

-- ═══════════════════════════════════════════════════════════════════════════════════════════
-- LAS PRUEBAS. Se usan dos veces: con lo de hoy y con lo nuevo. Cada una deshace lo que hizo.
-- ═══════════════════════════════════════════════════════════════════════════════════════════

-- (a) La secretaria confirma una transferencia de $3.000.000 de un cliente con acuerdo activo.
--     Se busca el primer cliente al que el motor le manda plata al acuerdo y en el que la cuenta
--     dice que alguna deuda de adentro tiene que quedar distinta de como está.
--     Devuelve 'P237|placa|quieta|…' (la deuda no se movió) o 'P237|placa|cuadra|…' (quedó en lo
--     que dice la cuenta) o 'P237|placa|mal|…'.
create or replace function pg_temp.prueba_237_transferencia(p_modo text) returns text
language plpgsql as $$
declare
  v_cand record;
  v_n int := 0;
  v_pago uuid;
  v_ap numeric;
  v_foto jsonb;
  v_hasta timestamptz;
  v_entrada numeric;
  v_r jsonb;
  v_monto numeric;
  v_pag numeric;
  v_debe numeric;
  v_antes numeric;
  v_ahora numeric;
  v_estado_cv text;
  v_quieta boolean;
  v_cuadra boolean;
  v_debia_moverse boolean;
  v_detalle text;
  v_msg text;
  v_primer_error text;
begin
  for v_cand in
    select cv.id as cv_id, cv.contrato_id, cv.created_at, cv.partitura, coalesce(m.placa, '?') as placa
      from public.convenios cv
      join public.contratos c on c.id = cv.contrato_id
      left join public.motos m on m.id = c.moto_id
     where cv.estado = 'activo' and cv.partitura is not null
       and c.estado = 'Activo' and coalesce(c.motor_v2, false)
       -- Sin otro acuerdo vencido en el mismo contrato: así la plata y el recálculo son de este.
       and not exists (select 1 from public.convenios x
                        where x.contrato_id = cv.contrato_id and x.estado = 'incumplido')
       and exists (select 1 from jsonb_array_elements(cv.partitura) r
                     join public.deudas d on d.id = case when r->>'tipo' = 'deuda' then (r->>'ref')::uuid end
                    where d.estado in ('en_convenio', 'pagada'))
     order by cv.created_at
  loop
    v_n := v_n + 1;
    exit when v_n > 40;
    begin
      select jsonb_object_agg(d.id::text, d.monto_pendiente) into v_foto
        from public.deudas d
       where d.id in (select case when r->>'tipo' = 'deuda' then (r->>'ref')::uuid end
                        from jsonb_array_elements(v_cand.partitura) r);

      -- Igual que la app: la transferencia entra pendiente y sin reparto, y después se confirma.
      insert into public.pagos (contrato_id, valor, metodo, estado, tipo_registro, fecha, aplicado,
                                aplicado_tarifa, aplicado_base_inicial, aplicado_deuda,
                                aplicado_convenio, aplicado_ahorro, aplicado_saldo_favor)
      values (v_cand.contrato_id, 3000000, 'Transferencia', 'Pendiente', 'transferencia', current_date,
              '{"deuda": 0, "semana": 0, "ahorro": 0, "convenio": 0, "saldo": 0}'::jsonb,
              0, 0, 0, 0, 0, 0)
      returning id into v_pago;
      update public.pagos set estado = 'Confirmado' where id = v_pago;

      -- Con lo nuevo, lo diferido corre al confirmar la transacción; acá se adelanta a este punto
      -- (el motor ya terminó), que es lo mismo que pasaría al final.
      if p_modo = 'nuevo' then
        set constraints public.trg_convenio_amortiza_fin_iu, public.trg_convenio_amortiza_fin_ud immediate;
      end if;

      select coalesce(aplicado_convenio, 0) into v_ap from public.pagos where id = v_pago;
      if v_ap <= 0 then raise exception 'P237_SIGUIENTE'; end if;

      select estado into v_estado_cv from public.convenios where id = v_cand.cv_id;
      select min(created_at) into v_hasta
        from public.convenios where contrato_id = v_cand.contrato_id and created_at > v_cand.created_at;
      select coalesce(sum(aplicado_convenio), 0) into v_entrada
        from public.pagos
       where contrato_id = v_cand.contrato_id and estado = 'Confirmado' and created_at >= v_cand.created_at
         and (v_hasta is null or created_at < v_hasta);

      v_quieta := true; v_cuadra := true; v_debia_moverse := false; v_detalle := '';
      for v_r in select * from jsonb_array_elements(v_cand.partitura) loop
        v_monto := coalesce((v_r->>'monto')::numeric, 0);
        v_pag := least(greatest(v_entrada, 0), v_monto);
        v_entrada := v_entrada - v_pag;
        if v_r->>'tipo' = 'deuda' and (v_r->>'ref') is not null then
          select monto_pendiente into v_ahora
            from public.deudas where id = (v_r->>'ref')::uuid and estado in ('en_convenio', 'pagada');
          if found then
            v_antes := (v_foto->>(v_r->>'ref'))::numeric;
            v_debe := v_monto - v_pag;
            if v_estado_cv = 'cumplido' then v_debe := least(v_antes, v_debe); end if;
            if v_ahora <> v_antes then v_quieta := false; end if;
            if v_ahora <> v_debe then v_cuadra := false; end if;
            if v_antes <> v_debe then
              v_debia_moverse := true;
              v_detalle := v_detalle || format(' %s: estaba en $%s, la cuenta dice $%s, quedó en $%s;',
                                               v_r->>'etiqueta', v_antes, v_debe, v_ahora);
            end if;
          end if;
        end if;
      end loop;

      if not v_debia_moverse then raise exception 'P237_SIGUIENTE'; end if;
      raise exception 'P237|%|%|al acuerdo $%;%', v_cand.placa,
        case when v_cuadra then 'cuadra' when v_quieta then 'quieta' else 'mal' end, v_ap, v_detalle;
    exception when others then
      v_msg := sqlerrm;
    end;
    if v_msg like 'P237|%' then return v_msg; end if;
    if v_msg <> 'P237_SIGUIENTE' and v_primer_error is null then
      v_primer_error := v_cand.placa || ': ' || v_msg;
    end if;
  end loop;
  return 'SIN_CANDIDATO|' || coalesce(v_primer_error, 'ningún cliente sirvió');
end $$;

-- (b) Se firma un acuerdo de $1.000 a un cliente que tiene una deuda colgada de un acuerdo viejo
--     cumplido, sin semanas y sin marcar ninguna deuda. Con lo de hoy rebota (el cinturón suma la
--     colgada); con lo nuevo firma y la colgada se queda donde estaba.
create or replace function pg_temp.prueba_237_firma() returns text
language plpgsql as $$
declare
  v_cand record;
  v_cv uuid;
  v_part jsonb;
  v_msg text;
begin
  select c.id as contrato_id, coalesce(m.placa, '?') as placa, d.id as deuda_id, d.convenio_id, d.monto_pendiente
    into v_cand
    from public.deudas d
    join public.convenios viejo on viejo.id = d.convenio_id and viejo.estado = 'cumplido'
    join public.contratos c on c.id = d.contrato_id
    left join public.motos m on m.id = c.moto_id
   where d.estado = 'en_convenio' and d.monto_pendiente > 0
     and not exists (select 1 from public.convenios x
                      where x.contrato_id = c.id and x.estado in ('activo', 'incumplido'))
     -- La base no deja más de 3 acuerdos por contrato (mig 006).
     and (select coalesce(max(x.numero_convenio), 0) from public.convenios x where x.contrato_id = c.id) < 3
   order by (c.estado = 'Activo') desc, d.created_at
   limit 1;
  if v_cand.contrato_id is null then return 'SIN_CANDIDATO'; end if;

  begin
    insert into public.convenios (contrato_id, numero_convenio, deuda_total, cuota_por_periodo, numero_cuotas,
                                  cuotas_pagadas, fecha_limite, estado, concepto, deudas_incluidas,
                                  cubre_periodo_hasta)
    values (v_cand.contrato_id,
            (select coalesce(max(numero_convenio), 0) + 1 from public.convenios where contrato_id = v_cand.contrato_id),
            1000, 1000, 1, 0, current_date + 7, 'activo', 'PRUEBA mig 237 — se borra sola', '{}'::uuid[], null)
    returning id into v_cv;
    select partitura into v_part from public.convenios where id = v_cv;
    if exists (select 1 from public.deudas
                where id = v_cand.deuda_id
                  and (estado <> 'en_convenio' or convenio_id is distinct from v_cand.convenio_id
                       or monto_pendiente <> v_cand.monto_pendiente)) then
      raise exception 'P237|%|firmó, pero se llevó la deuda colgada', v_cand.placa;
    end if;
    if exists (select 1 from jsonb_array_elements(coalesce(v_part, '[]'::jsonb)) r where r->>'tipo' = 'deuda') then
      raise exception 'P237|%|firmó, pero la lista trae deudas de otro acuerdo', v_cand.placa;
    end if;
    raise exception 'P237|%|firma (deuda colgada de $% fuera)', v_cand.placa, v_cand.monto_pendiente;
  exception when others then
    v_msg := sqlerrm;
  end;
  if v_msg like 'P237|%' then return v_msg; end if;
  if v_msg like 'Este acuerdo envuelve%' then
    return 'P237|' || v_cand.placa || '|rebota (' || v_msg || ')';
  end if;
  return 'ERROR|' || v_cand.placa || '|' || v_msg;
end $$;

-- (c) Recalcular dos acuerdos cumplidos:
--     c1 · uno de un contrato liquidado (plata del acuerdo corta, deudas 'pagada' por la
--          liquidación): no puede resucitar ninguna deuda.
--     c2 · uno pagado completo con su deuda colgada: la deuda tiene que quedar pagada en $0.
create or replace function pg_temp.prueba_237_cumplidos() returns text
language plpgsql as $$
declare
  v_liq record;
  v_colg record;
  v_antes jsonb;
  v_ahora jsonb;
  v_msg text;
  v_r1 text := 'sin caso';
  v_r2 text := 'sin caso';
begin
  select cv.id, cv.partitura, coalesce(m.placa, '?') as placa into v_liq
    from public.convenios cv
    join public.contratos c on c.id = cv.contrato_id
    left join public.motos m on m.id = c.moto_id
   where cv.estado = 'cumplido' and cv.partitura is not null
     and c.estado in ('Cancelado', 'Finalizado')
     and exists (select 1 from jsonb_array_elements(cv.partitura) r
                   join public.deudas d on d.id = case when r->>'tipo' = 'deuda' then (r->>'ref')::uuid end
                  where d.estado = 'pagada' and d.monto_pendiente = 0)
     and not exists (select 1 from jsonb_array_elements(cv.partitura) r
                       join public.deudas d on d.id = case when r->>'tipo' = 'deuda' then (r->>'ref')::uuid end
                      where d.estado = 'en_convenio')
     and (select coalesce(sum(p.aplicado_convenio), 0) from public.pagos p
           where p.contrato_id = cv.contrato_id and p.estado = 'Confirmado' and p.created_at >= cv.created_at
             and p.created_at < coalesce((select min(x.created_at) from public.convenios x
                                           where x.contrato_id = cv.contrato_id and x.created_at > cv.created_at),
                                         'infinity'::timestamptz))
         < (select coalesce(sum(coalesce((r->>'monto')::numeric, 0)), 0) from jsonb_array_elements(cv.partitura) r)
   order by cv.created_at
   limit 1;
  if v_liq.id is not null then
    begin
      select jsonb_object_agg(d.id::text, d.estado || ' ' || d.monto_pendiente) into v_antes
        from public.deudas d
       where d.id in (select case when r->>'tipo' = 'deuda' then (r->>'ref')::uuid end
                        from jsonb_array_elements(v_liq.partitura) r);
      perform public.amortizar_convenio(v_liq.id);
      select jsonb_object_agg(d.id::text, d.estado || ' ' || d.monto_pendiente) into v_ahora
        from public.deudas d
       where d.id in (select case when r->>'tipo' = 'deuda' then (r->>'ref')::uuid end
                        from jsonb_array_elements(v_liq.partitura) r);
      raise exception 'P237C|%', case when v_antes = v_ahora then 'igual' else 'CAMBIÓ' end;
    exception when others then
      v_msg := sqlerrm;
    end;
    v_r1 := case when v_msg like 'P237C|%' then substr(v_msg, 7) else 'ERROR ' || v_msg end
            || ' (' || v_liq.placa || ')';
  end if;

  select cv.id, cv.partitura, coalesce(m.placa, '?') as placa into v_colg
    from public.convenios cv
    join public.contratos c on c.id = cv.contrato_id
    left join public.motos m on m.id = c.moto_id
   where cv.estado = 'cumplido' and cv.partitura is not null
     and exists (select 1 from jsonb_array_elements(cv.partitura) r
                   join public.deudas d on d.id = case when r->>'tipo' = 'deuda' then (r->>'ref')::uuid end
                  where d.estado = 'en_convenio' and d.monto_pendiente > 0)
     and (select coalesce(sum(p.aplicado_convenio), 0) from public.pagos p
           where p.contrato_id = cv.contrato_id and p.estado = 'Confirmado' and p.created_at >= cv.created_at
             and p.created_at < coalesce((select min(x.created_at) from public.convenios x
                                           where x.contrato_id = cv.contrato_id and x.created_at > cv.created_at),
                                         'infinity'::timestamptz))
         >= (select coalesce(sum(coalesce((r->>'monto')::numeric, 0)), 0) from jsonb_array_elements(cv.partitura) r)
   order by cv.created_at
   limit 1;
  if v_colg.id is not null then
    v_msg := null;
    begin
      perform public.amortizar_convenio(v_colg.id);
      raise exception 'P237C|%',
        case when exists (select 1 from jsonb_array_elements(v_colg.partitura) r
                            join public.deudas d on d.id = case when r->>'tipo' = 'deuda' then (r->>'ref')::uuid end
                           where d.estado = 'en_convenio' and d.monto_pendiente > 0)
             then 'igual' else 'baja a $0' end;
    exception when others then
      v_msg := sqlerrm;
    end;
    v_r2 := case when v_msg like 'P237C|%' then substr(v_msg, 7) else 'ERROR ' || v_msg end
            || ' (' || v_colg.placa || ')';
  end if;

  return 'c1 liquidado: ' || v_r1 || ' · c2 colgado: ' || v_r2;
end $$;

-- ── 1) LA PRUEBA CON LO DE HOY: tiene que mostrar el defecto ───────────────────────────────
do $prueba_hoy$
declare
  v_a text; v_b text; v_c text;
begin
  insert into resultado_237 values (-1, 'huella antes de probar', pg_temp.huella_237());
  v_a := pg_temp.prueba_237_transferencia('hoy');
  v_b := pg_temp.prueba_237_firma();
  v_c := pg_temp.prueba_237_cumplidos();
  insert into resultado_237 values (1, 'Con lo de hoy · transferencia confirmada', v_a),
                                   (2, 'Con lo de hoy · firmar con deuda colgada', v_b),
                                   (3, 'Con lo de hoy · recalcular cumplidos', v_c);
  if v_a not like 'P237|%|quieta|%' then
    raise exception '237 ABORTADA: con lo de hoy la transferencia no mostró el defecto (%). NO se tocó nada.', v_a;
  end if;
  if v_b <> 'SIN_CANDIDATO' and v_b not like 'P237|%|rebota%' then
    raise exception '237 ABORTADA: con lo de hoy la firma con deuda colgada no rebotó (%). NO se tocó nada.', v_b;
  end if;
  if v_c like '%CAMBIÓ%' or v_c like '%ERROR%' or v_c like '%baja%' then
    raise exception '237 ABORTADA: con lo de hoy el recálculo de cumplidos no dio lo esperado (%). NO se tocó nada.', v_c;
  end if;
end
$prueba_hoy$;

-- ═══════════════════════════════════════════════════════════════════════════════════════════
-- 2) EL ARREGLO
-- ═══════════════════════════════════════════════════════════════════════════════════════════

-- ── 2a) El recálculo: también el vencido; en el cumplido solo baja; solo la plata de ESE acuerdo.
--        Cuerpo VIVO de la mig 117 + lo marcado con ★ 237.
create or replace function public.amortizar_convenio(p_convenio_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_cv public.convenios;
  v_hasta timestamptz;
  v_entrada numeric;
  v_r jsonb;
  v_monto numeric;
  v_pag numeric;
  v_actual numeric;
  v_estado text;
  v_queda numeric;
begin
  select * into v_cv from public.convenios where id = p_convenio_id;
  -- ★ 237: también el vencido (sigue recibiendo plata, mig 157) y el cumplido (solo para bajar).
  if v_cv.id is null or v_cv.partitura is null
     or v_cv.estado not in ('activo', 'incumplido', 'cumplido') then return; end if;

  -- ★ 237: solo la plata de ESTE acuerdo: la que entró desde que se firmó y antes del siguiente.
  select min(created_at) into v_hasta
    from public.convenios
   where contrato_id = v_cv.contrato_id and created_at > v_cv.created_at;

  select coalesce(sum(aplicado_convenio), 0) into v_entrada
    from public.pagos
   where contrato_id = v_cv.contrato_id and estado = 'Confirmado' and created_at >= v_cv.created_at
     and (v_hasta is null or created_at < v_hasta);

  for v_r in select * from jsonb_array_elements(v_cv.partitura) loop
    v_monto := coalesce((v_r->>'monto')::numeric, 0);
    v_pag := least(greatest(v_entrada, 0), v_monto);
    v_entrada := v_entrada - v_pag;
    if v_r->>'tipo' = 'deuda' and (v_r->>'ref') is not null then
      select monto_pendiente, estado into v_actual, v_estado
        from public.deudas
       where id = (v_r->>'ref')::uuid
         and estado in ('en_convenio', 'pagada');
      if found then
        v_queda := v_monto - v_pag;
        -- ★ 237: en el cumplido solo se BAJA. Un contrato liquidado cierra su acuerdo como cumplido
        -- con las deudas en 'pagada' aunque la plata del acuerdo no haya alcanzado: subirlas las
        -- resucitaría.
        if v_cv.estado = 'cumplido' then v_queda := least(v_actual, v_queda); end if;
        if v_queda is distinct from v_actual
           or v_estado <> (case when v_queda <= 0 then 'pagada' else 'en_convenio' end) then
          update public.deudas
             set monto_pendiente = v_queda,
                 estado = case when v_queda <= 0 then 'pagada' else 'en_convenio' end
           where id = (v_r->>'ref')::uuid;
        end if;
      end if;
    end if;
  end loop;
end; $$;

-- ── 2b) Qué acuerdo se recalcula cuando se mueve un pago. Cuerpo VIVO de la mig 117 + ★ 237.
create or replace function public.convenio_amortiza_deudas()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_cv_id uuid;
begin
  -- ★ 237: corre AL FINAL de la transacción (disparador diferido): el motor ya repartió el pago y
  -- ya dejó el acuerdo en su estado final. Se elige el acuerdo igual que el motor: el activo, y si
  -- no hay, el vencido más viejo. Si no hay ninguno de los dos, el último cumplido (el que este
  -- mismo pago pudo haber terminado de pagar).
  select id into v_cv_id from public.convenios
   where contrato_id = coalesce(new.contrato_id, old.contrato_id) and estado in ('activo', 'incumplido')
   order by case when estado = 'activo' then 0 else 1 end, created_at
   limit 1;
  if v_cv_id is null then
    select id into v_cv_id from public.convenios
     where contrato_id = coalesce(new.contrato_id, old.contrato_id) and estado = 'cumplido'
     order by created_at desc
     limit 1;
  end if;
  if v_cv_id is not null then
    perform public.amortizar_convenio(v_cv_id);
  end if;
  return coalesce(new, old);
end; $$;

-- ── 2c) Los disparadores: en vez de mirar el pago al llegar, al FINAL de la transacción ────────
drop trigger if exists trg_convenio_amortiza_iu on public.pagos;
drop trigger if exists trg_convenio_amortiza_del on public.pagos;

-- Entra o se mueve un pago que tiene (o al final tiene) plata para el acuerdo.
create constraint trigger trg_convenio_amortiza_fin_iu
  after insert or update on public.pagos
  deferrable initially deferred
  for each row
  when (coalesce(new.aplicado_convenio, 0) <> 0)
  execute function public.convenio_amortiza_deudas();

-- Sale o se borra un pago que tenía plata para el acuerdo (rechazo, borrado, re-reparto).
create constraint trigger trg_convenio_amortiza_fin_ud
  after update or delete on public.pagos
  deferrable initially deferred
  for each row
  when (coalesce(old.aplicado_convenio, 0) <> 0)
  execute function public.convenio_amortiza_deudas();

-- ── 2d) Al firmar: la lista y el cinturón cuentan solo las deudas de ESTE acuerdo ─────────────
--        Parche sobre la función VIVA: se cambia UNA línea y se verifica que quedó.
do $firma$
declare
  v_def   text;
  v_ancla constant text := 'where contrato_id = new.contrato_id and estado = ''en_convenio'' and monto_pendiente > 0';
  v_nuevo constant text := 'where contrato_id = new.contrato_id and estado = ''en_convenio'' and monto_pendiente > 0'
                           || ' and convenio_id = new.id  -- ★ 237: solo las de ESTE acuerdo, no las colgadas de otro';
  v_n     int;
begin
  v_def := pg_get_functiondef('public.convenio_marca_contemplado()'::regprocedure);
  v_n := (length(v_def) - length(replace(v_def, v_ancla, ''))) / length(v_ancla);
  if v_n <> 1 then
    raise exception '237 ABORTADA: la línea a cambiar en convenio_marca_contemplado aparece % veces y se esperaba 1. NO se tocó nada.', v_n;
  end if;
  execute replace(v_def, v_ancla, v_nuevo);
  if position('and convenio_id = new.id  -- ★ 237' in pg_get_functiondef('public.convenio_marca_contemplado()'::regprocedure)) = 0 then
    raise exception '237 ABORTADA: el parche de convenio_marca_contemplado no quedó. NO se tocó nada.';
  end if;
end
$firma$;

-- ── 3) LA PRUEBA CON LO NUEVO: tiene que dar la cuenta ─────────────────────────────────────
do $prueba_nuevo$
declare
  v_a text; v_b text; v_c text; v_hoy text;
begin
  v_a := pg_temp.prueba_237_transferencia('nuevo');
  v_b := pg_temp.prueba_237_firma();
  v_c := pg_temp.prueba_237_cumplidos();
  insert into resultado_237 values (4, 'Con lo nuevo · transferencia confirmada', v_a),
                                   (5, 'Con lo nuevo · firmar con deuda colgada', v_b),
                                   (6, 'Con lo nuevo · recalcular cumplidos', v_c);
  if v_a not like 'P237|%|cuadra|%' then
    raise exception '237 ABORTADA: con lo nuevo la transferencia no dio la cuenta (%). NO se guardó nada.', v_a;
  end if;
  select resultado into v_hoy from resultado_237 where orden = 1;
  if split_part(v_a, '|', 2) <> split_part(v_hoy, '|', 2) then
    raise notice 'Ojo: la prueba de hoy y la de lo nuevo usaron clientes distintos (% y %).',
      split_part(v_hoy, '|', 2), split_part(v_a, '|', 2);
  end if;
  if v_b <> 'SIN_CANDIDATO' and v_b not like 'P237|%|firma (%' then
    raise exception '237 ABORTADA: con lo nuevo la firma con deuda colgada no quedó bien (%). NO se guardó nada.', v_b;
  end if;
  if v_c like '%CAMBIÓ%' or v_c like '%ERROR%' or (v_c not like '%c2 colgado: sin caso%' and v_c not like '%c2 colgado: baja a $0%') then
    raise exception '237 ABORTADA: con lo nuevo el recálculo de cumplidos no dio lo esperado (%). NO se guardó nada.', v_c;
  end if;
  if pg_temp.huella_237() is distinct from (select resultado from resultado_237 where orden = -1) then
    raise exception '237 ABORTADA: los datos no quedaron iguales después de probar (¿alguien registró un pago mientras corría?). NO se guardó nada: volver a correrla.';
  end if;
end
$prueba_nuevo$;

drop function pg_temp.prueba_237_transferencia(text);
drop function pg_temp.prueba_237_firma();
drop function pg_temp.prueba_237_cumplidos();
drop function pg_temp.huella_237();

select public.registrar_migracion(237, '237_deudas_de_adentro_se_descuentan.sql',
  'Las deudas de adentro del acuerdo se descuentan al final de cada pago (también en el vencido; en el cumplido solo bajan) y al firmar solo cuentan las de ese acuerdo');

commit;

-- ─── VERIFICACIÓN — debe salir: disparadores_nuevos = 2 · viejos = 0 · firma_parchada = true ·
--     anotada = true · plata_movida = 0 (la migración no mueve plata; si sale otro número, es que
--     alguien registró un pago mientras corría: se mira con comparar_fotos('antes-237','despues-237'))
--     · y la prueba (filas 1 a 6) con «quieta» y «rebota» con lo de hoy, y «cuadra», «firma» y
--     «baja a $0» con lo nuevo. ───
select public.tomar_foto_plata('despues-237') as contratos_fotografiados;

select 0 as orden, 'Comprobación' as paso,
       'disparadores_nuevos = ' || (select count(*) from pg_trigger
                                     where tgrelid = 'public.pagos'::regclass
                                       and tgname in ('trg_convenio_amortiza_fin_iu', 'trg_convenio_amortiza_fin_ud'))
       || ' · viejos = ' || (select count(*) from pg_trigger
                              where tgrelid = 'public.pagos'::regclass
                                and tgname in ('trg_convenio_amortiza_iu', 'trg_convenio_amortiza_del'))
       || ' · firma_parchada = ' || (position('and convenio_id = new.id  -- ★ 237'
                                             in pg_get_functiondef('public.convenio_marca_contemplado()'::regprocedure)) > 0)
       || ' · anotada = ' || exists (select 1 from public.migraciones_aplicadas where numero = 237)
       || ' · plata_movida = ' || (select count(*) from public.comparar_fotos('antes-237', 'despues-237'))
       as resultado
union all
select orden, paso, resultado from resultado_237 where orden >= 1
order by 1;

-- ═══════════════════════════════════════════════════════════════════════════════════════════
-- 243 — REABRIR UNA LIQUIDACIÓN CERRADA SIN FIRMA (D-113, 14-dic-2026)
--        Dueño: «el que ya firmó ya firmó, solo se devuelven las que se cierran sin firma».
--
-- EL PROBLEMA (medido el 14-dic):
--   · cerrar_liquidacion() (la viva = mig 115) da por pagadas las deudas, cumple los acuerdos, pone
--     el ahorro en cero, crea la deuda del faltante, cambia el contrato, el cliente y la lista negra.
--     NO anota cómo estaba todo antes. Por eso no había ningún botón para volver atrás: no sabría
--     qué devolver.
--   · 76 de 139 liquidaciones cerradas se cerraron SIN firma (19 en los últimos 30 días): la mig 222
--     no deja entregar la moto a otro mientras la liquidación siga abierta. Si el cliente llega
--     después y no está de acuerdo con la cuenta, no había salida. Se reabrieron a mano tres:
--     LIQ-0048 (17-sep), LIQ-0032 (mig 188) y LIQ-0178 (14-dic, SQL aparte).
--
-- QUÉ HACE (no reescribe cerrar_liquidacion()):
--   1. Columna liquidaciones.antes_del_cierre: la foto de lo que el cierre va a cambiar.
--   2. Disparador BEFORE UPDATE en liquidaciones, al pasar a 'cerrada': toma esa foto. La función de
--      cierre actualiza liquidaciones ANTES que todo lo demás, así que el disparador ve el contrato,
--      las deudas, los acuerdos y el cliente todavía intactos.
--   3. reabrir_liquidacion(id, motivo): solo ADMIN_PRINCIPAL, solo cerradas SIN firma, con motivo.
--      Devuelve la liquidación a 'calculada' (el paso donde se corrige la cuenta) y deja contrato,
--      ahorro, deudas, acuerdos, cliente y lista negra como dice la foto. Borra la deuda del faltante
--      (el borrado deja su rastro solo, mig 189). Si la moto ya es de otro cliente, al contrato le pone
--      el fin del cobro el día de esa entrega (regla de la mig 129).
--      NO toca la moto: si sigue libre, la mig 222 no deja entregarla mientras la liquidación esté
--      abierta; si ya es de otro, es de otro. NO toca pagos ni la orden de taller.
--      No reabre (y dice por qué) si: está firmada · se cerró antes de esta migración (sin foto) · el
--      saldo ya pasó a un contrato nuevo · el cliente tiene otro contrato vivo · entraron pagos al
--      contrato después del cierre · algo de lo que tocó el cierre cambió después · le abonaron a la
--      deuda del faltante · el contrato volvería a 'Activo' con la moto en manos de otro.
--   4. Los rodados vuelven solos: trg_rodado_liquidacion (mig 198) ya maneja cerrada → otra.
--
-- LA PRUEBA VA ADENTRO (y se deshace sola): toma una liquidación abierta de verdad, la cierra con
-- cerrar_liquidacion(), la reabre con reabrir_liquidacion() y exige que contrato, deudas, acuerdos y
-- cliente queden exactamente como estaban. Después lo deshace todo. Si no cuadra, la migración entera
-- se deshace. Probada en seco el 14-dic (todo deshecho al final): PRUEBA-OK con la LIQ-0103 — 2 deudas,
-- 1 acuerdo y saldo −$655.000 (deuda del faltante y lista negra incluidas).
-- La primera corrida de verdad (14-dic, 5:50 p. m.) se cayó al anotarse en registrar_migracion() y no
-- dejó nada: faltaba devolver request.jwt.claims a '{}' después de la prueba (lo mismo que hace la 242).
--
-- CÓMO DESHACERLA:
--   drop function if exists public.reabrir_liquidacion(uuid, text);
--   drop trigger if exists trg_liquidacion_foto_antes_del_cierre on public.liquidaciones;
--   drop function if exists public.liquidacion_foto_antes_del_cierre();
--   drop function if exists public.liquidacion_lo_que_toca_el_cierre(uuid, uuid, uuid);
--   alter table public.liquidaciones drop column if exists antes_del_cierre;
--   delete from public.migraciones_aplicadas where numero = 243;
-- ═══════════════════════════════════════════════════════════════════════════════════════════

begin;

-- 1. LA COLUMNA ────────────────────────────────────────────────────────────────────────────────
alter table public.liquidaciones add column if not exists antes_del_cierre jsonb;
comment on column public.liquidaciones.antes_del_cierre is
  'Foto de lo que cerrar_liquidacion() cambió (contrato, deudas, acuerdos, cliente), tomada justo antes del cierre (mig 243). La usa reabrir_liquidacion(). Vacía = cerrada antes del 14-dic-2026.';

-- 2. LO QUE TOCA EL CIERRE, en una sola función: la usan la foto y la prueba ──────────────────────
-- Mismo alcance que cerrar_liquidacion(): deudas 'pendiente'/'en_convenio' y acuerdos 'activo'/'incumplido'.
create or replace function public.liquidacion_lo_que_toca_el_cierre(p_contrato uuid, p_cliente uuid, p_moto uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'contrato', (select jsonb_build_object(
                   'estado', c.estado, 'motivo_suspension', c.motivo_suspension,
                   'fecha_fin_cobro', c.fecha_fin_cobro, 'motivo_fin_cobro', c.motivo_fin_cobro,
                   'ahorro_acumulado', c.ahorro_acumulado, 'ahorro_apertura', c.ahorro_apertura)
                   from public.contratos c where c.id = p_contrato),
    'deudas', coalesce((select jsonb_agg(jsonb_build_object(
                   'id', d.id, 'estado', d.estado, 'monto_pendiente', d.monto_pendiente) order by d.id)
                   from public.deudas d
                  where d.contrato_id = p_contrato and d.estado in ('pendiente', 'en_convenio')), '[]'::jsonb),
    'convenios', coalesce((select jsonb_agg(jsonb_build_object(
                   'id', v.id, 'estado', v.estado, 'cuotas_pagadas', v.cuotas_pagadas) order by v.id)
                   from public.convenios v
                  where v.contrato_id = p_contrato and v.estado in ('activo', 'incumplido')), '[]'::jsonb),
    'cliente', (select jsonb_build_object(
                   'estado', cl.estado, 'ingreso_inicial', cl.ingreso_inicial,
                   'lista_negra', coalesce(cl.lista_negra, false), 'motivo_lista_negra', cl.motivo_lista_negra)
                   from public.clientes cl where cl.id = p_cliente),
    'moto', (select jsonb_build_object('id', m.id, 'placa', m.placa, 'estado', m.estado)
               from public.motos m where m.id = p_moto)
  );
$$;
revoke all on function public.liquidacion_lo_que_toca_el_cierre(uuid, uuid, uuid) from public, anon, authenticated;

-- 3. LA FOTO, justo antes del cierre ──────────────────────────────────────────────────────────
create or replace function public.liquidacion_foto_antes_del_cierre()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.antes_del_cierre := public.liquidacion_lo_que_toca_el_cierre(new.contrato_id, new.cliente_id, new.moto_id)
                          || jsonb_build_object('tomada_en', now());
  return new;
end $$;

drop trigger if exists trg_liquidacion_foto_antes_del_cierre on public.liquidaciones;
create trigger trg_liquidacion_foto_antes_del_cierre
  before update of estado on public.liquidaciones
  for each row
  when (new.estado = 'cerrada' and old.estado is distinct from 'cerrada')
  execute function public.liquidacion_foto_antes_del_cierre();

-- 4. REABRIR ───────────────────────────────────────────────────────────────────────────────────
create or replace function public.reabrir_liquidacion(p_liquidacion_id uuid, p_motivo text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_quien      uuid := auth.uid();
  v_motivo     text := btrim(coalesce(p_motivo, ''));
  v_liq        public.liquidaciones;
  v_f          jsonb;
  v_c          public.contratos;
  v_cl         public.clientes;
  v_faltante   public.deudas;
  v_otro       record;
  v_cierre     text;
  v_cerrada_en timestamptz;
  v_fin        date;
  v_motivo_fin text;
  v_estado_c   text;
  v_deudas     int := 0;
  v_suma_deuda numeric := 0;
  v_convenios  int := 0;
  v_borrada    numeric := 0;
  v_moto_otro  text;
  n            int;
begin
  if public.mi_rol() is distinct from 'ADMIN_PRINCIPAL' then
    raise exception 'Solo el administrador principal puede reabrir una liquidación cerrada.';
  end if;
  if v_motivo = '' then
    raise exception 'Escribe por qué se reabre: queda en el historial del contrato.';
  end if;

  -- El guardián de estados del cliente deja pasar con la misma señal que usa el cierre (mig 111).
  perform set_config('app.cierre_liquidacion', '1', true);

  select * into v_liq from public.liquidaciones where id = p_liquidacion_id for update;
  if v_liq.id is null then raise exception 'Liquidación no encontrada.'; end if;
  if v_liq.estado <> 'cerrada' then
    raise exception 'La % no está cerrada (está en «%»).', v_liq.numero, v_liq.estado;
  end if;
  if v_liq.documento_firmado_url is not null or v_liq.firma_cliente_url is not null then
    raise exception 'La % ya la firmó el cliente: el que firmó, firmó. No se reabre.', v_liq.numero;
  end if;
  v_f := v_liq.antes_del_cierre;
  if v_f is null then
    raise exception 'La % se cerró antes del 14-dic-2026, cuando el sistema no guardaba cómo estaba todo antes del cierre. Hay que reabrirla a mano.', v_liq.numero;
  end if;
  v_cerrada_en := (v_f->>'tomada_en')::timestamptz;
  if v_liq.contrato_destino_id is not null then
    raise exception 'El saldo de la % ya pasó al contrato nuevo del cliente. No se reabre.', v_liq.numero;
  end if;

  select count(*) into n from public.contratos
   where cliente_id = v_liq.cliente_id and id <> v_liq.contrato_id
     and estado in ('Activo', 'En proceso', 'Suspendido');
  if n > 0 then
    raise exception 'El cliente ya tiene otro contrato. No se reabre: el cliente y su base ya están en otra cuenta.';
  end if;

  -- Lo que el cierre dejó tiene que seguir como lo dejó. Si no, alguien lo tocó después: a mano.
  select * into v_c from public.contratos where id = v_liq.contrato_id for update;
  v_cierre := case when v_liq.motivo = 'incumplimiento' then 'Cancelado' else 'Finalizado' end;
  if v_c.estado <> v_cierre or coalesce(v_c.ahorro_acumulado, 0) <> 0 or coalesce(v_c.ahorro_apertura, 0) <> 0 then
    raise exception 'El contrato cambió después del cierre (está «%», ahorro %). Hay que revisarlo a mano.',
      v_c.estado, coalesce(v_c.ahorro_acumulado, 0) + coalesce(v_c.ahorro_apertura, 0);
  end if;

  select count(*) into n from public.pagos
   where contrato_id = v_liq.contrato_id and created_at > v_cerrada_en and estado <> 'Rechazado';
  if n > 0 then
    raise exception 'Entraron % pago(s) a este contrato después del cierre. Hay que revisarlo a mano.', n;
  end if;

  select count(*) into n
    from jsonb_array_elements(v_f->'deudas') e
    left join public.deudas d on d.id = (e->>'id')::uuid
   where d.id is null or d.estado <> 'pagada' or d.monto_pendiente <> 0;
  if n > 0 then
    raise exception '% deuda(s) que el cierre dio por pagadas cambiaron después. Hay que revisarlo a mano.', n;
  end if;

  select count(*) into n
    from jsonb_array_elements(v_f->'convenios') e
    left join public.convenios v on v.id = (e->>'id')::uuid
   where v.id is null or v.estado <> 'cumplido';
  if n > 0 then
    raise exception '% acuerdo(s) que el cierre dio por cumplidos cambiaron después. Hay que revisarlo a mano.', n;
  end if;

  select * into v_cl from public.clientes where id = v_liq.cliente_id for update;
  if v_cl.estado not in ('Retirado', 'Egresado', 'Aprobado') then
    raise exception 'El cliente cambió después del cierre (está «%»). Hay que revisarlo a mano.', v_cl.estado;
  end if;

  if coalesce(v_liq.saldo_final, 0) < 0 then
    select * into v_faltante from public.deudas
     where contrato_id = v_liq.contrato_id
       and descripcion = 'Saldo pendiente de la liquidación ' || v_liq.numero
     order by created_at desc limit 1;
    if v_faltante.id is not null
       and (v_faltante.estado <> 'pendiente' or v_faltante.monto_pendiente <> v_faltante.monto) then
      raise exception 'Ya le abonaron a la deuda de $% que dejó el cierre. Hay que revisarlo a mano.', v_faltante.monto;
    end if;
  end if;

  -- ¿La moto ya es de otro cliente?
  select c2.fecha_entrega, m.placa into v_otro
    from public.contratos c2 join public.motos m on m.id = c2.moto_id
   where c2.moto_id = v_c.moto_id and c2.id <> v_c.id and c2.estado in ('Activo', 'En proceso')
   order by c2.created_at desc limit 1;
  v_moto_otro := v_otro.placa;
  v_estado_c := v_f->'contrato'->>'estado';
  -- Volver a 'Activo' despierta la regla de la mig 129, que frena a los otros contratos de esa moto.
  if v_estado_c = 'Activo' and exists (
       select 1 from public.contratos c3
        where c3.moto_id = v_c.moto_id and c3.id <> v_c.id and c3.estado in ('Activo', 'En proceso', 'Suspendido')) then
    raise exception 'El contrato volvería a «Activo» pero la moto % tiene otro contrato. Hay que revisarlo a mano.',
      coalesce(v_moto_otro, (v_f->'moto'->>'placa'));
  end if;

  -- ── DESHACER ────────────────────────────────────────────────────────────────────────────────
  -- 1. La liquidación vuelve al paso del cálculo. Sus cifras se quedan: las corrige la oficina.
  update public.liquidaciones
     set estado = 'calculada', cerrada_por = null, base_trasladada = 0, saldo_para_nueva = 0
   where id = v_liq.id;

  -- 2. El contrato y su ahorro. Si la moto ya es de otro, el cobro para el día de esa entrega.
  v_fin := nullif(v_f->'contrato'->>'fecha_fin_cobro', '')::date;
  v_motivo_fin := v_f->'contrato'->>'motivo_fin_cobro';
  if v_fin is null and v_moto_otro is not null and v_otro.fecha_entrega is not null then
    v_fin := v_otro.fecha_entrega;
    v_motivo_fin := 'La moto ' || v_moto_otro || ' se le entregó a otro cliente el ' || to_char(v_fin, 'DD/MM/YYYY');
  end if;
  update public.contratos
     set estado            = v_estado_c,
         motivo_suspension = v_f->'contrato'->>'motivo_suspension',
         fecha_fin_cobro   = v_fin,
         motivo_fin_cobro  = v_motivo_fin,
         ahorro_acumulado  = (v_f->'contrato'->>'ahorro_acumulado')::numeric,
         ahorro_apertura   = (v_f->'contrato'->>'ahorro_apertura')::numeric
   where id = v_c.id;

  -- 3. Las deudas que el cierre dio por pagadas, como estaban.
  update public.deudas d
     set estado = e->>'estado', monto_pendiente = (e->>'monto_pendiente')::numeric
    from jsonb_array_elements(v_f->'deudas') e
   where d.id = (e->>'id')::uuid;
  get diagnostics v_deudas = row_count;
  select coalesce(sum((e->>'monto_pendiente')::numeric), 0) into v_suma_deuda from jsonb_array_elements(v_f->'deudas') e;

  -- 4. Los acuerdos que el cierre dio por cumplidos, como estaban.
  update public.convenios v
     set estado = e->>'estado', cuotas_pagadas = (e->>'cuotas_pagadas')::numeric
    from jsonb_array_elements(v_f->'convenios') e
   where v.id = (e->>'id')::uuid;
  get diagnostics v_convenios = row_count;

  -- 5. La deuda del faltante (el disparador de la mig 189 deja el renglón en el historial).
  if v_faltante.id is not null then
    v_borrada := v_faltante.monto;
    delete from public.deudas where id = v_faltante.id;
  end if;

  -- 6. El cliente: estado, base y lista negra, como estaban.
  update public.clientes
     set estado             = v_f->'cliente'->>'estado',
         ingreso_inicial    = (v_f->'cliente'->>'ingreso_inicial')::numeric,
         lista_negra        = coalesce((v_f->'cliente'->>'lista_negra')::boolean, false),
         motivo_lista_negra = v_f->'cliente'->>'motivo_lista_negra'
   where id = v_cl.id;

  -- ── EL RASTRO ──────────────────────────────────────────────────────────────────────────────
  insert into public.contratos_auditoria (contrato_id, campo, valor_anterior, valor_nuevo, editado_por) values
    (v_c.id, 'liquidación ' || v_liq.numero,
     'cerrada SIN FIRMA el ' || to_char(v_cerrada_en at time zone 'America/Bogota', 'DD/MM/YYYY')
       || ' · saldo final $' || replace(to_char(v_liq.saldo_final, 'FM999,999,999,990'), ',', '.'),
     'REABIERTA al paso del cálculo (D-113) — ' || v_motivo, v_quien),
    (v_c.id, 'Estado', v_c.estado, v_estado_c || ' — ' || v_liq.numero || ' reabierta', v_quien),
    (v_c.id, 'Ahorro', '$0 (lo puso en cero el cierre)',
     '$' || replace(to_char(coalesce((v_f->'contrato'->>'ahorro_acumulado')::numeric, 0)
                            + coalesce((v_f->'contrato'->>'ahorro_apertura')::numeric, 0), 'FM999,999,999,990'), ',', '.')
       || ', como estaba antes del cierre', v_quien),
    (v_c.id, 'Deudas y acuerdos',
     v_deudas || ' deuda(s) dadas por pagadas y ' || v_convenios || ' acuerdo(s) dados por cumplidos por el cierre'
       || case when v_borrada > 0 then ' · deuda del faltante $' || replace(to_char(v_borrada, 'FM999,999,999,990'), ',', '.') else '' end,
     'como estaban antes del cierre ($' || replace(to_char(v_suma_deuda, 'FM999,999,999,990'), ',', '.') || ' por cobrar)'
       || case when v_borrada > 0 then ' · la deuda del faltante se borró' else '' end, v_quien),
    (v_c.id, 'Cliente', v_cl.estado || case when coalesce(v_cl.lista_negra, false) then ' · en lista negra' else '' end,
     (v_f->'cliente'->>'estado')
       || case when coalesce((v_f->'cliente'->>'lista_negra')::boolean, false) then ' · en lista negra' else ' · sin lista negra' end, v_quien);
  if v_fin is not null and (v_c.fecha_fin_cobro is distinct from v_fin) then
    insert into public.contratos_auditoria (contrato_id, campo, valor_anterior, valor_nuevo, editado_por)
    values (v_c.id, 'Contador de semanas', coalesce(v_c.fecha_fin_cobro::text, 'sin fecha de fin'),
            'para el ' || to_char(v_fin, 'DD/MM/YYYY') || ': ' || coalesce(v_motivo_fin, ''), v_quien);
  end if;

  insert into public.gestiones_cobro (contrato_id, tipo, resultado, registrado_por, fecha)
  values (v_c.id, 'otro',
          v_liq.numero || ' REABIERTA (se había cerrado sin firma). ' || v_motivo
          || ' — Volvió al paso del cálculo con su ahorro y sus deudas como estaban antes del cierre. '
          || 'Corregir, generar el documento, firmar y cerrar.',
          v_quien, (now() at time zone 'America/Bogota')::date);

  return jsonb_build_object(
    'ok', true,
    'numero', v_liq.numero,
    'deudas', v_deudas,
    'convenios', v_convenios,
    'faltante_borrado', v_borrada,
    'moto_de_otro', v_moto_otro
  );
end $$;

revoke all on function public.reabrir_liquidacion(uuid, text) from public, anon;
grant execute on function public.reabrir_liquidacion(uuid, text) to authenticated;

-- 5. LA PRUEBA DE IDA Y VUELTA (se deshace sola) ──────────────────────────────────────────────
-- Cierra de verdad una liquidación abierta, la reabre y exige que todo quede como estaba. El bloque
-- interno termina SIEMPRE en error: eso deshace el cierre y la reapertura de la prueba.
do $prueba$
declare
  v_ap    constant uuid := 'a68f065b-3a59-4c67-bd2e-45c6abc30fdb';   -- FREDY MORA, ADMIN_PRINCIPAL
  v_l     public.liquidaciones;
  v_antes jsonb;
  v_desp  jsonb;
  v_res   text;
begin
  select l.* into v_l
    from public.liquidaciones l
    join public.contratos c on c.id = l.contrato_id
   where l.estado in ('calculada', 'documento_generado', 'firmada')
     and l.documento_firmado_url is null and l.firma_cliente_url is null
     and coalesce(l.motivo, '') <> 'cumplimiento'
     and c.estado in ('Activo', 'Suspendido')
     and not exists (select 1 from public.contratos c2
                      where c2.cliente_id = l.cliente_id and c2.id <> c.id
                        and c2.estado in ('Activo', 'En proceso', 'Suspendido'))
     and not exists (select 1 from public.contratos c3
                      where c3.moto_id = c.moto_id and c3.id <> c.id and c3.estado in ('Activo', 'En proceso', 'Suspendido'))
   order by (select count(*) from public.deudas d where d.contrato_id = c.id and d.estado in ('pendiente', 'en_convenio')) desc,
            l.created_at
   limit 1;

  if v_l.id is null then
    perform set_config('mig243.prueba', 'sin liquidación abierta para probar', true);
    return;
  end if;

  begin
    perform set_config('request.jwt.claim.sub', v_ap::text, true);
    perform set_config('request.jwt.claims', json_build_object('sub', v_ap, 'role', 'authenticated')::text, true);

    v_antes := public.liquidacion_lo_que_toca_el_cierre(v_l.contrato_id, v_l.cliente_id, v_l.moto_id) - 'moto';
    perform public.cerrar_liquidacion(v_l.id, v_ap, false, 0, 0);
    if (select antes_del_cierre from public.liquidaciones where id = v_l.id) is null then
      raise exception 'FALLO: el cierre no tomó la foto';
    end if;
    if (select antes_del_cierre - 'tomada_en' - 'moto' from public.liquidaciones where id = v_l.id) <> v_antes then
      raise exception 'FALLO: la foto del cierre no es igual a lo que había antes';
    end if;
    perform public.reabrir_liquidacion(v_l.id, 'PRUEBA 243');
    v_desp := public.liquidacion_lo_que_toca_el_cierre(v_l.contrato_id, v_l.cliente_id, v_l.moto_id) - 'moto';
    if v_desp <> v_antes then
      raise exception 'FALLO: después de reabrir no quedó igual. Antes: % · Después: %', v_antes, v_desp;
    end if;
    if (select estado from public.liquidaciones where id = v_l.id) <> 'calculada' then
      raise exception 'FALLO: la liquidación no quedó en calculada';
    end if;
    raise exception 'PRUEBA-OK % (% deuda(s), % acuerdo(s), saldo %)', v_l.numero,
      jsonb_array_length(v_antes->'deudas'), jsonb_array_length(v_antes->'convenios'), v_l.saldo_final;
  exception when others then
    v_res := sqlerrm;
  end;
  -- Al deshacerse el bloque de arriba, request.jwt.claims queda en '' (no en vacío de verdad) y
  -- registrar_migracion() lo lee como JSON: sin esta línea la 243 se cae al anotarse (14-dic, 5:50 p. m.).
  perform set_config('request.jwt.claims', '{}', true);

  if v_res not like 'PRUEBA-OK%' then
    raise exception '243 ABORTADA: la prueba de ida y vuelta falló con %: %. NO se tocó nada.', v_l.numero, left(v_res, 300);
  end if;
  perform set_config('mig243.prueba', v_res, true);
end
$prueba$;

select public.registrar_migracion(243, '243_reabrir_liquidacion_sin_firma.sql',
  'Reabrir una liquidación cerrada SIN firma (D-113): foto antes del cierre + reabrir_liquidacion() solo ADMIN_PRINCIPAL; '
  || coalesce(current_setting('mig243.prueba', true), 'sin prueba') || '.');

commit;

-- ═══ VERIFICACIÓN (solo lectura) ═══
-- Debe salir UNA fila: la anotación de la 243 (con «PRUEBA-OK»), la columna, el disparador y la función en true.
select (select a.que_hizo from public.migraciones_aplicadas a where a.numero = 243)                       as anotada_243,
       exists (select 1 from information_schema.columns
                where table_schema = 'public' and table_name = 'liquidaciones' and column_name = 'antes_del_cierre') as columna,
       exists (select 1 from pg_trigger where tgname = 'trg_liquidacion_foto_antes_del_cierre')                as disparador,
       exists (select 1 from pg_proc where proname = 'reabrir_liquidacion')                                   as funcion;

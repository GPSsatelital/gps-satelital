-- ===== 232: «Rodar todo» también para el cliente que no tiene acuerdo (2-dic-2026) =====
-- Caso real: RAMON (RLI25H). Al pulsar «Rodar todo» la app frenaba con «El acuerdo cambió mientras se
-- rodaba», aunque el cliente no tenía acuerdo.
--
-- POR QUÉ: `calcular_rodado_por_deuda` devuelve `"acuerdo": null` cuando no hay acuerdo. Ese es un null
-- DE JSON, y a un null de JSON la pregunta `is not null` le contesta «sí». La función entraba entonces al
-- camino de «cerrar el acuerdo» con un acuerdo que no existe.
-- EL ARREGLO: una sola línea. `(v->'acuerdo') is not null` → `jsonb_typeof(v->'acuerdo') = 'object'`.
-- Regla para lo que venga: a un valor sacado de un JSON se le pregunta `jsonb_typeof`, nunca `is not null`.
--
-- NO TOCA: la cuenta del rodado (`calcular_rodado_por_deuda`), los permisos de la función, ni ningún dato.
--
-- ⚠️ ARCHIVO RESCATADO el 9-dic-2026. La 232 se corrió el 2-dic a las 5:52 p. m. (está en
-- `migraciones_aplicadas`), pero su archivo se escribió en una copia aparte que ya no existe y nunca llegó
-- a GitHub. Se armó de nuevo a partir de la función VIVA de la base: es la de la 201 sin sus renglones de
-- comentario y con la línea cambiada. Comprobado contra la base ese día: las 124 líneas, el largo (9.000
-- letras) y la huella sha256 del cuerpo son idénticos; también los parámetros, `security definer` y
-- `search_path`. Correrla otra vez no cambia nada.

create or replace function public.aplicar_rodado_por_deuda(
  p_contrato uuid, p_video_url text, p_documento_url text, p_firma_cliente_url text,
  p_firma_acompanante_url text default null, p_semanas_esperadas int default null, p_todo boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v jsonb; v_r public.rodados_por_deuda; d jsonb; n int; v_yo uuid := auth.uid(); v_aud text;
  v_todo boolean := coalesce(p_todo, false); v_conv uuid; v_queda numeric; v_deuda_nueva uuid;
begin
  if not public.puede_accion('rodar_por_deuda') then raise exception 'No tiene permiso para rodar por deuda.'; end if;
  if v_yo is null then raise exception 'Hay que entrar a la app para rodar.'; end if;
  if coalesce(btrim(p_video_url), '') = '' then raise exception 'Falta el video del cliente: sin video no se puede rodar.'; end if;
  if coalesce(btrim(p_documento_url), '') = '' or coalesce(btrim(p_firma_cliente_url), '') = '' then
    raise exception 'Falta el documento firmado por el cliente.';
  end if;

  perform 1 from public.contratos where id = p_contrato for update;
  v := case when v_todo then public._calcular_rodado_todo(p_contrato) else public._calcular_rodado_por_deuda(p_contrato) end;
  if not (v->>'puede')::boolean then
    raise exception 'No se puede rodar: %', array_to_string(array(select jsonb_array_elements_text(v->'razones')), ' ');
  end if;
  if p_semanas_esperadas is not null and (v->>'semanas_rodadas')::int <> p_semanas_esperadas then
    raise exception 'La cuenta cambió mientras se hacía el documento (eran % semanas, ahora %). Vuelva a abrir el rodado.',
      p_semanas_esperadas, v->>'semanas_rodadas';
  end if;

  update public.contratos
     set cajas_exoneradas = (v->>'exoneradas_despues')::int,
         total_cajas      = (v->>'total_cajas_despues')::int,
         fecha_fin_contrato = coalesce((v->>'fecha_fin_aprox')::date, fecha_fin_contrato)
   where id = p_contrato;

  for d in select * from jsonb_array_elements(v->'deudas_rodadas') loop
    update public.deudas
       set monto_pendiente = monto_pendiente - (d->>'monto')::numeric,
           estado = case when (d->>'completa')::boolean then 'rodada' else estado end
     where id = (d->>'deuda_id')::uuid and estado = 'pendiente' and monto_pendiente >= (d->>'monto')::numeric;
    get diagnostics n = row_count;
    if n <> 1 then raise exception 'La deuda % cambió mientras se rodaba. No se guardó nada.', d->>'deuda_id'; end if;
  end loop;

  if not v_todo then
    if (v->'acuerdo') is not null and coalesce((v->'acuerdo'->>'periodos_corridos')::int, 0) > 0 then
      update public.convenios
         set periodos_exonerados = coalesce(periodos_exonerados, 0) + (v->'acuerdo'->>'periodos_corridos')::int,
             fecha_limite = (v->'acuerdo'->>'fecha_limite_despues')::date
       where id = (v->'acuerdo'->>'convenio_id')::uuid and estado = 'activo';
      get diagnostics n = row_count;
      if n <> 1 then raise exception 'El acuerdo cambió mientras se rodaba. No se guardó nada.'; end if;
    end if;
  elsif jsonb_typeof(v->'acuerdo') = 'object' then  -- mig 232: sin acuerdo la cuenta trae un null de JSON
    v_conv := (v->'acuerdo'->>'convenio_id')::uuid;
    update public.deudas
       set monto_pendiente = 0, estado = 'rodada'
     where contrato_id = p_contrato and estado = 'en_convenio'
       and id::text in (select e->>'deuda_id' from jsonb_array_elements(v->'acuerdo'->'deudas') as t(e));
    update public.convenios set estado = 'rodado' where id = v_conv and estado = 'activo';
    get diagnostics n = row_count;
    if n <> 1 then raise exception 'El acuerdo cambió mientras se rodaba. No se guardó nada.'; end if;
    if exists (select 1 from public.deudas where contrato_id = p_contrato and estado <> 'rodada'
                 and id::text in (select e->>'deuda_id' from jsonb_array_elements(v->'acuerdo'->'deudas') as t(e))) then
      raise exception 'Una deuda del acuerdo no quedó rodada. No se guardó nada: avisar a sistemas.';
    end if;
    v_queda := coalesce((v->'acuerdo'->>'queda')::numeric, 0);
    if v_queda > 0 then
      insert into public.deudas (contrato_id, concepto, descripcion, monto, monto_pendiente, estado, registrado_por)
      values (p_contrato, 'tarifa_atrasada',
              format('Lo que quedó del acuerdo #%s al rodarlo todo (no alcanzó a una semana)', v->'acuerdo'->>'numero'),
              v_queda, v_queda, 'pendiente', v_yo)
      returning id into v_deuda_nueva;
    end if;
  end if;

  insert into public.rodados_por_deuda (
    contrato_id, cliente_id, creado_por, valor_semana, debia_total, debia_cuotas, debia_acuerdo, debia_deudas,
    cajas_corridas, deudas_rodadas, monto_deudas_rodadas, semanas_rodadas, semanas_extra, semanas_a_cobrar,
    monto_rodado, monto_a_cobrar, sobrante, queda_debiendo, total_cajas_antes, total_cajas_despues,
    exoneradas_antes, exoneradas_despues, convenio_id, acuerdo_periodos_corridos, acuerdo_monto_corrido,
    acuerdo_fecha_limite_antes, acuerdo_fecha_limite_despues, fecha_fin_antes, fecha_fin_aprox,
    documento_url, firma_cliente_url, firma_acompanante_url, video_url, calculo, todo, deuda_restante_id)
  values (
    p_contrato, (v->>'cliente_id')::uuid, v_yo, (v->>'valor_semana')::numeric,
    coalesce((v->>'debe_todo')::numeric, (v->'antes'->>'total')::numeric), (v->'antes'->>'cuotas')::numeric,
    case when v_todo then coalesce((v->'acuerdo'->>'falta_antes')::numeric, 0) else (v->'antes'->>'acuerdo')::numeric end,
    (v->'antes'->>'deudas')::numeric,
    (v->>'cajas_corridas')::int, v->'deudas_rodadas', (v->>'monto_deudas_rodadas')::numeric,
    (v->>'semanas_rodadas')::int, (v->>'semanas_extra')::int, (v->>'semanas_a_cobrar')::int,
    (v->>'monto_rodado')::numeric, (v->>'monto_a_cobrar')::numeric, (v->>'sobrante')::numeric, (v->'despues'->>'total')::numeric,
    (v->>'total_cajas_antes')::int, (v->>'total_cajas_despues')::int, (v->>'exoneradas_antes')::int, (v->>'exoneradas_despues')::int,
    (v->'acuerdo'->>'convenio_id')::uuid, coalesce((v->'acuerdo'->>'periodos_corridos')::int, 0), coalesce((v->'acuerdo'->>'monto_corrido')::numeric, 0),
    (v->'acuerdo'->>'fecha_limite_antes')::date, (v->'acuerdo'->>'fecha_limite_despues')::date,
    (v->>'fecha_fin_antes')::date, (v->>'fecha_fin_aprox')::date,
    p_documento_url, p_firma_cliente_url, nullif(btrim(coalesce(p_firma_acompanante_url, '')), ''), p_video_url, v,
    v_todo, v_deuda_nueva)
  returning * into v_r;

  v_aud := format('%s%s: debía %s; se rodaron %s semanas (%s); al final paga %s semanas (%s); queda debiendo hoy %s; fin aprox %s. Documento: %s · Video: %s',
    v_r.numero, case when v_todo then ' (rodar todo)' else '' end, zala.pesos(v_r.debia_total), v_r.semanas_rodadas, zala.pesos(v_r.monto_rodado), v_r.semanas_a_cobrar,
    zala.pesos(v_r.monto_a_cobrar), zala.pesos(v_r.queda_debiendo), to_char(v_r.fecha_fin_aprox, 'DD/MM/YYYY'),
    v_r.documento_url, v_r.video_url);
  insert into public.contratos_auditoria (contrato_id, campo, valor_anterior, valor_nuevo, editado_por) values
    (p_contrato, 'Rodado por deuda ' || v_r.numero,
     format('exoneradas %s · total de semanas %s', v_r.exoneradas_antes, v_r.total_cajas_antes),
     format('exoneradas %s · total de semanas %s — %s', v_r.exoneradas_despues, v_r.total_cajas_despues, v_aud), v_yo);
  for d in select * from jsonb_array_elements(v_r.deudas_rodadas) loop
    insert into public.contratos_auditoria (contrato_id, campo, valor_anterior, valor_nuevo, editado_por) values
      (p_contrato, 'Deuda rodada (' || v_r.numero || ')',
       format('%s — %s · se rodaron %s', d->>'concepto', coalesce(d->>'descripcion', ''), zala.pesos((d->>'monto')::numeric)),
       case when (d->>'completa')::boolean then 'rodada completa: pasa a las semanas del final' else 'rodada en parte: el resto sigue pendiente' end, v_yo);
  end loop;
  if v_todo and v_r.convenio_id is not null then
    insert into public.contratos_auditoria (contrato_id, campo, valor_anterior, valor_nuevo, editado_por)
    select p_contrato, format('Convenio #%s rodado entero (%s)', cv.numero_convenio, v_r.numero),
           format('estado=activo · le faltaban %s de %s', zala.pesos(v_r.debia_acuerdo), zala.pesos(cv.deuda_total)),
           format('estado=rodado · pasó a las semanas del final%s', case when v_deuda_nueva is not null
             then format('; lo que no alcanzó a semana (%s) queda como deuda', zala.pesos((v->'acuerdo'->>'queda')::numeric)) else '' end), v_yo
      from public.convenios cv where cv.id = v_r.convenio_id;
  elsif v_r.acuerdo_periodos_corridos > 0 then
    insert into public.contratos_auditoria (contrato_id, campo, valor_anterior, valor_nuevo, editado_por)
    select p_contrato, format('Convenio #%s: cuotas corridas al final', cv.numero_convenio),
           format('fecha_limite=%s', v_r.acuerdo_fecha_limite_antes),
           format('se corrieron %s cuotas (%s atrasados) · fecha_limite=%s — rodado por deuda %s',
                  v_r.acuerdo_periodos_corridos, zala.pesos(v_r.acuerdo_monto_corrido), v_r.acuerdo_fecha_limite_despues, v_r.numero), v_yo
      from public.convenios cv where cv.id = v_r.convenio_id;
  end if;

  return to_jsonb(v_r);
end $$;

select public.registrar_migracion(232, '232_rodar_todo_sin_acuerdo.sql',
  '«Rodar todo» funciona también con clientes sin acuerdo (antes frenaba con «El acuerdo cambió mientras se rodaba»)');

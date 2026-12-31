-- ═══════════════════════════════════════════════════════════════════════════════════════════
-- 248 — LA RECOLECCIÓN SE GUARDA TODA O NO SE GUARDA NADA (31-dic-2026, D-124)
--        (caso DQL71I del 31-dic; arreglo aprobado por el dueño el 31-dic: «Solo la recolección»)
--
-- EL CASO: el 31-dic a las 09:48 CARLOS ARIZA recolectó la DQL71I. La ventana guardaba en pasos
-- sueltos (recepción → gestión → suspender el contrato → multa → lavada) y algo se cortó después de
-- la gestión: quedaron la recepción y la gestión, pero el contrato siguió Activo, la moto Asignada y
-- sin multa ni lavada. Al volver a tocar el botón, el candado de la 204 («esa moto ya se recibió
-- hace 10 minutos») frenó todo, porque el reintento empezaba otra vez desde la recepción.
-- Medido el 31-dic: de 234 recolecciones y liquidaciones desde el 1-oct, es la única que quedó así.
--
-- LO QUE HACE: una sola función, `registrar_recoleccion`, hace los mismos pasos que hacía la
-- ventana, en el mismo orden y con los mismos valores, pero en UNA transacción: si un paso falla, la
-- base deshace todo y no queda nada a medias. El número de la recepción lo pone la ventana al
-- abrirse: si se corta la señal después de guardar y el funcionario vuelve a tocar el botón, la
-- función reconoce ese número y contesta «ya estaba», sin repetir nada.
--
-- QUIÉN PUEDE (lo mismo que hoy): quien tiene el permiso «recolectar_moto» y además es ADMIN,
-- ADMIN_PRINCIPAL o SECRETARIA, o SUBADMIN con la moto a su cargo (las reglas de la 035).
-- QUÉ EXIGE (lo mismo que las dos entradas de la app, Cartera › Hoy y Motos): contrato Activo, con
-- esa moto. Medido el 31-dic: de 334 contratos Activos, ninguno está sin moto.
--
-- LO QUE NO CAMBIA: ninguna tabla, ninguna regla, ningún dato guardado. La multa sigue en $30.000 y
-- la lavada en $15.000 (las de src/utils/inmovilizacion.ts: si se cambian allá, se cambian acá). Los
-- candados de la 204 siguen igual. El acta sigue aparte y después, como hoy. Las otras ventanas que
-- reciben motos (Motos, entregar/devolver, prestar, liquidar) no se tocan: quedan en el tablero.
--
-- ORDEN: correr ESTO antes de subir la app (la app nueva llama a esta función). Mientras tanto la app
-- de hoy sigue igual: no la usa.
--
-- CÓMO DESHACERLA (después de volver a la app de antes):
--   drop function if exists public.registrar_recoleccion(uuid, uuid, uuid, text, text, integer, text, text, jsonb, text, boolean, boolean);
--   delete from public.migraciones_aplicadas where numero = 248;
-- ═══════════════════════════════════════════════════════════════════════════════════════════

begin;

-- ── 1) La función ─────────────────────────────────────────────────────────────────────────
create or replace function public.registrar_recoleccion(
  p_recepcion_id uuid,
  p_contrato_id uuid,
  p_moto_id uuid,
  p_condicion text,
  p_danos text,
  p_kilometros integer,
  p_destino text,
  p_nombre_entrega text,
  p_fotos jsonb,
  p_observaciones text,
  p_lavado boolean,
  p_llave boolean
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_yo uuid := auth.uid();
  v_rol text := public.mi_rol();
  v_ya record;
  v_c record;
begin
  if v_yo is null then
    raise exception 'La sesión no es válida: vuelve a entrar a la app.';
  end if;
  if p_recepcion_id is null or p_contrato_id is null or p_moto_id is null then
    raise exception 'Faltan datos de la recolección (contrato, moto o número de la recepción). Cierra la ventana y ábrela otra vez.';
  end if;

  -- Las mismas personas que hoy pueden hacerlo (permiso de la 048 + reglas de la 035).
  if not public.puede_accion('recolectar_moto')
     or coalesce(v_rol, '') not in ('ADMIN', 'ADMIN_PRINCIPAL', 'SECRETARIA', 'SUBADMIN') then
    raise exception 'No tienes permiso para recolectar motos.';
  end if;
  if v_rol = 'SUBADMIN' and (
       not exists (select 1 from public.mis_contratos_subadmin() as t(id) where t.id = p_contrato_id)
    or not exists (select 1 from public.mis_moto_ids_subadmin() as t(id) where t.id = p_moto_id)) then
    raise exception 'Esa moto no está a tu cargo: no la puedes recolectar.';
  end if;

  -- El mismo candado que la 204: dos guardados de la misma moto van uno detrás del otro.
  perform pg_advisory_xact_lock(hashtext('recepcion:' || p_moto_id::text));

  -- El reintento: la señal se cortó DESPUÉS de guardar. Ya quedó todo; no se repite nada.
  select r.moto_id, r.contrato_id, r.motivo into v_ya
    from public.recepciones_vehiculo r where r.id = p_recepcion_id;
  if found then
    if v_ya.moto_id is distinct from p_moto_id or v_ya.contrato_id is distinct from p_contrato_id
       or v_ya.motivo is distinct from 'retencion_mora' then
      raise exception 'Ese número de recepción ya se usó para otra cosa. Cierra la ventana y ábrela otra vez.';
    end if;
    return jsonb_build_object('recepcion_id', p_recepcion_id, 'ya_estaba', true);
  end if;

  select c.estado, c.moto_id, c.cliente_id into v_c
    from public.contratos c where c.id = p_contrato_id for update;
  if not found then
    raise exception 'No se encontró el contrato.';
  end if;
  if v_c.estado is distinct from 'Activo' then
    raise exception 'Este contrato ya no está Activo (está %): no se recolecta otra vez. Revisa en Inmovilizaciones si la moto ya quedó retenida.', v_c.estado;
  end if;
  if v_c.moto_id is distinct from p_moto_id then
    raise exception 'Esa moto no es la de este contrato. Cierra la ventana y ábrela otra vez.';
  end if;
  if p_destino is null or p_destino not in ('bodega', 'oficina', 'taller') then
    raise exception 'Falta decir dónde queda guardada la moto (bodega, oficina o taller).';
  end if;
  if p_llave is null then
    raise exception 'Indica cómo llegó la llave: ¿la entregó el cliente o hubo que ir con la copia?';
  end if;

  -- 1. La recepción, con su evidencia (lo que hacía registrarRecepcion en useUbicaciones.ts).
  insert into public.recepciones_vehiculo (
    id, moto_id, contrato_id, cliente_id, motivo, condicion_general, descripcion_danos, kilometros,
    ubicacion_destino, quien_recibe, nombre_entrega, fotos, observaciones, lavado, llave_entregada)
  values (
    p_recepcion_id, p_moto_id, p_contrato_id, v_c.cliente_id, 'retencion_mora', p_condicion,
    nullif(p_danos, ''), p_kilometros, p_destino, v_yo, p_nombre_entrega,
    coalesce(p_fotos, '[]'::jsonb), nullif(p_observaciones, ''), coalesce(p_lavado, false), p_llave);

  update public.motos set ubicacion_fisica = p_destino where id = p_moto_id;

  insert into public.historial_ubicaciones (moto_id, ubicacion_anterior, ubicacion_nueva, motivo, registrado_por)
  values (p_moto_id, null, p_destino, 'Retención por mora', v_yo);

  -- 2. La gestión: es el ancla del reloj de la retención (los 7 días para liquidar).
  insert into public.gestiones_cobro (contrato_id, tipo, resultado, registrado_por, fecha)
  values (p_contrato_id, 'recoleccion', 'Moto recolectada por mora — recepción registrada', v_yo,
          (now() at time zone 'America/Bogota')::date);

  -- 3. Contrato Suspendido por mora y moto Recuperada (lo que hacía suspenderContrato).
  update public.contratos set estado = 'Suspendido', motivo_suspension = 'mora' where id = p_contrato_id;
  update public.motos set estado = 'Recuperada' where id = p_moto_id;
  -- 3b. Si entra directo a taller, el estado físico manda sobre «Recuperada».
  if p_destino = 'taller' then
    update public.motos set estado = 'Mantenimiento' where id = p_moto_id;
  end if;

  -- 4. La multa de recolección: se cobra cada vez (MULTA_RECOLECCION = 30000).
  insert into public.deudas (contrato_id, concepto, descripcion, monto, monto_pendiente, estado, registrado_por)
  values (p_contrato_id, 'multa_recoleccion', 'Multa por recolección/inmovilización', 30000, 30000, 'pendiente', v_yo);

  -- 5. La lavada, si se marcó (VALOR_LAVADA = 15000).
  if coalesce(p_lavado, false) then
    insert into public.deudas (contrato_id, concepto, descripcion, monto, monto_pendiente, estado, registrado_por)
    values (p_contrato_id, 'lavada', 'Lavada del vehículo al recibirlo', 15000, 15000, 'pendiente', v_yo);
  end if;

  return jsonb_build_object('recepcion_id', p_recepcion_id, 'ya_estaba', false);
end; $$;

comment on function public.registrar_recoleccion(uuid, uuid, uuid, text, text, integer, text, text, jsonb, text, boolean, boolean) is
  'Recolección por mora en UNA transacción (mig 248, D-124): recepción, historial, gestión, contrato '
  'Suspendido, moto Recuperada o Mantenimiento, multa y lavada. Todo o nada. El mismo número de recepción '
  'otra vez contesta ya_estaba sin repetir nada. La llama ModalRecoleccion.tsx.';

revoke execute on function public.registrar_recoleccion(uuid, uuid, uuid, text, text, integer, text, text, jsonb, text, boolean, boolean) from public, anon;
grant execute on function public.registrar_recoleccion(uuid, uuid, uuid, text, text, integer, text, text, jsonb, text, boolean, boolean) to authenticated;

-- ── 2) La prueba, adentro: todo lo que guarda se deshace ──────────────────────────────────
-- Se prueba como lo hace la calle: un SUPERVISOR recogiendo una moto suya, Activa y Asignada.
do $prueba$
declare
  v_c record;             -- contrato Activo de un supervisor, con su moto Asignada
  v_ajeno record;         -- otro contrato Activo, con una moto que NO es de ese supervisor
  v_sin_permiso uuid;     -- alguien que no recolecta (auxiliar, mecánico, socio o visitador)
  v_rec uuid := gen_random_uuid();
  v_r1 jsonb;
  v_r2 jsonb;
  v_msg text;
  v_res text;
  v_antes text;
  v_despues text;
  v_rec0 int;             -- recepciones de esa moto, antes
  v_hist0 int;            -- historial «Retención por mora» de esa moto, antes
  v_gest0 int;            -- gestiones «recoleccion» de ese contrato, antes
begin
  select c.id as contrato_id, c.moto_id, m.subadmin_id, m.estado as estado_moto into v_c
    from public.contratos c
    join public.motos m on m.id = c.moto_id
    join public.profiles p on p.id = m.subadmin_id
   where c.estado = 'Activo'
     and m.estado = 'Asignada'
     and p.role = 'SUBADMIN'
     and coalesce(p.acciones ->> 'recolectar_moto', '') <> 'bloquear'
     and not exists (select 1 from public.recepciones_vehiculo r
                      where r.moto_id = c.moto_id and r.created_at > now() - interval '1 hour')
     and not exists (select 1 from public.deudas d
                      where d.contrato_id = c.id and d.created_at > now() - interval '1 hour')
   order by c.id
   limit 1;
  if v_c.contrato_id is null then
    raise exception 'PRUEBA 248: no encontré un contrato de supervisor para probar. No se guardó nada.';
  end if;

  select c.id as contrato_id, c.moto_id into v_ajeno
    from public.contratos c join public.motos m on m.id = c.moto_id
   where c.estado = 'Activo' and m.subadmin_id is distinct from v_c.subadmin_id
   order by c.id
   limit 1;

  select id into v_sin_permiso from public.profiles
   where role in ('AUXILIAR', 'MECANICO', 'SOCIO', 'VISITADOR')
   order by created_at
   limit 1;

  -- Lo que hay ANTES en ese contrato y esa moto: al final de la prueba tiene que quedar igual.
  v_antes := concat_ws('|',
    (select count(*) from public.recepciones_vehiculo where moto_id = v_c.moto_id),
    (select count(*) from public.historial_ubicaciones where moto_id = v_c.moto_id),
    (select count(*) from public.gestiones_cobro where contrato_id = v_c.contrato_id),
    (select count(*) from public.deudas where contrato_id = v_c.contrato_id),
    (select estado from public.contratos where id = v_c.contrato_id),
    (select estado || '/' || coalesce(ubicacion_fisica, '') from public.motos where id = v_c.moto_id));
  v_rec0 := (select count(*) from public.recepciones_vehiculo where moto_id = v_c.moto_id);
  v_hist0 := (select count(*) from public.historial_ubicaciones
               where moto_id = v_c.moto_id and motivo = 'Retención por mora');
  v_gest0 := (select count(*) from public.gestiones_cobro
               where contrato_id = v_c.contrato_id and tipo = 'recoleccion');

  -- a) El supervisor recoge SU moto: queda todo. El reintento con el mismo número no repite nada.
  --    Otra recolección del mismo contrato (con otro número) ya no entra: quedó Suspendido.
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', v_c.subadmin_id, 'role', 'authenticated')::text, true);
    v_r1 := public.registrar_recoleccion(v_rec, v_c.contrato_id, v_c.moto_id, 'buena', null, 1234, 'bodega',
                                         'PRUEBA 248', '["prueba.jpg"]'::jsonb, null, true, true);
    v_r2 := public.registrar_recoleccion(v_rec, v_c.contrato_id, v_c.moto_id, 'buena', null, 1234, 'bodega',
                                         'PRUEBA 248', '["prueba.jpg"]'::jsonb, null, true, true);
    begin
      perform public.registrar_recoleccion(gen_random_uuid(), v_c.contrato_id, v_c.moto_id, 'buena', null, 1234,
                                           'bodega', 'PRUEBA 248', '[]'::jsonb, null, false, true);
      v_msg := 'entró';
    exception when others then
      v_msg := sqlerrm;
    end;
    v_res := concat_ws('|',
      v_r1 ->> 'ya_estaba',
      v_r2 ->> 'ya_estaba',
      position('ya no está Activo' in v_msg) > 0,
      (select count(*) from public.recepciones_vehiculo where moto_id = v_c.moto_id) - v_rec0,
      (select quien_recibe = v_c.subadmin_id and motivo = 'retencion_mora' and lavado and llave_entregada
         from public.recepciones_vehiculo where id = v_rec),
      (select count(*) from public.historial_ubicaciones
        where moto_id = v_c.moto_id and motivo = 'Retención por mora') - v_hist0,
      (select count(*) from public.gestiones_cobro
        where contrato_id = v_c.contrato_id and tipo = 'recoleccion') - v_gest0,
      (select estado || '/' || coalesce(motivo_suspension, '') from public.contratos where id = v_c.contrato_id),
      (select estado || '/' || coalesce(ubicacion_fisica, '') from public.motos where id = v_c.moto_id),
      -- Ese contrato no tenía deudas en la última hora (así se eligió): las de la última hora son las de la prueba.
      (select string_agg(concepto::text || ':' || monto::bigint || ':' || monto_pendiente::bigint, ',' order by concepto::text)
         from public.deudas where contrato_id = v_c.contrato_id and created_at > now() - interval '1 hour'));
    raise exception using errcode = 'ZZ248', message = v_res;
  exception when sqlstate 'ZZ248' then
    v_res := sqlerrm;
  end;
  -- Ojo: concat_ws escribe un sí/no como 't'/'f'; lo que viene de ->> (texto del JSON) queda 'true'/'false'.
  if v_res is distinct from
     'false|true|t|1|t|1|1|Suspendido/mora|Recuperada/bodega|lavada:15000:15000,multa_recoleccion:30000:30000' then
    raise exception 'PRUEBA 248 (a) falló: %. No se guardó nada.', v_res;
  end if;

  -- b) Falla a mitad (como la DQL71I): la multa choca con una igual «de hace 1 minuto» (candado de
  --    la 204), DESPUÉS de la recepción, la gestión y la suspensión. No tiene que quedar NADA de eso.
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', v_c.subadmin_id, 'role', 'authenticated')::text, true);
    insert into public.deudas (contrato_id, concepto, descripcion, monto, monto_pendiente, estado, registrado_por, created_at)
    values (v_c.contrato_id, 'multa_recoleccion', 'PRUEBA 248', 30000, 30000, 'pendiente', v_c.subadmin_id,
            now() - interval '1 minute');
    begin
      perform public.registrar_recoleccion(v_rec, v_c.contrato_id, v_c.moto_id, 'buena', null, 1234, 'bodega',
                                           'PRUEBA 248', '[]'::jsonb, null, true, true);
      v_msg := 'entró';
    exception when others then
      v_msg := sqlerrm;
    end;
    v_res := concat_ws('|',
      v_msg like 'Esa deuda%',
      (select count(*) from public.recepciones_vehiculo where id = v_rec),
      (select count(*) from public.recepciones_vehiculo where moto_id = v_c.moto_id) = split_part(v_antes, '|', 1)::int,
      (select count(*) from public.historial_ubicaciones where moto_id = v_c.moto_id) = split_part(v_antes, '|', 2)::int,
      (select count(*) from public.gestiones_cobro where contrato_id = v_c.contrato_id) = split_part(v_antes, '|', 3)::int,
      (select count(*) from public.deudas where contrato_id = v_c.contrato_id) = split_part(v_antes, '|', 4)::int + 1,
      (select estado from public.contratos where id = v_c.contrato_id),
      (select estado || '/' || coalesce(ubicacion_fisica, '') from public.motos where id = v_c.moto_id)
        = split_part(v_antes, '|', 6));
    raise exception using errcode = 'ZZ248', message = v_res;
  exception when sqlstate 'ZZ248' then
    v_res := sqlerrm;
  end;
  if v_res is distinct from 't|0|t|t|t|t|Activo|t' then
    raise exception 'PRUEBA 248 (b) falló: %. No se guardó nada.', v_res;
  end if;

  -- c) Un supervisor con una moto que NO es suya: no entra.
  if v_ajeno.contrato_id is not null then
    begin
      perform set_config('request.jwt.claims', json_build_object('sub', v_c.subadmin_id, 'role', 'authenticated')::text, true);
      perform public.registrar_recoleccion(gen_random_uuid(), v_ajeno.contrato_id, v_ajeno.moto_id, 'buena', null, 1234,
                                           'bodega', 'PRUEBA 248', '[]'::jsonb, null, false, true);
      raise exception using errcode = 'ZZ248', message = 'entró';
    exception when others then
      v_msg := sqlerrm;
    end;
    if v_msg not like 'Esa moto no está a tu cargo%' then
      raise exception 'PRUEBA 248 (c) falló: un supervisor con una moto ajena dio «%». No se guardó nada.', v_msg;
    end if;
  else
    raise notice 'PRUEBA 248 (c): no hay otro contrato para probar la moto ajena; se salta.';
  end if;

  -- d) Alguien que no recolecta: no entra.
  if v_sin_permiso is not null then
    begin
      perform set_config('request.jwt.claims', json_build_object('sub', v_sin_permiso, 'role', 'authenticated')::text, true);
      perform public.registrar_recoleccion(gen_random_uuid(), v_c.contrato_id, v_c.moto_id, 'buena', null, 1234,
                                           'bodega', 'PRUEBA 248', '[]'::jsonb, null, false, true);
      raise exception using errcode = 'ZZ248', message = 'entró';
    exception when others then
      v_msg := sqlerrm;
    end;
    if v_msg not like 'No tienes permiso%' then
      raise exception 'PRUEBA 248 (d) falló: alguien sin el permiso dio «%». No se guardó nada.', v_msg;
    end if;
  else
    raise notice 'PRUEBA 248 (d): no hay auxiliar, mecánico, socio ni visitador para probar; se salta.';
  end if;

  perform set_config('request.jwt.claims', '{}', true);

  -- Y al final, ese contrato y esa moto quedaron exactamente como estaban.
  v_despues := concat_ws('|',
    (select count(*) from public.recepciones_vehiculo where moto_id = v_c.moto_id),
    (select count(*) from public.historial_ubicaciones where moto_id = v_c.moto_id),
    (select count(*) from public.gestiones_cobro where contrato_id = v_c.contrato_id),
    (select count(*) from public.deudas where contrato_id = v_c.contrato_id),
    (select estado from public.contratos where id = v_c.contrato_id),
    (select estado || '/' || coalesce(ubicacion_fisica, '') from public.motos where id = v_c.moto_id));
  if v_despues is distinct from v_antes then
    raise exception 'PRUEBA 248: quedó algo de la prueba (antes %, después %). No se guardó nada.', v_antes, v_despues;
  end if;

  raise notice 'OK 248: guarda todo, el reintento no repite, una falla a mitad no deja nada, y solo recolecta quien puede.';
end
$prueba$;

select public.registrar_migracion(248, '248_recoleccion_todo_o_nada.sql',
  'Recolección todo o nada (D-124, caso DQL71I): registrar_recoleccion hace recepción, gestión, suspensión, '
  'multa y lavada en una sola transacción; el reintento con el mismo número contesta «ya estaba». '
  'Probada adentro como supervisor (4 casos).');

commit;

-- ─── Verificación (solo lectura): una fila ──────────────────────────────────────────────────
select
  (select a.que_hizo is not null from public.migraciones_aplicadas a where a.numero = 248)       as anotada_248,     -- true
  (select prosecdef from pg_proc
    where oid = 'public.registrar_recoleccion(uuid, uuid, uuid, text, text, integer, text, text, jsonb, text, boolean, boolean)'::regprocedure)
                                                                                                  as llave_propia,    -- true
  has_function_privilege('authenticated',
    'public.registrar_recoleccion(uuid, uuid, uuid, text, text, integer, text, text, jsonb, text, boolean, boolean)', 'execute')
                                                                                                  as la_usa_la_app,   -- true
  has_function_privilege('anon',
    'public.registrar_recoleccion(uuid, uuid, uuid, text, text, integer, text, text, jsonb, text, boolean, boolean)', 'execute')
                                                                                                  as sin_sesion;      -- false

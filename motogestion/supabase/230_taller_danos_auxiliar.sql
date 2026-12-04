-- ═══════════════════════════════════════════════════════════════════════════════════════════
-- 230 — EL TALLER DE JOHAN, PARTE 1: DAÑOS ANOTADOS CON QUIÉN PAGA (D-100)
--        (aprobada por el dueño el 26 y 27-nov-2026; construida el 4-dic: «Sí, las dos» y
--         «Johan y los admin»)
--
-- LO QUE PIDIÓ EL DUEÑO (pregunta por pregunta, 26 y 27-nov):
--   · Johan (auxiliar administrativo) anota los daños de la moto en el taller. Cada daño dice QUIÉN
--     PAGA: el cliente (lo que él dañó) o la empresa (desgaste normal: aceite, frenos). Foto
--     opcional y una nota de «qué encontró».
--   · Taller normal: «Lista para salir» crea UNA deuda «Daño al vehículo» al cliente, DIRECTO (sin
--     esperar aprobación), registrada por Johan; la orden pasa a «Listo para salida».
--   · Por liquidación: «Lista para liquidar» pasa los daños del cliente a la liquidación (quien
--     liquida los ve puestos al calcular), solo si la liquidación sigue «en taller».
--   · Lo de la empresa se suma al costo de la orden. Después de «lista» no se cambia nada.
--   · 4-dic: anotan Johan y los administradores (ADMIN y ADMIN_PRINCIPAL).
--
-- LO QUE HABÍA (medido el 4-dic): 32 órdenes abiertas, TODAS en «Pendiente»; 26 de liquidación y
-- 6 normales (1 sin contrato, 0 con deuda). La oficina ya cobra un arreglo con «Cobrarle a …»
-- (deuda daño_vehiculo + taller.deuda_id): eso NO se toca. La liquidación ya precarga
-- detalle_danos y observaciones_taller guardados: tampoco se toca.
--
-- QUÉ HACE:
--   1. Tabla `taller_danos`: un renglón por daño (qué, cuánto, quién paga, foto, quién y cuándo).
--      Nadie la escribe directo: solo por las funciones de abajo. Un renglón mal puesto se QUITA
--      (queda quién y cuándo), no se borra. Lleva `auxiliar_fuera` (regla de la 226).
--   2. Cuatro columnas en `taller`: la nota de qué encontró y la marca de «lista» (cuál, quién,
--      cuándo).
--   3. Funciones (todas revisan el rol adentro; el auxiliar no lee ni escribe las tablas):
--        taller_hoja_danos(orden)           → lo que muestra la hoja (para todo el que ve taller)
--        taller_anotar_dano(...)            → auxiliar, ADMIN, ADMIN_PRINCIPAL
--        taller_quitar_dano(renglón)        → ídem
--        taller_nota_danos(orden, nota)     → ídem
--        taller_lista_para_salir(orden)     → ídem: la deuda, el costo y «Listo para salida»
--        taller_lista_para_liquidar(orden)  → ídem: los daños a la liquidación y el costo
--      Frenos: sin contrato no hay daños del cliente; con la liquidación ya calculada tampoco; si
--      la oficina ya cobró el arreglo (taller.deuda_id) tampoco; después de «lista» nada; la orden
--      se bloquea mientras se marca, así un doble clic da UNA deuda.
--   4. `aux_taller()` devuelve además el id de la orden (para abrir su hoja) y la marca de «lista».
--      Mismas filas que hoy.
--   5. Archivos: el auxiliar puede subir y abrir fotos en `taller/<orden>/danos/`. Lo demás de sus
--      candados (visitas/ y guardados/) queda igual.
--   6. La prueba hace el camino completo con órdenes REALES y lo deshace todo. Si algo no da, se
--      detiene y NO guarda nada.
--
-- LO QUE NO HACE: no toca ninguna orden, deuda, liquidación ni cifra existente; no cambia
-- «Cobrarle a …», «Finalizar», la liquidación, el reparto de pagos ni la nómina. ZALA ya conoce
-- el concepto daño_vehiculo: no hay estado nuevo de cartera.
--
-- ORDEN: esta migración primero y después se publica la app. La app vieja no la usa.
--
-- CÓMO VOLVER ATRÁS (sin perder lo anotado):
--   revoke execute on function public.taller_anotar_dano(uuid, text, numeric, text, text),
--     public.taller_lista_para_salir(uuid), public.taller_lista_para_liquidar(uuid) from authenticated;
--   drop function public.aux_taller();
--   y volver a correr de la 226 la sección 9 (las tres listas) y la 7 (los candados de archivos).
-- ═══════════════════════════════════════════════════════════════════════════════════════════

begin;

-- ─── 0. Guarda (si algo no es lo esperado, NO se hace nada) ─────────────────────────────────
do $guarda$
declare
  v text;
  n int;
begin
  if exists (select 1 from public.migraciones_aplicadas where numero = 230) then
    raise exception '230 ABORTADA: ya está anotada como corrida.';
  end if;
  if to_regclass('public.taller_danos') is not null then
    raise exception '230 ABORTADA: la tabla taller_danos ya existe.';
  end if;
  if exists (select 1 from information_schema.columns
              where table_schema = 'public' and table_name = 'taller'
                and column_name in ('danos_nota', 'danos_lista', 'danos_lista_por', 'danos_lista_en')) then
    raise exception '230 ABORTADA: el taller ya tiene alguna de las columnas nuevas.';
  end if;

  v := pg_get_functiondef('public.aux_taller()'::regprocedure);
  if v not like '%por_liquidacion%' or v like '%danos_lista%' then
    raise exception '230 ABORTADA: aux_taller no es la que dejó la 226: %', v;
  end if;

  select with_check into v from pg_policies
   where schemaname = 'storage' and tablename = 'objects' and policyname = 'auxiliar_sube_solo_visitas';
  if v is null or v not like '%guardados/%' or v like '%taller/%' then
    raise exception '230 ABORTADA: el candado de subir archivos del auxiliar no es el de la 226: %', v;
  end if;
  select qual into v from pg_policies
   where schemaname = 'storage' and tablename = 'objects' and policyname = 'auxiliar_no_abre_archivos';
  if v is null or v not like '%guardados/%' or v like '%taller/%' then
    raise exception '230 ABORTADA: el candado de abrir archivos del auxiliar no es el de la 226: %', v;
  end if;

  select pg_get_constraintdef(c.oid) into v from pg_constraint c
   where c.conrelid = 'public.deudas'::regclass and c.conname = 'deudas_concepto_check';
  if v is null or v not like '%daño_vehiculo%' then
    raise exception '230 ABORTADA: deudas no acepta el concepto daño_vehiculo: %', v;
  end if;

  select count(*) into n from information_schema.columns
   where table_schema = 'public' and table_name = 'liquidaciones'
     and column_name in ('taller_id', 'detalle_danos', 'costo_danos', 'observaciones_taller', 'estado', 'numero', 'contrato_id');
  if n <> 7 then
    raise exception '230 ABORTADA: a liquidaciones le falta alguna columna (encontré % de 7).', n;
  end if;

  -- Las liquidaciones solo tienen disparadores cuando cambia su ESTADO (173, 198, 222) o al
  -- crearlas (204); esta migración solo escribe detalle_danos, costo_danos y observaciones_taller.
  -- Si apareció uno que salta con esas columnas (o con cualquier cambio), hay que revisarlo antes.
  select string_agg(tg.tgname, ', ') into v
    from pg_trigger tg
   where tg.tgrelid = 'public.liquidaciones'::regclass and not tg.tgisinternal
     and (tg.tgtype & 16) <> 0
     and (array_length(tg.tgattr::int2[], 1) is null
          or exists (select 1 from unnest(tg.tgattr::int2[]) a
                       join pg_attribute pa on pa.attrelid = tg.tgrelid and pa.attnum = a
                      where pa.attname in ('detalle_danos', 'costo_danos', 'observaciones_taller')));
  if v is not null then
    raise exception '230 ABORTADA: liquidaciones tiene disparadores que saltarían con este cambio (%). Revisarlos antes.', v;
  end if;
  select string_agg(tg.tgname, ', ') into v from pg_trigger tg
   where tg.tgrelid = 'public.taller'::regclass and not tg.tgisinternal;
  if v is not null then
    raise exception '230 ABORTADA: taller tiene disparadores que no conozco (%). Revisarlos antes.', v;
  end if;
end
$guarda$;

-- ─── 1. La tabla de daños ───────────────────────────────────────────────────────────────────
create table public.taller_danos (
  id uuid primary key default gen_random_uuid(),
  taller_id uuid not null references public.taller(id),
  descripcion text not null,
  monto numeric not null,
  paga text not null,
  foto_url text,
  creado_por uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  quitado_en timestamptz,
  quitado_por uuid references public.profiles(id),
  constraint taller_danos_descripcion check (length(btrim(descripcion)) between 2 and 200),
  constraint taller_danos_monto check (monto > 0 and monto <= 50000000 and monto = round(monto)),
  constraint taller_danos_paga check (paga in ('cliente', 'empresa')),
  constraint taller_danos_quitado check ((quitado_en is null) = (quitado_por is null))
);

create index taller_danos_orden on public.taller_danos (taller_id);

comment on table public.taller_danos is
  'Daños anotados en una orden de taller (mig 230, D-100). paga = cliente (se le cobra) o empresa (se suma al costo de la orden). Solo se escribe por las funciones taller_*; quitar = marcar quitado_en, nunca borrar.';

alter table public.taller_danos enable row level security;

-- La leen los mismos que leen el taller (037): oficina, mecánico y el supervisor sus motos.
create policy "Daños del taller: lectura por rol" on public.taller_danos for select to authenticated
  using (
    public.mi_rol() in ('ADMIN', 'ADMIN_PRINCIPAL', 'SECRETARIA', 'MECANICO')
    or (public.mi_rol() = 'SUBADMIN'
        and taller_id in (select o.id from public.taller o
                           where o.moto_id in (select public.mis_moto_ids_subadmin())))
  );
-- Sin políticas de escribir, cambiar ni borrar: solo las funciones.

-- Regla de la 226: toda tabla nueva de public lleva `auxiliar_fuera`.
drop policy if exists auxiliar_fuera on public.taller_danos;
create policy auxiliar_fuera on public.taller_danos as restrictive for all to authenticated
  using ((select public.mi_rol()) is distinct from 'AUXILIAR')
  with check ((select public.mi_rol()) is distinct from 'AUXILIAR');
comment on policy auxiliar_fuera on public.taller_danos is
  'D-095 (mig 226): el auxiliar administrativo no toca esta tabla. Toda tabla nueva de public lleva esta política.';

revoke all on public.taller_danos from anon;
revoke insert, update, delete, truncate on public.taller_danos from authenticated;
grant select on public.taller_danos to authenticated;

-- ─── 2. La nota y la marca de «lista» en la orden ───────────────────────────────────────────
alter table public.taller
  add column danos_nota text,
  add column danos_lista text,
  add column danos_lista_por uuid references public.profiles(id),
  add column danos_lista_en timestamptz,
  add constraint taller_danos_lista_valores check (danos_lista in ('salir', 'liquidar'));

comment on column public.taller.danos_nota is
  'Qué encontró quien revisó los daños (mig 230). Con «Lista para liquidar» pasa a liquidaciones.observaciones_taller.';
comment on column public.taller.danos_lista is
  'salir = «Lista para salir» (creó la deuda del cliente, si había) · liquidar = «Lista para liquidar» (pasó los daños a la liquidación) · NULL = todavía se pueden anotar daños (mig 230).';

-- ─── 3. Ayudantes internos (no se llaman desde la app) ──────────────────────────────────────
-- De quién es la moto: espejo de contratoDeLaMoto() en src/utils/taller.ts. Contrato Activo o
-- Suspendido de esa placa (manda el Activo); si no, el del préstamo en que esta es la original.
create or replace function public.taller_contrato_de_moto(p_moto uuid)
returns uuid
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select c.id from public.contratos c
      where c.moto_id = p_moto and c.estado in ('Activo', 'Suspendido')
      order by (c.estado = 'Activo') desc, c.created_at desc
      limit 1),
    (select p.contrato_id from public.prestamos_reemplazo p
      where p.moto_original_id = p_moto and p.estado = 'activo'
      order by p.created_at desc
      limit 1)
  );
$$;
revoke all on function public.taller_contrato_de_moto(uuid) from public, anon, authenticated;

-- La liquidación abierta que creó esta orden (liquidaciones.taller_id), si la hay.
create or replace function public.taller_liquidacion_abierta(p_taller uuid)
returns uuid
language sql stable security definer set search_path = public as $$
  select l.id from public.liquidaciones l
   where l.taller_id = p_taller and lower(l.estado) not in ('cerrada', 'anulada')
   order by l.created_at desc
   limit 1;
$$;
revoke all on function public.taller_liquidacion_abierta(uuid) from public, anon, authenticated;

-- «$18.000»: el mismo formato del freno de deuda repetida (204).
create or replace function public.taller_pesos(p numeric)
returns text
language sql immutable set search_path = public as $$
  select '$' || replace(to_char(p, 'FM999,999,999,999'), ',', '.');
$$;
revoke all on function public.taller_pesos(numeric) from public, anon, authenticated;

-- ─── 4. La hoja de la orden (lo que se muestra) ─────────────────────────────────────────────
create or replace function public.taller_hoja_danos(p_taller uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_rol text := public.mi_rol();
  v_ord record;
  v_liq record;
  v_contrato uuid;
  v_cliente text;
begin
  if v_rol is null or v_rol not in ('AUXILIAR', 'ADMIN', 'ADMIN_PRINCIPAL', 'SECRETARIA', 'MECANICO', 'SUBADMIN') then
    raise exception 'No tienes acceso a las órdenes del taller.';
  end if;

  select o.*, m.placa as moto_placa, m.grupo as moto_grupo into v_ord
    from public.taller o join public.motos m on m.id = o.moto_id
   where o.id = p_taller;
  if not found then
    raise exception 'Esa orden de taller no existe.';
  end if;
  if v_rol = 'SUBADMIN' and v_ord.moto_id not in (select public.mis_moto_ids_subadmin()) then
    raise exception 'Esa moto no está a tu cargo.';
  end if;

  select l.id, l.numero, l.estado, l.contrato_id into v_liq
    from public.liquidaciones l where l.id = public.taller_liquidacion_abierta(p_taller);
  v_contrato := public.taller_contrato_de_moto(v_ord.moto_id);
  select cl.nombre into v_cliente
    from public.contratos c join public.clientes cl on cl.id = c.cliente_id
   where c.id = coalesce(v_liq.contrato_id, v_contrato);

  return jsonb_build_object(
    'id', v_ord.id,
    'placa', v_ord.moto_placa,
    'grupo', v_ord.moto_grupo,
    'detalle', v_ord.detalle,
    'fecha_ingreso', v_ord.fecha_ingreso,
    'estado_tecnico', v_ord.estado_tecnico,
    'cliente', v_cliente,
    'tiene_contrato', v_contrato is not null,
    'cobrada_por_oficina', v_ord.deuda_id is not null and v_ord.danos_lista is distinct from 'salir',
    'liquidacion', case when v_liq.id is null then null
                        else jsonb_build_object('numero', v_liq.numero, 'estado', v_liq.estado) end,
    'nota', v_ord.danos_nota,
    'lista', case when v_ord.danos_lista is null then null
                  else jsonb_build_object(
                    'tipo', v_ord.danos_lista,
                    'por', (select p.nombre from public.profiles p where p.id = v_ord.danos_lista_por),
                    'en', v_ord.danos_lista_en) end,
    'puede_anotar', v_rol in ('AUXILIAR', 'ADMIN', 'ADMIN_PRINCIPAL'),
    'danos', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', d.id, 'descripcion', d.descripcion, 'monto', d.monto, 'paga', d.paga,
               'foto_url', d.foto_url, 'por', p.nombre, 'en', d.created_at)
             order by d.created_at)
        from public.taller_danos d
        left join public.profiles p on p.id = d.creado_por
       where d.taller_id = v_ord.id and d.quitado_en is null), '[]'::jsonb)
  );
end;
$$;

-- ─── 5. Anotar, quitar y la nota ────────────────────────────────────────────────────────────
create or replace function public.taller_anotar_dano(
  p_taller uuid, p_descripcion text, p_monto numeric, p_paga text, p_foto_url text default null)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_ord record;
  v_liq record;
  v_id uuid;
  v_desc text := btrim(coalesce(p_descripcion, ''));
begin
  if coalesce(public.mi_rol(), '') not in ('AUXILIAR', 'ADMIN', 'ADMIN_PRINCIPAL') then
    raise exception 'Solo el auxiliar administrativo y los administradores anotan daños del taller.';
  end if;
  if length(v_desc) < 2 then
    raise exception 'Escribe qué se dañó.';
  end if;
  if length(v_desc) > 200 then
    raise exception 'La descripción es muy larga (máximo 200 letras).';
  end if;
  if p_monto is null or p_monto <= 0 or p_monto <> round(p_monto) or p_monto > 50000000 then
    raise exception 'El valor tiene que ser en pesos y mayor que cero.';
  end if;
  if p_paga is null or p_paga not in ('cliente', 'empresa') then
    raise exception 'Falta decir quién paga: el cliente o la empresa.';
  end if;
  if p_foto_url is not null and p_foto_url not like ('%/taller/' || p_taller::text || '/danos/%') then
    raise exception 'La foto no es de esta orden.';
  end if;

  select o.id, o.moto_id, o.estado_tecnico, o.deuda_id, o.danos_lista into v_ord
    from public.taller o where o.id = p_taller for update;
  if not found then
    raise exception 'Esa orden de taller no existe.';
  end if;
  if v_ord.estado_tecnico = 'Finalizado' then
    raise exception 'Esta orden ya se cerró: ya no se le anotan daños.';
  end if;
  if v_ord.danos_lista is not null then
    raise exception 'Esta orden ya quedó «lista»: ya no se puede cambiar. Si hay un error, lo corrige la oficina.';
  end if;

  if p_paga = 'cliente' then
    select l.numero, l.estado into v_liq
      from public.liquidaciones l where l.id = public.taller_liquidacion_abierta(p_taller);
    if found then
      if v_liq.estado <> 'en_taller' then
        raise exception 'La liquidación % ya se calculó: los daños que paga el cliente ya no entran. Avísale a la oficina.', v_liq.numero;
      end if;
    else
      if v_ord.deuda_id is not null then
        raise exception 'La oficina ya le cobró este arreglo al cliente: no se le anotan más daños a él.';
      end if;
      if public.taller_contrato_de_moto(v_ord.moto_id) is null then
        raise exception 'Esta moto no tiene cliente: solo se anotan daños que paga la empresa.';
      end if;
    end if;
  end if;

  insert into public.taller_danos (taller_id, descripcion, monto, paga, foto_url, creado_por)
  values (p_taller, v_desc, p_monto, p_paga, p_foto_url, auth.uid())
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.taller_quitar_dano(p_dano uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_dano record;
  v_ord record;
begin
  if coalesce(public.mi_rol(), '') not in ('AUXILIAR', 'ADMIN', 'ADMIN_PRINCIPAL') then
    raise exception 'Solo el auxiliar administrativo y los administradores quitan daños del taller.';
  end if;
  select d.id, d.taller_id, d.quitado_en into v_dano from public.taller_danos d where d.id = p_dano;
  if not found or v_dano.quitado_en is not null then
    raise exception 'Ese daño no existe o ya se quitó.';
  end if;
  select o.estado_tecnico, o.danos_lista into v_ord
    from public.taller o where o.id = v_dano.taller_id for update;
  if v_ord.estado_tecnico = 'Finalizado' or v_ord.danos_lista is not null then
    raise exception 'Esta orden ya quedó «lista» o se cerró: ya no se puede cambiar. Si hay un error, lo corrige la oficina.';
  end if;
  update public.taller_danos set quitado_en = now(), quitado_por = auth.uid() where id = p_dano;
end;
$$;

create or replace function public.taller_nota_danos(p_taller uuid, p_nota text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_ord record;
  v_nota text := nullif(btrim(coalesce(p_nota, '')), '');
begin
  if coalesce(public.mi_rol(), '') not in ('AUXILIAR', 'ADMIN', 'ADMIN_PRINCIPAL') then
    raise exception 'Solo el auxiliar administrativo y los administradores escriben la revisión del taller.';
  end if;
  if length(coalesce(v_nota, '')) > 1000 then
    raise exception 'La nota es muy larga (máximo 1.000 letras).';
  end if;
  select o.estado_tecnico, o.danos_lista into v_ord from public.taller o where o.id = p_taller for update;
  if not found then
    raise exception 'Esa orden de taller no existe.';
  end if;
  if v_ord.estado_tecnico = 'Finalizado' or v_ord.danos_lista is not null then
    raise exception 'Esta orden ya quedó «lista» o se cerró: ya no se puede cambiar. Si hay un error, lo corrige la oficina.';
  end if;
  update public.taller set danos_nota = v_nota where id = p_taller;
end;
$$;

-- ─── 6. «Lista para salir»: la deuda del cliente, el costo y «Listo para salida» ────────────
create or replace function public.taller_lista_para_salir(p_taller uuid)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_ord record;
  v_liq record;
  v_cli numeric;
  v_emp numeric;
  v_contrato uuid;
  v_deuda uuid;
  v_desc text;
begin
  if coalesce(public.mi_rol(), '') not in ('AUXILIAR', 'ADMIN', 'ADMIN_PRINCIPAL') then
    raise exception 'Solo el auxiliar administrativo y los administradores marcan la orden como lista.';
  end if;

  -- El candado de la orden: un segundo clic espera aquí y después ve la marca y rebota.
  select o.id, o.moto_id, o.estado_tecnico, o.deuda_id, o.danos_lista, o.fecha_ingreso, m.placa
    into v_ord
    from public.taller o join public.motos m on m.id = o.moto_id
   where o.id = p_taller
     for update of o;
  if not found then
    raise exception 'Esa orden de taller no existe.';
  end if;
  if v_ord.estado_tecnico = 'Finalizado' then
    raise exception 'Esta orden ya se cerró.';
  end if;
  if v_ord.danos_lista is not null then
    raise exception 'Esta orden ya quedó «lista»: ya no se puede cambiar. Si hay un error, lo corrige la oficina.';
  end if;
  select l.numero into v_liq from public.liquidaciones l where l.id = public.taller_liquidacion_abierta(p_taller);
  if found then
    raise exception 'Esta orden es de la liquidación %: usa «Lista para liquidar».', v_liq.numero;
  end if;

  select coalesce(sum(d.monto) filter (where d.paga = 'cliente'), 0),
         coalesce(sum(d.monto) filter (where d.paga = 'empresa'), 0)
    into v_cli, v_emp
    from public.taller_danos d where d.taller_id = p_taller and d.quitado_en is null;

  if v_cli > 0 then
    if v_ord.deuda_id is not null then
      raise exception 'La oficina ya le cobró este arreglo al cliente: quita los daños del cliente o pídele a la oficina que lo corrija.';
    end if;
    v_contrato := public.taller_contrato_de_moto(v_ord.moto_id);
    if v_contrato is null then
      raise exception 'Esta moto no tiene cliente: quita los daños que paga el cliente.';
    end if;
    -- Lo que el cliente lee en su estado de cuenta (mismo arranque que «Cobrarle a …»).
    select 'Taller ' || v_ord.placa || ' (' || to_char(v_ord.fecha_ingreso, 'DD/MM/YYYY') || '): '
           || string_agg(d.descripcion || ' ' || public.taller_pesos(d.monto), ' · ' order by d.created_at)
      into v_desc
      from public.taller_danos d
     where d.taller_id = p_taller and d.quitado_en is null and d.paga = 'cliente';
    insert into public.deudas (contrato_id, concepto, descripcion, monto, monto_pendiente, estado, registrado_por)
    values (v_contrato, 'daño_vehiculo', v_desc, v_cli, v_cli, 'pendiente', auth.uid())
    returning id into v_deuda;
  end if;

  update public.taller
     set deuda_id = coalesce(v_deuda, deuda_id),
         costo = coalesce(costo, 0) + v_emp,
         estado_tecnico = 'Listo para salida',
         danos_lista = 'salir',
         danos_lista_por = auth.uid(),
         danos_lista_en = now()
   where id = p_taller;

  return jsonb_build_object('deuda_id', v_deuda, 'al_cliente', v_cli, 'a_la_empresa', v_emp);
end;
$$;

-- ─── 7. «Lista para liquidar»: los daños del cliente a la liquidación y el costo ────────────
create or replace function public.taller_lista_para_liquidar(p_taller uuid)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_ord record;
  v_liq record;
  v_cli numeric;
  v_emp numeric;
  v_renglones jsonb;
  v_quien text;
  v_paso boolean := false;
begin
  if coalesce(public.mi_rol(), '') not in ('AUXILIAR', 'ADMIN', 'ADMIN_PRINCIPAL') then
    raise exception 'Solo el auxiliar administrativo y los administradores marcan la orden como lista.';
  end if;

  select o.id, o.estado_tecnico, o.danos_lista, o.danos_nota into v_ord
    from public.taller o where o.id = p_taller for update;
  if not found then
    raise exception 'Esa orden de taller no existe.';
  end if;
  if v_ord.estado_tecnico = 'Finalizado' then
    raise exception 'Esta orden ya se cerró.';
  end if;
  if v_ord.danos_lista is not null then
    raise exception 'Esta orden ya quedó «lista»: ya no se puede cambiar. Si hay un error, lo corrige la oficina.';
  end if;

  select l.id, l.numero, l.estado into v_liq
    from public.liquidaciones l where l.id = public.taller_liquidacion_abierta(p_taller)
     for update;
  if not found then
    raise exception 'Esta orden no es de una liquidación: usa «Lista para salir».';
  end if;

  select coalesce(sum(d.monto) filter (where d.paga = 'cliente'), 0),
         coalesce(sum(d.monto) filter (where d.paga = 'empresa'), 0),
         jsonb_agg(jsonb_build_object('concepto', d.descripcion, 'monto', d.monto) order by d.created_at)
           filter (where d.paga = 'cliente')
    into v_cli, v_emp, v_renglones
    from public.taller_danos d where d.taller_id = p_taller and d.quitado_en is null;

  if v_cli > 0 and v_liq.estado <> 'en_taller' then
    raise exception 'La liquidación % ya se calculó: quita los daños del cliente o pídele a la oficina que la vuelva a calcular.', v_liq.numero;
  end if;

  -- Solo se le escribe a una liquidación que sigue «en taller». Se AGREGA a lo que ya tenga:
  -- nunca se borra lo que puso quien liquida.
  if v_liq.estado = 'en_taller' and (v_cli > 0 or v_ord.danos_nota is not null) then
    select p.nombre into v_quien from public.profiles p where p.id = auth.uid();
    update public.liquidaciones
       set detalle_danos = coalesce(detalle_danos, '[]'::jsonb) || coalesce(v_renglones, '[]'::jsonb),
           costo_danos = coalesce(costo_danos, 0) + v_cli,
           observaciones_taller = case
             when v_ord.danos_nota is null then observaciones_taller
             else concat_ws(E'\n', nullif(btrim(coalesce(observaciones_taller, '')), ''),
                            'Revisión de ' || upper(coalesce(v_quien, 'taller')) || ': ' || v_ord.danos_nota)
           end
     where id = v_liq.id;
    v_paso := true;
  end if;

  update public.taller
     set costo = coalesce(costo, 0) + v_emp,
         danos_lista = 'liquidar',
         danos_lista_por = auth.uid(),
         danos_lista_en = now()
   where id = p_taller;

  return jsonb_build_object('liquidacion', v_liq.numero, 'al_cliente', v_cli, 'a_la_empresa', v_emp, 'paso_a_la_liquidacion', v_paso);
end;
$$;

revoke all on function public.taller_hoja_danos(uuid) from public, anon;
revoke all on function public.taller_anotar_dano(uuid, text, numeric, text, text) from public, anon;
revoke all on function public.taller_quitar_dano(uuid) from public, anon;
revoke all on function public.taller_nota_danos(uuid, text) from public, anon;
revoke all on function public.taller_lista_para_salir(uuid) from public, anon;
revoke all on function public.taller_lista_para_liquidar(uuid) from public, anon;
grant execute on function public.taller_hoja_danos(uuid) to authenticated;
grant execute on function public.taller_anotar_dano(uuid, text, numeric, text, text) to authenticated;
grant execute on function public.taller_quitar_dano(uuid) to authenticated;
grant execute on function public.taller_nota_danos(uuid, text) to authenticated;
grant execute on function public.taller_lista_para_salir(uuid) to authenticated;
grant execute on function public.taller_lista_para_liquidar(uuid) to authenticated;

-- ─── 8. La lista del auxiliar trae el id de la orden y la marca de «lista» ──────────────────
-- Copiada de la 226 (la guarda comprobó que la viva es esa); lo nuevo: `id` y `danos_lista`.
-- Cambiar las columnas obliga a borrarla y crearla: se le devuelven los mismos permisos.
drop function public.aux_taller();

create function public.aux_taller()
returns table (id uuid, placa text, grupo text, estado_tecnico text, fecha_ingreso date, por_liquidacion boolean, danos_lista text)
language plpgsql stable security definer set search_path = public as $$
begin
  if coalesce(public.mi_rol(), '') not in ('AUXILIAR', 'ADMIN', 'ADMIN_PRINCIPAL') then
    raise exception 'Esta lista es solo para el auxiliar administrativo y la administración.';
  end if;
  return query
    select t.id, m.placa::text, m.grupo::text, t.estado_tecnico::text, t.fecha_ingreso,
           exists (select 1 from public.liquidaciones l
                    where l.taller_id = t.id and l.estado not in ('cerrada', 'anulada')),
           t.danos_lista
      from public.taller t
      join public.motos m on m.id = t.moto_id
     where t.estado_tecnico is distinct from 'Finalizado'
     order by t.fecha_ingreso, m.placa;
end; $$;

revoke all on function public.aux_taller() from public, anon;
grant execute on function public.aux_taller() to authenticated;

-- ─── 9. Archivos: el auxiliar sube y abre las fotos de daños del taller ─────────────────────
-- Copiadas de la 226 (la guarda comprobó que las vivas son esas); lo nuevo es la línea de
-- `taller/<orden>/danos/`. Abre TODAS las de esa carpeta (también las que suba un admin en la
-- misma orden): son fotos de la moto, no documentos del cliente. Cambiar y borrar sigue igual.
drop policy if exists auxiliar_no_abre_archivos on storage.objects;
create policy auxiliar_no_abre_archivos on storage.objects as restrictive for select to authenticated
  using (
    (select public.mi_rol()) is distinct from 'AUXILIAR'
    or (bucket_id = 'documentos' and (name like 'visitas/%' or name like 'guardados/%')
        and owner_id = (select auth.uid())::text)
    or (bucket_id = 'documentos' and name like 'taller/%/danos/%')
  );
drop policy if exists auxiliar_sube_solo_visitas on storage.objects;
create policy auxiliar_sube_solo_visitas on storage.objects as restrictive for insert to authenticated
  with check (
    (select public.mi_rol()) is distinct from 'AUXILIAR'
    or (bucket_id = 'documentos' and (name like 'visitas/%' or name like 'guardados/%'))
    or (bucket_id = 'documentos' and name like 'taller/%/danos/%')
  );

select public.registrar_migracion(230, '230_taller_danos_auxiliar.sql',
  'Taller de Johan, parte 1: daños anotados con quién paga; «Lista para salir» crea una deuda daño_vehiculo y «Lista para liquidar» pasa los daños a la liquidación (D-100)');

-- ─── 10. La prueba (si algo no da, NO se guarda nada) ───────────────────────────────────────
-- Todo se hace con órdenes REALES y se deshace solo (cada bloque termina lanzando PRUEBA_230_*).
-- Trampa de la 231: hacerse pasar por un usuario va en cada bloque, ANTES de llamar las funciones.
do $prueba$
declare
  v_aux uuid;
  v_ap uuid;
  v_sec uuid;
  v_normal uuid;
  v_sin uuid;
  v_liqord uuid;
  v_liqcalc uuid;
  v_otra_deuda uuid;
  v_msg text;
  v_r jsonb;
  v_h jsonb;
  v_id uuid;
  v_n int;
  v_costo numeric;
  v_liq record;
  v_ord record;
  v_deu record;
  v_contrato uuid;
begin
  -- 10a. Lo que no necesita a nadie: tabla, candados y permisos.
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'taller_danos' and policyname = 'auxiliar_fuera') then
    raise exception '230 ABORTADA: taller_danos quedó sin auxiliar_fuera. NO se guardó nada.';
  end if;
  if has_table_privilege('authenticated', 'public.taller_danos', 'insert')
     or has_table_privilege('authenticated', 'public.taller_danos', 'update')
     or has_table_privilege('authenticated', 'public.taller_danos', 'delete')
     or has_table_privilege('anon', 'public.taller_danos', 'select') then
    raise exception '230 ABORTADA: taller_danos se puede escribir por fuera de las funciones. NO se guardó nada.';
  end if;
  if has_function_privilege('anon', 'public.taller_lista_para_salir(uuid)', 'execute')
     or has_function_privilege('anon', 'public.taller_anotar_dano(uuid, text, numeric, text, text)', 'execute')
     or has_function_privilege('anon', 'public.aux_taller()', 'execute')
     or has_function_privilege('authenticated', 'public.taller_contrato_de_moto(uuid)', 'execute')
     or not has_function_privilege('authenticated', 'public.taller_lista_para_salir(uuid)', 'execute')
     or not has_function_privilege('authenticated', 'public.aux_taller()', 'execute') then
    raise exception '230 ABORTADA: los permisos de las funciones no quedaron como deben. NO se guardó nada.';
  end if;
  if (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects'
        and policyname in ('auxiliar_no_abre_archivos', 'auxiliar_sube_solo_visitas')
        and coalesce(qual, with_check) like '%taller/%/danos/%') <> 2 then
    raise exception '230 ABORTADA: los candados de archivos no quedaron con la carpeta de daños. NO se guardó nada.';
  end if;

  -- 10b. Quiénes y qué órdenes (reales).
  select id into v_aux from public.profiles where role = 'AUXILIAR' order by created_at limit 1;
  select id into v_ap  from public.profiles where role = 'ADMIN_PRINCIPAL' order by created_at limit 1;
  select id into v_sec from public.profiles where role in ('SECRETARIA', 'MECANICO') order by created_at limit 1;
  if v_ap is null then
    raise exception '230 ABORTADA: no hay administrador principal para la prueba. NO se guardó nada.';
  end if;
  if v_aux is null then
    raise notice 'No hay auxiliar: la prueba se hace con el administrador principal.';
    v_aux := v_ap;
  end if;

  select o.id into v_normal from public.taller o
   where o.estado_tecnico is distinct from 'Finalizado' and o.deuda_id is null
     and public.taller_liquidacion_abierta(o.id) is null
     and public.taller_contrato_de_moto(o.moto_id) is not null
   order by o.fecha_ingreso desc limit 1;
  select o.id into v_sin from public.taller o
   where o.estado_tecnico is distinct from 'Finalizado'
     and public.taller_liquidacion_abierta(o.id) is null
     and public.taller_contrato_de_moto(o.moto_id) is null
   order by o.fecha_ingreso desc limit 1;
  select o.id into v_liqord from public.taller o
    join public.liquidaciones l on l.id = public.taller_liquidacion_abierta(o.id)
   where o.estado_tecnico is distinct from 'Finalizado' and l.estado = 'en_taller'
   order by o.fecha_ingreso desc limit 1;
  select o.id into v_liqcalc from public.taller o
    join public.liquidaciones l on l.id = public.taller_liquidacion_abierta(o.id)
   where o.estado_tecnico is distinct from 'Finalizado' and l.estado <> 'en_taller'
   order by o.fecha_ingreso desc limit 1;
  select d.id into v_otra_deuda from public.deudas d order by d.created_at desc limit 1;

  -- 10c. Taller normal, como el auxiliar: anota, quita, nota, «Lista para salir», y el doble clic.
  if v_normal is null then
    raise notice 'No hay orden normal abierta con cliente: se salta la prueba de «Lista para salir».';
  else
    v_msg := null;
    begin
      perform set_config('request.jwt.claims', json_build_object('sub', v_aux, 'role', 'authenticated')::text, true);
      perform set_config('request.jwt.claim.sub', v_aux::text, true);
      select coalesce(costo, 0) into v_costo from public.taller where id = v_normal;
      v_contrato := public.taller_contrato_de_moto((select moto_id from public.taller where id = v_normal));

      -- la lista del auxiliar: mismas filas que órdenes abiertas, todas con id
      select count(*) into v_n from public.aux_taller() a where a.id is not null;
      if v_n <> (select count(*) from public.taller where estado_tecnico is distinct from 'Finalizado') then
        raise exception 'aux_taller no trae todas las órdenes abiertas con su id';
      end if;

      v_h := public.taller_hoja_danos(v_normal);
      if (v_h->>'puede_anotar')::boolean is not true or (v_h->>'tiene_contrato')::boolean is not true then
        raise exception 'la hoja no deja anotar o no ve el contrato: %', v_h;
      end if;

      perform public.taller_anotar_dano(v_normal, 'PRUEBA 230 manigueta', 18000, 'cliente');
      perform public.taller_anotar_dano(v_normal, 'PRUEBA 230 pastillas', 35000, 'empresa');
      v_id := public.taller_anotar_dano(v_normal, 'PRUEBA 230 mal puesto', 99000, 'cliente');
      perform public.taller_quitar_dano(v_id);
      perform public.taller_nota_danos(v_normal, 'PRUEBA 230 nota');
      if jsonb_array_length(public.taller_hoja_danos(v_normal)->'danos') <> 2 then
        raise exception 'la hoja no muestra los 2 daños (el quitado no debe salir)';
      end if;
      begin
        perform public.taller_anotar_dano(v_normal, 'x', 1000, 'cliente');
        raise exception 'dejó anotar un daño sin descripción';
      exception when raise_exception then
        if sqlerrm not like 'Escribe qué se dañó%' then raise; end if;
      end;

      v_r := public.taller_lista_para_salir(v_normal);
      select * into v_deu from public.deudas where id = (v_r->>'deuda_id')::uuid;
      if v_deu.id is null or v_deu.monto <> 18000 or v_deu.monto_pendiente <> 18000
         or v_deu.concepto <> 'daño_vehiculo' or v_deu.estado <> 'pendiente'
         or v_deu.registrado_por is distinct from v_aux or v_deu.contrato_id is distinct from v_contrato
         or v_deu.descripcion not like 'Taller %: PRUEBA 230 manigueta $18.000' then
        raise exception 'la deuda no quedó como debe: % / %', v_r, to_jsonb(v_deu);
      end if;
      select * into v_ord from public.taller where id = v_normal;
      if v_ord.deuda_id is distinct from v_deu.id or v_ord.costo <> v_costo + 35000
         or v_ord.estado_tecnico <> 'Listo para salida' or v_ord.danos_lista <> 'salir'
         or v_ord.danos_lista_por is distinct from v_aux or v_ord.danos_lista_en is null then
        raise exception 'la orden no quedó como debe: %', to_jsonb(v_ord);
      end if;

      begin
        perform public.taller_lista_para_salir(v_normal);
        raise exception 'el segundo clic pasó';
      exception when raise_exception then
        if sqlerrm not like 'Esta orden ya quedó «lista»%' then raise; end if;
      end;
      begin
        perform public.taller_anotar_dano(v_normal, 'PRUEBA 230 tarde', 1000, 'empresa');
        raise exception 'dejó anotar después de «lista»';
      exception when raise_exception then
        if sqlerrm not like 'Esta orden ya quedó «lista»%' then raise; end if;
      end;
      if (select count(*) from public.deudas where descripcion like '%PRUEBA 230%') <> 1 then
        raise exception 'quedó más de una deuda';
      end if;

      raise exception 'PRUEBA_230_SALIR_OK';
    exception when others then v_msg := sqlerrm;
    end;
    if v_msg is distinct from 'PRUEBA_230_SALIR_OK' then
      raise exception '230 ABORTADA: «Lista para salir» falló (%). NO se guardó nada.', v_msg;
    end if;

    -- 10d. Si la oficina ya cobró el arreglo, no entran daños del cliente (sí de la empresa).
    v_msg := 'PRUEBA_230_COBRADA_OK';
    if v_otra_deuda is not null then
    v_msg := null;
    begin
      update public.taller set deuda_id = v_otra_deuda where id = v_normal;
      perform set_config('request.jwt.claims', json_build_object('sub', v_aux, 'role', 'authenticated')::text, true);
      perform set_config('request.jwt.claim.sub', v_aux::text, true);
      begin
        perform public.taller_anotar_dano(v_normal, 'PRUEBA 230 cobrado', 5000, 'cliente');
        raise exception 'dejó anotar al cliente con la orden ya cobrada';
      exception when raise_exception then
        if sqlerrm not like 'La oficina ya le cobró%' then raise; end if;
      end;
      perform public.taller_anotar_dano(v_normal, 'PRUEBA 230 empresa', 5000, 'empresa');
      if (public.taller_hoja_danos(v_normal)->>'cobrada_por_oficina')::boolean is not true then
        raise exception 'la hoja no dice que la oficina ya cobró';
      end if;
      raise exception 'PRUEBA_230_COBRADA_OK';
    exception when others then v_msg := sqlerrm;
    end;
    end if;
    if v_msg is distinct from 'PRUEBA_230_COBRADA_OK' then
      raise exception '230 ABORTADA: el freno de «ya cobrada» falló (%). NO se guardó nada.', v_msg;
    end if;

    -- 10e. Quien no es auxiliar ni admin no anota (pero sí ve la hoja); el admin principal sí anota.
    if v_sec is not null then
      v_msg := null;
      begin
        perform set_config('request.jwt.claims', json_build_object('sub', v_sec, 'role', 'authenticated')::text, true);
        perform set_config('request.jwt.claim.sub', v_sec::text, true);
        if (public.taller_hoja_danos(v_normal)->>'puede_anotar')::boolean is not false then
          raise exception 'a la oficina sin permiso la hoja le dice que puede anotar';
        end if;
        begin
          perform public.taller_anotar_dano(v_normal, 'PRUEBA 230 secretaria', 1000, 'empresa');
          raise exception 'dejó anotar a quien no es auxiliar ni admin';
        exception when raise_exception then
          if sqlerrm not like 'Solo el auxiliar administrativo y los administradores%' then raise; end if;
        end;
        raise exception 'PRUEBA_230_ROL_OK';
      exception when others then v_msg := sqlerrm;
      end;
      if v_msg is distinct from 'PRUEBA_230_ROL_OK' then
        raise exception '230 ABORTADA: el freno de rol falló (%). NO se guardó nada.', v_msg;
      end if;
    end if;

    v_msg := null;
    begin
      perform set_config('request.jwt.claims', json_build_object('sub', v_ap, 'role', 'authenticated')::text, true);
      perform set_config('request.jwt.claim.sub', v_ap::text, true);
      perform public.taller_anotar_dano(v_normal, 'PRUEBA 230 admin', 1000, 'empresa');
      raise exception 'PRUEBA_230_ADMIN_OK';
    exception when others then v_msg := sqlerrm;
    end;
    if v_msg is distinct from 'PRUEBA_230_ADMIN_OK' then
      raise exception '230 ABORTADA: el administrador principal no pudo anotar (%). NO se guardó nada.', v_msg;
    end if;
  end if;

  -- 10f. Moto sin cliente: solo daños de la empresa; y no es de liquidación.
  if v_sin is null then
    raise notice 'No hay orden abierta sin cliente: se salta esa prueba.';
  else
    v_msg := null;
    begin
      perform set_config('request.jwt.claims', json_build_object('sub', v_aux, 'role', 'authenticated')::text, true);
      perform set_config('request.jwt.claim.sub', v_aux::text, true);
      begin
        perform public.taller_anotar_dano(v_sin, 'PRUEBA 230 sin cliente', 5000, 'cliente');
        raise exception 'dejó anotar al cliente en una moto sin cliente';
      exception when raise_exception then
        if sqlerrm not like 'Esta moto no tiene cliente%' then raise; end if;
      end;
      perform public.taller_anotar_dano(v_sin, 'PRUEBA 230 empresa', 5000, 'empresa');
      begin
        perform public.taller_lista_para_liquidar(v_sin);
        raise exception 'dejó «Lista para liquidar» en una orden sin liquidación';
      exception when raise_exception then
        if sqlerrm not like 'Esta orden no es de una liquidación%' then raise; end if;
      end;
      v_r := public.taller_lista_para_salir(v_sin);
      if v_r->>'deuda_id' is not null or (v_r->>'a_la_empresa')::numeric <> 5000 then
        raise exception 'sin cliente creó deuda o no sumó el costo: %', v_r;
      end if;
      raise exception 'PRUEBA_230_SIN_OK';
    exception when others then v_msg := sqlerrm;
    end;
    if v_msg is distinct from 'PRUEBA_230_SIN_OK' then
      raise exception '230 ABORTADA: la moto sin cliente falló (%). NO se guardó nada.', v_msg;
    end if;
  end if;

  -- 10g. Por liquidación (en taller): los daños del cliente pasan a la liquidación.
  if v_liqord is null then
    raise notice 'No hay orden de una liquidación en taller: se salta la prueba de «Lista para liquidar».';
  else
    v_msg := null;
    begin
      select l.id, coalesce(jsonb_array_length(l.detalle_danos), 0) as n, coalesce(l.costo_danos, 0) as costo,
             l.observaciones_taller as obs
        into v_liq
        from public.liquidaciones l where l.id = public.taller_liquidacion_abierta(v_liqord);
      select * into v_ord from public.taller where id = v_liqord;
      perform set_config('request.jwt.claims', json_build_object('sub', v_aux, 'role', 'authenticated')::text, true);
      perform set_config('request.jwt.claim.sub', v_aux::text, true);

      perform public.taller_anotar_dano(v_liqord, 'PRUEBA 230 farola', 85000, 'cliente');
      perform public.taller_anotar_dano(v_liqord, 'PRUEBA 230 aceite', 45000, 'empresa');
      perform public.taller_nota_danos(v_liqord, 'PRUEBA 230 revision');
      begin
        perform public.taller_lista_para_salir(v_liqord);
        raise exception 'dejó «Lista para salir» en una orden de liquidación';
      exception when raise_exception then
        if sqlerrm not like 'Esta orden es de la liquidación%' then raise; end if;
      end;
      v_r := public.taller_lista_para_liquidar(v_liqord);
      if (v_r->>'paso_a_la_liquidacion')::boolean is not true then
        raise exception 'no pasó a la liquidación: %', v_r;
      end if;
      if (select jsonb_array_length(detalle_danos) from public.liquidaciones where id = v_liq.id) <> v_liq.n + 1
         or (select costo_danos from public.liquidaciones where id = v_liq.id) <> v_liq.costo + 85000
         or (select detalle_danos->-1 from public.liquidaciones where id = v_liq.id)
              <> jsonb_build_object('concepto', 'PRUEBA 230 farola', 'monto', 85000)
         or (select observaciones_taller from public.liquidaciones where id = v_liq.id) not like '%PRUEBA 230 revision'
         or (v_liq.obs is not null and btrim(v_liq.obs) <> ''
             and position(btrim(v_liq.obs) in (select observaciones_taller from public.liquidaciones where id = v_liq.id)) <> 1) then
        raise exception 'la liquidación no quedó como debe';
      end if;
      if (select estado_tecnico from public.taller where id = v_liqord) is distinct from v_ord.estado_tecnico
         or (select costo from public.taller where id = v_liqord) <> coalesce(v_ord.costo, 0) + 45000
         or (select danos_lista from public.taller where id = v_liqord) <> 'liquidar' then
        raise exception 'la orden de la liquidación no quedó como debe';
      end if;
      if exists (select 1 from public.deudas where descripcion like '%PRUEBA 230%') then
        raise exception '«Lista para liquidar» creó una deuda';
      end if;
      raise exception 'PRUEBA_230_LIQUIDAR_OK';
    exception when others then v_msg := sqlerrm;
    end;
    if v_msg is distinct from 'PRUEBA_230_LIQUIDAR_OK' then
      raise exception '230 ABORTADA: «Lista para liquidar» falló (%). NO se guardó nada.', v_msg;
    end if;
  end if;

  -- 10h. Liquidación ya calculada: no entran daños del cliente.
  if v_liqcalc is null then
    raise notice 'No hay orden abierta de una liquidación ya calculada: se salta esa prueba.';
  else
    v_msg := null;
    begin
      perform set_config('request.jwt.claims', json_build_object('sub', v_aux, 'role', 'authenticated')::text, true);
      perform set_config('request.jwt.claim.sub', v_aux::text, true);
      begin
        perform public.taller_anotar_dano(v_liqcalc, 'PRUEBA 230 tarde', 5000, 'cliente');
        raise exception 'dejó anotar al cliente con la liquidación ya calculada';
      exception when raise_exception then
        if sqlerrm not like 'La liquidación % ya se calculó%' then raise; end if;
      end;
      raise exception 'PRUEBA_230_CALCULADA_OK';
    exception when others then v_msg := sqlerrm;
    end;
    if v_msg is distinct from 'PRUEBA_230_CALCULADA_OK' then
      raise exception '230 ABORTADA: el freno de liquidación calculada falló (%). NO se guardó nada.', v_msg;
    end if;
  end if;

  raise notice 'LISTO: anotar, quitar, «Lista para salir» (una sola deuda, el costo, Listo para salida), «Lista para liquidar» (a la liquidación, sin deuda) y todos los frenos funcionan. Nada de la prueba quedó guardado.';
end
$prueba$;

commit;

notify pgrst, 'reload schema';

-- ─── VERIFICACIÓN — debe salir: tabla = true · columnas = 4 · funciones = 6 · candados = 2 ·
--     anotada = true · daños = 0 · deudas de prueba = 0 ──────────────────────────────────────
select
  to_regclass('public.taller_danos') is not null as tabla,
  (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'taller'
     and column_name in ('danos_nota', 'danos_lista', 'danos_lista_por', 'danos_lista_en')) as columnas_debe_ser_4,
  (select count(*) from pg_proc where pronamespace = 'public'::regnamespace
     and proname in ('taller_hoja_danos', 'taller_anotar_dano', 'taller_quitar_dano', 'taller_nota_danos',
                     'taller_lista_para_salir', 'taller_lista_para_liquidar')) as funciones_debe_ser_6,
  (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects'
     and policyname in ('auxiliar_no_abre_archivos', 'auxiliar_sube_solo_visitas')
     and coalesce(qual, with_check) like '%taller/%/danos/%') as candados_debe_ser_2,
  exists (select 1 from public.migraciones_aplicadas where numero = 230) as anotada,
  (select count(*) from public.taller_danos) as danos_debe_ser_0,
  (select count(*) from public.deudas where descripcion like '%PRUEBA 230%') as deudas_de_prueba_debe_ser_0;

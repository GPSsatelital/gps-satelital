-- ════════════════════════════════════════════════════════════════════════════════════════════════
-- 216 — ACTA DE ENTREGA Y RECIBO DE LA MOTO (D-066, 7-nov-2026)
--        (pedido del dueño: «vamos a firmar un acta de entrega y un acta de recibimiento [...] para que si
--        hay algún inconveniente legal se pueda demostrar quién fue responsable del vehículo y en qué tiempo»)
--
-- QUÉ CREA: la tabla `actas_vehiculo`. Una fila cada vez que la moto cambia de manos fuera del asistente
-- del contrato (ese conserva su acta de la mig 202):
--   · la moto vuelve a la empresa (`sentido = 'recibe'`): recolección por mora, entrega voluntaria,
--     liquidación con el contrato activo, devolución de la moto prestada;
--   · la moto sale hacia el cliente (`sentido = 'entrega'`): devolución de su moto, préstamo de reemplazo.
-- Cada acta cuelga de la recepción que documenta (`recepcion_id`) y guarda en `detalle` una FOTO de lo que
-- se firmó: si mañana alguien edita la recepción, el acta sigue diciendo lo mismo.
--
-- LO QUE PONE LA BASE, NO EL CELULAR (para que nadie lo pueda acomodar):
--   · el número: consecutivo SIN HUECOS. Con candado: si una operación falla, su número no se pierde.
--   · la hora (`created_at`). En un recibo, la hora en que la moto pasó a la empresa (`tenencia_hasta`);
--     en una entrega, la hora en que pasó al cliente (`tenencia_desde`).
--   · quién la registró (`registrado_por` = la sesión que la guarda).
--   · el código de verificación: sale de los datos del acta; va impreso en el papel y en el tiquete.
--
-- EL CANDADO: un acta guardada no se cambia ni se borra. Lo único que se puede hacer después:
--   · ponerle su PDF, UNA sola vez;
--   · anularla: solo ADMIN o ADMIN_PRINCIPAL, con un motivo de al menos 10 letras. La anulada sigue a la vista.
-- Y una sola acta vigente por recepción: la base frena el doble toque y el «no sé si se guardó, lo hago otra vez».
--
-- PERMISOS: los mismos de `recepciones_vehiculo` (mig 035 + mig 100): ADMIN, ADMIN_PRINCIPAL y SECRETARIA
-- todo; SUBADMIN solo las de sus motos; ANALISTA solo leer. Diferencia a propósito: nadie puede borrar.
-- Los archivos (firma y PDF) van al bucket `documentos`, que ya deja subir a esos roles (mig 162).
--
-- LA PRUEBA VA ADENTRO: se guarda un acta de prueba y se intenta cambiarla, ponerle dos PDF, anularla sin
-- ser ADMIN, guardarle una segunda a la misma recepción y borrarla. Todo eso tiene que ser rechazado. Lo que
-- la prueba guarda se deshace. Si algo no se comporta así, la migración entera se deshace sola.
--
-- NO TOCA: ninguna tabla que ya existe, ni la plata, ni la cartera, ni ZALA.
--
-- CÓMO DESHACERLA (solo mientras no haya actas reales):
--   drop table if exists public.actas_vehiculo;
--   drop function if exists public.acta_vehiculo_nace(), public.acta_vehiculo_no_se_cambia(),
--     public.acta_vehiculo_no_se_borra();
--   delete from public.migraciones_aplicadas where numero = 216;
-- ════════════════════════════════════════════════════════════════════════════════════════════════

begin;

-- 1. LA TABLA ───────────────────────────────────────────────────────────────────────────────────
create table if not exists public.actas_vehiculo (
  id               uuid primary key default gen_random_uuid(),
  numero           integer not null unique,
  codigo           text not null unique,
  sentido          text not null check (sentido in ('recibe', 'entrega')),
  motivo           text not null check (motivo in ('retencion_mora', 'entrega_voluntaria', 'liquidacion',
                     'prestamo_entrega', 'prestamo_devolucion', 'devolucion_cliente', 'otro')),
  recepcion_id     uuid not null references public.recepciones_vehiculo(id),
  moto_id          uuid not null references public.motos(id),
  contrato_id      uuid references public.contratos(id),
  cliente_id       uuid references public.clientes(id),
  persona          text not null check (persona in ('cliente', 'otra', 'nadie')),
  persona_nombre   text,
  firmo            boolean not null default false,
  firma_url        text,
  huella_url       text,
  km               integer check (km >= 0),
  km_anterior      integer check (km_anterior >= 0),
  tenencia_desde   timestamptz,
  tenencia_hasta   timestamptz,
  detalle          jsonb not null default '{}'::jsonb check (jsonb_typeof(detalle) = 'object'),
  ubicacion        jsonb,
  pdf_url          text,
  registrado_por   uuid references public.profiles(id),
  created_at       timestamptz not null default now(),
  anulada_at       timestamptz,
  anulada_por      uuid references public.profiles(id),
  motivo_anulacion text,
  constraint actas_firma_solo_del_cliente  check (not firmo or (persona = 'cliente' and firma_url is not null)),
  constraint actas_huella_solo_si_firmo    check (huella_url is null or firmo),
  constraint actas_otra_persona_con_nombre check (persona <> 'otra' or length(btrim(coalesce(persona_nombre, ''))) >= 3),
  constraint actas_entrega_a_alguien       check (sentido <> 'entrega' or persona <> 'nadie'),
  constraint actas_tiempo_en_orden         check (tenencia_desde is null or tenencia_hasta is null
                                                  or tenencia_desde <= tenencia_hasta)
);

comment on table public.actas_vehiculo is
  'Acta de entrega y recibo de la moto (D-066, mig 216). Una por cada vez que la moto cambia de manos fuera '
  'del asistente del contrato. No se cambia ni se borra: solo se le pone el PDF una vez y se anula con motivo.';
comment on column public.actas_vehiculo.sentido is
  'recibe = la moto vuelve a la empresa · entrega = la moto sale hacia el cliente.';
comment on column public.actas_vehiculo.persona is
  'Quién estuvo en el cambio de manos: cliente (firma o se negó) · otra (la entregó o la recibió otra persona; '
  'firma solo la empresa) · nadie (no había nadie; firma solo la empresa, con las fotos).';
comment on column public.actas_vehiculo.huella_url is
  'La huella que el cliente dejó al registrarse (clientes.autorizacion_datos_huella_url). Solo si firmó.';
comment on column public.actas_vehiculo.tenencia_desde is
  'Desde cuándo el cliente tenía la moto. En un recibo lo calcula la app; en una entrega lo pone la base (ahora).';
comment on column public.actas_vehiculo.tenencia_hasta is
  'Hasta cuándo el cliente tuvo la moto. En un recibo lo pone la base (ahora); en una entrega queda vacío.';
comment on column public.actas_vehiculo.detalle is
  'Foto de lo que se firmó: datos del cliente, la moto y el contrato, estado, daños, llave, fotos, lista de '
  'chequeo, objetos del cliente, cómo estaba la vez anterior y la versión del texto. El PDF sale solo de aquí.';
comment on column public.actas_vehiculo.ubicacion is
  'Dónde se hizo: {lat, lng, precision_m} del celular. Vacío si el aparato no la dio.';

create unique index if not exists actas_una_vigente_por_recepcion
  on public.actas_vehiculo (recepcion_id) where anulada_at is null;
create index if not exists actas_por_moto on public.actas_vehiculo (moto_id, created_at desc);
create index if not exists actas_por_contrato on public.actas_vehiculo (contrato_id, created_at desc);

-- 2. AL NACER: número, hora, quién y código los pone la base ──────────────────────────────────────
create or replace function public.acta_vehiculo_nace()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_ya   integer;
  v_hash text;
begin
  -- El candado hace esperar al que llega al mismo tiempo: así el número no se repite ni deja huecos.
  perform pg_advisory_xact_lock(hashtext('actas_vehiculo:numero'));

  select numero into v_ya
    from public.actas_vehiculo
   where recepcion_id = new.recepcion_id and anulada_at is null
   limit 1;
  if found then
    raise exception 'Esa recepción ya tiene su acta (N.º %). No se guardó otra.', v_ya;
  end if;

  select coalesce(max(numero), 0) + 1 into new.numero from public.actas_vehiculo;

  new.created_at     := now();
  new.registrado_por := coalesce(auth.uid(), new.registrado_por);
  if new.sentido = 'recibe' then
    new.tenencia_hasta := now();
    if new.tenencia_desde is not null and new.tenencia_desde > now() then
      raise exception 'El acta dice que el cliente tiene la moto desde una fecha que todavía no llega.';
    end if;
  else
    new.tenencia_desde := now();
    new.tenencia_hasta := null;
  end if;

  -- Nace sin PDF y sin anular: eso solo se hace después, con las reglas del paso 3.
  new.pdf_url          := null;
  new.anulada_at       := null;
  new.anulada_por      := null;
  new.motivo_anulacion := null;

  v_hash := upper(md5(concat_ws('|', new.id, new.numero, new.created_at, new.sentido, new.motivo,
                                new.recepcion_id, new.moto_id, new.contrato_id, new.cliente_id, new.km,
                                new.tenencia_desde, new.tenencia_hasta, new.persona, new.firmo)));
  new.codigo := substr(v_hash, 1, 4) || '-' || substr(v_hash, 5, 4);
  return new;
end $$;

drop trigger if exists trg_a0_acta_nace on public.actas_vehiculo;
create trigger trg_a0_acta_nace
  before insert on public.actas_vehiculo
  for each row execute function public.acta_vehiculo_nace();

-- 3. DESPUÉS: solo el PDF (una vez) y la anulación (ADMIN o ADMIN_PRINCIPAL, con motivo) ─────────────
create or replace function public.acta_vehiculo_no_se_cambia()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_libres constant text[] := array['pdf_url', 'anulada_at', 'anulada_por', 'motivo_anulacion'];
begin
  if (to_jsonb(new) - v_libres) is distinct from (to_jsonb(old) - v_libres) then
    raise exception 'Un acta guardada no se cambia. Si tiene un error, se anula con un motivo y se hace otra.';
  end if;

  if new.pdf_url is distinct from old.pdf_url and (old.pdf_url is not null or new.pdf_url is null) then
    raise exception 'El PDF del acta ya quedó guardado y no se reemplaza.';
  end if;

  if old.anulada_at is not null then
    if (new.anulada_at, new.anulada_por, new.motivo_anulacion)
       is distinct from (old.anulada_at, old.anulada_por, old.motivo_anulacion) then
      raise exception 'Esta acta ya está anulada.';
    end if;
  elsif new.anulada_at is not null or new.anulada_por is not null or new.motivo_anulacion is not null then
    if coalesce(public.mi_rol(), '') not in ('ADMIN', 'ADMIN_PRINCIPAL') then
      raise exception 'Solo el ADMIN o el ADMIN_PRINCIPAL pueden anular un acta.';
    end if;
    if length(btrim(coalesce(new.motivo_anulacion, ''))) < 10 then
      raise exception 'Para anular el acta hay que escribir el motivo (al menos 10 letras).';
    end if;
    new.anulada_at       := now();
    new.anulada_por      := auth.uid();
    new.motivo_anulacion := btrim(new.motivo_anulacion);
  end if;
  return new;
end $$;

drop trigger if exists trg_a0_acta_no_se_cambia on public.actas_vehiculo;
create trigger trg_a0_acta_no_se_cambia
  before update on public.actas_vehiculo
  for each row execute function public.acta_vehiculo_no_se_cambia();

create or replace function public.acta_vehiculo_no_se_borra()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  raise exception 'Un acta no se borra. Si tiene un error, se anula con un motivo y sigue a la vista.';
end $$;

drop trigger if exists trg_a0_acta_no_se_borra on public.actas_vehiculo;
create trigger trg_a0_acta_no_se_borra
  before delete on public.actas_vehiculo
  for each row execute function public.acta_vehiculo_no_se_borra();

-- 4. PERMISOS: los de la recepción, sin borrar ──────────────────────────────────────────────────
alter table public.actas_vehiculo enable row level security;
revoke all on public.actas_vehiculo from anon;
revoke all on public.actas_vehiculo from authenticated;
grant select, insert, update on public.actas_vehiculo to authenticated;

drop policy if exists "Actas: leer (staff + subadmin sus motos)" on public.actas_vehiculo;
create policy "Actas: leer (staff + subadmin sus motos)"
  on public.actas_vehiculo for select to authenticated
  using (
    public.mi_rol() in ('ADMIN','ADMIN_PRINCIPAL','SECRETARIA')
    or (public.mi_rol() = 'SUBADMIN' and moto_id in (select public.mis_moto_ids_subadmin()))
  );

drop policy if exists "Actas: guardar (staff + subadmin sus motos)" on public.actas_vehiculo;
create policy "Actas: guardar (staff + subadmin sus motos)"
  on public.actas_vehiculo for insert to authenticated
  with check (
    public.mi_rol() in ('ADMIN','ADMIN_PRINCIPAL','SECRETARIA')
    or (public.mi_rol() = 'SUBADMIN' and moto_id in (select public.mis_moto_ids_subadmin()))
  );

-- El UPDATE solo existe para ponerle el PDF y para anular; el paso 3 frena todo lo demás.
drop policy if exists "Actas: PDF y anular (staff + subadmin sus motos)" on public.actas_vehiculo;
create policy "Actas: PDF y anular (staff + subadmin sus motos)"
  on public.actas_vehiculo for update to authenticated
  using (
    public.mi_rol() in ('ADMIN','ADMIN_PRINCIPAL','SECRETARIA')
    or (public.mi_rol() = 'SUBADMIN' and moto_id in (select public.mis_moto_ids_subadmin()))
  )
  with check (
    public.mi_rol() in ('ADMIN','ADMIN_PRINCIPAL','SECRETARIA')
    or (public.mi_rol() = 'SUBADMIN' and moto_id in (select public.mis_moto_ids_subadmin()))
  );

drop policy if exists "Analista: solo lectura" on public.actas_vehiculo;
create policy "Analista: solo lectura"
  on public.actas_vehiculo for select to authenticated
  using (public.mi_rol() = 'ANALISTA');

-- 5. COMPROBACIÓN DE LA FORMA: candado prendido, 4 permisos, ninguno deja borrar ───────────────────
do $$
declare
  v_n integer;
begin
  if not (select relrowsecurity from pg_class where oid = 'public.actas_vehiculo'::regclass) then
    raise exception 'ABORTA: la tabla de actas quedó sin RLS.';
  end if;
  select count(*) into v_n from pg_policies where schemaname = 'public' and tablename = 'actas_vehiculo';
  if v_n <> 4 then
    raise exception 'ABORTA: la tabla de actas tiene % permisos y deben ser 4.', v_n;
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'actas_vehiculo'
              and cmd in ('DELETE', 'ALL')) then
    raise exception 'ABORTA: quedó un permiso que deja borrar actas.';
  end if;
  if has_table_privilege('anon', 'public.actas_vehiculo', 'select') then
    raise exception 'ABORTA: alguien sin sesión podría leer las actas.';
  end if;
  if has_table_privilege('authenticated', 'public.actas_vehiculo', 'delete') then
    raise exception 'ABORTA: la app podría borrar actas.';
  end if;
  select count(*) into v_n from pg_trigger
   where tgrelid = 'public.actas_vehiculo'::regclass and not tgisinternal;
  if v_n <> 3 then
    raise exception 'ABORTA: la tabla de actas tiene % candados y deben ser 3.', v_n;
  end if;
end $$;

-- 6. LA PRUEBA: todo lo que no se puede hacer, se intenta, y tiene que ser rechazado ──────────────
do $$
declare
  v_rec  record;
  v_acta public.actas_vehiculo;
  v_max  integer;
  v_msg  text;
begin
  select id, moto_id into v_rec from public.recepciones_vehiculo
   where moto_id is not null order by created_at desc limit 1;
  if not found then
    raise exception 'ABORTA: no hay ninguna recepción para hacer la prueba.';
  end if;
  select coalesce(max(numero), 0) into v_max from public.actas_vehiculo;

  begin
    insert into public.actas_vehiculo (sentido, motivo, recepcion_id, moto_id, persona, firmo, km, tenencia_desde)
    values ('recibe', 'otro', v_rec.id, v_rec.moto_id, 'nadie', false, 1000, now() - interval '3 days')
    returning * into v_acta;

    if v_acta.numero <> v_max + 1 then
      raise exception 'FALLO-PRUEBA: el número salió % y tocaba %', v_acta.numero, v_max + 1;
    end if;
    if v_acta.codigo !~ '^[0-9A-F]{4}-[0-9A-F]{4}$' then
      raise exception 'FALLO-PRUEBA: el código salió %', v_acta.codigo;
    end if;
    if v_acta.tenencia_hasta is distinct from now() then
      raise exception 'FALLO-PRUEBA: la hora del recibo no la puso la base';
    end if;

    -- a) cambiarle un dato
    begin
      update public.actas_vehiculo set km = 2000 where id = v_acta.id;
      raise exception 'FALLO-PRUEBA: dejó cambiar los kilómetros';
    exception when others then
      v_msg := sqlerrm;
      if v_msg like 'FALLO-PRUEBA%' then raise; end if;
      if v_msg not like 'Un acta guardada no se cambia%' then
        raise exception 'FALLO-PRUEBA (cambiar): otro error: %', v_msg;
      end if;
    end;

    -- b) el PDF va una sola vez
    update public.actas_vehiculo set pdf_url = 'actas/prueba-216/acta.pdf' where id = v_acta.id;
    begin
      update public.actas_vehiculo set pdf_url = 'actas/prueba-216/otra.pdf' where id = v_acta.id;
      raise exception 'FALLO-PRUEBA: dejó reemplazar el PDF';
    exception when others then
      v_msg := sqlerrm;
      if v_msg like 'FALLO-PRUEBA%' then raise; end if;
      if v_msg not like 'El PDF del acta ya quedó guardado%' then
        raise exception 'FALLO-PRUEBA (PDF): otro error: %', v_msg;
      end if;
    end;

    -- c) anularla sin ser ADMIN (el editor SQL no tiene rol de la app)
    begin
      update public.actas_vehiculo set motivo_anulacion = 'Prueba de la migración 216' where id = v_acta.id;
      raise exception 'FALLO-PRUEBA: dejó anular sin ser ADMIN';
    exception when others then
      v_msg := sqlerrm;
      if v_msg like 'FALLO-PRUEBA%' then raise; end if;
      if v_msg not like 'Solo el ADMIN o el ADMIN_PRINCIPAL%' then
        raise exception 'FALLO-PRUEBA (anular): otro error: %', v_msg;
      end if;
    end;

    -- d) una segunda acta para la misma recepción
    begin
      insert into public.actas_vehiculo (sentido, motivo, recepcion_id, moto_id, persona, firmo)
      values ('recibe', 'otro', v_rec.id, v_rec.moto_id, 'nadie', false);
      raise exception 'FALLO-PRUEBA: dejó guardar dos actas de la misma recepción';
    exception when others then
      v_msg := sqlerrm;
      if v_msg like 'FALLO-PRUEBA%' then raise; end if;
      if v_msg not like 'Esa recepción ya tiene su acta%' then
        raise exception 'FALLO-PRUEBA (doble): otro error: %', v_msg;
      end if;
    end;

    -- e) borrarla
    begin
      delete from public.actas_vehiculo where id = v_acta.id;
      raise exception 'FALLO-PRUEBA: dejó borrar el acta';
    exception when others then
      v_msg := sqlerrm;
      if v_msg like 'FALLO-PRUEBA%' then raise; end if;
      if v_msg not like 'Un acta no se borra%' then
        raise exception 'FALLO-PRUEBA (borrar): otro error: %', v_msg;
      end if;
    end;

    raise exception 'PRUEBA-TERMINADA';
  exception when others then
    if sqlerrm <> 'PRUEBA-TERMINADA' then raise; end if;
  end;

  if (select coalesce(max(numero), 0) from public.actas_vehiculo) <> v_max then
    raise exception 'FALLO-PRUEBA: el acta de prueba no se deshizo.';
  end if;
  raise notice 'OK: número y código de la base, no se cambia, el PDF una sola vez, solo el ADMIN anula, una por recepción y no se borra.';
end $$;

select public.registrar_migracion(216, '216_actas_entrega_recibo.sql',
  'Tabla actas_vehiculo: acta de entrega y recibo de la moto (D-066). Número sin huecos, código, hora del '
  'servidor, una vigente por recepción; no se cambia ni se borra; solo ADMIN/ADMIN_PRINCIPAL anulan, con motivo.');

commit;

-- Lo que debe salir abajo: una fila con el número 216.
select numero, archivo, aplicada_en from public.migraciones_aplicadas where numero = 216;

-- ═══════════════════════════════════════════════════════════════════════════════════════════
-- 236 — EXCEPCIÓN DE EDAD: EL ADMINISTRADOR PRINCIPAL PUEDE AUTORIZAR A ALGUIEN DE 18 A 21 (D-099)
--        (4-dic-2026, dueño: «aceptar a alguien por excepción, alguien menor de 22»)
--
-- LO QUE HABÍA: la 233 (D-098, 3-dic) frena a todo el que tenga menos de 22 años, sin excepción,
-- al registrarlo y al hacerle contrato o cederle uno. Al día siguiente llegó un muchacho menor de
-- 22 al que el dueño quiere aceptar, y la app no deja registrarlo.
--
-- LO QUE DECIDIÓ EL DUEÑO (4-dic, pregunta por pregunta):
--   · Un botón en la app, SOLO para el administrador principal, que sirva para este caso y los
--     que vengan (no un arreglo de una sola vez por SQL).
--   · Motivo escrito obligatorio, y queda quién autorizó y cuándo.
--   · Piso de 18: con 17 años o menos no entra nadie, ni autorizado (no puede firmar el contrato
--     ni el pagaré).
--
-- QUÉ HACE:
--   1. Tabla `excepciones_edad`: una autorización por cédula (solo números), con el nombre de la
--      persona y el motivo. QUIÉN y CUÁNDO los pone la base, no la pantalla. Nadie la edita ni la
--      borra: es el rastro.
--   2. Solo el ADMIN_PRINCIPAL la crea (la política Y un disparador, así tampoco entra por fuera
--      de la pantalla). La leen ADMIN_PRINCIPAL, ADMIN y SECRETARIA, que son los que registran
--      clientes y hacen contratos. El auxiliar queda fuera (regla de la 226).
--   3. `problema_ingreso(nacimiento, autorizado, hoy)`: espejo EXACTO de `problemaIngreso()` en
--      src/utils/edad.ts (misma cuenta, mismos textos). Es `problema_nacimiento(…, 'ingreso')`
--      con una sola diferencia: con autorización entra de 18 a 21 años.
--   4. Los dos frenos de la 233, copiados de la base VIVA el 4-dic (idénticos al archivo de la
--      233), cambian UNA línea cada uno: en vez de `problema_nacimiento(…, 'ingreso')` llaman a
--      `problema_ingreso(…, <su cédula está autorizada>)`. Lo de editar la fecha ('dato') no cambia.
--   5. La prueba: la cuenta contra la batería de la pantalla; que sin ser administrador principal
--      no se pueda autorizar; y, como administrador principal, autorizar una cédula, registrar a
--      uno de 21 (entra), a uno de 17 (rebota) y hacerle contrato (entra). Todo eso se deshace.
--      Si algo no da, se detiene y NO guarda nada.
--
--   No toca ningún cliente, contrato, pago ni cifra. Para quien no tenga autorización todo sigue
--   igual que con la 233. ZALA no recibe la autorización (igual que la fecha, D-098).
--
--   ORDEN: esta migración primero y después se publica la app. Al revés no se rompe nada (la app
--   nueva, sin la tabla, no ve autorizaciones y frena como hoy), pero el botón daría error.
--
--   CÓMO VOLVER ATRÁS: volver a correr las secciones 3 y 4 de la 233 (los dos frenos sin
--   autorización). La tabla y `problema_ingreso` pueden quedarse.
-- ═══════════════════════════════════════════════════════════════════════════════════════════

begin;

-- ─── 1. La tabla ────────────────────────────────────────────────────────────────────────────
create table if not exists public.excepciones_edad (
  id uuid primary key default gen_random_uuid(),
  cedula text not null,
  nombre text not null,
  motivo text not null,
  autorizada_por uuid not null references public.profiles(id),
  autorizada_por_nombre text,
  created_at timestamptz not null default now(),
  constraint excepciones_edad_cedula_unica unique (cedula),
  constraint excepciones_edad_cedula_numeros check (cedula ~ '^[0-9]{5,15}$'),
  constraint excepciones_edad_nombre check (btrim(nombre) <> ''),
  constraint excepciones_edad_motivo check (btrim(motivo) <> '')
);

comment on table public.excepciones_edad is
  'D-099 (mig 236): autorizaciones del administrador principal para que entre un cliente de 18 a 21 años. Una por cédula (solo números). Nadie la edita ni la borra.';

-- Quién y cuándo los pone la base. Y aunque la política ya lo exige, el disparador también: así
-- tampoco se puede crear por fuera de la pantalla sin ser administrador principal.
create or replace function public.excepciones_edad_autor()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.mi_rol() is distinct from 'ADMIN_PRINCIPAL' then
    raise exception 'Solo el administrador principal puede autorizar a un menor de 22.'
      using errcode = 'insufficient_privilege';
  end if;
  new.cedula := regexp_replace(coalesce(new.cedula, ''), '\D', '', 'g');
  new.nombre := upper(btrim(coalesce(new.nombre, '')));
  new.motivo := btrim(coalesce(new.motivo, ''));
  new.autorizada_por := auth.uid();
  select p.nombre into new.autorizada_por_nombre from public.profiles p where p.id = auth.uid();
  new.created_at := now();
  return new;
end;
$$;

drop trigger if exists trg_excepciones_edad_autor on public.excepciones_edad;
create trigger trg_excepciones_edad_autor
  before insert on public.excepciones_edad
  for each row execute function public.excepciones_edad_autor();

-- ─── 2. Quién la ve y quién la crea ─────────────────────────────────────────────────────────
alter table public.excepciones_edad enable row level security;
revoke all on public.excepciones_edad from anon;
grant select, insert on public.excepciones_edad to authenticated;
-- Vaciar la tabla (truncate) se salta las políticas: se le quita a la app, igual que editar y borrar.
revoke update, delete, truncate on public.excepciones_edad from authenticated;

drop policy if exists "Excepciones de edad: leen quienes registran" on public.excepciones_edad;
create policy "Excepciones de edad: leen quienes registran"
  on public.excepciones_edad for select to authenticated
  using ((select public.mi_rol()) in ('ADMIN_PRINCIPAL', 'ADMIN', 'SECRETARIA'));

drop policy if exists "Excepciones de edad: solo el administrador principal autoriza" on public.excepciones_edad;
create policy "Excepciones de edad: solo el administrador principal autoriza"
  on public.excepciones_edad for insert to authenticated
  with check ((select public.mi_rol()) = 'ADMIN_PRINCIPAL');

-- Sin políticas de editar ni de borrar: nadie de la app puede cambiarla ni quitarla.

-- Regla de la 226: toda tabla nueva de public lleva `auxiliar_fuera`.
drop policy if exists auxiliar_fuera on public.excepciones_edad;
create policy auxiliar_fuera on public.excepciones_edad as restrictive for all to authenticated
  using ((select public.mi_rol()) is distinct from 'AUXILIAR')
  with check ((select public.mi_rol()) is distinct from 'AUXILIAR');
comment on policy auxiliar_fuera on public.excepciones_edad is
  'D-095 (mig 226): el auxiliar administrativo no toca esta tabla. Toda tabla nueva de public lleva esta política.';

-- ─── 3. La cuenta (espejo de problemaIngreso() en src/utils/edad.ts) ────────────────────────
create or replace function public.problema_ingreso(
  p_nacimiento date,
  p_autorizado boolean,
  p_hoy date default ((now() at time zone 'America/Bogota')::date)
)
returns text
language plpgsql stable
as $$
declare
  v_problema text;
  v_edad int;
  v_cumple date;
begin
  v_problema := public.problema_nacimiento(p_nacimiento, 'ingreso', p_hoy);
  if v_problema is null then
    return null;
  end if;
  -- Sin fecha, futura o de más de 100 años: igual, con o sin autorización.
  if p_nacimiento is null or p_nacimiento > p_hoy then
    return v_problema;
  end if;
  v_edad := public.edad_en_anios(p_nacimiento, p_hoy);
  if v_edad >= 22 then
    return v_problema;
  end if;
  if v_edad >= 18 then
    if coalesce(p_autorizado, false) then
      return null;
    end if;
    return v_problema || ' Solo el administrador principal puede autorizarlo por excepción.';
  end if;
  if not coalesce(p_autorizado, false) then
    return v_problema;
  end if;
  -- Postgres lleva el 29 de febrero al 28 en años no bisiestos; la regla es el 1 de marzo.
  v_cumple := (p_nacimiento + make_interval(years => 18))::date;
  if extract(month from p_nacimiento) = 2 and extract(day from p_nacimiento) = 29
     and extract(day from v_cumple) = 28 then
    v_cumple := v_cumple + 1;
  end if;
  return format('Tiene %s %s: ni con autorización entra antes de los 18. Cumple 18 el %s.',
                v_edad, case when v_edad = 1 then 'año' else 'años' end, to_char(v_cumple, 'DD/MM/YYYY'));
end;
$$;

comment on function public.problema_ingreso(date, boolean, date) is
  'Lo que se exige para entrar sabiendo si el administrador principal autorizó la cédula: con autorización entra de 18 a 21 años. Espejo de problemaIngreso() en src/utils/edad.ts (D-099, mig 236).';

-- ─── 4. Los dos frenos de la 233 (copiados de la base viva el 4-dic) ────────────────────────
-- Única diferencia con la 233, en cada uno: la línea de 'ingreso' pregunta si la cédula está
-- autorizada. El de clientes sigue sin «security definer» (como en la 233): solo registran
-- ADMIN_PRINCIPAL, ADMIN y SECRETARIA, y los tres leen las autorizaciones. Si algún día otro rol
-- registrara sin poder leerlas, el freno no vería la autorización y frenaría (lo seguro).
create or replace function public.clientes_edad_minima()
returns trigger
language plpgsql
set search_path to 'public'
as $function$
declare
  v_problema text;
begin
  if tg_op = 'INSERT' then
    v_problema := public.problema_ingreso(
      new.fecha_nacimiento,
      exists (select 1 from public.excepciones_edad e
               where e.cedula = regexp_replace(coalesce(new.cedula, ''), '\D', '', 'g')));
  elsif new.fecha_nacimiento is distinct from old.fecha_nacimiento then
    v_problema := public.problema_nacimiento(new.fecha_nacimiento, 'dato');
  end if;
  if v_problema is not null then
    raise exception '%', v_problema using errcode = 'check_violation';
  end if;
  return new;
end;
$function$;

create or replace function public.contratos_edad_minima()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_estado text;
  v_nac date;
  v_nombre text;
  v_cedula text;
  v_problema text;
begin
  if tg_op = 'UPDATE' and new.cliente_id is not distinct from old.cliente_id then
    return new;
  end if;
  select c.estado, c.fecha_nacimiento, c.nombre, c.cedula
    into v_estado, v_nac, v_nombre, v_cedula
    from public.clientes c
   where c.id = new.cliente_id;
  -- Solo el que está ENTRANDO. Los activos de antes (cambio de moto, correcciones) no se tocan.
  if v_estado is distinct from 'Aprobado' then
    return new;
  end if;
  v_problema := public.problema_ingreso(
    v_nac,
    exists (select 1 from public.excepciones_edad e
             where e.cedula = regexp_replace(coalesce(v_cedula, ''), '\D', '', 'g')));
  if v_problema is not null then
    raise exception 'No se le puede hacer contrato a %: %', upper(coalesce(v_nombre, 'este cliente')), v_problema
      using errcode = 'check_violation';
  end if;
  return new;
end;
$function$;

select public.registrar_migracion(236, '236_excepcion_edad_menor_22.sql',
  'Excepción de edad: el administrador principal autoriza una cédula, con motivo, para que entre alguien de 18 a 21 años (D-099)');

-- ─── 5. La prueba (si algo no da, NO se guarda nada) ────────────────────────────────────────
do $prueba$
declare
  v_msg text;
  v_hoy date := (now() at time zone 'America/Bogota')::date;
  v_ap uuid;
  v_aprobado uuid;
  v_contrato uuid;
begin
  -- 5a. La misma batería de src/utils/edad.test.ts.
  if public.problema_ingreso('2005-03-15', true, '2026-12-04') is not null then
    raise exception '236 ABORTADA: 21 años con autorización no entra. NO se guardó nada.';
  end if;
  if public.problema_ingreso('2005-03-15', false, '2026-12-04') is distinct from
     'Tiene 21 años: el mínimo es 22. Cumple 22 el 15/03/2027. Solo el administrador principal puede autorizarlo por excepción.' then
    raise exception '236 ABORTADA: el texto de 21 sin autorización no es el de la pantalla. NO se guardó nada.';
  end if;
  if public.problema_ingreso('2008-12-04', true, '2026-12-04') is not null then
    raise exception '236 ABORTADA: 18 justos con autorización no entra. NO se guardó nada.';
  end if;
  if public.problema_ingreso('2008-12-05', true, '2026-12-04') is distinct from
     'Tiene 17 años: ni con autorización entra antes de los 18. Cumple 18 el 05/12/2026.' then
    raise exception '236 ABORTADA: el de 17 con autorización no rebota como en la pantalla. NO se guardó nada.';
  end if;
  if public.problema_ingreso('2008-12-05', false, '2026-12-04') is distinct from
     'Tiene 17 años: el mínimo es 22. Cumple 22 el 05/12/2030.' then
    raise exception '236 ABORTADA: el de 17 sin autorización no da el texto de siempre. NO se guardó nada.';
  end if;
  if public.problema_ingreso('2004-12-04', false, '2026-12-04') is not null
     or public.problema_ingreso('2004-12-04', true, '2026-12-04') is not null then
    raise exception '236 ABORTADA: 22 justos no entra. NO se guardó nada.';
  end if;
  if public.problema_ingreso(null, true, '2026-12-04') is distinct from 'Falta la fecha de nacimiento (está en la cédula).'
     or public.problema_ingreso('2026-12-05', true, '2026-12-04') is distinct from 'La fecha de nacimiento no puede ser después de hoy.'
     or public.problema_ingreso('0199-05-10', true, '2026-12-04') is distinct from 'Revise la fecha de nacimiento: daría 1827 años.' then
    raise exception '236 ABORTADA: la autorización salvó una fecha vacía, futura o de dedo. NO se guardó nada.';
  end if;
  if public.problema_ingreso('2008-02-29', true, '2026-02-28') is distinct from
     'Tiene 17 años: ni con autorización entra antes de los 18. Cumple 18 el 01/03/2026.'
     or public.problema_ingreso('2008-02-29', true, '2026-03-01') is not null then
    raise exception '236 ABORTADA: el 29 de febrero no cumple 18 el 1 de marzo. NO se guardó nada.';
  end if;

  -- 5b. Sin ser administrador principal no se puede autorizar (aquí no hay sesión: mi_rol() es nulo).
  v_msg := null;
  begin
    insert into public.excepciones_edad (cedula, nombre, motivo) values ('0000000236', 'PRUEBA MIG 236', 'prueba');
  exception when others then v_msg := sqlerrm;
  end;
  if v_msg is distinct from 'Solo el administrador principal puede autorizar a un menor de 22.' then
    raise exception '236 ABORTADA: se pudo autorizar sin ser administrador principal (dijo: %). NO se guardó nada.', coalesce(v_msg, 'nada, entró');
  end if;

  -- 5c. Registrar a uno de 21 sin autorización: rebota y dice quién puede autorizarlo.
  v_msg := null;
  begin
    insert into public.clientes (nombre, cedula, direccion, telefono, fecha_nacimiento)
    values ('PRUEBA MIG 236', '0000000236', 'PRUEBA', '0000000000', (v_hoy - make_interval(years => 21))::date);
  exception when others then v_msg := sqlerrm;
  end;
  if v_msg is null or v_msg not like 'Tiene 21 años: el mínimo es 22.%Solo el administrador principal puede autorizarlo por excepción.' then
    raise exception '236 ABORTADA: registrar a uno de 21 sin autorización no rebotó como debía (dijo: %). NO se guardó nada.', coalesce(v_msg, 'nada, entró');
  end if;

  -- 5d. Lo de la 233 sigue: hacerle contrato o cederle uno a un aprobado sin fecha rebota.
  select id into v_aprobado from public.clientes
   where estado = 'Aprobado' and fecha_nacimiento is null order by created_at limit 1;
  if v_aprobado is null then
    raise notice 'Sin aprobados sin fecha: se salta la prueba del contrato y de la cesión.';
  else
    v_msg := null;
    begin
      insert into public.contratos (cliente_id) values (v_aprobado);
    exception when others then v_msg := sqlerrm;
    end;
    if v_msg is null or v_msg not like 'No se le puede hacer contrato a %Falta la fecha de nacimiento%' then
      raise exception '236 ABORTADA: el contrato a un aprobado sin fecha no rebotó como debía (dijo: %). NO se guardó nada.', coalesce(v_msg, 'nada, se creó');
    end if;

    select id into v_contrato from public.contratos where estado = 'Activo' order by created_at limit 1;
    v_msg := null;
    begin
      update public.contratos set cliente_id = v_aprobado where id = v_contrato;
    exception when others then v_msg := sqlerrm;
    end;
    if v_msg is null or v_msg not like 'No se le puede hacer contrato a %Falta la fecha de nacimiento%' then
      raise exception '236 ABORTADA: la cesión a un aprobado sin fecha no rebotó como debía (dijo: %). NO se guardó nada.', coalesce(v_msg, 'nada, cambió de dueño');
    end if;
  end if;

  -- 5e. De ÚLTIMO (trampa de la 231: después de hacerse pasar por un usuario, esa variable queda
  --     vacía hasta el final de la transacción). Como administrador principal y con sus permisos
  --     de la app: autoriza, registra al de 21 (entra), al de 17 (rebota) y le hace contrato al de
  --     21 (entra). Al final se lanza 'PRUEBA_236_OK' para deshacer todo el bloque.
  select id into v_ap from public.profiles where role = 'ADMIN_PRINCIPAL' order by created_at limit 1;
  if v_ap is null then
    raise exception '236 ABORTADA: no hay ningún administrador principal para la prueba. NO se guardó nada.';
  end if;
  v_msg := null;
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', v_ap, 'role', 'authenticated')::text, true);
    perform set_config('request.jwt.claim.sub', v_ap::text, true);
    set local role authenticated;

    insert into public.excepciones_edad (cedula, nombre, motivo)
    values ('0.000.000.236', 'prueba mig 236', '  prueba de la migración 236  ');
    if not exists (select 1 from public.excepciones_edad
                    where cedula = '0000000236' and nombre = 'PRUEBA MIG 236'
                      and motivo = 'prueba de la migración 236' and autorizada_por = v_ap) then
      raise exception 'la autorización no quedó con la cédula en números, el nombre en mayúscula y quién la dio';
    end if;

    insert into public.clientes (nombre, cedula, direccion, telefono, fecha_nacimiento)
    values ('PRUEBA MIG 236', '0000000236', 'PRUEBA', '0000000000', (v_hoy - make_interval(years => 21))::date)
    returning id into v_aprobado;

    begin
      insert into public.clientes (nombre, cedula, direccion, telefono, fecha_nacimiento)
      values ('PRUEBA MIG 236 B', '0000000236', 'PRUEBA', '0000000000', (v_hoy - make_interval(years => 17))::date);
      raise exception 'el de 17 años entró con autorización';
    exception when check_violation then
      if sqlerrm not like 'Tiene 17 años: ni con autorización entra antes de los 18.%' then
        raise exception 'el de 17 rebotó con otro texto: %', sqlerrm;
      end if;
    end;

    update public.clientes set estado = 'Aprobado' where id = v_aprobado;
    if not found then
      raise notice 'No se pudo poner Aprobado al de prueba: se salta la prueba del contrato con autorización.';
    else
      begin
        insert into public.contratos (cliente_id) values (v_aprobado);
      exception when others then
        -- Puede rebotar por OTRA regla del contrato (columnas que pide); lo único que no puede es
        -- rebotar por la edad.
        if sqlerrm like 'No se le puede hacer contrato a %' then
          raise exception 'el contrato al de 21 autorizado rebotó por la edad: %', sqlerrm;
        end if;
      end;
    end if;

    raise exception 'PRUEBA_236_OK';
  exception when others then v_msg := sqlerrm;
  end;
  if v_msg is distinct from 'PRUEBA_236_OK' then
    raise exception '236 ABORTADA: con autorización la prueba falló (%). NO se guardó nada.', v_msg;
  end if;

  raise notice 'LISTO: la cuenta da igual que la pantalla; solo el administrador principal autoriza; con autorización entra el de 21 y no el de 17; sin ella todo sigue como en la 233. Nada de la prueba quedó guardado.';
end
$prueba$;

commit;

-- ─── VERIFICACIÓN — debe salir: tabla = true · politicas = 3 · frenos = 2 · anotada = true · prueba = 0 · 0 ───
select
  exists (select 1 from information_schema.tables
           where table_schema = 'public' and table_name = 'excepciones_edad') as tabla,
  (select count(*) from pg_policies where schemaname = 'public' and tablename = 'excepciones_edad') as politicas_debe_ser_3,
  (select count(*) from pg_trigger
    where not tgisinternal and tgname in ('trg_clientes_edad_minima', 'trg_contratos_edad_minima')) as frenos_debe_ser_2,
  exists (select 1 from public.migraciones_aplicadas where numero = 236) as anotada,
  (select count(*) from public.clientes where cedula = '0000000236') as clientes_de_prueba_debe_ser_0,
  (select count(*) from public.excepciones_edad) as autorizaciones_debe_ser_0;

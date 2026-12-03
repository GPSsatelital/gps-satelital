-- ═══════════════════════════════════════════════════════════════════════════════════════════
-- 233 — EDAD MÍNIMA: EL CLIENTE DEBE TENER 22 AÑOS O MÁS PARA INGRESAR (D-098)
--        (3-dic-2026, dueño: «ahora uno de los requisitos es que deben ser igual o mayores a 22 años»)
--
-- LO QUE SE ENCONTRÓ: la fecha de nacimiento no existía (ni en la base ni en la app). Medido el
-- 3-dic: 501 clientes — 367 activos, 122 retirados, 1 egresado, 4 rechazados y 7 en camino sin
-- moto (4 aprobados, 2 pendientes de evaluación, 1 listo para visita). Ninguno de los 4 aprobados
-- tiene un contrato a medio hacer.
--
-- LO QUE DECIDIÓ EL DUEÑO (3-dic, pregunta por pregunta):
--   · Frena AL REGISTRAR: un menor de 22 no se guarda (no se gastan visita ni documentos).
--   · La fecha es OBLIGATORIA al registrar. Sale de la cédula.
--   · Los de antes: activos y retirados quedan sin fecha, se llena al editar y no frena nada. A
--     los que todavía no tienen moto se les pide ANTES del contrato.
--   · SIN EXCEPCIÓN para nadie.
--   · Solo el cliente: la acompañante no tiene mínimo ni se le pide la fecha.
--   · Los clientes ya no se importan por Excel: entran solo por el registro de la app.
--
-- QUÉ HACE:
--   1. `clientes.fecha_nacimiento` (date, sin hora). Puede quedar vacía: los 501 de antes no la
--      tienen. La edad NO se guarda: se calcula cada vez, así nunca queda vieja.
--   2. `edad_en_anios(nacimiento, hoy)` y `problema_nacimiento(nacimiento, modo, hoy)`: espejo
--      EXACTO de `src/utils/edad.ts` (misma cuenta y mismos textos). Si se toca una, se toca la otra.
--      El nacido un 29 de febrero cumple el 1 de marzo en los años que no son bisiestos.
--   3. FRENO AL CREAR UN CLIENTE: sin fecha, con fecha futura, de más de 100 años (error de dedo)
--      o con menos de 22 años, no entra — venga de la pantalla o de donde sea.
--      Al EDITAR la fecha de uno que ya existe: puede quedar vacía y no hay mínimo (ya entró),
--      pero si se escribe tiene que ser creíble (ni futura ni de más de 100 años).
--   4. FRENO AL HACER UN CONTRATO O RECIBIR UNA CESIÓN: si el cliente está «Aprobado» (es decir,
--      está entrando) y no tiene la fecha o tiene menos de 22, el contrato no se crea y la cesión
--      no cambia de dueño. Los clientes activos NO se tocan: sus cambios de contrato y las
--      correcciones por SQL siguen igual.
--   5. LA PRUEBA: compara la cuenta con los casos de la batería de la pantalla, intenta registrar
--      a uno de 21 años y a uno sin fecha (deben rebotar), e intenta hacerle contrato y cederle
--      uno a un aprobado sin fecha (deben rebotar). Si algo no da, se detiene y NO guarda nada.
--
--   No toca ningún cliente, contrato, pago ni cifra. No cambia ninguna regla que ya existía: el
--   guardián de clientes de antes (`trg_clientes_estado_guard`) queda igual; estos son aparte.
--   ZALA no recibe la fecha (dato personal que no usa para cobrar; D-098).
--
--   🔴 ORDEN: esta migración se corre y ENSEGUIDA se publica la app. Al revés, registrar clientes
--   fallaría («column fecha_nacimiento does not exist»); y entre una y otra, la app vieja no puede
--   registrar clientes (no manda la fecha y la base ya la exige).
--
--   CÓMO VOLVER ATRÁS: quitar los dos frenos; la columna y las funciones pueden quedarse.
--     drop trigger if exists trg_clientes_edad_minima on public.clientes;
--     drop trigger if exists trg_contratos_edad_minima on public.contratos;
-- ═══════════════════════════════════════════════════════════════════════════════════════════

begin;

-- ─── 1. La columna ──────────────────────────────────────────────────────────────────────────
alter table public.clientes add column if not exists fecha_nacimiento date;

comment on column public.clientes.fecha_nacimiento is
  'Fecha de nacimiento (de la cédula). Obligatoria al registrar desde el 3-dic-2026 (D-098, mig 233); los clientes de antes la tienen vacía. La edad no se guarda: se calcula con edad_en_anios().';

-- ─── 2. La cuenta (espejo de src/utils/edad.ts) ─────────────────────────────────────────────
create or replace function public.edad_en_anios(p_nacimiento date, p_hoy date)
returns integer
language sql immutable
as $$
  select extract(year from p_hoy)::int - extract(year from p_nacimiento)::int
       - case when extract(month from p_hoy) * 100 + extract(day from p_hoy)
                 < extract(month from p_nacimiento) * 100 + extract(day from p_nacimiento)
              then 1 else 0 end
$$;

comment on function public.edad_en_anios(date, date) is
  'Años cumplidos a p_hoy. Espejo de edadEnAnios() en src/utils/edad.ts (D-098, mig 233).';

-- p_modo 'ingreso' = registrar, contrato, cesión (obligatoria y 22 o más).
-- p_modo 'dato'    = editar a uno de antes (puede ir vacía; si se escribe, creíble).
create or replace function public.problema_nacimiento(
  p_nacimiento date,
  p_modo text,
  p_hoy date default ((now() at time zone 'America/Bogota')::date)
)
returns text
language plpgsql stable
as $$
declare
  v_edad int;
  v_cumple date;
begin
  if p_nacimiento is null then
    return case when p_modo = 'ingreso' then 'Falta la fecha de nacimiento (está en la cédula).' end;
  end if;
  if p_nacimiento > p_hoy then
    return 'La fecha de nacimiento no puede ser después de hoy.';
  end if;
  v_edad := public.edad_en_anios(p_nacimiento, p_hoy);
  if v_edad > 100 then
    return format('Revise la fecha de nacimiento: daría %s años.', v_edad);
  end if;
  if p_modo = 'ingreso' and v_edad < 22 then
    -- Postgres lleva el 29 de febrero al 28 en años no bisiestos; la regla es el 1 de marzo.
    v_cumple := (p_nacimiento + make_interval(years => 22))::date;
    if extract(month from p_nacimiento) = 2 and extract(day from p_nacimiento) = 29
       and extract(day from v_cumple) = 28 then
      v_cumple := v_cumple + 1;
    end if;
    return format('Tiene %s %s: el mínimo es 22. Cumple 22 el %s.',
                  v_edad, case when v_edad = 1 then 'año' else 'años' end, to_char(v_cumple, 'DD/MM/YYYY'));
  end if;
  return null;
end;
$$;

comment on function public.problema_nacimiento(date, text, date) is
  'Qué tiene de malo la fecha de nacimiento, o null. Espejo de problemaNacimiento() en src/utils/edad.ts (D-098, mig 233).';

-- ─── 3. Freno al crear (y al corregir la fecha de) un cliente ───────────────────────────────
create or replace function public.clientes_edad_minima()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_problema text;
begin
  if tg_op = 'INSERT' then
    v_problema := public.problema_nacimiento(new.fecha_nacimiento, 'ingreso');
  elsif new.fecha_nacimiento is distinct from old.fecha_nacimiento then
    v_problema := public.problema_nacimiento(new.fecha_nacimiento, 'dato');
  end if;
  if v_problema is not null then
    raise exception '%', v_problema using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_clientes_edad_minima on public.clientes;
create trigger trg_clientes_edad_minima
  before insert or update of fecha_nacimiento on public.clientes
  for each row execute function public.clientes_edad_minima();

-- ─── 4. Freno al hacer un contrato o ceder uno a un cliente que está entrando ───────────────
-- security definer para leer al cliente aunque la RLS de quien guarda no lo deje ver: si no lo
-- viera, el freno se saltaría callado. Una función de trigger no se puede llamar como RPC.
create or replace function public.contratos_edad_minima()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estado text;
  v_nac date;
  v_nombre text;
  v_problema text;
begin
  if tg_op = 'UPDATE' and new.cliente_id is not distinct from old.cliente_id then
    return new;
  end if;
  select c.estado, c.fecha_nacimiento, c.nombre
    into v_estado, v_nac, v_nombre
    from public.clientes c
   where c.id = new.cliente_id;
  -- Solo el que está ENTRANDO. Los activos de antes (cambio de moto, correcciones) no se tocan.
  if v_estado is distinct from 'Aprobado' then
    return new;
  end if;
  v_problema := public.problema_nacimiento(v_nac, 'ingreso');
  if v_problema is not null then
    raise exception 'No se le puede hacer contrato a %: %', upper(coalesce(v_nombre, 'este cliente')), v_problema
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_contratos_edad_minima on public.contratos;
create trigger trg_contratos_edad_minima
  before insert or update of cliente_id on public.contratos
  for each row execute function public.contratos_edad_minima();

select public.registrar_migracion(233, '233_edad_minima_22.sql',
  'Edad mínima de 22 años para ingresar: fecha de nacimiento obligatoria al registrar y freno al hacer contrato o ceder a un aprobado (D-098)');

-- ─── 5. La prueba (si algo no da, NO se guarda nada) ────────────────────────────────────────
do $prueba$
declare
  v_msg text;
  v_hoy date := (now() at time zone 'America/Bogota')::date;
  v_aprobado uuid;
  v_contrato uuid;
begin
  -- 5a. La misma batería de src/utils/edad.test.ts.
  if public.edad_en_anios('2004-12-03', '2026-12-03') <> 22 then raise exception '233 ABORTADA: cumple hoy no da 22. NO se guardó nada.'; end if;
  if public.edad_en_anios('2004-12-04', '2026-12-03') <> 21 then raise exception '233 ABORTADA: cumple mañana no da 21. NO se guardó nada.'; end if;
  if public.edad_en_anios('2004-02-29', '2026-02-28') <> 21 then raise exception '233 ABORTADA: 29-feb el 28-feb no da 21. NO se guardó nada.'; end if;
  if public.edad_en_anios('2004-02-29', '2026-03-01') <> 22 then raise exception '233 ABORTADA: 29-feb el 1-mar no da 22. NO se guardó nada.'; end if;
  if public.problema_nacimiento('2004-12-04', 'ingreso', '2026-12-03') is distinct from 'Tiene 21 años: el mínimo es 22. Cumple 22 el 04/12/2026.' then
    raise exception '233 ABORTADA: el texto de 21 años no es el de la pantalla. NO se guardó nada.';
  end if;
  if public.problema_nacimiento('2004-02-29', 'ingreso', '2026-02-28') is distinct from 'Tiene 21 años: el mínimo es 22. Cumple 22 el 01/03/2026.' then
    raise exception '233 ABORTADA: el 29 de febrero no cumple el 1 de marzo. NO se guardó nada.';
  end if;
  if public.problema_nacimiento('2004-12-03', 'ingreso', '2026-12-03') is not null then raise exception '233 ABORTADA: 22 justos no entra. NO se guardó nada.'; end if;
  if public.problema_nacimiento(null, 'ingreso', '2026-12-03') is distinct from 'Falta la fecha de nacimiento (está en la cédula).' then raise exception '233 ABORTADA: sin fecha no rebota. NO se guardó nada.'; end if;
  if public.problema_nacimiento(null, 'dato', '2026-12-03') is not null then raise exception '233 ABORTADA: al editar, vacía debería poder. NO se guardó nada.'; end if;
  if public.problema_nacimiento('2005-03-15', 'dato', '2026-12-03') is not null then raise exception '233 ABORTADA: al editar no hay mínimo. NO se guardó nada.'; end if;
  if public.problema_nacimiento('2026-12-04', 'ingreso', '2026-12-03') is distinct from 'La fecha de nacimiento no puede ser después de hoy.' then raise exception '233 ABORTADA: fecha futura no rebota. NO se guardó nada.'; end if;
  if public.problema_nacimiento('0199-05-10', 'dato', '2026-12-03') is distinct from 'Revise la fecha de nacimiento: daría 1827 años.' then raise exception '233 ABORTADA: el error de dedo no rebota. NO se guardó nada.'; end if;

  -- 5b. Registrar a uno de 21 años: tiene que rebotar con el texto de la regla.
  v_msg := null;
  begin
    insert into public.clientes (nombre, cedula, direccion, telefono, fecha_nacimiento)
    values ('PRUEBA MIG 233', '0000000233', 'PRUEBA', '0000000000', (v_hoy - make_interval(years => 21))::date);
  exception when others then v_msg := sqlerrm;
  end;
  if v_msg is null or v_msg not like 'Tiene 21 años: el mínimo es 22.%' then
    raise exception '233 ABORTADA: registrar a uno de 21 años no rebotó como debía (dijo: %). NO se guardó nada.', coalesce(v_msg, 'nada, entró');
  end if;

  -- 5c. Registrar sin fecha: tiene que rebotar.
  v_msg := null;
  begin
    insert into public.clientes (nombre, cedula, direccion, telefono)
    values ('PRUEBA MIG 233', '0000000233', 'PRUEBA', '0000000000');
  exception when others then v_msg := sqlerrm;
  end;
  if v_msg is distinct from 'Falta la fecha de nacimiento (está en la cédula).' then
    raise exception '233 ABORTADA: registrar sin fecha no rebotó como debía (dijo: %). NO se guardó nada.', coalesce(v_msg, 'nada, entró');
  end if;

  -- 5d. Hacerle contrato y cederle uno a un aprobado sin fecha: tienen que rebotar.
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
      raise exception '233 ABORTADA: el contrato a un aprobado sin fecha no rebotó como debía (dijo: %). NO se guardó nada.', coalesce(v_msg, 'nada, se creó');
    end if;

    select id into v_contrato from public.contratos where estado = 'Activo' order by created_at limit 1;
    v_msg := null;
    begin
      update public.contratos set cliente_id = v_aprobado where id = v_contrato;
    exception when others then v_msg := sqlerrm;
    end;
    if v_msg is null or v_msg not like 'No se le puede hacer contrato a %Falta la fecha de nacimiento%' then
      raise exception '233 ABORTADA: la cesión a un aprobado sin fecha no rebotó como debía (dijo: %). NO se guardó nada.', coalesce(v_msg, 'nada, cambió de dueño');
    end if;
  end if;

  raise notice 'LISTO: la cuenta da igual que la pantalla; registrar a uno de 21 o sin fecha rebota; hacerle contrato o cederle uno a un aprobado sin fecha rebota. Nada de la prueba quedó guardado.';
end
$prueba$;

commit;

-- ─── VERIFICACIÓN — debe salir: columna = true · frenos = 2 · anotada = true · prueba = 0 ───
select
  exists (select 1 from information_schema.columns
           where table_schema = 'public' and table_name = 'clientes' and column_name = 'fecha_nacimiento') as columna,
  (select count(*) from pg_trigger
    where not tgisinternal and tgname in ('trg_clientes_edad_minima', 'trg_contratos_edad_minima')) as frenos_debe_ser_2,
  exists (select 1 from public.migraciones_aplicadas where numero = 233) as anotada,
  (select count(*) from public.clientes where cedula = '0000000233') as clientes_de_prueba_debe_ser_0;

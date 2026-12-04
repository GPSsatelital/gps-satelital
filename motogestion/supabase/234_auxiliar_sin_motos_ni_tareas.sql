-- ═══════════════════════════════════════════════════════════════════════════════════════════
-- 234 — EL AUXILIAR NO TIENE MOTOS A CARGO NI SE LE MONTAN TAREAS (D-095)
--        (3-dic-2026, dueño: «Quitarlo de las dos» y «Sí, con el candado»)
--
-- LO QUE SE ENCONTRÓ (2 y 3-dic): Johan ya es AUXILIAR. La 226 lo dejó en `nombres_subadmins()`
-- (punto 7) para que siguiera saliendo al asignar visitas y como referido del equipo. Pero esa misma
-- lista alimenta otras dos que no le sirven:
--   · «Sub-admin a cargo» de una moto (Motos): la moto quedaría a cargo de alguien que no ve su
--     contrato ni la puede cobrar, y la nómina le contaría a él el cobro de esa moto.
--   · «Asignar tarea»: él no tiene «Mi día» y no puede leer `tareas` (226): la tarea nunca le llega.
-- Medido el 3-dic: 0 motos a cargo de Johan; sus 2 tareas son de prueba del 10-sep, canceladas.
--
-- QUÉ HACE:
--   1. `nombres_subadmins()` devuelve además `es_auxiliar`, para que la pantalla lo saque de esas
--      dos listas. Las MISMAS filas de hoy (SUBADMIN, VISITADOR y AUXILIAR): en asignar visita,
--      referido del equipo, el filtro «Cobrador» de Reportes y los nombres, sigue saliendo.
--      Cambiar las columnas de una función obliga a borrarla y crearla: se le devuelven los mismos
--      permisos que tiene hoy (con sesión sí; sin sesión no, como la dejó la 227).
--   2. CANDADO en la base: poner una moto a cargo de un auxiliar, o montarle una tarea, rebota
--      —venga de la pantalla o de donde sea—. Solo mira cuando ese campo CAMBIA: las 2 tareas viejas
--      de Johan no estorban. En motos va ANTES del libro de asignaciones (211): si rebota, no queda
--      anotado nada.
--
-- LO QUE NO HACE: no cambia a nadie de rol ni de moto, no toca la nómina, ni las visitas, ni los
-- referidos, ni al VISITADOR (sigue en todas las listas como hoy).
--
-- CÓMO VOLVER ATRÁS:
--   drop trigger trg_auxiliar_sin_motos on public.motos;
--   drop trigger trg_auxiliar_sin_tareas on public.tareas;
--   (la columna `es_auxiliar` puede quedarse: la pantalla vieja la ignora)
-- ═══════════════════════════════════════════════════════════════════════════════════════════

begin;

-- ─── 0. Guarda y foto de antes (si algo no es lo esperado, NO se hace nada) ───────────────────
do $guarda$
declare
  v text;
  n int;
begin
  v := pg_get_functiondef('public.nombres_subadmins()'::regprocedure);
  if v not like '%p.role in (''SUBADMIN'', ''VISITADOR'', ''AUXILIAR'')%' or v like '%es_auxiliar%' then
    raise exception '234 ABORTADA: nombres_subadmins no es la que dejó la 226: %', v;
  end if;

  if exists (select 1 from pg_trigger
              where not tgisinternal and tgname in ('trg_auxiliar_sin_motos', 'trg_auxiliar_sin_tareas')) then
    raise exception '234 ABORTADA: los candados ya existen (¿se corrió antes?).';
  end if;

  select count(*) into n from public.motos m join public.profiles p on p.id = m.subadmin_id
   where p.role = 'AUXILIAR';
  if n > 0 then
    raise exception '234 ABORTADA: hay % moto(s) a cargo de un auxiliar. Hay que revisarlas antes con el dueño.', n;
  end if;

  select count(*) into n from public.tareas t join public.profiles p on p.id = t.asignada_a
   where p.role = 'AUXILIAR' and t.estado = 'pendiente';
  if n > 0 then
    raise exception '234 ABORTADA: hay % tarea(s) pendiente(s) de un auxiliar. Hay que revisarlas antes con el dueño.', n;
  end if;

  perform set_config('m234.lista_antes', (select count(*) from public.nombres_subadmins())::text, true);
end
$guarda$;

-- ─── 1. La lista dice quién es auxiliar ─────────────────────────────────────────────────────
drop function public.nombres_subadmins();

create function public.nombres_subadmins()
returns table (id uuid, nombre text, es_auxiliar boolean)
language sql security definer
set search_path = public
stable as $$
  select p.id, p.nombre, p.role = 'AUXILIAR'
  from public.profiles p
  where p.role in ('SUBADMIN', 'VISITADOR', 'AUXILIAR')
$$;

revoke all on function public.nombres_subadmins() from public, anon;
grant execute on function public.nombres_subadmins() to authenticated;

comment on function public.nombres_subadmins() is
  'Id y nombre del equipo de calle (SUBADMIN, VISITADOR y AUXILIAR) para las listas de la pantalla, sin exponer rol ni permisos. es_auxiliar (mig 234): el auxiliar no va en «Sub-admin a cargo» ni en «Asignar tarea» (D-095).';

-- ─── 2. El candado ──────────────────────────────────────────────────────────────────────────
create or replace function public.auxiliar_sin_motos_ni_tareas()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nuevo uuid;
  v_viejo uuid;
begin
  if tg_table_name = 'motos' then
    v_nuevo := new.subadmin_id;
    if tg_op = 'UPDATE' then v_viejo := old.subadmin_id; end if;
  else
    v_nuevo := new.asignada_a;
    if tg_op = 'UPDATE' then v_viejo := old.asignada_a; end if;
  end if;

  if v_nuevo is null or (tg_op = 'UPDATE' and v_nuevo is not distinct from v_viejo) then
    return new;
  end if;

  if exists (select 1 from public.profiles where id = v_nuevo and role = 'AUXILIAR') then
    if tg_table_name = 'motos' then
      raise exception 'El auxiliar administrativo no puede tener motos a cargo (D-095). Elige un supervisor.';
    else
      raise exception 'Al auxiliar administrativo no se le montan tareas por ahora (D-095).';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.auxiliar_sin_motos_ni_tareas() from public, anon;

create trigger trg_auxiliar_sin_motos
  before insert or update of subadmin_id on public.motos
  for each row execute function public.auxiliar_sin_motos_ni_tareas();

create trigger trg_auxiliar_sin_tareas
  before insert or update of asignada_a on public.tareas
  for each row execute function public.auxiliar_sin_motos_ni_tareas();

select public.registrar_migracion(234, '234_auxiliar_sin_motos_ni_tareas.sql',
  'El auxiliar no tiene motos a cargo ni se le montan tareas: la lista del equipo dice quién es auxiliar y un candado en motos y tareas (D-095)');

-- ─── 3. La prueba (si algo no da, NO se guarda nada) ────────────────────────────────────────
do $prueba$
declare
  v_aux uuid;
  v_sup uuid;
  v_jefe uuid;
  v_moto uuid;
  v_libre uuid;
  v_msg text;
  n int;
begin
  -- 3a. La lista: las mismas filas, y es_auxiliar marca exactamente a los AUXILIAR.
  select count(*) into n from public.nombres_subadmins();
  if n <> current_setting('m234.lista_antes')::int then
    raise exception '234 ABORTADA: la lista tenía % y ahora tiene %. NO se guardó nada.',
      current_setting('m234.lista_antes'), n;
  end if;
  if exists (select 1 from public.nombres_subadmins() s join public.profiles p on p.id = s.id
              where s.es_auxiliar is distinct from (p.role = 'AUXILIAR')) then
    raise exception '234 ABORTADA: es_auxiliar no coincide con el rol. NO se guardó nada.';
  end if;
  if has_function_privilege('anon', 'public.nombres_subadmins()', 'execute')
     or not has_function_privilege('authenticated', 'public.nombres_subadmins()', 'execute') then
    raise exception '234 ABORTADA: los permisos de la lista no quedaron como antes. NO se guardó nada.';
  end if;

  select id into v_aux  from public.profiles where role = 'AUXILIAR' order by created_at limit 1;
  select id into v_sup  from public.profiles where role = 'SUBADMIN' order by created_at limit 1;
  select id into v_jefe from public.profiles where role = 'ADMIN_PRINCIPAL' order by created_at limit 1;
  select id into v_moto from public.motos order by created_at limit 1;
  select id into v_libre from public.motos where subadmin_id is null order by created_at limit 1;

  if v_aux is null then
    raise notice 'No hay ningún auxiliar: se salta la prueba del candado.';
  else
    -- 3b. Poner una moto a cargo del auxiliar: tiene que rebotar.
    v_msg := null;
    begin
      update public.motos set subadmin_id = v_aux where id = v_moto;
    exception when others then v_msg := sqlerrm;
    end;
    if v_msg is null or v_msg not like 'El auxiliar administrativo no puede tener motos a cargo%' then
      raise exception '234 ABORTADA: la moto a cargo del auxiliar no rebotó (dijo: %). NO se guardó nada.',
        coalesce(v_msg, 'nada, quedó asignada');
    end if;

    -- 3c. Montarle una tarea al auxiliar: tiene que rebotar.
    v_msg := null;
    begin
      insert into public.tareas (titulo, asignada_a, asignada_por) values ('PRUEBA 234', v_aux, v_jefe);
    exception when others then v_msg := sqlerrm;
    end;
    if v_msg is null or v_msg not like 'Al auxiliar administrativo no se le montan tareas%' then
      raise exception '234 ABORTADA: la tarea al auxiliar no rebotó (dijo: %). NO se guardó nada.',
        coalesce(v_msg, 'nada, se creó');
    end if;
  end if;

  -- 3d. Lo de siempre sigue pasando: moto a un supervisor y tarea a un supervisor (se deshacen solas).
  if v_sup is not null and v_libre is not null then
    v_msg := null;
    begin
      update public.motos set subadmin_id = v_sup where id = v_libre;
      raise exception using errcode = 'ZZ234', message = 'deshacer';
    exception
      when sqlstate 'ZZ234' then null;
      when others then v_msg := sqlerrm;
    end;
    if v_msg is not null then
      raise exception '234 ABORTADA: el candado frenó una asignación normal a un supervisor (dijo: %). NO se guardó nada.', v_msg;
    end if;
  end if;
  if v_sup is not null and v_jefe is not null then
    v_msg := null;
    begin
      insert into public.tareas (titulo, asignada_a, asignada_por) values ('PRUEBA 234', v_sup, v_jefe);
      raise exception using errcode = 'ZZ234', message = 'deshacer';
    exception
      when sqlstate 'ZZ234' then null;
      when others then v_msg := sqlerrm;
    end;
    if v_msg is not null then
      raise exception '234 ABORTADA: el candado frenó una tarea normal a un supervisor (dijo: %). NO se guardó nada.', v_msg;
    end if;
  end if;

  raise notice 'LISTO: la lista trae las mismas personas y dice quién es auxiliar; moto y tarea al auxiliar rebotan; a un supervisor siguen pasando. Nada de la prueba quedó guardado.';
end
$prueba$;

commit;

notify pgrst, 'reload schema';

-- ─── VERIFICACIÓN — debe salir: lista = 8 (las mismas del 3-dic; la prueba ya comparó antes y
--     después) · auxiliares = 1 · candados = 2 · anotada = true · sin sesión = false · prueba = 0 ──
select
  (select count(*) from public.nombres_subadmins()) as lista_ahora,
  (select count(*) from public.nombres_subadmins() where es_auxiliar) as auxiliares_en_lista,
  (select count(*) from pg_trigger
    where not tgisinternal and tgname in ('trg_auxiliar_sin_motos', 'trg_auxiliar_sin_tareas')) as candados_debe_ser_2,
  exists (select 1 from public.migraciones_aplicadas where numero = 234) as anotada,
  has_function_privilege('anon', 'public.nombres_subadmins()', 'execute') as sin_sesion_debe_ser_false,
  (select count(*) from public.tareas where titulo = 'PRUEBA 234') as tareas_de_prueba_debe_ser_0;

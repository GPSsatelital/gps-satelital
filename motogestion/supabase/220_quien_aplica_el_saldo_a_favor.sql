-- ═══════════════════════════════════════════════════════════════════════════════════════════
-- 220 — QUIÉN APLICA EL SALDO A FAVOR (7-nov-2026)
--        (visto en la revisión de la DPU45I · «Sí, arranca»)
--
-- QUÉ PASABA. Cuando alguien aplica un saldo a favor, la app guarda un pago interno (tipo_registro
-- 'saldo_favor') sin decir quién lo hizo. Medido el 7-nov: desde el 1-ago, 262 de 262 tienen
-- registrado_por vacío, el último de hoy mismo. No queda rastro de quién movió esa plata.
--
-- QUÉ CAMBIA. pagos.registrado_por toma por defecto el perfil de quien tiene la sesión abierta
-- (public.mi_perfil_id()). Así queda guardado en el saldo a favor, y en cualquier pago que la app o
-- una función de la base registren sin decir quién, también en los que se programen más adelante.
-- La guarda va en la base y no en la pantalla, para que ninguna pantalla vieja se la salte.
--   · mi_perfil_id() devuelve el usuario de la sesión SOLO si tiene perfil; si no, vacío, así nunca
--     choca con la llave hacia profiles. Sin sesión (el editor de SQL, las tareas programadas), vacío,
--     como hasta hoy.
--   · De paso, la semana adelantada con la base (tipo_registro 'adelanto_base', 180 de 180 sin quién
--     desde el 1-ago) va a guardar quién creó el contrato. Es más rastro, no otra cuenta.
--
-- QUÉ NO CAMBIA: ningún pago que ya existe. Los de antes quedan sin quién porque no hay de dónde
-- saberlo. Tampoco cambian las cifras, la caja ni las sumas por funcionario: esas solo cuentan los
-- cobros en campo, que ya traían quién (63 de 63). Lo que la app ya manda, sea un funcionario o un
-- vacío escrito a propósito, se guarda tal cual: el valor por defecto solo llena lo que nadie mandó.
--
-- LA PRUEBA VA ADENTRO y no escribe pagos: mira que la función devuelva el perfil con una sesión de
-- alguien que tiene perfil, vacío con una sesión sin perfil y vacío sin sesión, y que la columna haya
-- quedado con ese valor por defecto. Al terminar deja la sesión como estaba (el registro de
-- migraciones lee esa misma sesión). Si algo no da, se cancela todo.
--
-- CÓMO DESHACERLA:
--   alter table public.pagos alter column registrado_por drop default;
--   drop function if exists public.mi_perfil_id();
-- ═══════════════════════════════════════════════════════════════════════════════════════════

select public.tomar_foto_plata('antes-220') as contratos_fotografiados;

begin;

create or replace function public.mi_perfil_id()
returns uuid language sql stable security definer set search_path = public as $$
  select p.id from public.profiles p where p.id = auth.uid()
$$;
comment on function public.mi_perfil_id() is
  'mig 220: el perfil de quien tiene la sesión abierta, o vacío si no tiene perfil o no hay sesión. Es el valor por defecto de pagos.registrado_por.';
revoke all on function public.mi_perfil_id() from public, anon;
grant execute on function public.mi_perfil_id() to authenticated, service_role;

alter table public.pagos alter column registrado_por set default public.mi_perfil_id();

do $prueba$
declare
  v_perfil uuid; v_def text; f text[] := '{}';
  v_claims_antes text := current_setting('request.jwt.claims', true);
  v_sub_antes    text := current_setting('request.jwt.claim.sub', true);
begin
  select id into v_perfil from public.profiles order by created_at limit 1;
  if v_perfil is null then raise exception 'No hay perfiles para la prueba. No se cambió nada.'; end if;
  perform set_config('request.jwt.claim.sub', '', true);

  -- Con la sesión de alguien que tiene perfil: devuelve ese perfil.
  perform set_config('request.jwt.claims', json_build_object('sub', v_perfil, 'role', 'authenticated')::text, true);
  if public.mi_perfil_id() is distinct from v_perfil then f := f || 'con perfil no devolvió ese perfil'::text; end if;
  -- Con la sesión de alguien sin perfil: vacío, para no chocar con la llave hacia profiles.
  perform set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid(), 'role', 'authenticated')::text, true);
  if public.mi_perfil_id() is not null then f := f || 'sin perfil no devolvió vacío'::text; end if;
  -- Sin sesión (como el editor de SQL): vacío, como hasta hoy.
  perform set_config('request.jwt.claims', '{}', true);
  if public.mi_perfil_id() is not null then f := f || 'sin sesión no devolvió vacío'::text; end if;

  -- La sesión queda como estaba.
  perform set_config('request.jwt.claims', coalesce(nullif(v_claims_antes, ''), '{}'), true);
  perform set_config('request.jwt.claim.sub', coalesce(v_sub_antes, ''), true);

  -- Y la columna quedó con ese valor por defecto.
  select pg_get_expr(d.adbin, d.adrelid) into v_def
    from pg_attrdef d
    join pg_attribute a on a.attrelid = d.adrelid and a.attnum = d.adnum
   where d.adrelid = 'public.pagos'::regclass and a.attname = 'registrado_por';
  if v_def is null or position('mi_perfil_id()' in v_def) = 0 then
    f := f || format('el valor por defecto de registrado_por quedó como %s', coalesce(v_def, 'vacío'));
  end if;

  if array_length(f, 1) > 0 then
    raise exception 'La prueba de la 220 no dio lo esperado; no se cambió nada: %', array_to_string(f, ' | ');
  end if;
  raise notice 'Prueba de la 220: los 4 casos dieron lo esperado.';
end
$prueba$;

select public.registrar_migracion(220, '220_quien_aplica_el_saldo_a_favor.sql',
  'pagos.registrado_por guarda por defecto quién tiene la sesión abierta: el saldo a favor deja de quedar sin quién');

commit;

select public.tomar_foto_plata('despues-220');

-- ─── VERIFICACIÓN ────────────────────────────────────────────────────────────────────────────
-- Debe salir:
--   pesos_movidos 0 · valor_por_defecto mi_perfil_id() · sin_quien_de_antes = los que ya había (el
--   pasado no se toca) · sin_quien_desde_la_220 0.
-- La última columna es la que vale de aquí en adelante: se puede volver a correr esta misma consulta
-- cualquier día, y mientras diga 0, cada saldo a favor guarda quién lo aplicó.
select
  (select count(*) from public.comparar_fotos('antes-220', 'despues-220')) as pesos_movidos,
  (select column_default from information_schema.columns
    where table_schema = 'public' and table_name = 'pagos' and column_name = 'registrado_por') as valor_por_defecto,
  (select count(*) from public.pagos p
    where p.tipo_registro = 'saldo_favor' and p.registrado_por is null
      and p.created_at <  (select aplicada_en from public.migraciones_aplicadas where numero = 220)) as sin_quien_de_antes,
  (select count(*) from public.pagos p
    where p.tipo_registro = 'saldo_favor' and p.registrado_por is null
      and p.created_at >= (select aplicada_en from public.migraciones_aplicadas where numero = 220)) as sin_quien_desde_la_220;

-- Para ver quién aplicó los últimos (después del próximo saldo a favor, el de arriba debe tener nombre):
--   select p.created_at, p.valor, pr.nombre as aplicado_por
--     from public.pagos p left join public.profiles pr on pr.id = p.registrado_por
--    where p.tipo_registro = 'saldo_favor' order by p.created_at desc limit 5;

-- Limpieza de las fotos (cuando ya se haya visto el 0):
-- delete from public.foto_plata where etiqueta in ('antes-220', 'despues-220');

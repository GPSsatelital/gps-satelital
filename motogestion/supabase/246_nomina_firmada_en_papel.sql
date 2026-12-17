-- ═══════════════════════════════════════════════════════════════════════════════════════════
-- 246 — CERRAR Y PAGAR LA NÓMINA CON EL PAPEL FIRMADO (17-dic-2026, D-116)
--        (pedido del dueño el 17-dic; plan aprobado el 17-dic: «Sí, después del acta»)
--
-- EL PEDIDO: «debemos ya cerrar esta semana así sea de manera manual sin las firmas, aunque ellos
-- firman un documento real, y con esa evidencia y la cifra que marca la app quedan para futuros
-- análisis, comparaciones y ajustes». Hasta hoy la app solo dejaba cerrar o pagar con la firma en la
-- pantalla, y ninguna semana desde el 26-oct se ha cerrado: las cifras se seguían moviendo.
--
-- LO QUE HACE:
--   1. El cierre guarda si el supervisor firmó EN PAPEL y CUÁNTO DECÍA ESE PAPEL, al lado de la cifra
--      de la app (que se congela igual que siempre). Firmado en papel exige la foto del papel.
--   2. El pago del 15 y el 30 acepta la foto del papel firmado en lugar de la firma en pantalla. Sin
--      ninguna de las dos no hay pago: un pago sin constancia de recibido no se puede corregir.
--
-- LO QUE NO CAMBIA: cómo se calcula la nómina, quién puede cerrar o pagar (ADMIN y ADMIN_PRINCIPAL),
-- que un cierre o un pago no se editen ni se borren, el candado de no pagar dos veces la misma semana.
--
-- LA FUNCIÓN DE PAGO se reescribe solo si en la base viva es la misma que se midió el 17-dic (huella de
-- su cuerpo): si alguien la cambió después, no se toca nada y se avisa. La viva es la de la 208 menos
-- una línea de comentario (se agregó al archivo después de correrla): hace exactamente lo mismo.
--
-- LO MEDIDO ANTES (17-dic): `nomina_cierres` y `nomina_pagos` vacías — las reglas nuevas no chocan con
-- nada guardado.
-- ORDEN: correr ESTO antes de subir la app (la app guarda las dos columnas nuevas del cierre).
--
-- CÓMO DESHACERLA (solo si todavía no hay cierres ni pagos firmados en papel):
--   alter table public.nomina_pagos drop constraint nomina_pagos_con_constancia;
--   alter table public.nomina_pagos drop column firmado_en_papel;
--   alter table public.nomina_pagos alter column firma_url set not null;
--   alter table public.nomina_cierres drop constraint nomina_cierres_papel_con_foto;
--   alter table public.nomina_cierres drop column total_papel, drop column firmado_en_papel;
--   y volver a correr la función `registrar_pago_nomina` tal como está en la 208.
--   delete from public.migraciones_aplicadas where numero = 246;
-- ═══════════════════════════════════════════════════════════════════════════════════════════

begin;

-- ── 0) La función de pago tiene que ser la medida el 17-dic (pg_get_functiondef) ──────────────
do $$
declare
  v_huella text;
begin
  select md5(replace(prosrc, E'\r', '')) into v_huella
    from pg_proc
   where oid = 'public.registrar_pago_nomina(uuid, uuid[], text, text, text)'::regprocedure;
  if v_huella is distinct from 'af5d285ba0b47dfb73938cf764ee73b0' then
    raise exception 'registrar_pago_nomina cambió desde el 17-dic (huella %). No se tocó nada: avisar.', v_huella;
  end if;
end $$;

-- ── 1) El cierre: firmado en papel + cuánto decía el papel ───────────────────────────────────
alter table public.nomina_cierres
  add column if not exists firmado_en_papel boolean not null default false,
  add column if not exists total_papel numeric;

comment on column public.nomina_cierres.firmado_en_papel is
  'El supervisor firmó el desprendible en papel, no en la pantalla (mig 246, D-116). Exige la foto del papel.';
comment on column public.nomina_cierres.total_papel is
  'Cuánto decía el papel firmado. `total` sigue siendo la cifra de la app: las dos quedan para comparar.';

alter table public.nomina_cierres drop constraint if exists nomina_cierres_papel_con_foto;
alter table public.nomina_cierres add constraint nomina_cierres_papel_con_foto
  check (not firmado_en_papel or (foto_url is not null and total_papel is not null and total_papel >= 0));

-- ── 2) El pago: firma en pantalla O foto del papel firmado ───────────────────────────────────
alter table public.nomina_pagos alter column firma_url drop not null;
alter table public.nomina_pagos
  add column if not exists firmado_en_papel boolean not null default false;

comment on column public.nomina_pagos.firmado_en_papel is
  'El supervisor firmó el recibido en papel; la constancia es la foto (mig 246, D-116).';

alter table public.nomina_pagos drop constraint if exists nomina_pagos_con_constancia;
alter table public.nomina_pagos add constraint nomina_pagos_con_constancia
  check (firma_url is not null or foto_url is not null);

create or replace function public.registrar_pago_nomina(
  p_subadmin uuid,
  p_cierres uuid[],
  p_firma_url text,
  p_foto_url text default null,
  p_observacion text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_pago uuid;
  v_n int;
  v_total numeric;
  v_semanas jsonb;
  v_nombre text;
  v_firma text := nullif(trim(coalesce(p_firma_url, '')), '');
  v_foto text := nullif(trim(coalesce(p_foto_url, '')), '');
begin
  if public.mi_rol() not in ('ADMIN', 'ADMIN_PRINCIPAL') then
    raise exception 'Solo ADMIN o ADMIN_PRINCIPAL registran el pago de nómina.';
  end if;
  if p_cierres is null or coalesce(array_length(p_cierres, 1), 0) = 0 then
    raise exception 'No hay semanas para pagar.';
  end if;
  -- D-116: firmó en la pantalla, o firmó el papel y se sube su foto.
  if v_firma is null and v_foto is null then
    raise exception 'Falta la firma de recibido del supervisor o la foto del papel que firmó.';
  end if;

  -- Un pago a la vez por supervisor: dos clics o dos celulares no lo pagan dos veces.
  perform pg_advisory_xact_lock(hashtext('nomina_pago|' || p_subadmin::text));

  select count(*), sum(c.total),
         jsonb_agg(jsonb_build_object('cierre_id', c.id, 'semana_lunes', c.semana_lunes, 'total', c.total) order by c.semana_lunes)
    into v_n, v_total, v_semanas
    from public.nomina_cierres c
   where c.id = any(p_cierres)
     and c.subadmin_id = p_subadmin
     and c.semana_lunes >= date '2026-10-26';
  if v_n <> array_length(p_cierres, 1) then
    raise exception 'Alguna semana no es de este supervisor, no está cerrada o es de antes del 26 de octubre.';
  end if;

  if exists (select 1 from public.nomina_pago_semanas s where s.cierre_id = any(p_cierres)) then
    raise exception 'Alguna de esas semanas ya se le pagó. Vuelve a abrir la pantalla.';
  end if;

  select nombre into v_nombre from public.profiles where id = p_subadmin;

  insert into public.nomina_pagos (subadmin_id, cobrador_nombre, total, semanas, firma_url, foto_url, observacion, pagado_por, firmado_en_papel)
  values (p_subadmin, coalesce(v_nombre, 'Supervisor'), v_total, v_semanas, v_firma,
          v_foto, nullif(trim(coalesce(p_observacion, '')), ''), auth.uid(), v_firma is null)
  returning id into v_pago;

  insert into public.nomina_pago_semanas (pago_id, cierre_id)
  select v_pago, unnest(p_cierres);

  return v_pago;
end; $$;

grant execute on function public.registrar_pago_nomina(uuid, uuid[], text, text, text) to authenticated;

-- ── 3) La prueba, adentro: cada fila de prueba se deshace sola ───────────────────────────────
do $$
declare
  v_perfil uuid := (select id from public.profiles order by created_at limit 1);
  v_cierres int := (select count(*) from public.nomina_cierres);
  v_pagos int := (select count(*) from public.nomina_pagos);
begin
  begin  -- firmado en papel SIN foto: no entra
    insert into public.nomina_cierres (semana_lunes, cobrador_nombre, total, firmado_en_papel, total_papel)
    values (date '1900-01-01', 'PRUEBA 246', 100, true, 100);
    raise exception 'FALLO-PRUEBA: entró un cierre en papel sin foto.';
  exception when check_violation then null;
  end;
  begin  -- firmado en papel CON foto y lo que dice el papel: entra
    insert into public.nomina_cierres (semana_lunes, cobrador_nombre, total, foto_url, firmado_en_papel, total_papel)
    values (date '1900-01-01', 'PRUEBA 246', 100, 'prueba.jpg', true, 90);
    raise exception 'DESHACER';
  exception when raise_exception then
    if sqlerrm <> 'DESHACER' then raise; end if;
  end;
  begin  -- pago sin firma ni foto: no entra
    insert into public.nomina_pagos (subadmin_id, cobrador_nombre, total)
    values (v_perfil, 'PRUEBA 246', 100);
    raise exception 'FALLO-PRUEBA: entró un pago sin firma ni foto.';
  exception when check_violation then null;
  end;
  begin  -- pago solo con la foto del papel: entra
    insert into public.nomina_pagos (subadmin_id, cobrador_nombre, total, foto_url, firmado_en_papel)
    values (v_perfil, 'PRUEBA 246', 100, 'prueba.jpg', true);
    raise exception 'DESHACER';
  exception when raise_exception then
    if sqlerrm <> 'DESHACER' then raise; end if;
  end;
  if (select count(*) from public.nomina_cierres) <> v_cierres or (select count(*) from public.nomina_pagos) <> v_pagos then
    raise exception 'FALLO-PRUEBA: quedó una fila de prueba.';
  end if;
  raise notice 'OK: en papel se cierra y se paga con la foto; sin firma ni foto, no.';
end $$;

select public.registrar_migracion(246, '246_nomina_firmada_en_papel.sql',
  'Nómina (D-116): cerrar la semana y pagar el 15 y el 30 con el papel firmado; la foto es la constancia y '
  'el cierre guarda cuánto decía el papel al lado de la cifra de la app. Probada adentro (4 casos).');

commit;

-- ─── Verificación (solo lectura): una fila, con la anotación de la 246 ───────────────────────
select
  (select a.que_hizo from public.migraciones_aplicadas a where a.numero = 246)                as anotada_246,
  (select count(*) from information_schema.columns
    where table_schema = 'public' and table_name = 'nomina_cierres'
      and column_name in ('firmado_en_papel', 'total_papel'))                                  as columnas_cierre,   -- 2
  (select count(*) from information_schema.columns
    where table_schema = 'public' and table_name = 'nomina_pagos'
      and column_name = 'firmado_en_papel')                                                    as columna_pago,      -- 1
  (select is_nullable from information_schema.columns
    where table_schema = 'public' and table_name = 'nomina_pagos' and column_name = 'firma_url') as firma_opcional,   -- YES
  (select count(*) from pg_constraint
    where conname in ('nomina_cierres_papel_con_foto', 'nomina_pagos_con_constancia'))         as reglas,            -- 2
  (select position('foto del papel' in prosrc) > 0 from pg_proc
    where oid = 'public.registrar_pago_nomina(uuid, uuid[], text, text, text)'::regprocedure)  as funcion_nueva;     -- true

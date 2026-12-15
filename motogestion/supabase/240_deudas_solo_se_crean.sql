-- ═══════════════════════════════════════════════════════════════════════════════════════════
-- 240 · LAS DEUDAS SOLO SE CREAN: EDITARLAS O BORRARLAS, SOLO EL ADMIN_PRINCIPAL (9-dic-2026, D-106)
--
-- DE DÓNDE SALE: lo pidió el dueño el 9-dic («quitemos que puedan borrar o modificar deudas, que solo
--   las puedan crear») y eligió «todos menos yo». Medido ese día: desde el 1-oct se borraron 42 deudas
--   (25 de un mismo supervisor, 16 de ellas multas: se borraba la multa para poder entregar la moto y se
--   volvía a crear a mano, y lo que el cliente ya había abonado se perdía: DQF58I, RMM66H) y editar
--   también borraba abonos (IEW91I perdió $40.500 así).
--
-- QUÉ HACE: quita las 4 reglas que dejaban editar o borrar deudas (ADMIN, SECRETARIA y quien tuviera el
--   permiso «editar_deuda») y pone 2: editar y borrar, solo el ADMIN_PRINCIPAL.
--
-- QUÉ NO TOCA:
--   · Crear deudas: la regla de INSERT queda igual (ADMIN, ADMIN_PRINCIPAL, SECRETARIA, SUBADMIN).
--   · Leerlas: las reglas de SELECT quedan igual. La del auxiliar (auxiliar_fuera) también.
--   · Las 8 funciones automáticas que bajan deudas (motor de pagos, acuerdos, rodar por deuda, cerrar
--     liquidación…) corren con llave propia: su dueño es postgres, que pasa por encima de estas reglas
--     (medido el 9-dic). Siguen bajando las deudas igual que hoy.
--   · El editor SQL del dueño: las correcciones con rastro se siguen pudiendo hacer.
--
-- CÓMO DESHACERLA (vuelve exactamente a como estaba el 9-dic):
--   drop policy "Deudas: editar solo admin principal" on public.deudas;
--   drop policy "Deudas: borrar solo admin principal" on public.deudas;
--   create policy "Deudas: actualizacion por permiso de accion" on public.deudas as permissive for update to authenticated using ((puede_accion('editar_deuda'::text) AND ((mi_rol() <> 'SUBADMIN'::text) OR (contrato_id IN ( SELECT mis_contratos_subadmin() AS mis_contratos_subadmin)))));
--   create policy "Deudas: actualizacion por staff de oficina" on public.deudas as permissive for update to authenticated using ((mi_rol() = ANY (ARRAY['ADMIN'::text, 'ADMIN_PRINCIPAL'::text, 'SECRETARIA'::text])));
--   create policy "Deudas: eliminacion admin" on public.deudas as permissive for delete to authenticated using ((mi_rol() = ANY (ARRAY['ADMIN'::text, 'ADMIN_PRINCIPAL'::text])));
--   create policy "Deudas: eliminacion por permiso de accion" on public.deudas as permissive for delete to authenticated using ((puede_accion('editar_deuda'::text) AND ((mi_rol() <> 'SUBADMIN'::text) OR (contrato_id IN ( SELECT mis_contratos_subadmin() AS mis_contratos_subadmin)))));
--   delete from public.migraciones_aplicadas where numero = 240;
-- ═══════════════════════════════════════════════════════════════════════════════════════════

begin;

-- Toca la cartera: lunes y miércoles no se cambia antes de las 6 de la tarde.
do $hora$
declare
  v_ahora timestamp := now() at time zone 'America/Bogota';
begin
  if extract(isodow from v_ahora) in (1, 3) and v_ahora::time < time '18:00' then
    raise exception 'Hoy es día de cobro y todavía no son las 6 de la tarde (son las %). No se cambió nada: córrela después de las 6.',
      to_char(v_ahora, 'HH24:MI');
  end if;
end
$hora$;

do $guarda$
declare
  v_ya timestamptz;
  v_n  int;
begin
  select aplicada_en into v_ya from public.migraciones_aplicadas where numero = 240;
  if v_ya is not null then
    raise exception 'La 240 ya se corrió el % (hora de Bogotá). No se cambió nada y no hace falta volver a correrla.',
      to_char(v_ya at time zone 'America/Bogota', 'DD-MM-YYYY HH24:MI');
  end if;

  select count(*) into v_n from pg_policies
   where schemaname = 'public' and tablename = 'deudas' and cmd in ('UPDATE', 'DELETE');
  if v_n <> 4 or (select count(*) from pg_policies
                   where schemaname = 'public' and tablename = 'deudas'
                     and policyname in ('Deudas: actualizacion por permiso de accion', 'Deudas: actualizacion por staff de oficina',
                                        'Deudas: eliminacion admin', 'Deudas: eliminacion por permiso de accion')) <> 4 then
    raise exception 'Las reglas de editar y borrar deudas ya no son las 4 que se midieron el 9-dic (hay % de editar o borrar). No se cambió nada.', v_n;
  end if;
end
$guarda$;

-- Las 4 personas con que se prueba: un supervisor con el permiso, la secretaria con el permiso, un
-- ADMIN y el dueño. Cada una edita «sin cambiar nada» la última deuda que alcanza a ver; todo se deshace.
-- ANTES del cambio las 4 tienen que poder: así se sabe que la prueba de después sí mide algo.
do $antes$
declare
  r     record;
  v_ve  int;
  v_n   int;
  v_quienes int := 0;
begin
  for r in
    select p.id, p.nombre from public.profiles p
     where p.nombre in ('Brandon Rojas', 'ANGELA', 'SERGIO AGUAS')
        or (p.role = 'ADMIN_PRINCIPAL' and p.nombre ilike 'FREDY%')
  loop
    v_quienes := v_quienes + 1;
    begin
      perform set_config('request.jwt.claims', json_build_object('sub', r.id, 'role', 'authenticated')::text, true);
      execute 'set local role authenticated';
      select count(*) into v_ve from public.deudas;
      update public.deudas d set descripcion = d.descripcion
       where d.id = (select x.id from public.deudas x order by x.created_at desc, x.id limit 1);
      get diagnostics v_n = row_count;
      raise exception using errcode = 'ZZ240', message = v_ve || '|' || v_n;
    exception when sqlstate 'ZZ240' then
      execute 'reset role';
      v_ve := split_part(sqlerrm, '|', 1)::int;
      v_n  := split_part(sqlerrm, '|', 2)::int;
    end;
    if v_ve = 0 or v_n <> 1 then
      raise exception 'Prueba de ANTES: % ve % deudas y pudo editar % (tenía que poder editar 1). La prueba no sirve así: no se cambió nada.',
        r.nombre, v_ve, v_n;
    end if;
  end loop;
  if v_quienes <> 4 then
    raise exception 'No encontré a las 4 personas de la prueba (encontré %). No se cambió nada.', v_quienes;
  end if;
end
$antes$;

drop policy "Deudas: actualizacion por permiso de accion" on public.deudas;
drop policy "Deudas: actualizacion por staff de oficina" on public.deudas;
drop policy "Deudas: eliminacion admin" on public.deudas;
drop policy "Deudas: eliminacion por permiso de accion" on public.deudas;

create policy "Deudas: editar solo admin principal" on public.deudas
  as permissive for update to authenticated
  using ((select public.mi_rol()) = 'ADMIN_PRINCIPAL')
  with check ((select public.mi_rol()) = 'ADMIN_PRINCIPAL');

create policy "Deudas: borrar solo admin principal" on public.deudas
  as permissive for delete to authenticated
  using ((select public.mi_rol()) = 'ADMIN_PRINCIPAL');

-- La prueba de ANTES se hizo pasar por otras personas: al deshacerse, el dato del usuario queda como texto
-- vacío, y la columna migraciones_aplicadas.aplicada_por lo lee como json y falla («invalid input syntax for
-- type json», visto el 9-dic). Se deja vacío de verdad, '{}': queda anotada por postgres, como las demás.
select set_config('request.jwt.claims', '{}', true);

select public.registrar_migracion(240, '240_deudas_solo_se_crean.sql',
  'Las deudas solo se crean: editarlas o borrarlas, solo el ADMIN_PRINCIPAL (D-106)');

-- DESPUÉS: el supervisor, la secretaria y el ADMIN siguen viendo sus deudas pero no pueden editar ni
-- borrar ninguna; el dueño sí puede editar. Si algo no da, NO se guarda nada.
do $despues$
declare
  r     record;
  v_ve  int;
  v_n   int;
  v_b   int;
begin
  for r in
    select p.id, p.nombre, (p.role = 'ADMIN_PRINCIPAL') as es_dueno from public.profiles p
     where p.nombre in ('Brandon Rojas', 'ANGELA', 'SERGIO AGUAS')
        or (p.role = 'ADMIN_PRINCIPAL' and p.nombre ilike 'FREDY%')
  loop
    begin
      perform set_config('request.jwt.claims', json_build_object('sub', r.id, 'role', 'authenticated')::text, true);
      execute 'set local role authenticated';
      select count(*) into v_ve from public.deudas;
      update public.deudas d set descripcion = d.descripcion
       where d.id = (select x.id from public.deudas x order by x.created_at desc, x.id limit 1);
      get diagnostics v_n = row_count;
      v_b := 0;
      if not r.es_dueno then
        delete from public.deudas d
         where d.id = (select x.id from public.deudas x order by x.created_at desc, x.id limit 1);
        get diagnostics v_b = row_count;
      end if;
      raise exception using errcode = 'ZZ240', message = v_ve || '|' || v_n || '|' || v_b;
    exception when sqlstate 'ZZ240' then
      execute 'reset role';
      v_ve := split_part(sqlerrm, '|', 1)::int;
      v_n  := split_part(sqlerrm, '|', 2)::int;
      v_b  := split_part(sqlerrm, '|', 3)::int;
    end;
    if v_ve = 0 then
      raise exception '240 ABORTADA: % ya no ve sus deudas (ve 0). No se cambió nada.', r.nombre;
    end if;
    if r.es_dueno and v_n <> 1 then
      raise exception '240 ABORTADA: el dueño (%) ya no puede editar una deuda. No se cambió nada.', r.nombre;
    end if;
    if not r.es_dueno and (v_n <> 0 or v_b <> 0) then
      raise exception '240 ABORTADA: % todavía pudo editar % y borrar % deudas. No se cambió nada.', r.nombre, v_n, v_b;
    end if;
  end loop;
end
$despues$;

commit;

-- Revisión: las reglas de la tabla deudas como quedaron.
select policyname as regla, cmd as para, left(coalesce(qual, with_check), 120) as quien
  from pg_policies
 where schemaname = 'public' and tablename = 'deudas'
 order by cmd, policyname;

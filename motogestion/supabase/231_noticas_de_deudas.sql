-- ═══════════════════════════════════════════════════════════════════════════════════════════
-- 231 — LAS NOTICAS DE LAS DEUDAS: SE ESCRIBEN SIEMPRE Y LAS VE QUIEN VE LA DEUDA
--        (1-dic-2026, dueño: «Sí, siempre y para todos»)
--
-- LO QUE SE ENCONTRÓ: cuando alguien cambia una deuda a mano (Cartera → ✏️), la app escribe una
-- notica en `contratos_auditoria` (quién, cuándo, cómo estaba). La base solo deja escribirla y
-- leerla a quien tiene el permiso «editar contrato» (mig 058). Cuatro supervisores (LUMAR,
-- WILINTON, CARLOS ALVAREZ y CARLOS ARIZA) tienen «editar deudas» pero no «editar contrato»: su
-- cambio se guardaba y la notica NO, sin aviso. Medido el 1-dic: de 262 noticas de deudas,
-- ninguna edición es de ellos. Y la pestaña nueva de Deudas muestra esas noticas: sin esto, la
-- secretaria y los supervisores no verían las deudas quitadas ni los cambios.
--
-- QUÉ HACE:
--   1. `contratos_auditoria.deuda_id`: de cuál deuda es la notica. Sin llave foránea a propósito:
--      la deuda se puede quitar y la notica tiene que quedar. Las noticas viejas quedan en null.
--   2. ESCRIBIR: quien puede editar deudas puede escribir la notica de una deuda («Deuda: …»),
--      solo a su propio nombre, y el SUBADMIN solo en sus contratos.
--   3. LEER: las noticas de deudas (todo lo que empieza con «Deuda»: «Deuda: …», «Deuda ELIMINADA»
--      y las correcciones hechas con SQL como «Deuda nueva») las lee quien puede leer las
--      deudas de ese contrato — la misma regla de `deudas` (mig 026). El resto del historial del
--      contrato sigue igual de cerrado.
--   4. `nombres_equipo(ids)`: el nombre de quién anotó o cambió la deuda. La RLS de `profiles`
--      solo deja leer perfiles ajenos al ADMIN y al ADMIN_PRINCIPAL; esta función da SOLO el
--      nombre, y solo a los roles que ven deudas.
--   5. LA PRUEBA: hace de CARLOS ARIZA y comprueba que escribe y lee la notica de su moto
--      (XZN28H), que NO puede en la de otro supervisor (RMZ48H) ni a nombre de otra persona, y que
--      ve el nombre de ANGELA. Después DESHACE la prueba. Si algo no da, se detiene y no guarda nada.
--
--   No toca ninguna deuda, ningún pago ni ninguna cifra. No cambia ninguna regla que ya existía:
--   solo agrega permisos nuevos y acotados.
--
-- ── CÓMO DESHACERLA ─────────────────────────────────────────────────────────────────────────
--   drop policy if exists "Auditoria contratos: noticas de deudas (escribir)" on public.contratos_auditoria;
--   drop policy if exists "Auditoria contratos: noticas de deudas (leer)" on public.contratos_auditoria;
--   drop function if exists public.nombres_equipo(uuid[]);
--   (la columna deuda_id se puede dejar: no estorba)
-- ═══════════════════════════════════════════════════════════════════════════════════════════

begin;

alter table public.contratos_auditoria add column if not exists deuda_id uuid;
create index if not exists contratos_auditoria_deuda_id_idx on public.contratos_auditoria (deuda_id);

drop policy if exists "Auditoria contratos: noticas de deudas (escribir)" on public.contratos_auditoria;
create policy "Auditoria contratos: noticas de deudas (escribir)"
  on public.contratos_auditoria for insert to authenticated
  with check (
    campo like 'Deuda:%'
    and editado_por = auth.uid()
    and public.puede_accion('editar_deuda')
    and (public.mi_rol() <> 'SUBADMIN'
         or contrato_id in (select public.mis_contratos_subadmin()))
  );

drop policy if exists "Auditoria contratos: noticas de deudas (leer)" on public.contratos_auditoria;
create policy "Auditoria contratos: noticas de deudas (leer)"
  on public.contratos_auditoria for select to authenticated
  using (
    campo like 'Deuda%'
    and (
      public.mi_rol() in ('ADMIN', 'ADMIN_PRINCIPAL', 'SECRETARIA')
      or (public.mi_rol() = 'SUBADMIN' and contrato_id in (select public.mis_contratos_subadmin()))
      or (public.mi_rol() = 'SOCIO' and contrato_id in (select public.mis_contratos_socio()))
    )
  );

create or replace function public.nombres_equipo(p_ids uuid[])
returns table (id uuid, nombre text)
language plpgsql stable security definer
set search_path = public
as $$
begin
  -- security definer porque la RLS de profiles no deja leer perfiles ajenos: por eso mismo revisa
  -- el rol adentro (lección de la auditoría del 24-nov) y devuelve solo el nombre.
  if coalesce(public.mi_rol(), '') not in ('ADMIN', 'ADMIN_PRINCIPAL', 'SECRETARIA', 'SUBADMIN', 'SOCIO', 'ANALISTA') then
    return;
  end if;
  return query
    select p.id, p.nombre::text
      from public.profiles p
     where p.id = any(p_ids);
end;
$$;

revoke all on function public.nombres_equipo(uuid[]) from public, anon;
grant execute on function public.nombres_equipo(uuid[]) to authenticated;

-- Se anota ANTES de la prueba (2-dic, primer intento fallido): la prueba hace de usuario con
-- `set_config('request.jwt.claims', …)`, y aunque se deshace, esa variable queda en texto vacío
-- hasta el final de la transacción. `migraciones_aplicadas.aplicada_por` lee esa variable como
-- json, y un texto vacío revienta («invalid input syntax for type json»). Si la prueba falla,
-- esta línea se deshace junto con todo lo demás.
select public.registrar_migracion(231, '231_noticas_de_deudas.sql',
  'Noticas de las deudas: se escriben siempre (también los supervisores con permiso de editar deudas), dicen de cuál deuda son y las lee quien ve esa deuda');

-- ── La prueba, que se deshace sola ──────────────────────────────────────────────────────────
do $prueba$
declare
  v_ariza      constant uuid := 'bfbe193a-14a9-4b4a-a725-8486024ffcc2';  -- Carlos Ariza (SUBADMIN)
  v_angela     constant uuid := 'aa49180e-05a5-4fac-bcb4-efdbdae63d5c';  -- ANGELA (SECRETARIA)
  v_suyo       constant uuid := '966c6a9b-d8a6-4ec2-91e0-f3a2e396e132';  -- XZN28H, moto de Carlos Ariza
  v_ajeno      constant uuid := 'c8a4e865-e822-428d-8a04-88a678495114';  -- RMZ48H, de otro supervisor
  v_escribe    boolean := false;
  v_lee        boolean := false;
  v_ajeno_entro boolean := false;
  v_suplanta   boolean := false;
  v_ve_ajeno   int := -1;
  v_nombre     text;
begin
  if not exists (select 1 from public.contratos c join public.motos m on m.id = c.moto_id
                  where c.id = v_suyo and m.subadmin_id = v_ariza) then
    raise exception '231 ABORTADA: XZN28H ya no es de Carlos Ariza; hay que cambiar la prueba. NO se guardó nada.';
  end if;

  begin
    perform set_config('request.jwt.claims', json_build_object('sub', v_ariza, 'role', 'authenticated')::text, true);
    perform set_config('request.jwt.claim.sub', v_ariza::text, true);
    set local role authenticated;

    insert into public.contratos_auditoria (contrato_id, deuda_id, campo, valor_anterior, valor_nuevo, editado_por)
    values (v_suyo, null, 'Deuda: descripción', 'PRUEBA mig 231', 'PRUEBA mig 231 — se borra sola', v_ariza);
    v_escribe := true;

    select exists (select 1 from public.contratos_auditoria
                    where contrato_id = v_suyo and valor_anterior = 'PRUEBA mig 231') into v_lee;

    begin
      insert into public.contratos_auditoria (contrato_id, campo, valor_anterior, valor_nuevo, editado_por)
      values (v_ajeno, 'Deuda: descripción', 'PRUEBA mig 231', 'no debe entrar', v_ariza);
      v_ajeno_entro := true;
    exception when others then v_ajeno_entro := false;
    end;

    begin
      insert into public.contratos_auditoria (contrato_id, campo, valor_anterior, valor_nuevo, editado_por)
      values (v_suyo, 'Deuda: descripción', 'PRUEBA mig 231', 'a nombre de otra persona', v_angela);
      v_suplanta := true;
    exception when others then v_suplanta := false;
    end;

    select count(*) from public.contratos_auditoria
     where contrato_id = v_ajeno and campo like 'Deuda%' into v_ve_ajeno;

    select n.nombre from public.nombres_equipo(array[v_angela]) n into v_nombre;

    raise exception 'deshacer la prueba';
  exception when others then
    if sqlerrm <> 'deshacer la prueba' then
      raise exception '231 ABORTADA: la prueba falló (%). NO se guardó nada.', sqlerrm;
    end if;
  end;

  if not v_escribe or not v_lee then
    raise exception '231 ABORTADA: Carlos Ariza no pudo escribir o leer la notica de su moto (escribe=%, lee=%). NO se guardó nada.', v_escribe, v_lee;
  end if;
  if v_ajeno_entro then
    raise exception '231 ABORTADA: Carlos Ariza pudo escribir en el contrato de otro supervisor. NO se guardó nada.';
  end if;
  if v_suplanta then
    raise exception '231 ABORTADA: se pudo escribir una notica a nombre de otra persona. NO se guardó nada.';
  end if;
  if v_ve_ajeno <> 0 then
    raise exception '231 ABORTADA: Carlos Ariza ve % noticas del contrato de otro supervisor. NO se guardó nada.', v_ve_ajeno;
  end if;
  if v_nombre is distinct from 'ANGELA' then
    raise exception '231 ABORTADA: nombres_equipo no le dio el nombre de ANGELA (dio %). NO se guardó nada.', coalesce(v_nombre, 'nada');
  end if;

  raise notice 'LISTO: Carlos Ariza escribe y lee la notica de su moto, no la de otro, no a nombre de otro, y ve el nombre de ANGELA. La prueba se deshizo.';
end
$prueba$;

commit;

-- ─── VERIFICACIÓN — debe salir: tiene_deuda_id = true · 2 reglas nuevas · funcion = true · 0 noticas de prueba ───
select
  exists (select 1 from information_schema.columns
           where table_schema = 'public' and table_name = 'contratos_auditoria' and column_name = 'deuda_id') as tiene_deuda_id,
  (select count(*) from pg_policies
    where schemaname = 'public' and tablename = 'contratos_auditoria'
      and policyname like 'Auditoria contratos: noticas de deudas%') as reglas_nuevas_debe_ser_2,
  exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname = 'nombres_equipo') as funcion,
  (select count(*) from public.contratos_auditoria where valor_anterior = 'PRUEBA mig 231') as noticas_de_prueba_debe_ser_0;

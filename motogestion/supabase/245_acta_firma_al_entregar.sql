-- ═══════════════════════════════════════════════════════════════════════════════════════════
-- 245 — EL ACTA: AL ENTREGAR LA MOTO FIRMA EL CLIENTE O SU ACOMPAÑANTE (17-dic-2026, D-115)
--        (pedido del dueño el 16-dic; plan aprobado el 17-dic: «b si con todas»)
--
-- EL PEDIDO: la firma es obligatoria solo cuando la moto SALE hacia el cliente. Al recogerla no,
-- porque a veces la traen otras personas o la dejan abandonada y hay que ir a buscarla. Y al
-- entregarla, «o el conductor o el acompañante»: firma el cliente o su acompañante registrada.
--
-- LO MEDIDO ANTES (base viva, 17-dic, con la sesión del dueño): 4 actas en total desde el 15-dic,
-- una sola de entrega, y firmada. Ninguna entrega sin firma: la regla nueva no choca con nada guardado.
-- De 318 clientes activos, 280 tienen acompañante registrada (192 con huella).
--
-- QUÉ HACE:
--   1. La columna persona admite 'acompanante' (la acompañante registrada del cliente).
--   2. Firma el cliente o la acompañante (antes, solo el cliente).
--   3. La acompañante solo aparece firmando, y con su nombre.
--   4. Un candado al guardar: un acta de ENTREGA sin firma no se guarda, y lo dice con una frase clara.
--      Mira solo las actas nuevas: las guardadas no se tocan.
--
-- QUÉ NO TOCA: ninguna acta guardada; las funciones que ya existían (acta_vehiculo_nace,
-- acta_vehiculo_no_se_cambia, acta_vehiculo_no_se_borra) quedan como están; los permisos; el recibo
-- (sigue con sus 4 opciones: firma, se negó, otra persona, no había nadie).
-- Lo de «dónde la encontraron» (con «No había nadie») lo exige la app, no la base: así quien tenga la
-- app vieja abierta no queda trabado sin un campo donde escribirlo.
--
-- LA PRUEBA VA ADENTRO: intenta guardar una entrega sin firma, una acompañante sin firma, una
-- acompañante sin nombre y otra persona «firmando» (todas tienen que ser rechazadas); y comprueba que
-- siguen pasando el cliente firmando una entrega, el recibo de una moto abandonada y la entrega firmada
-- por la acompañante. Todo se deshace: no queda ninguna acta de prueba.
--
-- CÓMO DESHACERLA (solo si todavía no hay actas con persona = 'acompanante'):
--   drop trigger if exists trg_a0_acta_entrega_firmada on public.actas_vehiculo;
--   drop function if exists public.acta_vehiculo_entrega_firmada();
--   alter table public.actas_vehiculo drop constraint actas_acompanante_firma_con_nombre;
--   alter table public.actas_vehiculo drop constraint actas_firma_del_cliente_o_acompanante;
--   alter table public.actas_vehiculo add constraint actas_firma_solo_del_cliente
--     check (not firmo or (persona = 'cliente' and firma_url is not null));
--   alter table public.actas_vehiculo drop constraint actas_persona_valida;
--   alter table public.actas_vehiculo add constraint actas_vehiculo_persona_check
--     check (persona in ('cliente', 'otra', 'nadie'));
--   delete from public.migraciones_aplicadas where numero = 245;
-- ═══════════════════════════════════════════════════════════════════════════════════════════

begin;

-- 0. LA FOTO DE ANTES (en un solo bloque: el editor de Supabase se cae con tablas temporales) ────
do $$
declare
  v_total integer;
  v_sin_firma integer;
begin
  select count(*), count(*) filter (where sentido = 'entrega' and not firmo and anulada_at is null)
    into v_total, v_sin_firma
    from public.actas_vehiculo;
  raise notice 'ANTES: % actas; % entregas vigentes sin firma.', v_total, v_sin_firma;
  if v_sin_firma > 0 then
    raise notice 'OJO: hay entregas sin firma guardadas antes de hoy. No se tocan: la regla es para las nuevas.';
  end if;
end $$;

-- 1. persona admite 'acompanante' ──────────────────────────────────────────────────────────────
-- El candado viejo nació dentro de la columna, sin nombre propio: se busca por lo que dice, y si no
-- aparece exactamente uno, se aborta.
do $$
declare
  v_n integer;
  v_nombre text;
begin
  select count(*), min(conname) into v_n, v_nombre
    from pg_constraint
   where conrelid = 'public.actas_vehiculo'::regclass and contype = 'c'
     and pg_get_constraintdef(oid) like '%persona%cliente%otra%nadie%'
     and pg_get_constraintdef(oid) not like '%firmo%';
  if v_n <> 1 then
    raise exception 'ABORTA: se esperaba 1 candado de «persona» y hay %.', v_n;
  end if;
  execute format('alter table public.actas_vehiculo drop constraint %I', v_nombre);
end $$;

alter table public.actas_vehiculo
  add constraint actas_persona_valida check (persona in ('cliente', 'acompanante', 'otra', 'nadie'));

-- 2. Firma el cliente o su acompañante (antes: solo el cliente) ─────────────────────────────────
alter table public.actas_vehiculo drop constraint actas_firma_solo_del_cliente;
alter table public.actas_vehiculo
  add constraint actas_firma_del_cliente_o_acompanante
  check (not firmo or (persona in ('cliente', 'acompanante') and firma_url is not null));

-- 3. La acompañante solo aparece firmando, y con su nombre ──────────────────────────────────────
alter table public.actas_vehiculo
  add constraint actas_acompanante_firma_con_nombre
  check (persona <> 'acompanante' or (firmo and length(btrim(coalesce(persona_nombre, ''))) >= 3));

comment on column public.actas_vehiculo.persona is
  'Quién estuvo en el cambio de manos: cliente (firma o se negó) · acompanante (la acompañante registrada del '
  'cliente; firma en su nombre, D-115) · otra (la entregó otra persona; firma solo la empresa) · nadie (no había '
  'nadie; firma solo la empresa, con las fotos). Al ENTREGAR la moto firma el cliente o su acompañante (mig 245).';
comment on column public.actas_vehiculo.huella_url is
  'La huella que dejó al registrarse quien firmó: la del cliente (clientes.autorizacion_datos_huella_url) o la de '
  'su acompañante (clientes.acompanante_huella_url). Solo si firmó.';

-- 4. Una moto no se entrega sin firma ──────────────────────────────────────────────────────────
-- Solo al guardar (insert): las actas guardadas no se cambian (trg_a0_acta_no_se_cambia).
create or replace function public.acta_vehiculo_entrega_firmada()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.sentido = 'entrega' and not coalesce(new.firmo, false) then
    raise exception 'Una moto no se entrega sin la firma del cliente o de su acompañante.';
  end if;
  return new;
end $$;

-- El nombre lo hace correr ANTES que trg_a0_acta_nace (van en orden alfabético): si falta la firma,
-- se rechaza antes de pedir número.
drop trigger if exists trg_a0_acta_entrega_firmada on public.actas_vehiculo;
create trigger trg_a0_acta_entrega_firmada
  before insert on public.actas_vehiculo
  for each row execute function public.acta_vehiculo_entrega_firmada();

-- 5. LA PRUEBA: lo que no se puede, se intenta y tiene que ser rechazado; lo que sí, tiene que pasar ─
do $$
declare
  v_rec  record;
  v_acta public.actas_vehiculo;
  v_max  integer;
  v_msg  text;
begin
  -- Una recepción sin acta: cada recepción admite una sola acta vigente.
  select r.id, r.moto_id into v_rec
    from public.recepciones_vehiculo r
   where r.moto_id is not null
     and not exists (select 1 from public.actas_vehiculo a where a.recepcion_id = r.id and a.anulada_at is null)
   order by r.created_at desc
   limit 1;
  if not found then
    raise exception 'ABORTA: no hay una recepción sin acta para hacer la prueba.';
  end if;
  select coalesce(max(numero), 0) into v_max from public.actas_vehiculo;

  begin
    -- a) una entrega sin firma
    begin
      insert into public.actas_vehiculo (sentido, motivo, recepcion_id, moto_id, persona, persona_nombre, firmo)
      values ('entrega', 'devolucion_cliente', v_rec.id, v_rec.moto_id, 'otra', 'PEDRO PRUEBA', false);
      raise exception 'FALLO-PRUEBA: dejó guardar una entrega sin firma';
    exception when others then
      v_msg := sqlerrm;
      if v_msg like 'FALLO-PRUEBA%' then raise; end if;
      if v_msg not like 'Una moto no se entrega sin la firma%' then
        raise exception 'FALLO-PRUEBA (entrega sin firma): otro error: %', v_msg;
      end if;
    end;

    -- b) la acompañante sin firmar (en un recibo, para que no la frene el paso 4)
    begin
      insert into public.actas_vehiculo (sentido, motivo, recepcion_id, moto_id, persona, persona_nombre, firmo)
      values ('recibe', 'otro', v_rec.id, v_rec.moto_id, 'acompanante', 'MARIA PRUEBA', false);
      raise exception 'FALLO-PRUEBA: dejó una acompañante sin firma';
    exception when others then
      v_msg := sqlerrm;
      if v_msg like 'FALLO-PRUEBA%' then raise; end if;
      if v_msg not like '%actas_acompanante_firma_con_nombre%' then
        raise exception 'FALLO-PRUEBA (acompañante sin firma): otro error: %', v_msg;
      end if;
    end;

    -- c) la acompañante firmando sin nombre
    begin
      insert into public.actas_vehiculo (sentido, motivo, recepcion_id, moto_id, persona, persona_nombre, firmo, firma_url)
      values ('entrega', 'devolucion_cliente', v_rec.id, v_rec.moto_id, 'acompanante', '  ', true, 'actas/prueba-245/firma.png');
      raise exception 'FALLO-PRUEBA: dejó una acompañante sin nombre';
    exception when others then
      v_msg := sqlerrm;
      if v_msg like 'FALLO-PRUEBA%' then raise; end if;
      if v_msg not like '%actas_acompanante_firma_con_nombre%' then
        raise exception 'FALLO-PRUEBA (acompañante sin nombre): otro error: %', v_msg;
      end if;
    end;

    -- d) otra persona «firmando»: solo firman el cliente o su acompañante
    begin
      insert into public.actas_vehiculo (sentido, motivo, recepcion_id, moto_id, persona, persona_nombre, firmo, firma_url)
      values ('entrega', 'devolucion_cliente', v_rec.id, v_rec.moto_id, 'otra', 'PEDRO PRUEBA', true, 'actas/prueba-245/firma.png');
      raise exception 'FALLO-PRUEBA: dejó firmar a otra persona';
    exception when others then
      v_msg := sqlerrm;
      if v_msg like 'FALLO-PRUEBA%' then raise; end if;
      if v_msg not like '%actas_firma_del_cliente_o_acompanante%' then
        raise exception 'FALLO-PRUEBA (otra persona firmando): otro error: %', v_msg;
      end if;
    end;

    -- e) el cliente firmando una entrega sigue pasando (se deshace enseguida)
    begin
      insert into public.actas_vehiculo (sentido, motivo, recepcion_id, moto_id, persona, firmo, firma_url)
      values ('entrega', 'devolucion_cliente', v_rec.id, v_rec.moto_id, 'cliente', true, 'actas/prueba-245/firma.png');
      raise exception 'DESHACER';
    exception when others then
      if sqlerrm <> 'DESHACER' then
        raise exception 'FALLO-PRUEBA: el cliente ya no puede firmar una entrega: %', sqlerrm;
      end if;
    end;

    -- f) el recibo de una moto abandonada, sin nadie y sin firma, sigue pasando (se deshace enseguida)
    begin
      insert into public.actas_vehiculo (sentido, motivo, recepcion_id, moto_id, persona, firmo, detalle)
      values ('recibe', 'retencion_mora', v_rec.id, v_rec.moto_id, 'nadie', false,
              jsonb_build_object('dondeEstaba', 'Prueba de la migración 245'));
      raise exception 'DESHACER';
    exception when others then
      if sqlerrm <> 'DESHACER' then
        raise exception 'FALLO-PRUEBA: ya no se puede recibir una moto abandonada: %', sqlerrm;
      end if;
    end;

    -- g) la entrega firmada por la acompañante, con su nombre: pasa
    insert into public.actas_vehiculo (sentido, motivo, recepcion_id, moto_id, persona, persona_nombre, firmo, firma_url)
    values ('entrega', 'devolucion_cliente', v_rec.id, v_rec.moto_id, 'acompanante', 'MARIA PRUEBA', true, 'actas/prueba-245/firma.png')
    returning * into v_acta;
    if v_acta.numero <> v_max + 1 or v_acta.persona <> 'acompanante' or not v_acta.firmo then
      raise exception 'FALLO-PRUEBA: la entrega de la acompañante quedó mal (número %, persona %).', v_acta.numero, v_acta.persona;
    end if;

    raise exception 'PRUEBA-TERMINADA';
  exception when others then
    if sqlerrm <> 'PRUEBA-TERMINADA' then raise; end if;
  end;

  if (select coalesce(max(numero), 0) from public.actas_vehiculo) <> v_max then
    raise exception 'FALLO-PRUEBA: quedó un acta de prueba.';
  end if;
  raise notice 'OK: la entrega sin firma se rechaza; la acompañante firma con su nombre; nadie más firma; el cliente y la moto abandonada siguen igual.';
end $$;

select public.registrar_migracion(245, '245_acta_firma_al_entregar.sql',
  'Acta (D-115): al ENTREGAR la moto firma el cliente o su acompañante registrada (persona = acompanante); '
  'una entrega sin firma no se guarda. El recibo sigue igual. Probada adentro (7 casos).');

commit;

-- ═══ VERIFICACIÓN (solo lectura) ═══
-- Debe salir UNA fila, todo en true y la anotación de la 245.
select (select a.que_hizo from public.migraciones_aplicadas a where a.numero = 245)                          as anotada_245,
       exists (select 1 from pg_constraint where conname = 'actas_persona_valida')                          as persona_acompanante,
       exists (select 1 from pg_constraint where conname = 'actas_firma_del_cliente_o_acompanante')         as firma_cliente_o_ella,
       exists (select 1 from pg_constraint where conname = 'actas_acompanante_firma_con_nombre')            as ella_con_nombre,
       not exists (select 1 from pg_constraint where conname = 'actas_firma_solo_del_cliente')              as candado_viejo_quitado,
       exists (select 1 from pg_trigger where tgname = 'trg_a0_acta_entrega_firmada')                       as entrega_con_firma,
       (select count(*) from public.actas_vehiculo)                                                         as actas_hoy;

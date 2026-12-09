-- ═══════════════════════════════════════════════════════════════════════════════════════════
-- 239 — LA PLATA QUE SE MANDA «A LA DEUDA» Y NO CABE QUEDA COMO SALDO A FAVOR (9-dic-2026, D-105,
--       aprobada por el dueño: «Sí, lo que no quepa queda a favor»)
--
-- QUÉ PASABA: cuando un pago llega con su reparto ya hecho («tanto a la deuda»), el motor baja SOLO
-- las deudas en estado 'pendiente'. Si la deuda estaba dentro de un acuerdo ('en_convenio'), o la
-- acababa de pagar otro pago, el motor no bajaba nada y esa plata desaparecía: salía del cliente y
-- no entraba a ninguna parte. A JAIDER FERRER (YAC80H) le pasó con $500 el 28-oct; la barrida del
-- 10-nov encontró 5 contratos más. El botón «Aplicar saldo a favor» se arregló el 14-nov (d6c57bb),
-- pero la base seguía dejando pasar lo mismo por el otro camino (registrar un pago con reparto).
--
-- QUÉ HACE: antes de guardar un pago que queda Confirmado con plata «a la deuda», la base mira cuánto
-- deben de verdad sus deudas 'pendiente' (las mismas que baja el motor). Lo que no quepa pasa de
-- `aplicado_deuda` a `aplicado_saldo_favor` (y en el `aplicado` de siempre: de «deuda» a «saldo»).
-- Ejemplo: mandan $40.000 a la deuda y solo debe $10.000 → la deuda baja $10.000 y quedan $30.000
-- a favor del cliente, a la vista, como cualquier sobrante.
--
-- QUÉ NO TOCA: el motor (`aplicar_pago_confirmado`) no se reescribe; esta es una revisión aparte que
-- corre ANTES que él, y el motor respeta el reparto que trae el pago (medido en la base viva el 9-dic).
-- No toca el reparto que hace el motor solo (pagos sin reparto), ni cajas, ni acuerdos, ni los pagos
-- de antes: la plata ya perdida se devuelve aparte, caso por caso, con decisión del dueño.
-- Corre DESPUÉS de `trg_a_pagos_en_fila` (los disparadores BEFORE van en orden alfabético), que pone en
-- fila los pagos del mismo contrato: dos pagos a la vez no pueden contar la misma deuda.
--
-- CÓMO DESHACERLA:
--   drop trigger if exists trg_b_deuda_explicita_cabe on public.pagos;
--   drop function if exists public.deuda_explicita_cabe();
-- ═══════════════════════════════════════════════════════════════════════════════════════════

begin;

-- Hoy se cobra lunes y miércoles: nada del reparto se cambia esos días antes de las 6 de la tarde.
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

-- Correrla dos veces no hace daño, pero lo dice con todas las letras.
do $guarda$
declare
  v_ya timestamptz;
begin
  select aplicada_en into v_ya from public.migraciones_aplicadas where numero = 239;
  if v_ya is not null then
    raise exception 'La 239 ya se corrió el % (hora de Bogotá). No se cambió nada y no hace falta volver a correrla.',
      to_char(v_ya at time zone 'America/Bogota', 'DD-MM-YYYY HH24:MI');
  end if;
end
$guarda$;

create or replace function public.deuda_explicita_cabe()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_cabe  numeric;
  v_sobra numeric;
begin
  if coalesce(new.aplicado_deuda, 0) <= 0 then return new; end if;
  if new.estado is distinct from 'Confirmado' then return new; end if;
  -- Solo cuando ENTRA a Confirmado: un pago que ya lo estaba ya fue repartido.
  if tg_op = 'UPDATE' and old.estado is not distinct from 'Confirmado' then return new; end if;
  -- El motor no reparte el alquiler de la prestada (su disparador lo deja afuera): esta revisión tampoco.
  if new.tipo_registro is not distinct from 'alquiler_reemplazo' then return new; end if;
  if new.contrato_id is null then return new; end if;

  -- Las mismas deudas que baja el motor cuando el pago trae su reparto.
  select coalesce(sum(d.monto_pendiente), 0) into v_cabe
    from public.deudas d
   where d.contrato_id = new.contrato_id
     and d.estado = 'pendiente'
     and d.monto_pendiente > 0;

  if new.aplicado_deuda <= v_cabe then return new; end if;

  v_sobra := new.aplicado_deuda - v_cabe;
  new.aplicado_deuda := v_cabe;
  new.aplicado_saldo_favor := coalesce(new.aplicado_saldo_favor, 0) + v_sobra;
  if jsonb_typeof(new.aplicado) = 'object' then
    new.aplicado := new.aplicado || jsonb_build_object(
      'deuda', v_cabe,
      'saldo', coalesce((new.aplicado ->> 'saldo')::numeric, 0) + v_sobra);
  end if;
  return new;
end;
$function$;

comment on function public.deuda_explicita_cabe() is
  'Mig 239 (D-105): la plata que un pago manda «a la deuda» y no cabe en las deudas pendientes queda como saldo a favor, en vez de perderse.';

drop trigger if exists trg_b_deuda_explicita_cabe on public.pagos;
create trigger trg_b_deuda_explicita_cabe
  before insert or update of estado on public.pagos
  for each row execute function public.deuda_explicita_cabe();

select public.registrar_migracion(239, '239_lo_que_no_cabe_en_la_deuda_queda_a_favor.sql',
  'La plata que se manda a la deuda y no cabe queda como saldo a favor (D-105)');

-- La prueba, con pagos de mentira que se deshacen solos. Si algo no da, NO se guarda nada.
do $prueba$
declare
  v_c1 uuid;          -- contrato sin deudas pendientes
  v_c2 uuid;          -- contrato con deudas pendientes
  v_deuda2 numeric;   -- cuánto deben sus deudas pendientes
  v_pago uuid;
  r1_deuda numeric; r1_saldo numeric; r1_json jsonb;
  r2_deuda numeric; r2_saldo numeric; r2_quedo numeric;
begin
  select c.id into v_c1
    from public.contratos c
   where c.estado = 'Activo' and c.motor_v2 and c.forma_pago <> 'Diario'
     and not exists (select 1 from public.deudas d
                      where d.contrato_id = c.id and d.estado = 'pendiente' and d.monto_pendiente > 0)
   order by c.id limit 1;

  select c.id, s.pend into v_c2, v_deuda2
    from public.contratos c
    join lateral (select sum(d.monto_pendiente) as pend from public.deudas d
                   where d.contrato_id = c.id and d.estado = 'pendiente' and d.monto_pendiente > 0) s on s.pend > 0
   where c.estado = 'Activo' and c.motor_v2 and c.forma_pago <> 'Diario'
   order by c.id limit 1;

  if v_c1 is null or v_c2 is null then
    raise exception '239 ABORTADA: no encontré contratos para la prueba. NO se guardó nada.';
  end if;

  begin
    -- 1) No cabe nada: $5.000 «a la deuda» de quien no debe deudas → $5.000 a favor.
    --    Igual que la app con una transferencia: entra pendiente con su reparto y después se confirma.
    insert into public.pagos (contrato_id, valor, metodo, estado, tipo_registro, fecha, aplicado,
                              aplicado_tarifa, aplicado_base_inicial, aplicado_deuda,
                              aplicado_convenio, aplicado_ahorro, aplicado_saldo_favor)
    values (v_c1, 5000, 'Transferencia', 'Pendiente', 'transferencia', current_date,
            '{"deuda": 5000, "semana": 0, "ahorro": 0, "convenio": 0, "saldo": 0}'::jsonb,
            0, 0, 5000, 0, 0, 0)
    returning id into v_pago;
    update public.pagos set estado = 'Confirmado' where id = v_pago;
    select aplicado_deuda, aplicado_saldo_favor, aplicado into r1_deuda, r1_saldo, r1_json
      from public.pagos where id = v_pago;

    -- 2) Cabe una parte: toda su deuda + $3.000 → la deuda queda en cero y $3.000 a favor.
    insert into public.pagos (contrato_id, valor, metodo, estado, tipo_registro, fecha, aplicado,
                              aplicado_tarifa, aplicado_base_inicial, aplicado_deuda,
                              aplicado_convenio, aplicado_ahorro, aplicado_saldo_favor)
    values (v_c2, v_deuda2 + 3000, 'Transferencia', 'Pendiente', 'transferencia', current_date,
            jsonb_build_object('deuda', v_deuda2 + 3000, 'semana', 0, 'ahorro', 0, 'convenio', 0, 'saldo', 0),
            0, 0, v_deuda2 + 3000, 0, 0, 0)
    returning id into v_pago;
    update public.pagos set estado = 'Confirmado' where id = v_pago;
    select aplicado_deuda, aplicado_saldo_favor into r2_deuda, r2_saldo
      from public.pagos where id = v_pago;
    select coalesce(sum(monto_pendiente), 0) into r2_quedo
      from public.deudas where contrato_id = v_c2 and estado = 'pendiente';

    raise exception using errcode = 'ZZ239', message = 'deshacer los pagos de prueba';
  exception when sqlstate 'ZZ239' then
    null;
  end;

  if r1_deuda is distinct from 0 or r1_saldo is distinct from 5000
     or (r1_json ->> 'deuda')::numeric is distinct from 0 or (r1_json ->> 'saldo')::numeric is distinct from 5000 then
    raise exception '239 ABORTADA: con $5.000 que no cabían quedó deuda $% y a favor $% (debía ser 0 y 5.000). NO se guardó nada.',
      r1_deuda, r1_saldo;
  end if;
  if r2_deuda is distinct from v_deuda2 or r2_saldo is distinct from 3000 or r2_quedo is distinct from 0 then
    raise exception '239 ABORTADA: con la deuda de $% + $3.000 quedó deuda $%, a favor $% y sin pagar $% (debía ser %, 3.000 y 0). NO se guardó nada.',
      v_deuda2, r2_deuda, r2_saldo, r2_quedo, v_deuda2;
  end if;
  raise notice 'OK 239: lo que no cabe en la deuda queda a favor (prueba con $5.000 sin deuda y con $% + $3.000).', v_deuda2;
end
$prueba$;

commit;

-- Revisión: el disparador quedó puesto, y en orden después del que pone los pagos en fila.
select t.tgname as disparador,
       (select string_agg(t2.tgname, ' → ' order by t2.tgname)
          from pg_trigger t2
         where t2.tgrelid = 'public.pagos'::regclass and not t2.tgisinternal
           and t2.tgname in ('trg_a_pagos_en_fila', 'trg_b_deuda_explicita_cabe')) as orden,
       (select aplicada_en at time zone 'America/Bogota' from public.migraciones_aplicadas where numero = 239) as corrida
  from pg_trigger t
 where t.tgrelid = 'public.pagos'::regclass and t.tgname = 'trg_b_deuda_explicita_cabe';

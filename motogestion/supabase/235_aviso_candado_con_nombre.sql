-- ===== 235: el aviso del candado de entrega dice el NOMBRE del cliente (3-dic-2026) =====
-- Pedido del dueño (3-dic-2026, «Sí, hazlo»), después del caso BRYAN BOCANEGRA / MAURICIO POLO: para
-- entregarle una moto a MAURICIO se eligió por error la RMY53H. El candado de la mig 222 la frenó con
-- «El contrato del cliente anterior está suspendido y no se ha liquidado», y para soltarla se liquidó a
-- BRYAN (LIQ-0157, anulada el mismo día) sin que nadie viera que era SU moto retenida y que él volvía a
-- pagar. Con el nombre a la vista el error se nota antes de liquidar. Ya se había propuesto el 24-nov con
-- la XZO72H (EMERSON ENRIQUE MARIMON), donde «el cliente anterior» confundió con otro cliente.
--
-- QUÉ CAMBIA: solo las PALABRAS de public.motivo_moto_sin_liquidar y de public.entregar_solo_liquidada.
--   · Cada aviso dice de quién es la moto y qué hacer. Antes, el candado y el paso 2 le pegaban siempre
--     «cierre esa liquidación», aunque en los casos b) y c) todavía no hay ninguna liquidación.
--   · El caso b) agrega «Si va a volver por ella, no se la entregue a otro» (aprobado aparte por el dueño).
--   · Si una moto tiene más de un contrato sin liquidar, nombra al más reciente (antes no había orden).
-- QUÉ NO CAMBIA: las tres reglas, su orden y qué motos frena. La prueba va adentro: cuenta las motos
--   frenadas antes y después en la misma transacción; si no son exactamente las mismas, se deshace todo.
-- PROTEGIDA (lección de la mig 124): antes de reescribir, revisa que las dos funciones vivas sigan siendo
--   las de la mig 222; si alguien las cambió después, aborta sin tocar nada.
-- VA CON: WizardContrato.tsx deja de pegarle «Ciérrela en Liquidaciones…» al aviso (ahora lo dice la base).
--   Si la app se publica antes de correr esto, el caso a) se queda un rato sin la instrucción; si se corre
--   antes, la instrucción sale repetida hasta publicar. Por eso: primero esta migración, luego publicar.
--
-- CÓMO DESHACERLA: volver a correr las secciones 1 y 3 de la mig 222 (las dos funciones, tal cual).

do $do$
declare
  v_def     text;
  v_antes   uuid[];
  v_despues uuid[];
begin
  -- Guardas: las funciones vivas tienen que ser las de la mig 222.
  v_def := pg_get_functiondef('public.motivo_moto_sin_liquidar(uuid)'::regprocedure);
  if v_def not like '%es por cumplimiento: esta moto va a quedar del cliente anterior.%'
     or v_def not like '%El contrato del cliente anterior está suspendido y no se ha liquidado.%'
     or v_def not like '%El contrato del cliente anterior recibió pagos y nunca se liquidó.%' then
    raise exception 'ABORTA: motivo_moto_sin_liquidar ya no es la de la migración 222 (alguien la cambió). No se tocó nada.';
  end if;
  v_def := pg_get_functiondef('public.entregar_solo_liquidada()'::regprocedure);
  if v_def not like '%Primero hay que cerrar esa liquidación (se puede cerrar sin firma). No se guardó nada.%' then
    raise exception 'ABORTA: entregar_solo_liquidada ya no es la de la migración 222 (alguien la cambió). No se tocó nada.';
  end if;

  select coalesce(array_agg(m.id order by m.id), '{}') into v_antes
    from public.motos m where public.motivo_moto_sin_liquidar(m.id) is not null;

  -- 1) LA REVISIÓN: mismas tres reglas de la mig 222, con el nombre del cliente.
  execute $f1$
create or replace function public.motivo_moto_sin_liquidar(p_moto_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $body$
  select coalesce(
    -- a) Liquidación abierta. Se busca por la moto de la liquidación y por la del contrato: durante un
    --    préstamo el contrato apunta a la prestada, y la liquidación guarda la propia.
    (select case when l.motivo = 'cumplimiento'
                 then 'La liquidación ' || coalesce(l.numero, 'sin número') || ' de ' || q.quien
                      || ' es por cumplimiento: esta moto va a quedar de ' || q.quien
                      || ' y no se puede entregar a otro cliente.'
                 else 'La liquidación ' || coalesce(l.numero, 'sin número') || ' de ' || q.quien
                      || ' no está cerrada (va en: ' || replace(l.estado, '_', ' ')
                      || '). Ciérrela en Liquidaciones; se puede cerrar sin firma.'
            end
       from public.liquidaciones l
       left join public.contratos c on c.id = l.contrato_id
       cross join lateral (
         select coalesce(nullif(upper(btrim(coalesce(
                  (select cl.nombre from public.clientes cl where cl.id = l.cliente_id),
                  (select cl.nombre from public.clientes cl where cl.id = c.cliente_id)))), ''),
                'el cliente anterior') as quien
       ) q
      where (l.moto_id = p_moto_id or c.moto_id = p_moto_id)
        and l.estado not in ('cerrada', 'anulada')
      order by l.created_at
      limit 1),
    -- b) Cliente con la moto retenida y sin liquidar.
    (select 'Esta es la moto de ' || coalesce(nullif(upper(btrim(cl.nombre)), ''), 'un cliente sin nombre')
            || ': está retenida y su contrato no se ha liquidado. Si va a volver por ella, no se la '
            || 'entregue a otro; si no, liquide su contrato en Liquidaciones.'
       from public.contratos c
       left join public.clientes cl on cl.id = c.cliente_id
      where c.moto_id = p_moto_id
        and c.estado = 'Suspendido'
        and not exists (select 1 from public.liquidaciones l
                         where l.contrato_id = c.id and l.estado = 'cerrada')
      order by c.created_at desc
      limit 1),
    -- c) Contrato terminado que tuvo plata y nunca se liquidó.
    (select coalesce(nullif(upper(btrim(cl.nombre)), ''), 'El cliente anterior')
            || ' tuvo esta moto, hizo pagos y su contrato nunca se liquidó. Liquide ese contrato en '
            || 'Liquidaciones antes de entregarla.'
       from public.contratos c
       left join public.clientes cl on cl.id = c.cliente_id
      where c.moto_id = p_moto_id
        and c.estado in ('Cancelado', 'Finalizado')
        and exists (select 1 from public.pagos p
                     where p.contrato_id = c.id and p.estado is distinct from 'Rechazado')
        and not exists (select 1 from public.liquidaciones l
                         where l.contrato_id = c.id and l.estado = 'cerrada')
      order by c.created_at desc
      limit 1)
  );
$body$
  $f1$;

  -- 3) EL CANDADO DE LA RESERVA: el aviso ya dice qué hacer; se quita la instrucción fija.
  execute $f2$
create or replace function public.entregar_solo_liquidada()
returns trigger
language plpgsql
security definer
set search_path = public
as $body$
declare
  v_motivo text;
begin
  v_motivo := public.motivo_moto_sin_liquidar(new.id);
  if v_motivo is not null then
    raise exception 'No se puede entregar la moto %: % No se guardó nada.',
      coalesce(new.placa, 'sin placa'), v_motivo;
  end if;
  return new;
end;
$body$
  $f2$;

  select coalesce(array_agg(m.id order by m.id), '{}') into v_despues
    from public.motos m where public.motivo_moto_sin_liquidar(m.id) is not null;
  if v_antes is distinct from v_despues then
    raise exception 'ABORTA: con el texto nuevo frena otras motos (antes %, ahora %). No se tocó nada.',
      cardinality(v_antes), cardinality(v_despues);
  end if;
  raise notice 'OK: frena las mismas % motos que antes.', cardinality(v_antes);
end
$do$;

-- Los permisos quedan como en la mig 222 (create or replace los conserva; se repiten por si acaso).
revoke execute on function public.motivo_moto_sin_liquidar(uuid) from public, anon;
grant execute on function public.motivo_moto_sin_liquidar(uuid) to authenticated;
revoke execute on function public.entregar_solo_liquidada() from public, anon, authenticated;

-- Revisión: lo que hoy ve el paso 2 del contrato (las motos Disponibles frenadas, con su aviso nuevo).
select m.placa, s.motivo as aviso_nuevo
  from public.motos_sin_liquidar s
  join public.motos m on m.id = s.moto_id
 order by m.placa;

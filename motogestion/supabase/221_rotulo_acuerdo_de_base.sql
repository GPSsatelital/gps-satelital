-- ═══════════════════════════════════════════════════════════════════════════════════════════
-- 221 — EL ACUERDO DE LA BASE DICE QUÉ FINANCIA (7-nov-2026)
--        (visto en la revisión de la DPU45I · «Sí, arranca» · «Sí, también los 5»)
--
-- QUÉ PASABA. Cuando el cliente no completa el ahorro de la base ($308.000), el sistema le arma un
-- acuerdo por lo que le faltó. En la lista de qué financia ese acuerdo (la «partitura», mig 116) el
-- único renglón decía un nombre que no explica nada:
--   · «Monto pactado sin deuda registrada (ver motivo del acuerdo)»: lo pone el disparador desde la
--     mig 128, así que así siguen naciendo todos.
--   · «Ajuste pactado (redondeo de cuotas)»: el nombre de antes de la 128.
--   Medido el 7-nov: de los 74 acuerdos de base vigentes, 66 dicen el primero y 8 el segundo; de los
--   vencidos que se siguen cobrando, 2 y 3. En los 79 el renglón es uno solo y vale lo mismo que el
--   acuerdo, y ninguno pasa de $308.000: desde la mig 179 el acuerdo de base lleva SOLO el ahorro.
--
-- QUÉ CAMBIA. Ese renglón pasa a decir «Lo que faltó del ahorro de la base inicial»:
--   1. En el disparador (public.convenio_marca_contemplado), para los que nazcan de aquí en adelante.
--      Solo cuando el acuerdo es el de la base; los demás acuerdos siguen como estaban.
--   2. En los 79 que ya existen: 74 vigentes y 5 vencidos (el dueño eligió incluirlos).
--
-- QUÉ NO CAMBIA: ninguna cifra (solo el nombre del renglón; lo que vale queda igual), ningún acuerdo
-- ya terminado (35: son historia), y dos vencidos que no tienen ninguno de los dos nombres viejos: uno
-- ya decía «Lo que faltó de la base inicial ($510.000 − $202.000 entregados)» y otro no tiene lista.
-- Los acuerdos ya impresos y firmados conservan el nombre viejo en el papel: si se reimprimen, sale el
-- nuevo. Cambiar solo la partitura no despierta ningún disparador de convenios (esos miran el total,
-- el estado, o actúan al crear o borrar).
--
-- CÓMO. Se lee el disparador VIVO (pg_get_functiondef) y se cambia un pedazo que tiene que aparecer
-- exactamente una vez; si no, aborta sin tocar nada (lección de la mig 124). Si ya está puesto (marca
-- «mig 221»), no hace nada. Sin tablas nuevas ni temporales.
--
-- LA PRUEBA VA ADENTRO: se crea un acuerdo de base de prueba y otro que no es de base, en un contrato
-- sin acuerdos, se mira cómo nació el renglón de cada uno y se deshacen los dos. Así se comprueba
-- también que crear acuerdos sigue funcionando. Si algo no da, se cancela todo.
--
-- CÓMO DESHACERLA: volver a poner en el disparador el nombre fijo «Monto pactado sin deuda registrada
-- (ver motivo del acuerdo)» y, en los 79, el nombre que tenía cada uno (66 + 2 el primero, 8 + 3 el
-- segundo). No toca ninguna cifra.
-- ═══════════════════════════════════════════════════════════════════════════════════════════

select public.tomar_foto_plata('antes-221') as contratos_fotografiados;

begin;

-- ─── 1. EL DISPARADOR: los acuerdos de base nacen con el nombre nuevo ────────────────────────
do $mig$
declare
  v_def text; v_n int;
  a_et constant text := '''tipo'', ''ajuste'', ''etiqueta'', ''Monto pactado sin deuda registrada (ver motivo del acuerdo)'',';
  b_et constant text := '''tipo'', ''ajuste'', ''etiqueta'', /* mig 221: el acuerdo de base dice qué financia */ '
                     || 'case when new.concepto = ''Base inicial incompleta al crear el contrato'' '
                     || 'then ''Lo que faltó del ahorro de la base inicial'' '
                     || 'else ''Monto pactado sin deuda registrada (ver motivo del acuerdo)'' end,';
begin
  v_def := pg_get_functiondef('public.convenio_marca_contemplado()'::regprocedure);
  if position('mig 221' in v_def) > 0 then raise notice 'NADA QUE HACER: el disparador ya pone el nombre nuevo.'; return; end if;
  v_n := (length(v_def) - length(replace(v_def, a_et, ''))) / length(a_et);
  if v_n <> 1 then raise exception 'El renglón del sobrante aparece % veces en el disparador, se esperaba 1. No se tocó nada.', v_n; end if;
  execute replace(v_def, a_et, b_et);
  raise notice 'LISTO: el disparador pone «Lo que faltó del ahorro de la base inicial».';
end
$mig$;

-- ─── 2. LOS 79 QUE YA EXISTEN ────────────────────────────────────────────────────────────────
-- Solo cambia el nombre del único renglón (jsonb_set sobre la etiqueta); lo que vale no se toca.
do $fix$
declare n int; v_quedan int;
begin
  update public.convenios cv
     set partitura = jsonb_set(cv.partitura, '{0,etiqueta}', to_jsonb('Lo que faltó del ahorro de la base inicial'::text))
   where cv.concepto = 'Base inicial incompleta al crear el contrato'
     and cv.estado in ('activo', 'incumplido')
     and jsonb_typeof(cv.partitura) = 'array'
     and jsonb_array_length(cv.partitura) = 1
     and cv.partitura -> 0 ->> 'tipo' = 'ajuste'
     and cv.partitura -> 0 ->> 'etiqueta' in ('Monto pactado sin deuda registrada (ver motivo del acuerdo)',
                                              'Ajuste pactado (redondeo de cuotas)')
     and (cv.partitura -> 0 ->> 'monto')::numeric = cv.deuda_total;
  get diagnostics n = row_count;
  if n = 0 then raise exception 'No se encontró ningún acuerdo de base con el nombre viejo. No se cambió nada.'; end if;

  select count(*) into v_quedan from public.convenios cv
   where cv.concepto = 'Base inicial incompleta al crear el contrato'
     and cv.estado in ('activo', 'incumplido')
     and jsonb_typeof(cv.partitura) = 'array'
     and exists (select 1 from jsonb_array_elements(cv.partitura) r
                  where r ->> 'etiqueta' in ('Monto pactado sin deuda registrada (ver motivo del acuerdo)',
                                             'Ajuste pactado (redondeo de cuotas)'));
  if v_quedan > 0 then
    raise exception 'Quedaron % acuerdos de base con un nombre viejo que no se pudieron cambiar. No se cambió nada.', v_quedan;
  end if;
  raise notice 'LISTO: % acuerdos de base con el nombre nuevo (el 7-nov se midieron 79).', n;
end
$fix$;

-- ─── 3. LA PRUEBA: dos acuerdos de prueba, deshechos al terminar ─────────────────────────────
-- Sin deudas marcadas (deudas_incluidas vacío) y sin semanas (cubre_periodo_hasta vacío): así el
-- disparador no toca nada del contrato y el renglón del sobrante es el acuerdo entero.
do $prueba$
declare
  v_contrato uuid; v_id uuid;
  v_base text; v_otro text;
begin
  select c.id into v_contrato from public.contratos c
   where c.estado = 'Activo' and coalesce(c.motor_v2, false) and c.forma_pago <> 'Diario'
     and not exists (select 1 from public.convenios cv where cv.contrato_id = c.id)
     and not exists (select 1 from public.deudas d where d.contrato_id = c.id and d.estado = 'en_convenio')
   order by c.created_at limit 1;
  if v_contrato is null then raise exception 'No hay un contrato sin acuerdos para la prueba. No se cambió nada.'; end if;

  begin
    insert into public.convenios (contrato_id, numero_convenio, deuda_total, cuota_por_periodo, numero_cuotas,
                                  cuotas_pagadas, fecha_limite, estado, concepto, deudas_incluidas)
    values (v_contrato, 1, 308000, 40000, 8, 0, zala.hoy() + 60, 'activo',
            'Base inicial incompleta al crear el contrato', '{}')
    returning id into v_id;
    select partitura -> 0 ->> 'etiqueta' into v_base from public.convenios where id = v_id;
    raise exception using errcode = 'ZZ221', message = 'deshacer el acuerdo de base de prueba';
  exception when sqlstate 'ZZ221' then
    null;   -- el acuerdo de prueba queda deshecho; el nombre ya se leyó
  end;

  begin
    insert into public.convenios (contrato_id, numero_convenio, deuda_total, cuota_por_periodo, numero_cuotas,
                                  cuotas_pagadas, fecha_limite, estado, concepto, deudas_incluidas)
    values (v_contrato, 1, 100000, 25000, 4, 0, zala.hoy() + 30, 'activo',
            'Prueba de la mig 221 (acuerdo que no es de base)', '{}')
    returning id into v_id;
    select partitura -> 0 ->> 'etiqueta' into v_otro from public.convenios where id = v_id;
    raise exception using errcode = 'ZZ221', message = 'deshacer el acuerdo de prueba';
  exception when sqlstate 'ZZ221' then
    null;
  end;

  raise notice 'Prueba de la 221: el de base nació con «%» y el otro con «%».', v_base, v_otro;
  if v_base is distinct from 'Lo que faltó del ahorro de la base inicial'
     or v_otro is distinct from 'Monto pactado sin deuda registrada (ver motivo del acuerdo)' then
    raise exception 'La prueba de la 221 no dio lo esperado; no se cambió nada. El de base nació con «%» y el otro con «%».',
      coalesce(v_base, 'nada'), coalesce(v_otro, 'nada');
  end if;
end
$prueba$;

select public.registrar_migracion(221, '221_rotulo_acuerdo_de_base.sql',
  'El acuerdo de la base dice «Lo que faltó del ahorro de la base inicial» en vez de «Monto pactado sin deuda registrada»: el disparador y los 79 vigentes o vencidos');

commit;

select public.tomar_foto_plata('despues-221');

-- ─── VERIFICACIÓN ────────────────────────────────────────────────────────────────────────────
-- Debe salir (con las cifras del 7-nov; si entre tanto nació otro acuerdo de base, sale uno más):
--   activo     · Lo que faltó del ahorro de la base inicial                         · 74
--   incumplido · Lo que faltó del ahorro de la base inicial                         · 5
--   incumplido · Lo que faltó de la base inicial ($510.000 − $202.000 entregados)   · 1
--   incumplido · (vacío)                                                             · 1
--   y en todas las filas, pesos_movidos 0.
select cv.estado, coalesce(cv.partitura -> 0 ->> 'etiqueta', '(vacío)') as dice, count(*) as acuerdos,
       (select count(*) from public.comparar_fotos('antes-221', 'despues-221')) as pesos_movidos
  from public.convenios cv
 where cv.concepto = 'Base inicial incompleta al crear el contrato' and cv.estado in ('activo', 'incumplido')
 group by 1, 2
 order by 1, 3 desc;

-- Limpieza de las fotos (cuando ya se haya visto el 0):
-- delete from public.foto_plata where etiqueta in ('antes-221', 'despues-221');

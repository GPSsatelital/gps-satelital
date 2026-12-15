-- ═══════════════════════════════════════════════════════════════════════════════════════════
-- 238 — LA FECHA DE CORTE QUEDA GUARDADA EN LA LIQUIDACIÓN (9-dic-2026, aprobada por el dueño: «Sí, las 4 partes»)
--
-- QUÉ PASABA: la fecha hasta la cual se le cobra al cliente («¿qué día se guardó la moto?») no se
-- guardaba en ningún lado. Al volver a abrir la liquidación, la pantalla la volvía a calcular desde
-- las recepciones, y se la ponía sola encima de lo que alguien hubiera corregido. La LIQ-0142 (LUIS
-- BERMUDEZ) se dañó así 4 minutos después de corregirla ($1.076.000 → $2.506.000). Y el papel decía
-- «hasta el día en que la moto volvió a la empresa» sin decir cuál.
--
-- QUÉ HACE: una columna `liquidaciones.fecha_corte`. La pantalla la llena al darle «Registrar revisión
-- y calcular» con la fecha que se usó; al volver a abrirla propone esa; el documento la imprime.
--
-- QUÉ NO TOCA: ninguna cifra, ningún estado, ninguna liquidación existente (las de antes quedan con la
-- columna vacía y se imprimen igual que siempre). No hay que llenarla hacia atrás: la fecha con la que
-- se calcularon no quedó guardada en ningún lado, y adivinarla sería inventar.
--
-- ORDEN: correr ESTA migración ANTES de publicar el código. Si el código llega primero, «calcular» falla
-- (la columna no existe) y no se puede liquidar a nadie hasta correrla.
--
-- CÓMO DESHACERLA:  alter table public.liquidaciones drop column if exists fecha_corte;
-- ═══════════════════════════════════════════════════════════════════════════════════════════

begin;

alter table public.liquidaciones add column if not exists fecha_corte date;

comment on column public.liquidaciones.fecha_corte is
  'Hasta qué día se le cobró al cliente: la fecha con la que se calculó (mig 238). null = calculada antes del 9-dic-2026.';

select public.registrar_migracion(238, '238_fecha_corte_liquidacion.sql',
  'La fecha de corte queda guardada en la liquidación, se propone al volver a abrirla y sale en el documento');

-- La prueba (si algo no da, NO se guarda nada).
do $prueba$
declare
  v_tipo text;
  v_llenas int;
begin
  select data_type into v_tipo
    from information_schema.columns
   where table_schema = 'public' and table_name = 'liquidaciones' and column_name = 'fecha_corte';
  if v_tipo is distinct from 'date' then
    raise exception '238 ABORTADA: la columna fecha_corte no quedó como fecha (quedó %). NO se guardó nada.', v_tipo;
  end if;
  select count(*) into v_llenas from public.liquidaciones where fecha_corte is not null;
  if v_llenas <> 0 then
    raise exception '238 ABORTADA: % liquidaciones ya traen fecha_corte; esta migración no debía llenar ninguna. NO se guardó nada.', v_llenas;
  end if;
  raise notice 'OK 238: columna fecha_corte creada, vacía en todas las liquidaciones.';
end
$prueba$;

commit;

-- Revisión: la columna y cuántas liquidaciones hay (todas con la fecha vacía).
select count(*) as liquidaciones, count(fecha_corte) as con_fecha_corte from public.liquidaciones;

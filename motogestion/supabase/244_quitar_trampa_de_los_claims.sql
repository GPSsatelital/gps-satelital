-- ═══════════════════════════════════════════════════════════════════════════════════════════
-- 244 — LA TRAMPA DE LOS CLAIMS, ARREGLADA DE RAÍZ (14-dic-2026)
--        (en PENDIENTES P4 desde el 2-dic; el dueño lo aprobó el 14-dic: «Sí, arréglala»)
--
-- EL PROBLEMA: ya tumbó cinco migraciones (226, 227, 231, 240 y 243). Una migración que se prueba
-- haciéndose pasar por un usuario (set_config('request.jwt.claims', …, true) dentro de un bloque que
-- se deshace) deja ese dato en texto vacío. Al anotarse, registrar_migracion() usa el valor por
-- defecto de migraciones_aplicadas.aplicada_por, que convierte el dato a json sin mirar si está vacío:
-- «invalid input syntax for type json». La migración entera se deshace. Hasta hoy, cada migración
-- tenía que acordarse de dejar el dato en '{}' antes de anotarse.
--
-- LO MEDIDO ANTES (base viva, 14-dic): es el ÚNICO lugar que lee request.jwt.claims sin nullif.
-- Se revisaron funciones, valores por defecto y políticas. auth.uid() y auth.jwt() ya lo protegen.
-- registrar_migracion() no lee el dato: solo se apoya en el valor por defecto.
--
-- QUÉ HACE: cambia solo ese valor por defecto. Si el dato viene vacío, se toma como «sin dato» y cae
-- en current_user, igual que cuando no hay nadie conectado.
--
-- QUÉ NO TOCA: ninguna fila (tampoco las de migraciones_aplicadas), ninguna función, ningún dato del
-- negocio. La línea '{}' que traen la 240, la 242 y la 243 sigue sirviendo y no hace daño.
--
-- LA PRUEBA VA ADENTRO: deja el dato vacío a propósito (exactamente lo que dejaba la trampa) y se
-- anota con registrar_migracion() sin limpiarlo. Con el valor viejo eso reventaba. Si la 244 queda
-- anotada, el arreglo sirve.
--
-- CÓMO DESHACERLA:
--   alter table public.migraciones_aplicadas alter column aplicada_por set default
--     coalesce((current_setting('request.jwt.claims', true))::json ->> 'email', current_user::text);
--   delete from public.migraciones_aplicadas where numero = 244;
-- ═══════════════════════════════════════════════════════════════════════════════════════════

begin;

-- 1. EL ARREGLO ─────────────────────────────────────────────────────────────────────────────────
alter table public.migraciones_aplicadas
  alter column aplicada_por set default
    coalesce(nullif(current_setting('request.jwt.claims', true), '')::json ->> 'email', current_user::text);

-- 2. LA PRUEBA: la trampa armada a propósito, y anotarse igual ──────────────────────────────────
select set_config('request.jwt.claims', '', true);

select public.registrar_migracion(244, '244_quitar_trampa_de_los_claims.sql',
  'La trampa de los claims, arreglada de raíz: aplicada_por lee request.jwt.claims con nullif (ya había tumbado '
  || 'las migraciones 226, 227, 231, 240 y 243). Se anotó con el dato vacío a propósito.');

do $prueba$
declare
  v_por text;
begin
  select aplicada_por into v_por from public.migraciones_aplicadas where numero = 244;
  if v_por is null or v_por = '' then
    raise exception '244 ABORTADA: se anotó sin decir quién (aplicada_por = «%»). NO se tocó nada.', v_por;
  end if;
end
$prueba$;

commit;

-- ═══ VERIFICACIÓN (solo lectura) ═══
-- Debe salir UNA fila: la anotación de la 244, quién la corrió (postgres desde el editor) y el valor por
-- defecto nuevo, con «NULLIF».
select (select a.que_hizo from public.migraciones_aplicadas a where a.numero = 244)     as anotada_244,
       (select a.aplicada_por from public.migraciones_aplicadas a where a.numero = 244) as aplicada_por,
       (select column_default from information_schema.columns
         where table_schema = 'public' and table_name = 'migraciones_aplicadas'
           and column_name = 'aplicada_por')                                              as valor_por_defecto;

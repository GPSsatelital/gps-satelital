# El auxiliar administrativo y sus visitas — manuales

Dos manuales cortos, en el formato de `docs/manual-liquidacion/` (A4, foto real del celular a la izquierda y
explicación a la derecha). Salen de la D-095 y su ajuste:

- **`manual-auxiliar.html`** → *«Su usuario: auxiliar administrativo»*, **para JOHAN** (7 páginas): su app (Visitas,
  Motos, Contratos, Más), las tres listas para ver, Mis visitas, «📍 Confirmar ubicación» (él no marca nada;
  «📲 Pedírsela a …»), qué hacer si el supervisor marca ✗ y cuándo se le pagan los $ 40.000.
- **`manual-auxiliar-supervisores.html`** → *«Las visitas del auxiliar»*, **para los supervisores y el
  administrador** (5 páginas): dónde les salen, ✓/✗ con la pregunta exacta de la app, qué pasa después, y la vista
  del administrador (quién se demora y la moto sin supervisor).

🔴 **Las fotos y los PDF NO se versionan** (`.gitignore`): las listas de Motos, Contratos y Taller son las reales,
con nombres de clientes.

Lo que estos manuales **no** cubren: el formulario de la visita por dentro, y las entregas y recibos de motos que el
auxiliar hará cuando se lo pidan (la parte 3 de la D-095, que todavía no existe).

## Cómo volver a generarlos

1. Con `npm run dev` corriendo y la sesión abierta: `node motogestion/scripts/manual/recibe-sesion.mjs`
   y entregarle la sesión desde la consola de la app (igual que los otros manuales).
2. `node motogestion/scripts/manual/capturas-auxiliar.mjs` → `img/` (20 fotos y `textos.json`, con los textos de
   los «¿Seguro?» y del WhatsApp, que no se pueden fotografiar).
3. `node motogestion/scripts/manual/revisar-paginas.mjs docs/manual-auxiliar/manual-auxiliar.html` (y lo mismo
   con el de los supervisores): tiene que decir «Ninguna se pasa de una hoja».
4. Chrome sin ventana con `--print-to-pdf` sobre cada HTML.
5. Borrar a mano `%TEMP%\mg-sesion-manual.json` y comprobar que no quedó: el guion NO lo borra.

## Lo que hay que saber del guion de capturas

- **En ese Chrome no se escribe NADA en la base.** El candado contesta en la página toda escritura a
  `/rest/v1` y `/storage/v1`. Solo deja pasar las rpc que leen: `aux_motos`, `aux_contratos`, `aux_taller` y
  `nombres_subadmins`. También ataja la renovación y el cierre de la sesión, para no tocar la del dueño.
  Al final imprime **«Escrituras que salieron hacia Supabase (deben ser 0)»**.
- **El rol se finge** con `localStorage.__vista_manual` (`johan` · `supervisor` · `jefe`): se cambia solo el
  perfil que lee la app (rol, nombre y permisos). `jefe` es la sesión real del dueño.
- **Las visitas son inventadas**: las filas de `confirmaciones_ubicacion`, `mis_visitas_asignadas` y
  `mis_reverificaciones` las contesta el guion (placas ABC12D… y «CLIENTE DE EJEMPLO …»).
- `window.confirm` contesta que sí y guarda la pregunta; `window.open` guarda el enlace del WhatsApp sin abrirlo.
  Así salen los textos exactos sin mandar nada.
- Las fotos del aviso «Listo…» se recortan en el manual: como el candado no guarda, la tarjeta no se va de
  «Por hacer» después de marcar, y en la app de verdad sí se va.
- Al final mide a 375 px que nada se salga de la pantalla y que los nombres de los clientes salgan completos.

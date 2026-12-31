# PENDIENTES — MotoGestión

Lista viva y **ordenada por prioridad**. La idea es que nada se pierda a medida que se desarrolla.

- **Cómo se usa:** se agrega abajo de su bloque, se marca `[x]` al cerrarlo y se mueve a "Cerrados"
  con la fecha. Si algo sube o baja de prioridad, se mueve de bloque y se dice por qué.
- **Quién lo hace:** 🧑 = tarea del dueño / la operación · 💻 = tarea de desarrollo.
- 📋 = salió de la pizarra del dueño (foto del 19-sep).
- ⚠️ **Por definir** = está anotado con una lectura provisional, pero **antes de construirlo hay que
  preguntarle al dueño la pregunta que dice ahí**. No arrancar sin esa respuesta.
- Última revisión: **17-dic-2026, tarde** (reclamo de CARLOS ARIZA revisado placa por placa y el plan de la IGC57I
  aprobado para el 18-dic, con los encargados; el dueño eligió las mejoras 1 y 2 de la nómina — ver el primer punto de
  AHORA; antes, ese mismo día: la nómina: cerrar una semana ya no paga dos veces, la ZIB64G de CARLOS ALVAREZ
  y cerrar o pagar con el papel firmado, D-116; el acta pide firma solo al entregar, D-115; el 15-dic: informe de cómo van los
  supervisores desde el 1-dic y el acta de entrega y recibo publicada a pedido del dueño, D-114; antes, el 14-dic: RAMON
  BARON pasa a pagar los lunes, D-110; un préstamo ya no frena el cobro, D-111; la visita de la QBI80I marcada «no
  coincide» por error, corregida, D-112; la cuenta de JOSE en la RML54H, cerrada; la de JORGE BELLO, revisada y bien;
  reabrir una liquidación cerrada sin firma, D-113).

## 🧭 TABLERO — lo primero que se mira (método «un solo carril», aprobado el 9-dic-2026)

Una sola sesión escribe código a la vez. **Terminado = publicado y comprobado en la app.** Lo que no se publica el
mismo día se guarda en GitHub en una rama con nombre, nunca en archivos sueltos de un PC. Este tablero se actualiza en
el mismo commit que cierra cada tarea.

**▶️ AHORA (una sola cosa)**
- ✅ **31-dic: la recolección se guarda TODA o no se guarda NADA — PUBLICADO** (D-124, mig 248; caso DQL71I; arreglo aprobado por el
  dueño el 31-dic: «Solo la recolección»). La ventana guardaba por pasos sueltos y la DQL71I quedó a medias (recepción y
  gestión sí; contrato Activo, sin multa, lavada ni acta); al reintentar, el candado de la recepción frenaba todo. Ahora
  una función de la base (`registrar_recoleccion`) lo hace en una sola operación, y el reintento con el mismo número
  contesta «ya estaba». Código en la rama `claude/bold-villani-aeac73`: tsc, 1.499 pruebas y build en verde.
  ✅ Vista a 375 px con una base de mentira, sin guardar nada real: guarda, el reintento dice «ya estaba», la señal
  cortada y el contrato que ya no está Activo dan su mensaje, y sale la copia del acta.
  ✅ La 248 la corrió el dueño el 31-dic (la primera vez la frenó un error de mi prueba, que esperaba «true» donde la
  base escribe «t»; ver DERRAPES). Medido a las 2:09 p. m.: anotada, la función contesta «Faltan datos…» sin guardar
  nada, y la prueba no dejó ni recepciones ni deudas. ✅ Publicado el 31-dic (main 3601459): la app de Vercel ya trae
  la llamada nueva (medido a las 2:13 p. m.). Falta el primer caso real.
  🔲 DQL71I: el SQL de corrección (31-dic, en el chat) seguía sin correr a las 2:09 p. m. (contrato Activo, moto
  Asignada en bodega, 0 deudas de hoy).
  Que ARIZA no la vuelva a recolectar mientras tanto: el candado de 30 minutos ya venció y quedaría repetida.
  🔲 Preguntarle a ARIZA qué decía el primer mensaje rojo (el de las 09:48), para saber qué paso falló.
- ✅ **23 y 29-dic: la nómina — la retención paga UNA semana, la prestada va a la moto propia y nada se paga dos veces**
  (D-122, pedido del dueño el 23-dic). Hecho y probado: tsc, 1.494 pruebas y build; comparado con los datos reales
  (semana del 14-dic $3.146.250 → $3.123.750; del 21-dic $2.890.000 → $2.886.250). **Publicado el 29-dic** por pedido del
  dueño («Publícalo»). No toca la base ni lo que se le cobra al cliente.
  ✅ Las semanas del 14 y del 21-dic ya se pueden cerrar: salen con las reglas nuevas (el 30-dic, con firma).
  🔲 Para otra sesión (dueño, 23-dic: «eso déjalo anotado para después»): la «retención en campo», cuando se pone la
  multa sin hacer la retención en la app y el cliente la acepta o la firma como evidencia, para que nadie ponga multas
  sin hacer de verdad la gestión.
  🔲 Visto en el análisis, sin plan: de 54 contratos con semanas corridas, 4 no cuadran con lo registrado. RMU62H y
  RLT88H tienen el doble anotado (corregir); la ZIB64G queda igual; la ZHO34G, solo con permiso.
  🔲 Visto en el análisis, sin plan: el alquiler de la prestada que entra como transferencia cuenta para el portafolio
  equivocado (RMZ48H: $27.000 y $14.000 a la cuenta de COSTA, cuentan para PRADERA; DQF52I: $10.000 a la de RASTREADOR).
- ✅ **23-dic: las 5 semanas viejas de nómina (26-oct al 23-nov), CERRADAS y anotadas como pagadas** (D-121): 25 cierres
  y 6 pagos por $12.685.000, sin firma, con constancia y sin entregar plata. Medido: 37 cierres y 11 pagos en total, nada
  repetido. **No queda ninguna semana vieja abierta; desde la del 14-dic, con firma.**
  ✅ Los $7.500 que la semana del 30-nov le pagó a ARIZA y eran de WILINTON (IGC58I): **se dejan así** (dueño, 23-dic).
  🔲 Defecto sin plan: la nómina cuenta las semanas viejas con la moto de HOY; cada prestada que vuelve las mueve.
  Desde la semana del 14-dic, la D-122 cuenta la semana con la moto propia del cliente: los préstamos ya no la mueven.
- ✅ **21-dic: las semanas del 30-nov y del 7-dic, CERRADAS y PAGADAS en la app** (D-117). Las apretó Claude con la
  sesión del dueño («Hacelo vos»): 12 cierres «en papel» y 5 pagos ($5.085.000; lo entregado el 18-dic fue
  $5.100.000). Sin la firma de los supervisores, **por única vez**: la foto es una constancia del pago del 18-dic
  (Escritorio › 1 Nómina › `2026-12-21 Cierre de las semanas del 30-nov y 7-dic`). Medido después: nada repetido y
  la semana del 14-dic igual. **Desde la semana del 14-dic, con firma.**
  🔲 **30-dic:** ALFONSO $266.250 (no cobró el 18-dic) + su semana del 14-dic, con firma · ARIZA $11.250 a mano
  (IGC34I y RLT68H, anotadas el 19-dic). ✅ Las semanas del 26-oct al 23-nov: cerradas el 23-dic (D-121).
  🔲 Dos defectos que movieron cifras ya pagadas (sin plan): un contrato cancelado borra sus semanas viejas (IEW48I,
  −$15.000 a WILINTON) y un acuerdo nuevo cambia semanas viejas (IEW60I).
- ✅ **«Devolver» la prestada ya no deja la moto propia «con el cliente» si sigue en el taller** (D-119, pedido
  del dueño el 21-dic: «que no pase más»). Hecho y probado (tsc, 1.462 pruebas, build y la ventana vista a 375 px).
  **Publicado el 23-dic** por pedido del dueño («publicalo»). No toca plata ni la base.
  🔲 Mirar el primer «Devolver» real con la moto propia todavía en el taller.
  🧑 IGC58I: el dueño dijo que ya está lista. Cuando se la entreguen, el taller aprieta «Finalizar» en su orden «Daño en
  el motor» del 7-dic; no hace falta SQL. Su cuenta está bien: debe $378.000, que son 14 días reales de la DQG97I.
  🧑 Taller: cerrar la orden olvidada de la RLZ91H («Botando humo», abierta desde el 25-sep, con la moto ya en la calle)
  y la copia repetida de la IEW98I (18-dic).
  🔲 Preguntarle al dueño si fue él quien rodó 2 semanas de la IGC58I a las 5:15 p. m. (se hizo con su usuario).
  ✅ Nómina: el cambio de la IGC58I (volvió a WILINTON el 21-dic) ya lo resolvió la D-121 («se dejan así»).
- **18-dic: RETOMAR AQUÍ — la nómina, en este orden** (sesión del 17-dic en la tarde: todo medido en la app con la
  sesión del dueño, **nada cambiado** en la app ni en la base).
  1. ✅ *(HECHO el 18-dic, 3:47 p. m.: los $120.000 pasaron a MANUEL y se aplicaron; espejo de ZALA en 0)*
     **El pago de la IGC57I, con los encargados** (plan aprobado el 17-dic: *«ese ajuste se hace mañana que ya
     estén todos los encargados»*). La transferencia Nequi de $120.000 del 3-dic, 8:02 p. m. (ref M26650943, mensaje
     «IGC57I») quedó en el contrato de GABRIEL ESQUIAQUI (suspendido desde agosto, LIQ-0080 parada «en taller» desde
     el 2-oct). Casi seguro es de MANUEL MENDOZA, el cliente actual: ANGELA anotó las dos con 46 minutos de diferencia
     el 12-dic y la de MANUEL del 11-dic trae el mismo mensaje. Pasos: (0) ANGELA confirma en Nequi quién la mandó;
     (1) foto de antes; (2) FREDY la borra del contrato de GABRIEL (Cartera › 🧾 Historial › «🗑️ Eliminar»; va
     primero porque la base no deja repetir la referencia, mig 203); (3) ANGELA la anota en MANUEL con **fecha
     3-dic**, la misma referencia, la cuenta Nequi de Yeiner Acosta y el mismo comprobante — el aviso de «quedará
     como saldo a favor» es lo esperado; (4) en el detalle de MANUEL, «Aplicar a lo que debe»; (5) medir después y
     la prueba espejo de ZALA. **Debe quedar:** MANUEL debe $205.000 (hoy $325.000), 8 semanas pagadas, $10.000 en
     la del 14 al 20, acuerdo $245.000 de $258.000, 3 días en mora (hoy 10); GABRIEL debe $2.252.000 (hoy
     $2.132.000: vuelven la multa de $30.000 y $90.000 de su semana). Cifras sacadas con `repartirPagoV2`.
  2. 💻 **Mejora 1 (elegida por el dueño el 17-dic): que la nómina cuente la cuota del acuerdo por el día en que el
     cliente pagó**, no por el orden en que se anotó. Hoy D-087 lo hace solo con la semana: `fechasCubiertas` va por
     `created_at` y la aplicación de un saldo trae su propia fecha. **Primero medir en toda la flota** cuántas semanas
     y supervisores cambian, mostrar los números y esperar el OK. Va **antes de cerrar las semanas**, para que no se
     muevan después de cerradas. Con ella, el arreglo del punto 1 le da a ARIZA los **+$11.250** solos
     (30-nov +$7.500, 7-dic +$3.750; simulado). Sin ella, la app le da +$3.750 (en la semana del 14-dic) y los
     **$7.500** restantes van a mano en el desprendible del 30-dic.
  3. 💻 **Mejora 2 (elegida): aviso al anotar un pago en el contrato viejo de una moto que ya tiene otro cliente**
     (*«Esta moto hoy la tiene MANUEL; ¿seguro que el pago es de GABRIEL?»*). Hoy hay 5 contratos suspendidos así:
     RNB18H, DQL71I, IGJ79I, RLZ98H, IGC57I. Plan y dibujo de la pantalla antes de tocar código.
  4. ✅ *(HECHO: 30-nov y 7-dic el 21-dic, D-117; 26-oct al 23-nov el 23-dic, D-121, un pago por supervisor)*
     **El cierre de la nómina del 26-oct al 13-dic**, por tandas según el día real de pago: 15-nov (semanas del
     26-oct y 2-nov), 30-nov (9 y 16-nov), 15-dic (23 y 30-nov); la del 7 al 13-dic se cierra sin pagar y va el 30-dic.
     🔲 Sin respuesta: ¿un pago registrado por cada día de pago o uno solo por supervisor? (recomendado: uno por
     día). La foto de antes de cerrar (17-dic, 4:44 p. m.: 0 cierres y 0 pagos en la base) está en el Excel de
     `Escritorio › Club Moteros - Documentos › 1 Nómina › 2026-12-17 Cierre de nómina 26-oct a 13-dic`, con
     columnas para lo que dice el papel.
  - **El reclamo de CARLOS ARIZA, revisado el 17-dic** (11 placas): 10 bien pagadas según las reglas; la IGC57I es la
    del punto 1. Cuando el cliente de la RMY48H pague los $44.000 que le faltan al acuerdo, a ARIZA le salen de una
    vez 12 semanas atrasadas ($45.000; simulado). Defecto de texto: el reverso de la RLT68H dice «por adelantado el
    12 de dic» y fue el 6. Placa por placa: memoria `nomina-revision-16dic-zib64g-y-retenidas`.
  - Visto de paso, sin revisar: **la RNB18H tiene dos contratos pagando a la vez** (ANDRES PEREZ ROCHA, activo desde
    el 11-ago; DEIVIS MONZON, suspendido, entrega 3-oct, pagos hasta el 28-nov).
  - Sin causa todavía: 4 cifras viejas de la nómina se movieron solas entre las 11 a. m. y las 4:44 p. m. del 17-dic
    (LUMAR 26-oct −$7.500; ARIZA 30-nov −$7.500; WILINTON 30-nov +$7.500 y 7-dic +$7.500).
- **17-dic: la nómina, lista para cerrar semanas** (D-116, mig 246; revisión pedida el 16-dic, plan aprobado el
  17-dic). (1) Cerrar una semana ya no vuelve a pagar lo confirmado antes del cierre (si se cerraba hoy la del 7 al
  13-dic, la siguiente repetía 41 pagos, $277.500). (2) La ZIB64G se le cuenta a CARLOS ALVAREZ ($48.750 del 2-nov al
  13-dic; era el único contrato con el defecto). (3) Cerrar y pagar «en papel»: foto obligatoria y «¿Cuánto dice el
  papel?». Código hecho en la rama `claude/silly-boyd-6c125e`: `tsc`, 1.450 pruebas y build en verde; visto a 375 px
  sin guardar nada (0 cierres en la base). ✅ **La 246 corrida por el dueño y la app PUBLICADA a las 11:48 (3b23c0f)**;
  a las 11:51 producción ya servía «¿Dónde firmó?» (la primera corrida la frenó su guarda: la función viva era la de
  la 208 sin un comentario). Ya se pueden cerrar semanas. Después, una por una: qué semanas se cierran (todas desde el 26-oct o solo la del 7 al 13-dic),
  el aviso de deriva, los $45.000 de CARLOS de antes del 26-oct y comparar los papeles con la app.
- **17-dic: el acta pide firma solo al ENTREGAR la moto** (D-115, pedido del dueño el 16-dic, plan aprobado el 17-dic).
  Al entregar firma el cliente o su acompañante registrada (sale con su nombre); al recibir quedan las 4 opciones; con
  «No había nadie» bastan 5 fotos y hay que escribir dónde encontraron la moto. Código hecho, `tsc`, 1.445 pruebas y
  build en verde; visto a 375 px con el candado (nada se guardó). La base lo cuida con la mig 245 (prueba adentro).
  ✅ La 245 corrida por el dueño a las 11:16 a. m. (anotada, prueba adentro pasó) y la app publicada enseguida.
  ✅ Primera acta de un SUBADMIN: la N.º 5 (WILINTON MORA, vuelta de una prestada, «No había nadie»), con PDF. 🔲 Mandarle al abogado el párrafo de la
  acompañante y el de «dónde la encontraron» (no están en las muestras del 15-dic). ✅ Instructivo al día (páginas
  3, 4 y 6), mismo PDF del Escritorio: socializarlo después de publicar.
- **15-dic: el acta de entrega y recibo, PUBLICADA** (D-066 y D-114). El dueño eligió «Publicar ya», antes de que
  la lea el abogado. Las 6 mejoras que eligió
  el dueño: (1) Motos → Registrar recepción ya no guarda si una foto no subió; (2) el kilometraje dice «km» y no «$»;
  (3) la llave se pregunta al recibir la prestada y con «Otro motivo»; (4) la lista de actas de cada contrato, en
  Contratos → «📎 Documentos del contrato» y en la ficha del cliente → Documentos; (5) la frase de la modalidad en el
  acta de entrega del contrato; (6) muestras para el abogado. Rama `trabajo/acta-entrega-recibo` (46992b6) juntada
  con `main` el 15-dic. `tsc`, 1.430 pruebas y build en verde; vista a 375 px en las dos puertas (con actas inventadas
  solo en la pantalla: la base tiene 0). Las muestras (18 hojas, con 4 preguntas para el abogado) están en
  `Escritorio › Club Moteros - Documentos › 3 Formatos para clientes › 2026-12-15 Muestras de las actas para el
  abogado`. 🔲 Mandarle al abogado las muestras; si pide cambios, el texto nuevo vale para las actas que se firmen de
  ahí en adelante (las firmadas no se editan). 🔲 Mirar la primera acta real: que suban la firma y el PDF, y una hecha
  por un SUBADMIN. 🔲 Después: anular y hacer otra (sin botón) y la parte 2 del taller de Johan. ✅ **Instructivo
  para el equipo hecho el 15-dic** (6 hojas A4 con pantallas reales y datos de ejemplo): PDF en `Escritorio › Club
  Moteros - Documentos › 2 Supervisores › 2026-12-15 Instructivo acta de entrega y recibo`; la fuente y cómo se
  rehace, en `docs/instructivo-acta/`. 🔲 Socializarlo con el equipo (reunión o WhatsApp).
- **12-dic: RAMON BARON (RLI25H) pasa a pagar los lunes** (D-110, pedido del dueño). Por SQL, solo su contrato: día
  Lunes, arranque de las cajas 5-sep → 7-sep, fin 8-ene-2028 → 10-ene-2028 y una deuda de $39.000 (la tarifa del
  sábado 12 y el domingo 13, sin ahorro). No se rodó nada; el candado del arranque sigue igual para los demás.
  Medido el 14-dic: 1 sola deuda (la segunda corrida la frenó la guarda), debe hoy $234.000, al día, ZALA dice «los
  lunes». Prueba espejo de ZALA: 0 diferencias en 363 contratos. El 14-dic se le dejó una nota en el Historial de
  su ficha («CAMBIO DE DÍA DE PAGO 12/12/2026…»), comprobada en la app.
- **14-dic: un préstamo de reemplazo ya no le frena el cobro al dueño de la moto** (D-111, mig 242 corrida por el
  dueño a las 9:00 a. m.). Salió de revisar la nómina del 30-nov al 6-dic. De 57 frenos, 2 los había puesto un
  préstamo: la RLZ98H ya quedó corregida (74 → 95 semanas exigidas; está suspendida y al 5-sep iba 80 de 80). La
  RML54H se corrige el día que el cliente venga a firmar (ver SIGUIENTE 0c). Prueba espejo de ZALA: 0 diferencias en
  363 contratos.
- **14-dic: la visita de la QBI80I, marcada «✗ no coincide» por error, quedó en ✓** (D-112, SQL corrido por el
  dueño a las 10:42 a. m.). CARLOS ALVAREZ oprimió el botón equivocado el 25-nov y la visita nunca se le había pagado.
  Comprobado en la app: la QBI80I sale confirmada, la nómina de CARLOS del 14 al 20-dic pasa de $7.500 a $47.500 y la
  ficha de la cliente muestra la nota de la corrección. La EYU83H (BRANDON) sigue en ✗ porque el dueño dice que esa
  marca es verdad. ✅ Además se corrigieron los 3 textos que decían que la visita se paga «en la semana en que se
  entrega la moto» (la hoja «Visitas domiciliarias», la ayuda de «Cuánto vale cada cosa» y el encabezado del Excel de
  la nómina): desde D-094 se paga en la semana en que se confirma. Solo cambió el texto, ninguna cifra. Comprobado a
  375px (el del Excel, en el código y el build, sin descargar el archivo).
- **15-dic: informe de cómo van los supervisores desde el 1-dic** (solo lectura, no se tocó la app ni la base). PDF de
  12 hojas con las semanas del 30-nov al 6-dic y del 7 al 13-dic, un aproximado de la semana del 14 al 20, y el
  formato en blanco ya con las 6 columnas (entra ALFONSO). Está en `Escritorio › Club Moteros - Documentos ›
  2 Supervisores › 2026-12-15 Resumen evaluacion de cartera`. El equipo va en 64 → 67 → 67 % (meta 90). Detalle en la
  memoria `resumen-evaluacion-supervisores-18nov`.
- **14-dic: una liquidación cerrada SIN firma se puede reabrir para corregir la cuenta** (D-113, mig 243 corrida a
  las 6:00 p. m.). Salió de la LIQ-0178 de RICHARD TARRA (NGY99I): cerrada sin firma el 12-dic, se reabrió por SQL
  (lo corrió el dueño) y esa tarde ANGELA la corrigió y la cerró FIRMADA en $210.400 a favor. Desde la 243, cada
  cierre guarda la foto de lo que cambia, y el ADMIN_PRINCIPAL tiene el botón «Reabrir para corregir la cuenta» en
  las cerradas sin firma («el que ya firmó ya firmó»). La primera corrida (5:50 p. m.) se cayó por la trampa de los
  claims, sin dejar nada (ver DERRAPES y P4). Medido después: la prueba de adentro no dejó rastro, 0 liquidaciones
  con foto todavía (sale con el próximo cierre).
  🔲 La primera vez que se cierre una sin firma, mirar que tenga su foto (`antes_del_cierre`).
- **11-dic: publicada la entrega 2 de la evaluación de supervisores** (D-109, mig 241 corrida, commit 62b0870):
  transferencias que la foto del domingo no vio, en azul y sin cambiar el % oficial, y semanas seguidas sin recoger
  por placa. La semana 23-29 cuadra con el informe del 1-dic salvo 6 transferencias registradas después ($384.000).
  Comprobada a 375px, en el computador y en la hoja A4.
- **11-dic: CESAR ESCUDERO (ZHO34G) resuelto y medido** (D-108): ya no sale como terminado; queda
  al día y debe $1.075.000, que paga a $195.000 por semana desde el lunes 14-dic. Prueba espejo de ZALA en 0 (361
  contratos).
- **11-dic: el P0 «aplicar saldo a favor se traga la plata» quedó cerrado y medido** (el candado vive; 78 pagos a
  deudas desde el 14-nov, ninguno perdido). A JERMIN (RMY17H) se le devolvieron $5.000 como saldo a favor.
- **11-dic: la «entrega voluntaria» ya se guarda con su contrato y su cliente** (publicado). Y de las 16 deudas
  colgadas en acuerdos pagados queda 1 (XZN22H). El P0 «tiempo rodado dos veces» quedó cerrado y medido.
- **11-dic: publicado el candado de los mensajes (D-072)**, que estaba en la rama `trabajo/candado-mensajes` desde
  el 9-dic. Comprobado en la app local a 375px sin mandar mensajes reales: la ventana «Enviando mensaje… a {cliente}»
  tapa la pantalla, el doble toque sale una sola vez, a los 30 s avisa y deja cerrar, y cerrada sigue frenando el
  mismo mensaje. 🔲 Ver el primer envío real desde un celular.
- **El 9-dic se publicó todo de una, antes de las 6 p. m., por decisión del dueño** («publiquemos todo
  de una antes de las 6»; era miércoles, día de pago: ver DECISIONES D-107). Quedó en `main` (2f780b9 y 05c9fb5) y en
  la base, comprobado uno por uno:
  · Convenios (D-101): bloque de la flota (25 deudas, bajaron $4.791.500; RMY17H y ZIB64G ya las había bajado un pago
    de ese día) y bloque de los 9 acuerdos viejos sin lista ($2.536.500 a $0; XYZ53H $105.000 y XZI17H $28.000 a favor).
  · Migs 219, 220, 221 (revisión de la DPU45I), 238 (fecha de corte, D-104), 239 (candado de la deuda, D-105) y 240
    (deudas solo se crean, D-106). Ninguna movió plata.
  · JORGE (RLT88H) 4 → 2 semanas rodadas y JESUS (RMU62H) 6 → 3; devoluciones a GABRIEL (IEW91I) $40.500 y LUIS
    (DQF58I) $1.000 como saldo a favor; nota en la ficha de DURIS (RMZ48H); LIQ-0034 anulada desde la app.
  · ✅ **Prueba espejo de ZALA (5:58 p. m.): 0 diferencias en 357 contratos** (1 fuera del motor, 0 sin fila). A las
    3:40 p. m. había dado 150, todas en «próximo pago»: las arregló la 219.
  · ✅ Con el usuario del dueño, la pestaña Deudas muestra el lápiz y «+ Registrar deuda» (IEW91I, 2 deudas, 2 lápices).

**⏭️ SIGUIENTE (en este orden)**
0. ✅ **(11-dic) A CESAR (ZHO34G) ya le avisaron** (lo dijo el dueño): desde el lunes 14-dic vuelve a pagar $195.000
   por semana hasta terminar los $1.075.000 (5 semanas de $195.000 y una de $100.000). **Queda:** 🧑 la tecnomecánica
   de ZHO34G (y la de ZHO35G) figura vencida desde el 16-may-2026: ver si se hizo y no se anotó.
0b. 🧑 **(14-dic) Que ALVAREZ le confirme a RAMON (RLI25H) que ahora paga los lunes:** el lunes 14 son $234.000
   (su semana + los $39.000 de los 2 días del medio); desde el 21, $195.000 cada lunes.
0c. 🧑 **(14-dic, D-111) El cliente de la RML54H viene a firmar el ruedo del tiempo guardado.** Ese día, en orden:
   (1) el dueño corre el SQL de `Escritorio › Club Moteros - Documentos › 1 Nómina › 2026-12-14 JOSE RML54H - SQL
   para el día de la firma` (quita el
   freno falso y la decisión «cobrar» del 9-nov, con copia en el historial); (2) la oficina, en Contratos → su ficha →
   «⏱️ Resolver tiempo guardado» → 03/09/2026 a 09/11/2026 → «Rodar 9 períodos al final» → firma y huella; (3) aplicar
   los $221.000 a favor. Debe quedar en $909.000 (al 12-dic; +$195.000 por cada lunes sin pagar). Avisarle antes por su
   supervisor (BRANDON): va a pasar de «al día» a deber y a entrar a Recolección. 💻 Después, medir y prueba espejo.
   El SQL no va en git porque lleva el nombre del cliente; el 14-dic se copió de la copia de trabajo al Escritorio.
   ✅ **(1) HECHO el 14-dic a las 10:35 a. m.** (medido: sin freno, decisión quitada, 2 notas a nombre de FREDY). Una
   segunda corrida la frenó la guarda sin tocar nada («El freno ya no es el del 9-sep-2025»). Desde ahí la app le muestra
   $3.080.000 y 104 días (entra a Recolección) hasta que se firme el ruedo. Con el ruedo: $1.325.000; con los $221.000
   aplicados: **$1.104.000 y 34 días** (al 14-dic). 🔲 Faltan (2) y (3), medir y la prueba espejo.
   ✅ **TODO HECHO el 14-dic al mediodía** (revisión completa de su cuenta, a pedido del dueño). El ROD-0005 del 9-nov
   NO era este ruedo: solo pasó al final el acuerdo de agosto ($530.000 → 3 semanas + 1 de recargo). (2) Ruedo firmado
   a las 11:52 a. m. (9 semanas, fin del contrato 24-ene-2028 → 27-mar-2028). Además, **se le devolvieron $68.000** del
   alquiler de la moto prestada RLZ98H: se la prestaron el 13-nov a las 11:03 a. m. y la devolvió a las 12:06 p. m. del
   mismo día (21 km). Se le cobró 1 día y el 18-nov SERGIO lo subió a 3; según D-085, no se cobra. El dueño los
   mandó a saldo a favor con un SQL «sin freno» (12:33 p. m., guardado en la misma carpeta del Escritorio; deja el
   rastro «Deuda ELIMINADA», 2 notas en el historial y 1 en Gestiones). ANGELA registró un abono de $100.000 a las
   12:31 p. m., y a las 12:33 el dueño aplicó los $289.000 a favor. **Medido: debe $936.000** (4 semanas vencidas,
   $741.000, más la de hoy, $195.000), 27 días en mora y saldo a favor $0. La pantalla y ZALA dicen lo mismo, y la
   prueba espejo dio 0 diferencias en 363 contratos. Todo lo de antes de guardarle la moto quedó pagado.
   ✅ **Y DESPUÉS, LA ÚLTIMA OPORTUNIDAD (14-dic, 1:02 p. m.):** el dueño decidió rodarle también los $936.000
   («vamos a rodarle y darle la oportunidad por última vez»). Como un contrato tiene un solo rodado (D-044, y la base lo
   frena), se **anuló el ROD-0005** con un SQL que deshace exactamente lo que hizo el 9-nov (contrato 100 → 96 semanas,
   el acuerdo #1 vuelve a activo, la migración vuelve adentro con $530.000), con un freno que hacía la cuenta de
   «Rodar todo» antes de guardar. El SQL quedó en la misma carpeta del Escritorio. Después, con JOSE presente, el dueño
   hizo en la app el **ROD-0013** («Rodar todo», con firma, huella y video): debía $1.466.000 (acuerdo $530.000 +
   semanas $936.000), se rodaron 8 semanas y al final paga 10 (96 → 101 semanas, 9 → 14 exoneradas), con fin aprox.
   el 8-may-2028. Son las mismas 10 semanas que si se hubieran hecho por separado. **Medido: debe $0, 0 días en
   mora**; el lunes 21-dic paga $156.000 (sus $39.000 ya abonados pasan a esa semana) y desde el 28-dic paga $195.000. La
   pantalla y ZALA dicen lo mismo, y la prueba espejo dio 0 diferencias en 363 contratos. **Ya no le queda ningún
   rodado.** El documento y el video del ROD-0005 siguen guardados (el rodado quedó «anulado», no borrado). 🔲 Falta
   que BRANDON le confirme a JOSE lo del lunes 21 y que este es el último rodado.
0d. 🧑 **(14-dic) ¿Se le quitan a YONAIKER MONTAÑO (YAL60H, de Carlos Ariza) los $27.000 de la moto prestada RML58H?**
   Se la prestaron el 2-dic a las 11:12 a. m. y la devolvió a las 5:38 p. m. del mismo día (6 km). Es el mismo caso
   de JOSE, pero aquí la deuda (`22c2622b…`) sigue pendiente. Se encontró al revisar los 25 préstamos de la flota: el
   resto cuadra, salvo los dos casos viejos ya conocidos (RMY55H y la RML47H de DURIS).
0e. 🧑 **(14-dic) Cosas de JOSE (RML54H) para hablar con BRANDON:** el arreglo del motor del 13 al 18-nov ($107.000:
   balinera, válvulas…) no se le cobró (no hay deuda; ¿se cobra o lo pone la empresa?). Además, no hay ni una gestión
   de cobro anotada desde el 3-sep. (Esto se escribió antes del ROD-0013: con él quedó en $0 y 0 días, así que ya no
   está en Recolección.)
1. 🧑 **Avisarles a JORGE (RLT88H) y JESUS (RMU62H)** por su supervisor: con la corrección, JORGE debe $759.000
   (22 días en mora) y JESUS $2.958.000 (moto retenida).
   ✅ **(12-dic) La cuenta de JORGE BELLO se revisó a pedido del dueño (solo lectura, no se tocó nada) y está bien.**
   Ese día pagó $120.000 en efectivo y quedó debiendo **$639.000**: 4 semanas sin completar ($780.000 que le tocaban
   menos $141.000 abonados), con 25 días en mora. Sus deudas sueltas (la migración de $592.000, 2 multas y 2 lavadas)
   están todas pagadas, y su acuerdo #1 ($682.000) también. Los $759.000 del 9-dic eran la misma cuenta antes de ese
   pago. 🔲 Que CARLOS ALVAREZ se la explique (cada lunes que no pague suma $195.000).
2. 🧑 **La oficina: LIQ-0170 (IGC59I)**: pagó $240.000 el 9-nov, después de que se recogiera la moto. ¿Se le devolvió?
3. ✅ **(11-dic) Borradas las copias de trabajo del 9-dic** (`ensayo`, `corte` y `dpu45i`), con permiso del dueño.
   Antes se comprobó que todo lo suyo estaba en `main` (la `dpu45i` con otros números de commit, mismo contenido) y que
   no tenían cambios sin guardar; se quitó primero cada enlace a `node_modules` (el principal sigue con sus 170).
   ✅ **(14-dic) Borradas 4 copias más** (`brave-newton`, `quirky-easley`, `quizzical-faraday` y `vigilant-albattani`,
   las de las sesiones ya cerradas). Antes se comprobó que no tenían nada sin publicar y que lo que guardaban aparte
   ya estaba a salvo: los SQL de JOSE, idénticos en la carpeta de Nómina del Escritorio, y los informes del 13-nov,
   idénticos en la principal. Quedan `clever-rhodes` y `wonderful-mayer` porque las usan sesiones abiertas.
4. 🧑 **(3-dic) Otrosí No. 1 de MAURICIO POLO (MKI40H): imprimirlo, que lo firmen y subirlo.** Está en
   `Escritorio › Club Moteros - Documentos › 4 Cartera › 2026-12-03 Otrosí de Mauricio Polo (MKI40H)` (una hoja).
   Cambia en su contrato la RMY53H por la MKI40H y pone las 6 fotos de la entrega del 3-dic; lo demás queda igual
   (canon $202.000, 20 meses, el pagaré sigue). Firman FREDY, MAURICIO y JULIA ISABEL VALENZUELA (los dos últimos, con
   huella), y se escriben a mano la fecha y el km. Se sube en Contratos → su contrato → «📎 Documentos del contrato» →
   **Acta de entrega**. Lo de fondo quedó hecho el 3-dic: la LIQ-0157 de BRYAN BOCANEGRA anulada (vuelve con su
   RMY53H), MAURICIO en la MKI40H, las fotos de las dos entregas, la marca de «moto prestada» (e32dc2e) y el aviso del
   candado de entrega con el nombre del cliente (mig 235, 804425b; comprobado en producción).

5. 🧑 **(15-dic) Del informe de los supervisores, para la oficina:** (a) la placa **«TQG57»** está escrita con 5
   caracteres en Motos (entró el 10-dic, referido de ARIZA, a cargo de ALFONSO): revisar los papeles y corregirla;
   (b) un cobro en campo de la **IGC55I** (ARIZA, $22.000, del 6-dic) sigue sin confirmar 9 días después;
   (c) del 7 al 13-dic había 120 motos para recoger y **se recogieron 5** (BRANDON tenía 28 y no recogió ninguna);
   (d) 27 de las 85 que no se recogieron ya habían pagado todo con una transferencia del fin de semana que el domingo
   en la noche todavía no estaba en el sistema: la foto las marca «para recoger» sin deber.

6. 💻 **(15-dic, visto de paso) En la ficha del cliente → Documentos, la firma y la huella de «Autorización de
   datos» salen como imagen rota.** Se piden por el enlace público y el cubo `documentos` ya no es público (la base
   contesta «Bucket not found»). Pasa en producción, no es del acta. Se arregla cambiando las dos `<img>` por
   `ImgPrivada` (`FichaClienteView.tsx`, «Autorización de datos»). Sin tocar todavía: falta el sí del dueño.
7. 💻 **(29-dic) Una re-visita saca de «Activo» a un cliente que ya tiene moto.** Les pasó a 3 clientes con contrato
   Activo: quedaron en «Aprobado» o en «Pend. aprob.», y en su ficha salía «↩️ Devolver base» (la base también la
   aceptaba, con el contrato andando). ✅ Corregidos el 29-dic por SQL (lo corrió el dueño, con candados; rastro
   «Corrección: estado del cliente» en el historial de cada contrato). Medido: Activos 381 → 384, prueba espejo de
   ZALA en 0. **El arreglo del código va después de la rama de D-120 (un solo carril); falta el plan y el sí del dueño:**
   (a) `ModalVisita.tsx` (~179) pasa a «Pendiente evaluación» sin mirar el estado: solo debe hacerlo si el cliente
   venía del embudo · (b) en la ficha, «✅ Aprobar visita» y «🔁 Repetir visita» salen en TODAS las visitas y cambian
   el estado aunque tenga moto (`handleAprobarVisita`, `handleRepetirVisita`, ClientesView ~1102 y ~2046) · (c)
   `conContrato` (ficha) y `devolver_base()` (mig 172) deciden por el estado del cliente, no por sus contratos · (d) el
   candado `enforce_cliente_estado_change()` deja pasar a «Pendiente evaluación» desde cualquier estado y para
   «Aprobado» solo mira el rol, no la visita · (e) `resolverVisita()` y el panel de aprobación no revisan el error ·
   (f) `clientes.visita_asignada_a` no se limpia al entregar la moto: 221 clientes la tienen pegada, y según
   `mis_visitas_asignadas()` (mig 113) a un AUXILIAR le salen como visitas pendientes.
   **Mejora aparte, para que el dueño elija:** guardar la historia de cada cambio de estado del cliente (hoy no se puede
   saber quién aprobó a alguien ni quién puso «Repetir»).
   🧑 Mientras tanto: avisarle al equipo que **no aprieten «Aprobar visita» ni «Repetir visita» en clientes que ya tienen
   moto**. Una clienta aprobada el 29-dic quedó con la visita sin marcar: sigue su flujo normal (dueño: «que todo quede
   con su flujo normal en la app»); en «Aprobados» sale de última hasta que le marquen la visita.
8. 💻 **(31-dic, D-124) Las otras 4 ventanas que reciben una moto tienen el mismo hueco que tenía la recolección.**
   Guardan por pasos sueltos: si algo falla después de la recepción, queda a medias, y el candado de 30 minutos (mig
   204) frena el reintento. Dueño, 31-dic: «arreglo la ventana que falló y anoto las otras 4 en el tablero para
   después». (a) Motos › «Registrar recepción» (`MotosView.tsx`, `handleRegistrarRecepcion`: recepción → suspender →
   multa → lavada) · (b) `ModalEntregaDevolucion.tsx` (recepción «otro» → reactivar el contrato) · (c)
   `ModalPrestarReemplazo.tsx` (recepción «prestamo_entrega» → prestar) · (d) `ModalIniciarLiquidacion.tsx` (ya reanuda
   la liquidación, pero si falla la multa o la lavada después de suspender, el reintento se las salta). La
   `ModalDevolverReemplazo.tsx` ya lo tenía resuelto (`recepcionHecha` + `reintentarCierre`). Molde: la 248. Plan y sí
   del dueño antes de tocar.
   **Mejora aparte, para que el dueño elija:** un botón «Hacer el acta que faltó» para una recepción que quedó sin acta
   (hoy no hay cómo; le daría su acta a la DQL71I).
   Visto en la barrida del 31-dic, sin revisar: 17 retenciones desde el 1-oct sin multa en la hora siguiente (todas sí
   quedaron suspendidas); falta ver si la multa se quitó a mano.

Después: ~~la entrega 2 de la evaluación~~ ✅ publicada el 11-dic (D-109) · el **acta de entrega y recibo**: terminada en
su rama y publicada el 15-dic (D-114) · la parte 2 del taller · ~~el candado de los mensajes~~ ✅ publicado el 11-dic · los P0
que siguen vivos · la lista del 9-dic, empezando por el informe de SOAT y tecno de los lunes. Para 2027: el **bono de fin de año de los
supervisores en la app** (P3, pedido del 31-dic).

**⏳ ESPERANDO A FREDY**
- Acta de entrega y recibo (D-114, publicada el 15-dic): mandarle al abogado el PDF de muestras (`3 Formatos para
  clientes › 2026-12-15 Muestras de las actas para el abogado`).
- WILSON (RML46H): qué se hace con los $80.000 a favor y con la deuda de taller de $386.000 (preguntarle a SERGIO).
- XAVIERJOSE: revisar su edad (entró 13 minutos antes del freno de los 22 años y ya tiene moto).
- claude-mem: anular los 3 permisos de más (el dueño dijo «esperemos»).
- 🔴 Rotar la llave de ZALA (P0 desde el 23-sep).
- Convenios: los dos huecos del motor (abajo) y XZN22H, que no cuadra.

> ✅ **(9-dic, 5:45 p. m.) PUBLICADO Y CORRIDO:** el código está en `main` y los dos bloques de corrección se corrieron
> y se midieron (ver el tablero). Lo que sigue abierto de acá: los dos huecos del motor, XZN22H y los acuerdos sin lista.
> ✅ **(9-dic) Las deudas de adentro del acuerdo se descuentan (D-101, mig 237).** El dueño la corrió el 9-dic a las
> 11:50 a. m., en la segunda corrida (la primera falló por un error de escritura mío). Era día de pago, antes de las
> 6 p. m.: ver DERRAPES. A las 12 m. los pagos seguían entrando (NHT24I con $50.000 al acuerdo, bien). La prueba de adentro pasó con XZI10H,
> YAL56H, RLZ95H y RMZ46H, y no movió plata. La app no cambia. El archivo y estos textos están en la copia
> `brave-newton-a10538` (rama `claude/sweet-perlman-1247fc`), **sin publicar**.
> - [x] 🧑 Publicar a `main` el archivo y estos textos. ✅ 9-dic.
> - [x] 💻 ✅ **(9-dic) Corrida: 25 deudas, bajaron $4.791.500, plata movida 0.** **Corregir la flota con su nota.** La 237 no toca lo que ya estaba atrasado. **Medido otra vez el 9-dic a
>   las 12 m.: las mismas 25 deudas por la misma plata ($5.416.500), ninguna subiría.** En 9 de ellas la deuda ya había
>   bajado algo, y lo que tiene es justo un paso de la cuenta de su propio acuerdo: el descuento viejo funcionaba a
>   ratos. No hay plata pagada dos veces. El bloque está listo (23 acuerdos, `amortizar_convenio`, foto, huella de las
>   demás deudas y una nota por deuda); falta que el dueño elija si van las 25 o solo las 12 cumplidas, y correrlo
>   después de las 6 p. m. Lista medida el 7-dic:
>   · 12 deudas de acuerdos **cumplidos con lista**, $2.393.500: DPU48I, DQG87I, EYQ88H, IEW56I (2), IEW63I, RML52H,
>     RMY50H (KEINER), RMZ46H, YAL56H, YAL63H, YAL64H. Estas no se arreglan solas.
>   · 13 deudas de acuerdos **abiertos atrasados**:
>     - 11 activas, $2.127.000 de atraso: IEW58I, RLZ91H, RML55H (2), RML57H, RMW28H, RMY17H, XZI10H, YAV71H, ZHO35G,
>       ZIB64G;
>     - 2 vencidas: IEW62I y RMY93H.
>     Se ponen al día solas con su próximo pago al acuerdo.
>   · 10 deudas de acuerdos **cumplidos sin lista**, $3.345.500, **una por una** con la cuenta de las semanas: DPU30I,
>     DQL84I, RLT87H, RLZ87H, XYZ53H, XZI04H, XZI12H, XZI17H, XZN22H, XZZ70H.
>     **Revisadas el 9-dic (solo lectura).** Cuenta: semanas que debía al firmar = exigidas − previas − lo pagado a
>     semanas; el resto del acuerdo es la deuda. Los 10 acuerdos se pagaron completos.
>     - 9 deudas ya estaban cobradas por su acuerdo → pagada $0 ($2.536.500). 6 cuadran al peso (DPU30I, RLZ87H,
>       XYZ53H, XZI04H, XZI17H, XZZ70H); 3 traen en el acuerdo plata de más que falta explicar: RLT87H +$195.000,
>       DQL84I +$202.000, XZI12H +$155.000 (¿semana siguiente metida en el acuerdo o cobrada dos veces?).
>     - Plata del cliente: XYZ53H $105.000 abonados directo a la deuda el 19-sep (CMP-260919-1320) → saldo a favor;
>       XZI17H $28.000 de saldo a favor tragados el 5-nov (es el 961b0e5c de la barrida del 10-nov) → se devuelven.
>     - XZN22H ($809.000) **no cuadra**: debía $295.000 de semanas + $809.000 de deuda y el acuerdo fue de $901.500.
>       Quieta hasta revisarla.
>     - [x] ✅ (9-dic) Corrido y medido: 9 deudas en $0, XYZ53H +$105.000 y XZI17H +$28.000 a favor. El dueño eligió «las 9 y las 2». Bloque listo (`correccion-sin-lista-9dic.sql` en las notas compartidas):
>       parte A con huella y foto de la plata (exactamente 4 cifras), parte B quita el movimiento vacío de XZI17H como
>       con LUIS y RAFAEL. Se corre después de las 6 p. m. y después del de la flota; falta medir.
> - [ ] 💻 Preguntarle al dueño, de a uno, por dos huecos del motor:
>   (a) con dos acuerdos en el mismo contrato, el recuento de cuotas toma uno sin orden (8 contratos tienen uno cumplido
>   y otro activo; hasta hoy salió bien);
>   (b) al rechazar o borrar un pago, la reversa puede subirle plata a una deuda de adentro o revivir una pagada.
> - [ ] 💻 Los acuerdos **sin lista** no descuentan nunca. Medido el 9-dic: 5 activos (DPU50I, RMY48H, RMY52H, XYZ47H,
>   XZT89H) y 7 deudas en vencidos (RLT66H, RLT72H, RMZ67H, RNG54H, XZO26H ×2, YAL58H). Cuando se cumplan, su deuda queda colgada, pero ya no
>   frena el acuerdo siguiente.

> ✅ **(13-nov) Nómina: la plata del cliente por el día en que la pagó, el acuerdo rodado y los textos (D-087).**
> **PUBLICADO el 13-nov (6e05f0b)**, hecho en la copia aparte `claude/heuristic-dewdney-ce820a`. Cuatro archivos:
> `nominaCobradores.ts` y su prueba, `useRodadas.ts` y `ReportesView.tsx`. Sin migración. Nadie pierde: Brandon
> +$33.750, Ariza +$7.500, Alvarez +$3.750, Lumar +$3.750 (semanas del 26-oct al 9-nov).
> - [x] 🧑 **Publicarlo ANTES de cerrar la semana del 2-nov** ✅ publicado el 13-nov, con la semana del 2-nov todavía sin cerrar.
> - [ ] 🧑 **Entregar los PDF** a Ariza, Brandon y Alvarez: Escritorio › `Club Moteros - Documentos` › `1 Nómina` ›
>   `2026-11-13 Respuesta al reporte de placas`. Responden placa por placa lo que cada uno reportó (estaba bien y por
>   qué, o qué se corrigió), como pidió el dueño; la primera versión, de explicación general, se descartó. Lumar no
>   reportó: no lleva PDF (su RMZ69H sube $3.750). El generador, `docs/informes-nomina/hacer-respuestas-13nov.py`
>   (usa los dibujos de `hacer-informes-13nov.py`), ya está en la carpeta principal; esa carpeta la ignora git.
> - [ ] 💻 **Todo lo que se deje en el Escritorio va en `Club Moteros - Documentos`**, por tema y con fecha (pedido del
>   dueño, 13-nov). Ya se ordenó lo que había. Faltan los programas de la copia principal que todavía guardan en el
>   Escritorio suelto: `docs/avisos-zala/hacer-avisos.py` (`Desktop\Avisos ZALA`) y
>   `docs/informes-nomina/hacer-informes-31oct.py`.
> - [ ] 💻 Los otros dos acuerdos con «Rodar todo» (RML54H del 9-nov y YAL68H del 5-nov) no movieron plata en estas
>   semanas: mirarlos en la nómina de la semana del 9-nov.

> ✅ **(11-nov) La nómina explica cada renglón (D-084): PUBLICADA el 11-nov, después de las 6 p. m.** Cinco archivos:
> `nominaCobradores.ts` y su prueba, `generarDesprendibleNomina.ts` y su prueba, y `ReportesView.tsx`. Sin migración.
> Falta mirarla con el dueño en la nómina de la semana del 9-nov.
> Lo que encontró la revisión y quedó sin tocar:
> - [ ] 💻 **9 motos con dos contratos vivos a la vez** (DQL71I, IGJ79I, RNG53H, XZN84H, IGC57I, IGJ80I, XZO72H,
>   IGC52I, RMZ58H). El reverso de la nómina toma el primero que encuentra: puede dar el motivo del contrato equivocado.
>   Revisar uno por uno cuál sobra.
> - [x] 💻 **RML54H tiene `fecha_fin_cobro` = 9-sep-2025** (un año antes de que existiera la app). Parece mal escrita.
>   ✅ (14-dic, D-111) No estaba mal escrita: la puso un préstamo (la regla de la mig 129). La regla ya está corregida
>   (mig 242) y la RLZ98H también. La RML54H se corrige el día que firme (tablero → SIGUIENTE 0c).
> - [ ] 🧑 **Cómo se pagaron las semanas de antes del 26-oct** (por fuera de la app): no se sabe. Las visitas repetidas
>   de esas semanas ($280.000) no se descuentan, por decisión del dueño.
> - [x] 💻 **3 abonos que no cuadran con lo que anotó el motor** (IEW87I, XZI01H, IGC49I): la nómina solo dice
>   «Abonó $X esta semana». ✅ (13-nov, D-087) Eran tres casos distintos: a IEW87I la semana la cubrió un acuerdo (ahora
>   lo dice), y XZI01H e IGC49I sí completaron a tiempo con plata anotada tarde o guardada (ahora salen a tiempo).

> 📊 **(13-nov) Análisis de los supervisores para la reunión del sábado 14-nov: hecho, solo lectura.** Medido del
> 12-oct al 12-nov con la sesión del dueño: los clientes pagan, pero tarde (de 3 a 4 días), y casi ninguna llamada se
> anota en la app (salvo LUMAR). Las 6 hojas en PDF quedaron en el Escritorio (llevan nombres de clientes: no se suben).
> Detalle y método en la memoria `analisis-supervisores-13nov`. Quedó **para que decida el dueño**:
> - [x] 💻 **Filtro por supervisor y por grupo en Cartera** (pedido del 13-nov; solo lo ven ADMIN y ADMIN_PRINCIPAL).
>   ✅ **(21-dic, D-118) La parte del SUPERVISOR, hecha y probada** (barra arriba, filtra toda la Cartera, «Sin
>   supervisor», franja con ✕, arranca en «Todos»). Lo del GRUPO quedó abierto: el dueño eligió no meterlo el 21-dic.
>   ✅ **Publicado el lunes 21-dic a la 1 p. m.**, antes de las 6 por decisión del dueño («hazlo de una»): no toca
>   cuentas de plata ni la base.
>   Plan propuesto: una barra arriba con Grupo y Supervisor (la misma de Reportes) que manda sobre los 4 números, los
>   chips, «Todos» y «Para hacer hoy»; una franja «Viendo solo… · Quitar»; la opción «Sin supervisor»; abre siempre sin
>   filtro. Ojo: con filtro puesto, el envío masivo de Hoy le manda solo a los filtrados. Falta que el dueño apruebe el
>   plan para anotarlo en DECISIONES. Se construye después de publicar los grupos (`CobrosView` tiene trabajos sin subir).
> - [ ] 🧑 **¿Se sostiene la D-077 (recoger con 2 días en mora)?** Medida el 13-nov: la lista del jueves pasaría de unas
>   63 motos a unas 167 y la del viernes de 51 a 132; el día más pesado pasa del sábado al jueves. Es aproximado: no
>   aplica la regla de la moto guardada con prestada.
> - [x] 🧑 **JOHAN DAVID ROJAS: qué hace.** Es SUBADMIN con 0 motos. Va junto con «Usuario para Johan» (P3).
>   *(24-nov: decidido, será «auxiliar administrativo», D-095; lo que falta está en el ítem de P3.)*
> - [ ] 🧑 **Las motos sin supervisor:** 15 retenidas y 2 en taller deben $41.746.000 (foto del 12-nov) y nadie responde
>   por ellas. Decidir a quién se asignan.
> - [x] 🧑💻 **La plantilla de WhatsApp que le falta a WILINTON:** 55 mensajes suyos quedaron en `mensaje_estado='fallo'`
>   con el motivo «falta la plantilla» (12-oct al 12-nov). **Resuelto el 17-nov:** medido, los 120 fallos con ese motivo
>   salieron del botón «📱 Enviar por WhatsApp» del estado de cuenta (Wilinton 84). Arreglado de nuestro lado con la D-090
>   (d8d2e67 + mig 223); lo que falta es de ZALA y Meta, anotado en P1.

> 🔍 **(13-nov) LIQ-0103 · VICTOR MANUEL RAMOS · YAL58H: revisada solo leyendo, sin tocar nada.** Sigue en
> «documento generado», sin firma ni cierre. La cuenta del sistema da **−$655.000** y cuadra al peso con lo guardado
> y con el papel. Detalle renglón por renglón en la memoria `liquidacion-yal58h-victor`. Quedó **para que decida el dueño**:
> - [ ] 🧑 **El acuerdo no tiene firma** del cliente ni de su acompañante (desde el empalme: «rehacerlo cuando venga»).
> - [ ] 🧑 **El empalme sigue abierto:** la deuda de migración se editó a mano ($1.010.000 → $616.000 → $719.000) y
>   nunca se confirmó con él.
> - [ ] 💻 **Hasta $52.000 de ahorro suyo, sin confirmar:** las semanas del 1 y del 8 de julio se completaron con el
>   acuerdo y su ahorro (2 × $26.000) nunca se le acreditó. Confirmarlo con los datos antes de afirmarlo o de corregirlo.

> 🔴 **AL ARRANCAR (7-nov) — EN EL OTRO PC.** El dueño dijo que no se vuelve a trabajar en el PC de la oficina. La
> mudanza está en `P:\MUDANZA-2026-11-07`: puesta al día y comprobada el 10-nov, con los stickers de la XTZ 250 y el
> canal de YouTube; la copia final con Claude cerrado la corre el dueño
> (`COPIAR-AL-FINAL-CON-CLAUDE-CERRADO.bat`; si existe `COPIA-FINAL-HECHA.txt`, se hizo). Cómo instalarlo: su
> `LEEME.md`. Nada de lo de abajo está en git: el último commit sigue siendo 7c2074c.
> - ✅ **Bloqueo del efectivo sin firma, huella o foto (D-065): PUBLICADO el 10-nov.** La mig 215 se corrió el 10-nov a
>   las 3:46 p. m. (candado 1 · tabla 1 · reglas 2 · 118 clientes) y la pantalla se subió sola, sin la DPU45I ni el
>   acta, que siguen guardadas en el PC. Falta ver el primer caso real y «Cobrar alquiler» con un préstamo activo. El
>   10-nov el dueño sumó la foto de perfil («no importa que haya que estar autorizando»). Las cuatro ventanas (Cartera
>   → Registrar pago, Cobro Diario → Cobrar, Inmovilizaciones → Cobrar para recuperar y → Cobrar alquiler) muestran el
>   recuadro y apagan el botón; «Cobrar alquiler» pasó de un `confirm()` a una ventana que sí muestra el error de la
>   base. `tsc`, 1.198 pruebas y build en verde. Probado a 375 px sin guardar nada: Cartera (le faltan las tres / solo
>   la foto) e Inmovilizaciones → recuperar (KRISTIAN CAICEDO, y KEYNER PEREA que tiene todo y no ve cambio).
>   «Cobrar alquiler» no se pudo ver en pantalla: el 10-nov no había préstamos activos. Hoy frenaría a 118 de 361
>   clientes vigentes (59 solo por la foto) y a 29 de los 127 que pagaron efectivo en la oficina en 30 días.
>   Ojo para lo que sigue: en el PC, `CobrosView.tsx` todavía lleva los arreglos de la DPU45I (necesitan la mig 219 y
>   la prueba espejo) e `InmovilizacionesView.tsx` el acta (D-066); se suben por nombre, nunca con `/deploy`.
>   Importación Excel → «Pagos históricos» queda frenada para esos clientes (no se tocó).
> - **Marca de cliente nuevo** (pedido del 6-nov: «con otro color para estar más pendientes»). Regla elegida: cada
>   contrato nuevo, 30 días desde `fecha_entrega`. Falta: el dibujo con 3 variantes, en qué pantallas, medir y el
>   plan con la vitrina. Los colores ya medidos están en la memoria `marca-cliente-nuevo`.
> - **Liquidación en curso** (6-nov): el dueño preguntó si se puede deshacer o suspender. Sí se puede anular mientras
>   no esté cerrada: botón «Anular» en Liquidaciones, que pide el motivo, libera el contrato, devuelve la moto a su
>   estado y no borra la liquidación. No existe pausa. Quedó esperando si la retomamos. Falta revisar qué roles ven
>   el botón.
> - **Acta de entrega y recibo cada vez que la moto cambia de manos** (pedido del 7-nov). **Diseño aprobado el 7-nov
>   (D-066)**: un solo papel numerado que arma el sistema, firmado en las seis ventanas donde la moto vuelve o sale,
>   con copia al cliente por WhatsApp o tiquete, y una línea nueva en el acta de entrega del contrato. **En
>   construcción desde el 7-nov** (dio el sí y pidió el manual de uso al final). Fase 1, la tabla `actas_vehiculo`
>   (mig 216): **corrida y comprobada el 7-nov**. Fase 2, las cuentas y el texto (`src/utils/actaVehiculo.ts`, con sus
>   pruebas): hecha. Fase 3, el papel (`generarHTMLActaVehiculo` en `useDocumentos.ts`): armado, probado y con el
>   **texto aprobado por el dueño el 7-nov** (sin su nombre ni su cédula, D-068). Fase 4, la firma y la copia del
>   cliente (dibujo aprobado el 7-nov; la ubicación no es obligatoria y la lista se contesta completa, D-069): **hecha
>   y metida en la ventana de recolección por mora** (`ModalRecoleccion`), probada en pantalla a 375 px sin guardar
>   nada. El guardado se probó el 7-nov con seis intentos que fallan a propósito (con una recepción que no existe): los
>   cinco casos válidos (firma, se negó, otra persona, no había nadie y una entrega) pasaron todos los candados de la
>   base, el de control lo frenó la regla y no quedó ningún acta guardada. **Falta probar de verdad** subir la firma y
>   el PDF y amarrar el PDF a la fila, y el rol SUBADMIN: lo dirá la primera recolección real. Fase 5, las otras
>   cinco ventanas: **hecha el 7-nov** (devolverle su moto, prestar una moto, recibir la prestada, iniciar una
>   liquidación y Motos → «Registrar recepción»; D-070 y D-071). `tsc`, las 1.182 pruebas y el build en verde, y
>   probadas en pantalla a 375 px sin guardar nada. Sigue la fase 6: la lista de actas en los documentos del contrato y
>   el renglón de la modalidad en el acta de entrega del contrato; después, el manual de uso. La fase 6 quedó
>   **dibujada y sin código** (el plan, en la memoria `acta-entrega-recibo`). **Por definir:** «¿la lista de actas
>   va en las dos pantallas (Documentos del contrato y la ficha del cliente) o solo en Documentos?». El dueño no
>   entendió la primera vez qué son las actas (nunca ha visto una: en producción hay 0); al cerrar el 7-nov se le
>   explicó con el caso de la XYZ47H. **Preguntas abiertas:**
>   ¿se pregunta por la llave al recibir la prestada y con «Otro motivo» (hoy el papel dice «No se preguntó»)? ¿El
>   ingreso y la salida del taller también llevan acta? **Hueco del plan (visto el 7-nov):** «se anula con motivo y
>   se hace otra» (D-066, punto 4) no quedó en ninguna fase: la base ya deja anular (ADMIN o ADMIN_PRINCIPAL, con
>   motivo), pero no hay botón, y hacer otra acta de una recepción pasada necesita su propio dibujo. Nada subido a
>   git. Por dónde retomar: memoria
>   `acta-entrega-recibo`. Antes de usarla, que la revise un abogado.
> - ✅ **15-dic (D-114): la fase 6 y las preguntas de arriba, resueltas en la rama.** La lista va en las dos pantallas
>   («sí, dale en ambos»); la llave se pregunta al recibir la prestada y con «Otro motivo»; Motos ya no se salta la
>   foto que no sube; la frase de la modalidad está en el acta del contrato; los km dicen «km». Todo en la rama
>   `trabajo/acta-entrega-recibo` (46992b6), **publicada el 15-dic**. Siguen abiertos: el taller sin acta (parte 2),
>   «anular y hacer otra» sin botón y el abogado (las muestras ya están hechas). El instructivo para el equipo quedó
>   hecho el 15-dic (`docs/instructivo-acta/`).
> - **Candado de los botones de mensaje** (pedido del 7-nov, D-072): **hecho el 7-nov, sin publicar.** Mientras sale
>   un mensaje, la ventana «Enviando mensaje… a {cliente}» tapa la pantalla, y el mismo mensaje pedido dos veces sale
>   una sola vez. Cubre los 8 botones sueltos sin tocar ninguna pantalla: vive en `useEnvioMensaje.ts`,
>   `utils/envioEnCurso.ts`, `components/VentanaEnviandoMensaje.tsx` y una línea de `App.tsx`. A los 30 segundos
>   deja cerrarse a mano. 13 pruebas nuevas; `tsc`, 1.195 pruebas y build en verde; probado en el navegador a 375 px
>   (doble clic real: llegó 1 toque y salió 1 mensaje). Falta mirarlo con un mensaje de verdad la primera vez. Se
>   publica subiendo esos archivos por su nombre, con sus dos pruebas.
> - **Módulo de grupos o portafolios** (pedido del 7-nov, D-067). **13-nov: PUBLICADO (7a98de7) y la 218 corrida:
>   USADAS ya es CAPITAL MOTOS, en violeta; `manage-users` publicada.** Falta el grupo nuevo (lo crea el dueño). Los grupos se crean, cambian de color, se
>   apagan y se encienden desde Configuración, solo el Administrador principal, y USADAS pasa a llamarse CAPITAL MOTOS
>   (violeta, D-074). Lo que falta, en orden, está en P3.

> **AL ARRANCAR (6-nov) — tres pedidos del 5-nov en la noche, cada uno con su propia sesión, esperando al dueño.**
> Ninguno tocó la app ni la base. Nada de esto está subido a git.
> - **Aviso impreso: desde el lunes 9-nov el único número de atención es el de ZALA** (sesión «Aviso para imprimir:
>   único número autorizado, ZALA»). El dueño escogió la variante 3 (calendario, con la franja amarilla hecha placa).
>   **6-nov: el dueño dijo «sí» y el PDF está hecho** (Escritorio → «Avisos ZALA» → «Aviso ZALA 3 - Calendario.pdf»).
>   La hoja carta está revisada, y el QR, leído del PDF cuadrito por cuadrito, abre el chat del 301 905 8986.
>   **El dueño probó el QR con su celular y abre el chat: el aviso está TERMINADO.** El programa está en
>   `docs/avisos-zala/` (`python hacer-avisos.py --pdf 3`).
> - **Bloquear el efectivo de la oficina si al cliente le falta la firma o la huella de la autorización de datos**
>   (sesión «Bloquear efectivo en oficina si el cliente no tiene huella»). **Aprobado el 6-nov; construido y probado el
>   10-nov, con la foto sumada: ver el bloque del 7-nov.** El plan: mig 215
>   (candado en la base + tabla de autorizaciones del día, que solo escribe el dueño) y un recuadro para tomar firma y
>   huella en Cartera, Cobro Diario e Inmovilizaciones (cobrar para recuperar la moto y cobrar alquiler). El cobro en
>   campo y las transferencias no se bloquean. Según esa sesión, hoy afectaría a 52 clientes activos y 8 con moto
>   retenida. Toca pagos: no se sube lunes ni miércoles antes de las 6 p. m.
> - **Lista de conductores requeridos** (pago pendiente o revisión del GPS; sesión «Lista de conductores requeridos
>   (Excel)»). Se paró a medias el 5-nov, por pedido del dueño. Quedó el programa
>   `docs/conductores-requeridos/hacer-formato.py`: formato en blanco de 8 fichas por hoja carta acostada (placa en
>   recuadro amarillo, conductor, motivo GPS / pago pendiente / otro con X, qué hacer cuando llegue, a quién avisar,
>   fecha y «resuelto el»). Falta correrlo, mirarlo y mostrárselo al dueño. Después, ver si la app avisa sola al
>   registrar un pago: es la misma ventana del bloqueo por huella, así que hay que coordinar las dos.

> ▶️ **AL ARRANCAR (5-nov) — la app está lenta (queja del dueño del 4-nov).** La causa medida es el procesador
> (cuentas que se rehacían en cada movimiento de la pantalla), no la descarga.
> - ✅ **Paso 1: Cartera hace las cuentas de cada contrato una sola vez** (aprobado con «Sí, Cartera primero»; subido
>   el 5-nov a las 12:25 p. m., 8462c96). Medido en la copia de prueba a 375 px, con los mismos datos, código viejo
>   contra nuevo: **abrir Cartera 4,8 → 2,0 s congelada · 3 letras en el buscador 2,6 → 0,4 s.** Mismo texto letra por
>   letra en Todos (352), Para hacer hoy (243) y Empalme (106); 1.064 pruebas; espejo de ZALA: 351 contratos, 0
>   diferencias. Ninguna fórmula cambió (`cicloPago.ts` no se tocó). En producción no se ha medido.
> - 🔲 **Falta para cumplir lo prometido (menos de 0,5 s): al abrir Cartera todavía son 2 s.** Medido el 5-nov: las
>   cuentas ya tardan 0,04 s; lo que queda es dibujar la lista (352 contratos, unas 12.900 piezas en pantalla).
>   Propuesto, **sin aprobar**: dibujar primero los 30 de arriba y el resto a medida que se baja (mismas cifras y orden).
> - **Hecho (5-nov): «Rodar todo» decía de menos «Debe en total»** cuando el acuerdo no tiene su lista
>   (`partitura`) o está incumplido: restaba las cuotas vencidas del acuerdo y no sumaba lo que le falta. Eran 31
>   contratos (20 sin lista, 11 incumplidos). **La base ya quedó:** mig 213, corrida el 5-nov a las 4:26 p. m. (lee la
>   función viva y le agrega una línea; la prueba de adentro pasó). Medido después en los 344 contratos semanales:
>   ninguno dice menos de lo que ya tiene vencido, y RML44H dice $2.119.000 (antes $530.000). Ese día se podían rodar
>   todo 7. **La pantalla se subió el 5-nov:** esconde «Después de rodar debe» y «Se rueda al final del contrato» cuando
>   no se puede (probado a 375 px). Visto al probar, sin tocar: el recuadro «Desde hoy» sigue diciendo «Acuerdo #1 queda
>   cerrado» aunque no se pueda rodar. Aparte: para que a RML44H sí se le pueda rodar todo, rehacer la lista de su
>   acuerdo #1 ($1.789.000 contra una deuda vieja de $1.089.000: falta saber qué son los otros $700.000).
> - **Hecho (5-nov): listas escritas a 7 acuerdos viejos** para que se les pueda «Rodar todo» (aprobado con «Sí,
>   escríbelas»; antes se escribió la de JUAN CARLOS LEAL, YAL68H). RMZ68H JOSE LUIS LOPEZ PONCE · RMW28H JOHAN
>   ANDRES PEREZ · RML49H GERSON TEHERAN · RLZ90H MIGUEL ANGEL PADILLA · RMZ46H MANUEL RAMON MORELO · XZI10H DIEGO
>   LOCIN SOTO · RLZ91H LUIS FELIPE HUERTAS. En los 7 la deuda del acuerdo es de `migracion` y lo demás son semanas;
>   cada lista suma exacto el total del acuerdo. DIEGO y LUIS FELIPE van con la lectura probable (el pedazo suelto es
>   lo que le faltó a una semana pagada a medias): si el papel dice otra cosa, se corrige en Cartera con el editor de
>   la lista. Medido antes y después: Cartera igual en los 7, «Rodar todo» pasó de cerrado a abierto en los 7, y en 4
>   la deuda de migración bajó a lo que de verdad le falta al acuerdo (JOHAN $965.800 → $555.800, MANUEL $630.000 →
>   $285.000, DIEGO $817.000 → $767.000, LUIS FELIPE $1.303.000 → $838.000). Cada lista quedó en `contratos_auditoria`.
> - **Faltan 3, con el papel del acuerdo en la mano (lo mira el dueño):** RML44H LUIS ARMANDO MARTINEZ ($700.000 que no
>   son semanas justas; el acuerdo dice «para recuperar moto retenida» y puede traer multa o lavada) · RLT68H MARTHA
>   ALVAREZ BARRIOS ($1.590.000 da como la deuda completa de $1.200.000 + 2 semanas, pero antes había abonado
>   $105.000: posible cobro doble) · RLT88H JORGE BELLO ($682.000 = $587.000 + $95.000, o $592.000 + $90.000).
>   Quedan 19 acuerdos activos sin lista (medido el 5-nov, después de escribir las 7).
> - **1-dic-2026: revisar que el mínimo para rodar volvió solo a $700.000** (D-064, mig 214, corrida el 5-nov a las
>   4:55 p. m.). Hasta el 30-nov es $500.000. Se mira en la app: el botón de Contratos debe decir «más de $700.000».
>   Medido al correrla, en los 347 contratos semanales: se podían rodar 25 con «Solo lo atrasado» y 16 con «Rodar
>   todo» (con $700.000 eran 13 y 7). La 214 no cambió nada más: los 3 que se movieron fue por su cuenta del día.
> - ✅ **Etiquetas de bodega** (pedido del 5-nov, fuera de MotoGestión): formato en blanco para pegarle a cada moto que
>   entra a bodega, 9 por hoja carta, se marca con X. PDF en Escritorio → Etiquetas bodega; generador en
>   `docs/etiquetas-bodega/` (sin subir).
> - 🔲 **Paso 2:** bajar menos datos (`pagos` baja completa; columnas que no se usan). **Paso 3:** guardar los datos en el
>   celular y bajar solo lo nuevo. Después, las demás pantallas: Contratos, Clientes, Motos y Panel.
> - ✅ **Tarjetas-volante de los supervisores** (fuera del repo, Escritorio → Tarjetas supervisores): hecha la de Wilinton
>   Mora y rehechas las 5 con la moto nítida (el `drop-shadow` del CSS la pegaba en el PDF a 380 px). Su WhatsApp en
>   Usuarios se corrigió a 312 441 8999 con aprobación del dueño (antes decía 318 528 5817).

> ▶️ **AL ARRANCAR (3-nov) — pedidos del día: motos guardadas y retenidas por supervisor en Reportes, y después
> investigar Trello y aplicaciones parecidas.**
> - ✅ **Idioma (aprobado el 3-nov, «Sí, ponlos»):** `"language": "spanish"` en `~/.claude/settings.json` + REGLA DE
>   IDIOMA arriba del CLAUDE.md. Comprobado: apenas se guardó el ajuste, la orden «responde siempre en español»
>   apareció en las instrucciones de la misma sesión. Detalle en `docs/DERRAPES.md` (la sexta vez).
> - ⚠️ **Encontrado el 3-nov: las sesiones abiertas en la carpeta `motogestion/` no leen `.claude/settings.json` de la
>   raíz del repo.** En la conversación del 28-oct al 3-nov el arranque del proyecto (`scripts/arranque.mjs`) corrió
>   0 veces y el del usuario 12. Por eso tampoco aplica el `MCP_TIMEOUT` de 120 s, y MemPalace se corta a los 30 s.
>   Preguntarle al dueño cómo arreglarlo (abrir las sesiones en la raíz, o mover esos ajustes).
> - ✅ **Guardadas por supervisor (D-063, hecho y subido el 3-nov):** en Reportes → Flota → Guardadas, el cuadro «Por
>   supervisor · hoy». Medido con la sesión del dueño: 55 motos y 846 días (igual que el recuadro de arriba), 9 con más
>   de 30 días, 21 con liquidación abierta; las 26 cifras tocables dan exactamente las motos de la lista. 6 pruebas
>   nuevas; 1.064 en verde. Sin atajo a Motos (allá «Sin supervisor» son 79, no estas 30).
> - ⚠️ **Encontrado el 3-nov (no se tocó, preguntar): 4 liquidaciones ANULADAS en contratos vigentes** (LIQ-0112,
>   LIQ-0068, LIQ-0048, LIQ-0043; ninguno tiene otra liquidación). Contratos (`ContratosView`, la línea de `liqAbierta`)
>   solo descarta las cerradas, así que en esos 4 contratos dice «Liquidación … en curso — va en «anulada»» y esconde
>   el botón Liquidar. El asistente de contrato (`WizardContrato`) también cuenta las anuladas como abiertas al avisar.
>   Inmovilizaciones y Liquidaciones ya descartan cerradas y anuladas. Arreglo propuesto: usar esa misma regla.
> - ✅ **Investigar Trello y aplicaciones parecidas** (pedido del 3-nov): hecho, `docs/INVESTIGACION-TRELLO.md`.
> - 🔨 **11-nov: la pizarra de los supervisores «tipo Trello», propuesta escrita** en `docs/PIZARRA-SUPERVISORES.md`
>   (sin código). Un papelito por trabajo de hoy, que se corre solo; 4 columnas iguales para todo; tipos con sus pasos;
>   reloj del día; cerrar el día (D-075: lo pendiente se reporta y el jefe decide pasarlo para mañana o quitarlo).
>   El dueño escogió: hora límite en naranja, lo urgente arriba, «Prometió pagar» y su pantalla con todos (no «la plata
>   arriba»). Decididas el 11-nov: **D-076** (cuándo se llama: día de pago basta el mensaje, gabela llamada en la tarde,
>   mora siempre) y **D-077** (Recolección con 2 días en mora, antes más de 3, para TODO el sistema: pizarra, Cartera
>   y ZALA; la lista de lugares a cambiar está en la D-077; antes, medir cuántas motos entrarían), **D-078** (domingo sin
>   cobro; festivo normal), **D-079** (no hay «cubrir a un compañero»), **D-080** (lo pendiente lo decide ADMIN o el
>   dueño), **D-081** (cierra hasta las 7 p. m. sin permiso), **D-082** (quitar/pasar nunca tocan la deuda) y **D-083**
>   (arranca un lunes, cuando esté lista). **▶️ Retomar con:** la pregunta sin responder «¿construyo todo menos el mapa
>   y arranca completa un lunes?» (el dueño preguntó «¿no podemos dejar todo listo enseguida?»); después las
>   decisiones 9 (hora de la llamada de gabela) y 10 (qué pasa si a las 7 no cerró), medir la D-077 (✅ medida el 13-nov: ver el bloque del 13-nov, arriba), y la lista de
>   «terminada» antes de escribir código.

> ▶️ **AL ARRANCAR (2-nov) — entró un supervisor nuevo (WILINTON MORA) y se le están pasando motos.**
> - 🔴 **La nómina le paga cada moto al supervisor que la tiene HOY**: no hay registro de quién la tenía antes. Si una
>   moto cambia de supervisor antes de cerrar su semana, lo de esa semana le sale al nuevo y se le quita al que la trabajó.
> - ✅ **Foto de quién tenía cada moto** el 2-nov a la 1:33 p. m. (400 motos, solo lectura):
>   `docs/informes-nomina/asignaciones-antes-2nov-2026.txt` (carpeta ignorada por git). Las 2 que ya habían pasado a
>   Wilinton a las 12:05 (NHT27I, NHT95I) son contratos nuevos del 29 y el 31-oct: no le dejaron nómina a nadie.
> - 💻 **Decidido (2-nov): LIBRO DE ASIGNACIONES.** Tabla `motos_asignaciones` + disparador sobre `motos.subadmin_id`
>   (mig 211, con la foto adentro) y la nómina le paga a quien tenía la moto el día que el cliente pagó; la retención, a
>   quien la tenía en ese momento. **El día del cambio cuenta para el que RECIBE la moto** (respuesta del dueño).
>   ✅ **Mig 211 corrida el 2-nov a las 2:20 p. m. y verificada** (D-061): 400 motos = 400 renglones abiertos, 0 que no
>   coinciden, disparador 1, ninguna pasada después de la foto; leída también desde la app con la sesión del dueño.
>   ✅ **La nómina ya lee el libro (hecho y medido el 2-nov; subido el 2-nov a las 4:23 p. m.).** Cada pago es de quien tenía
>   la moto el día en que pagó el cliente; la retención, de quien la tenía a esa hora; en «no generó pago», la moto
>   que cambió de manos sale con el motivo nuevo «Pasó a otro supervisor esta semana». «Por confirmar» y «cuántas
>   motos tenía» también salen del libro. Medido con el código viejo y el nuevo sobre los mismos datos completos:
>   semanas del 19-oct ($3.063.750), 26-oct ($2.256.250) y 2-nov IGUALES, porque ninguna moto ha cambiado desde
>   el libro (400 renglones, los 400 abiertos). 17 pruebas nuevas (`nominaLibroAsignaciones.test.ts`); 1.048 en verde.
>   ✅ **Subida el 2-nov a las 4:23 p. m.** (2e3d428), un día antes de lo planeado, a pedido del dueño (*«sube todo hoy
>   mismo si no daña nada»*). Comprobado en la versión publicada: Reportes ya lee el libro. Cierre normal el miércoles 4.
>   ✅ Decidido (2-nov, «dale a la que recomiendas»): Reportes → Por admin (D-035, «Antes de asignar») también usa el
>   libro, **después del cierre del miércoles 4** (fase 2, junto con el SQL que pone el `desde` real de los tramos de antes).
>   🧑 Ya se puede cerrar la semana del 26-oct como siempre. **Antes de cerrar, tocar «Actualizar» en el aviso «Hay una
>   versión nueva de la app»** (o recargar), para cerrar con la nómina nueva y no con la que quedó abierta en pantalla.
> - ✅ **Filtro por SUPERVISOR en Motos** (pedido del 2-nov), solo para ADMIN y ADMIN_PRINCIPAL (*«Solo yo y el ADMIN»*):
>   lista «Supervisor» debajo de los grupos, con cuántas motos salen de cada uno; «Sin asignar» = «Sin supervisor»; la
>   descarga dice el escogido. Medido en la app: el número de cada opción = las motos que aparecen. Subido el 2-nov.
> - ✅ **La tarjeta «Referido por» se llena sola cuando lo trajo alguien del equipo** (pedido y aprobado el 2-nov,
>   D-062; subido el 2-nov a las 4:23 p. m.). Al escoger a la persona en «¿Alguien del equipo lo trajo?», la tarjeta sale
>   con su nombre y su cédula y no se toca a mano; «Nadie» la deja vacía; si no tiene cédula guardada, se escribe a mano
>   como antes. La cédula se guarda una vez en Usuarios (campo nuevo, solo para SUBADMIN y VISITADOR), en la tabla
>   `equipo_cedulas` (mig 212): la escribe solo el dueño; la leen el dueño, el ADMIN y la secretaria. Las tarjetas
>   viejas no se tocan (73 clientes; corregir las 8 que tienen otra cédula es otra decisión). Probado a 375 px, de día
>   y de noche, con una cédula de prueba solo en la pantalla. 10 pruebas nuevas; 1.058 en verde.
>   ✅ **Mig 212 corrida el 2-nov a las 4:11 p. m. y verificada:** tabla 1 · rls true · reglas 4 · cedulas 0, o sea que
>   la prueba de adentro pasó (un supervisor no ve ni escribe; el dueño y la secretaria sí ven). La app ya la encuentra.
>   ✅ Subida el 2-nov a las 4:23 p. m. y comprobada en la versión publicada (la pantalla de clientes trae la tarjeta
>   nueva). **Falta:** (1) 🧑 el dueño escribe en Usuarios la cédula de las 7 personas · (2) 💻 revisar en la app que
>   cada una sale bien en la tarjeta (solo mirar, sin guardar).
> - ⚠️ **Encontrado el 2-nov (ya pasaba antes): con la app en modo DÍA y el celular en modo NOCHE, las cajas para
>   escribir y las listas desplegables salen con fondo gris oscuro y letra oscura** (medido: el buscador de Motos, fondo
>   rgb(59,59,59) y letra #0f172a). Al tema de día le falta `color-scheme: light` en `index.css`. Toca todas las
>   pantallas: preguntarle al dueño antes de arreglarlo.
> - ✅ **La frase de la tarjeta «Referido por» ya se lee de noche** («Solo se valida cuando al nuevo cliente se le
>   entrega la moto.»). Tenía el gris fijo `#4b5563` (el único de toda la app): de noche daba contraste 1,08. Aprobado
>   el 2-nov (*«Sí, arréglala»*) y subido a las 4:23 p. m. (2e3d428): ahora usa el verde de la misma tarjeta
>   (`var(--ok-ink)`), medido en la app a 375 px: 6,97 de noche y 6,49 de día (hace falta 4,5). Los grises del tema no
>   servían: de noche, sobre ese verde, el más claro da 4,41.
> - ⚠️ **Encontrado el 2-nov al medir (ya pasaba antes): de noche, las etiquetas «Nombre de quien refirió» y «Cédula de
>   quien refirió» de esa tarjeta dan contraste 4,41** (hace falta 4,5; de día dan 9,43). Usan el estilo de etiqueta de
>   todo el formulario (`labelStyle`, `var(--muted2)`). Se leen, pero quedan justo por debajo: preguntarle al dueño.
> - Mejoras propuestas el 2-nov, **sin aprobar**: (1) 🧑 IEW65I (contrato activo) y YAV73H (suspendido) no tienen
>   supervisor: no le salen a nadie para cobrar · (2) hoja de entrega firmada por cada moto que cambia de supervisor
>   (cuánto debe ese día; fuera del repo) · (3) en el desprendible, marcar las motos que tuvo solo parte de la semana ·
>   (4) historial de supervisores en la ficha de la moto · (5) pasar varias motos de una vez.

> ▶️ **AL ARRANCAR (31-oct, tarde) — nómina de CARLOS ARIZA revisada moto por moto (D-060).**
> - ✅ Subido: retenciones con el día de Colombia · la retención cubre lo que el cliente pagó en su semana · cuota de
>   retenida solo desde la retención · etiquetas que dicen la verdad («pagó el X, se le paga en la semana del Y»,
>   «pagada por adelantado», «quincenal: no le tocaba»). Ariza +$15.000 (semana del 26-oct −$66.250: sus 4
>   retenciones del domingo 25 en la noche pasan a la del 19, que se paga por fuera). Brandon y Lumar −$7.500, Alvarez −$3.750.
> - ✅ **Mig 210 (ARNOL, IEW93I) corrida y verificada** (31-oct): 8 semanas, $6.000 en curso, ahorro $214.000, debe 0,
>   próximo pago lunes 2-nov; rastro «Semana devuelta» en la auditoría. Ariza +$18.750.
> - ✅ Informes en lenguaje sencillo para BRANDON y ARIZA (semanas del 12 y del 19-oct), moto por moto, en el escritorio
>   del dueño (llevan nombres de clientes: no van al repo). Generador y copia de los PDF en `docs/informes-nomina/` (carpeta ignorada por git).
> - 🔲 `cajas_llenadas.fecha` también se guarda con el día de Londres (`current_date` en UTC): lo que se confirma de
>   7 p.m. a medianoche queda con el día siguiente. Solo pesa cuando la semana del pago ya está cerrada. Medir antes.
> - 🔲 La caja diaria no tiene cierres en la app desde el 13-ago (sin arqueo no se pudo comprobar el efectivo de ARNOL).

> ▶️ **AL ARRANCAR (31-oct) — nómina de BRANDON revisada moto por moto (semanas del 12 y del 19-oct).**
> - ✅ **Error 1 corregido (mig 209 corrida, D-058):** antes del 26-oct la nómina usaba el día en que se CONFIRMÓ el
>   pago. Se completó qué pago llenó cada semana (2.237): ahora cuenta el día en que pagó el cliente. Brandon $387.500 →
>   $395.000 (12-oct) y $466.250 → $503.750 (19-oct). Todos, del 24-ago al 25-oct: +$465.000. 🧑 Esas semanas se pagaron
>   por fuera: lo que dice la app ahora menos lo pagado es lo que falta (sin sumarle el Excel del 30-oct).
> - ✅ **Error 2 corregido (D-059, sin migración):** pagos anotados en desorden. Al confirmar una transferencia sale un
>   aviso si hay otra más vieja sin confirmar o si ya se confirmó un pago más nuevo; y la nómina cuenta la plata en el
>   orden de los días en que pagó el cliente. PEDRO (IEW90I): $3.750 + $3.750 → $7.500 + $7.500. Todos: +$116.250 del
>   24-ago al 1-nov, nadie baja; semana del 26-oct: Brandon +$7.500, Alvarez +$3.750, Lumar +$3.750.
> - Revisado y BIEN: DPU48I (le faltan 2 cuotas del acuerdo: regla del paquete; solo la etiqueta dice «no pagó»),
>   IEW92I (la semana del 12-oct se pagó tarde con plata que sobró de un pago viejo), RLT66H (la del 19-oct la pagó el
>   28), RMY88H (salen las 4 semanas: la 4ª en la del 26-oct). DQL81I y DQG87I: arreglados el 30-oct (última cuota).
> - 🔲 **IEW92I:** una transferencia del 7-oct se anotó el 20, después de firmar su acuerdo (17-oct): el acuerdo pudo
>   salir $202.000 más grande (mismo caso de MEDARDO).

> ▶️ **AL ARRANCAR (30-oct) — nómina: la última cuota del acuerdo ya cuenta.**
> - ✅ **Nómina frenaba semanas pagadas** (lo levantó CARLOS ARIZA con su lista de motos): cuando el acuerdo
>   no da cuotas exactas, la última es más chica ($308.000 / $48.000 = 6 + $20.000). La nómina contaba cuotas por
>   múltiplos de la cuota y esa última nunca entraba → «le falta la cuota del convenio» para siempre, aunque el
>   acuerdo estuviera cumplido. **32 contratos** (Ariza 9 · Alvarez 11 · Lumar 8 · Brandon 4). Ahora, con el total
>   pagado cuentan todas (`nominaCobradores.ts` y `reporteConvenios.ts`, + 3 pruebas). Semana del 26-oct medida:
>   **$1.812.500 → $1.985.000** (Ariza +$30.000: IGC39I, IEW57I, RMY50H, RNB18H). Las semanas que esperaban esa
>   última cuota salen atrasadas el día en que se completó el acuerdo (regla del paquete): XYZ53H ×8 el 26-oct,
>   RMZ59H ×6 el 28-oct.
> - 🧑 **Medido (30-oct): semanas del 14-sep al 25-oct, $780.000 que la app dejó sin contar** — Ariza $232.500 ·
>   Alvarez $270.000 · Brandon $157.500 · Lumar $120.000. Dos causas: la última cuota ($468.750) y pagos de jueves a
>   domingo confirmados el lunes siguiente ($311.250; esas anotaciones no guardan el pago, se infirió con la regla de
>   la mig 207). Excel moto por moto en el escritorio («Nomina - lo que falto antes del 26-oct.xlsx», fuera de git:
>   lleva clientes). 🧑 El dueño decide si lo paga por fuera.
> - 🔲 **Pagos anotados tarde que se fueron a saldo a favor** (IEW90I: $100.000 del 14-oct y $102.000 del 15-oct
>   anotados el 24-oct; DQL77I: $202.000 del 13-oct anotado el 23-oct). La semana se llenó recién cuando se aplicó el
>   saldo, así que la nómina la ve tarde. **Causa:** la regla del 29-ago (mig 119) — un pago solo llena las semanas
>   exigidas a SU fecha (+3 días); si antes se anotó uno más nuevo que llenó esa semana, el viejo cae a saldo a favor.
>   No es plata perdida: es el ORDEN en que se anotan. 27 pagos desde agosto ($3.370.500). ✅ Aviso en Cartera
>   (Hoy y Contratos): «💰 $X a favor sin usar» cuando el cliente debe y tiene saldo — se aplica a mano desde el
>   detalle. 🧑 Hoy con plata quieta: **MLH39H** ($98.000, en mora) y **EYQ88H** ($110.000, en mora) → aplicar ya;
>   RMM69H, DQW24I, RMW28H (al día), IGC53I y DQG99I (retenidas). Motor NO se tocó (regla del dueño).
> - 🔲 **ISMAEL GAMARRA (RLZ94H)**: todo lo que pagó en octubre (más de $1.400.000) se fue a deudas (migración
>   $345.000 y daño $70.000 pendientes) y nada a la semana → la nómina dice «no pagó». Revisar si es lo pactado.
> - Revisadas con Carlos Ariza y correctas: YAL64H (acuerdo atrasado de verdad), IGC33I (abonó parcial), YAL63H,
>   DQL84I, DPU52I, RMM72H (no pagaron esta semana), RML42H y XZT91H (atrasadas), y las 5 retenidas (sí salen).

> ▶️ **AL ARRANCAR (28-oct, tarde) — esto quedó hecho y subido hoy; sigue lo de abajo.**
> - ✅ **Sin SOAT y tecnomecánica al día no sale ninguna moto** (b8ddd82, f8bfd68): contrato nuevo (pasos 2, 6 y 7),
>   préstamo de reemplazo, ceder contrato activo y devolver la retenida (mora o taller). Vence en ≤15 días = solo
>   avisa; vencido / sin fecha / año mal escrito = bloquea y **nadie** se lo salta. `utils/papelesMoto.ts` + 11 pruebas.
>   🧑 **46 motos** con papeles vencidos o sin fecha: PDF en el escritorio del dueño para corregirlas a mano.
> - ✅ **Inmovilizaciones** (867b6b4, 1c33bc1): «Cobrar» también en las guardadas temporales que deben (con la
>   decisión del tiempo guardado ANTES, dueño «1»); la ventana del tiempo guardado ya no dice «1 día» cuando la
>   recepción quedó suelta (usa la fecha de la tarjeta: XZN26H, YAV73H, RNG53H, RLZ92H); y con **liquidación abierta
>   o la moto en manos de otro cliente** la tarjeta dice «En liquidación LIQ-xxxx → Abrir Liquidaciones» y NO ofrece
>   cobrar, acuerdo, plazo ni entregar (dueño «1»; si el cliente viene a recuperarla, primero se anula la
>   liquidación). La liquidación **anulada** ya no cuenta como abierta. Subido un miércoles antes de las 6 p.m.
>   **por orden expresa del dueño**.
> - 🔲 **Hallazgos de hoy, para decidir:**
>   · **54 de 77 contratos suspendidos tienen liquidación abierta** (las 14 temporales, todas). Varias viejas:
>     **RLZ98H MARCOS VILLEGAS LIQ-0039 desde el 5-sep**, RNG53H LIQ-0005 desde el 10-ago, LIQ-0011 (XZP35H) desde
>     el 20-ago. Mientras siguen abiertas, la deuda en pantalla crece (JOSE LUIS JULIO MEDRANO XZN84H y MARCOS:
>     moto ya en el patio, `fecha_fin_cobro` vacía). 🧑 La oficina tiene que cerrarlas.
>   · **YAL65H con DOS contratos suspendidos** a la vez: BRADER (LIQ-0078) y LEIDER CHIQUILLO (sin liquidación).
>   · **Partes 2 y 3 de las motos guardadas** (sin aprobar): un botón propio para «rodar el tiempo guardado» y que
>     la multa no trabe el acuerdo (esta toca el motor).
> - 🔲 **MEDARDO JOSE CAÑATE (DQG96I)** — su acuerdo #1 de $364.000 (firmado 15-sep 12:29) es correcto por las
>   reglas, PERO ese día tenía **$70.000 de saldo a favor** sin usar (transferencia del 18-ago anotada 52 min antes) y
>   **$100.000** del 14-sep se anotaron 18 min DESPUÉS de firmar: $170.000 quietos 39 días hasta el 24-oct. Con ellos
>   el acuerdo habría sido $194.000. El cuadre da exacto ($2.532.000 = $2.532.000). 🧑 Decidir: dejarlo así o plan
>   para corregirlo. PDF de una hoja en el escritorio del dueño. Propuesta pendiente: **avisar en la ventana del
>   acuerdo si el cliente tiene saldo a favor sin usar**.
> - 🧑 Tarjetas de los 4 supervisores (12 por hoja) en el escritorio, carpeta «Tarjetas supervisores».
> - ⚙️ El arranque automático sigue apuntando al disco P: (falla sin daño): cambiarlo cuando el dueño lo apruebe.

> ▶️ **AL ARRANCAR (27-oct) — la nómina nueva quedó TERMINADA y subida; sigue el bloqueo de papeles.**
> - ✅ **Nómina (D-056 + D-057), todo en producción** (222bbf3 → 1508505; migs 206, 207 y 208 ya corridas): las cuotas
>   del acuerdo se cuentan igual que Cartera y la primera cuota se guarda al firmar · la semana se cuenta con el día en
>   que **pagó** el cliente (no el de la confirmación) · precorte lunes y martes · «Cerrar la semana» el miércoles con
>   firma «revisé y estoy de acuerdo» · pago el 15 y el 30 de todas las semanas cerradas sin pagar, con firma «recibí
>   conforme» y comprobante; una semana no se paga dos veces (candado en la base). Arranca con la semana del 26-oct.
> - ✅ **Entregables:** manual `docs/manual-nomina/LA-NOMINA-NUEVA.pdf` (11 hojas) · tema 7 de la capacitación ·
>   `Video 6 - La nomina nueva.mp4` (88 s) metido en el PowerPoint del tema 7. PDF, video, PowerPoint y fotos NO van
>   a GitHub (nombres y cifras de los supervisores): viven solo en el PC.
> - 🧑 **Miércoles 4-nov: primer cierre de verdad** (semana del 26-oct). Mirarlo con el dueño en la pantalla real.
>   **Primer pago: el 15-nov es domingo** → el dueño dijo: por lo general el mismo día, el día antes si se puede, y
>   si no, el día después. La app no fija el día: se registra el día que se paga.
> - ✅ **28-oct: sin SOAT y tecnomecánica al día no se entrega ni se presta la moto** (b8ddd82,
>   `utils/papelesMoto.ts` + 11 pruebas). Respuestas del dueño: vence en 15 días o menos = solo avisa · vencido,
>   sin fecha o año mal escrito = bloquea y **nadie** se lo salta · la prestada de reemplazo también. Contrato nuevo
>   paso 2 (rojo, no se escoge), pasos 6 y 7 (vuelve a leer la base antes de activar) y `ModalPrestarReemplazo`.
>   ✅ También al **ceder un contrato activo** y al **devolver la moto retenida** (de mora o de taller/garantía/
>   incapacidad: el dueño escogió «1» en las dos preguntas). La ventana de ceder no se vio en pantalla. 🧑 46 motos con papeles vencidos o sin fecha: PDF en el
>   escritorio del dueño para actualizarlas a mano (29 con cliente, 9 disponibles, 6 en taller, 2 retenidas).
> - ✅ (9-dic) **JORGE BELLO / JESUS QUIÑONEZ** corregidos: 4 → 2 y 6 → 3 semanas rodadas.
> - ⚙️ El proyecto ya NO se trabaja en el disco P:. Vive en `C:\Users\USER\Documents\GitHub\gps-satelital`. El
>   arranque automático de Claude todavía intenta `git pull` en `P:/Proyectos/gps-satelital` y falla (sin daño):
>   cambiarlo en `~/.claude/settings.json` cuando el dueño lo apruebe.

> ▶️ **AL ARRANCAR (23-oct, noche) — una pregunta espera al dueño:**
> **JORGE BELLO (RLT88H) y JESUS QUIÑONEZ (RMU62H), tiempo rodado dos veces** (detalle en P0 abajo). Ya se le explicó
> por qué importa (tienen 2 y 3 semanas exoneradas DE MÁS: hoy se les exige menos, Cartera/ZALA los muestran más al
> día, el acuerdo de JORGE quedó al 11-dic en vez del 27-nov; la plata no se pierde pero se cobra meses después).
> Opciones ofrecidas: **1 = traerle las cifras de antes y después de cada uno antes de decidir (recomendado)** ·
> 2 = corregir + 2 días de plazo · 3 = corregir sin plazo · 4 = no corregir. La CAUSA ya está cerrada (D-054, D-055):
> no se puede volver a repetir. ⚠️ Lunes 26-oct es día de cobro: nada de plata antes de las 6 p.m.
> Después: la tanda 2 (punto 4: firmar en pantalla las 24 liquidaciones cerradas sin firma).
>
> ✅ **23-oct, todo subido y corrido:** Cartera sin el error · carga más rápida · rodar todo (OMAR, ROD-0001, ya hecho)
> · acta de entrega (mig 202) · fotos de perfil + ventana flotante · ficha reacomodada · «Volver» a donde estabas
> (15d320d) · **candados contra repetir** (D-054): migs 203 y 204 (tiempo guardado, referencia, recepción, abono,
> liquidación, deuda), los 5 botones que faltaban + `botonesQueGuardan.test.ts` (50f63ef) · **la moto que seguía
> «por resolver»** (D-055): lista compartida en `useUbicaciones` + mig 205 (8262ce1).
> 🔲 Chicos anotados: deudas sueltas aparte en Cartera (⚠️ por definir, abajo) · el «$ 0» en kilómetros de
> ModalEntregaDevolucion · WhatsApp de Johan, Angela y Julio para las tarjetas (y confirmar el de Emiro) ·
> ~~claude-mem no guarda en este PC~~ ✅ resuelto dos veces: el 24-nov con la llave de un año, y el 3-dic, cuando
> dejó de guardar desde el 1-dic porque Windows bloqueaba su lanzador nuevo (sin firma); ahora sus avisos corren
> con bun desde `~/.claude/settings.json`. Memoria `claude-mem-sin-sesion-diagnostico`.

> 🆕 **23-oct — 💻 ⚠️ Por definir: las deudas sueltas en Cartera, aparte (pedido del dueño).** «Dejar en
> cartera aparte todas las deudas que se cobran y se pagan por diferentes conceptos, más que todo lavada e
> inmovilización, que a veces se les cobra sin hacer el registro o el proceso de inmovilización.» Va DESPUÉS
> de OMAR. Antes de construir, preguntarle: ¿una sección/lista propia en Cartera por concepto, un aviso cuando
> se cobra multa o lavada sin recepción registrada, o las dos? Medir primero cuántos casos hay así.
>
> ✅ **23-oct: «rodar todo» CONSTRUIDO Y SUBIDO** (mig 201 corrida, D-052: el pedazo de $100.000 o más se rueda
> como una semana sin recargo). OMAR dio exacto: 16 rodadas · 22 al final · hoy $0 · lunes 26-oct $147.000 ·
> fin 21-feb-2028. ✅ **Proceso hecho el 23-oct (ROD-0001, verificado).** 🧑 El lunes 26-oct paga $147.000.
>
> 🔴 **HOY 22-oct — OMAR AGUSTIN RODRIGUEZ BUSTO (RMM66H · COSTA): construir «rodar TODO» y que firme el 23-oct.**
> Decidido con el dueño el 22-oct: «vamos a rodar todo hasta lo que no se ha vencido del convenio, todas las
> deudas son todas» · recargo «1» = sobre todo, con la regla de siempre · «la huella siempre debe ir» · «se le va
> a entregar la moto, dejamos todo listo hoy y que mañana firme todo». La moto se le entrega el 22-oct (multa y
> lavada pagas ese día); **que nadie le registre pagos hasta el rodado**.
> - **Cifras del 22-oct (después de sus pagos de $88.000 y $200.000):** semanas $537.000 (5-oct: falta $147.000 ·
>   12 y 19-oct: $390.000) + acuerdo #1 le falta $2.527.000 (Excel viejo $2.507.000 + semana 51 $185.000 − 3 cuotas
>   pagas $165.000) = **$3.064.000** → 15 semanas de $195.000 ($2.925.000), sobran $139.000 que paga ese día →
>   al final paga **21** ($4.095.000) → el acuerdo se cierra → desde el lunes paga solo $195.000.
> - **Construir (💻):** (1) el rodado suma lo que le falta al acuerdo entero (solo si lo que financia es tiempo:
>   semanas y deudas de migración/tarifa) y lo combina con las semanas en un solo conjunto; (2) el acuerdo se
>   cierra sin que se vuelva a prender (el `cumplido` vuelve a `activo` con cada pago: NO usarlo); revisar su
>   ahorro de semanas financiadas, la nómina (cuotas), la liquidación y ZALA/diccionario (estado nuevo);
>   (3) el mínimo de $700.000 se mide con TODO lo que debe; (4) **la huella del registro en el documento del
>   rodado** (hoy solo lleva la firma dibujada; los acuerdos sí la llevan) y sin huella no deja firmar; la
>   acompañante es opcional; (5) probarlo con el caso de Omar antes de usarlo.
> - Funciones vivas a leer con `pg_get_functiondef` antes de tocar: `_calcular_rodado_por_deuda`,
>   `aplicar_rodado_por_deuda`, `amortizar_convenio`, el disparador que pasa `cumplido`→`activo`,
>   `convenio_acredita_ahorro`, `rodado_pendiente_liquidacion`.
> - **YA MEDIDO en la base viva (22-oct, el dueño corrió las consultas; se paró para migrar el proyecto al disco):**
>   · `convenios.estado` NO tiene regla de valores → `rodado` entra sin tocar ninguna regla. En uso: activo 158 ·
>     cumplido 40 · incumplido 22. · `convenio_acredita_ahorro` YA NO EXISTE en la base (ni su disparador).
>   · **Un acuerdo `rodado` no lo cobra ninguna pieza:** el motor elige el acuerdo con `estado in ('activo','incumplido')`
>     y el que pasa `cumplido`→`activo` mira solo `('activo','cumplido','incumplido')`; `amortizar_convenio` y
>     `convenio_amortiza_deudas` solo `activo`; `marcar_convenios_vencidos` solo `activo`; `cerrar_liquidacion`
>     `('activo','incumplido')`; `zala.cliente`, `zala.convenios` y `public.pendientes` `('activo','incumplido')`;
>     `useLiquidaciones` y `elegirConvenioPorCobrar` igual. `trg_convenio_incumplido_devuelve` solo actúa de
>     incumplido→activo. Las funciones vivas del rodado son IGUALES a la mig 191 (no hay otra que las redefina).
>   · **Diseño acordado para el cálculo «todo»** (`p_todo boolean default false`; con false debe dar EXACTO lo de hoy,
>     probarlo comparando contrato por contrato): semanas del contrato = `ceil(cuota_falta/valor)` — se corren
>     completas, la parcial también, y lo ya abonado de ella pasa a la semana siguiente; deudas = lo que le falta al
>     acuerdo (`deuda_total − abonado desde la firma`) + deudas de tiempo sueltas → `floor(/valor)` semanas al final;
>     lo que sobra queda como deuda `pendiente` (la última deuda del acuerdo, o una nueva) que se paga ya; recargo
>     sobre el total; solo si la partitura es tiempo (semanas + deudas `migracion`/`tarifa_atrasada`; un `ajuste` como
>     la base incompleta NO). Cifras de Omar con este diseño: 3 semanas + 12 del acuerdo = 15 → paga 21 al final;
>     hoy paga $187.000 (lo del acuerdo que no completa semana); el lunes 26-oct $147.000 (su semana menos los
>     $48.000 que ya tenía abonados); después $195.000. Mismo total hasta el lunes que lo dicho al dueño ($334.000):
>     **decírselo así antes de firmar.** Firmas y renombres: drop+create de `calcular_`/`aplicar_rodado_por_deuda` con
>     el parámetro nuevo al final (PostgREST resuelve por nombre: la app vieja sigue andando).
>
> ▶️ **AL ARRANCAR (10-oct, tarde): dos preguntas esperan al dueño, en este orden.**
> 1. **Candados contra repetir acciones (pedido del dueño: «todo botón debe tener bloqueado el doble clic»).**
>    Plan presentado, espera «1» (mida primero y traiga la lista) o «2»: (a) en la BASE, para todo lo que mueve
>    plata o semanas, que no deje registrar dos veces lo mismo aunque pasen minutos (los pagos ya lo tienen,
>    mig 192); empezar por «resolver tiempo guardado»; medir antes cuáles acciones de plata no lo tienen;
>    (b) en la PANTALLA, un solo «botón que guarda» que se bloquea solo + una revisión automática que avise si
>    un botón nuevo no lo usa. Ver P1, «CANDADOS CONTRA REPETIR».
> 2. **JORGE BELLO (RLT88H) y JESUS QUIÑONEZ (RMU62H): corregir el tiempo rodado dos veces** — espera «1»
>    (corregir + 2 días de plazo extra), «2» (corregir sin plazo) o «3» (no corregir). Números en P0.
>    ✅ (9-dic) Corregidos sin plazo: JORGE fin 23-ago-2027, debe $759.000; JESUS fin 27-jun-2027, debe $2.958.000.
> 3. La capacitación del tema 6 sigue para después (el dueño). Tanda 1 terminada; luego sigue la tanda 2.

---

## EL PLAN DE TRABAJO POR TANDAS (aprobado el 8-oct: «hagamos todo lo que es de programación que está pendiente»)

El dueño escogió la opción **2: preguntarle antes de subir cada punto.** Antes de cada punto se dice en
una línea qué significa «terminado»; al cerrarlo, los números reales (pruebas, medición y foto a 375 px).
Nada que toque cartera o pagos se sube lunes ni miércoles antes de las 6 p.m. El detalle de cada punto
está en su bloque de abajo.

**Tanda 1: terminar lo que quedó a medias (ya aprobado)**
1. [x] Cartera de un día pasado (D-043, paso 1) — 6b96f72.
2. [x] El documento de liquidación cabe en una hoja carta — 4fa35fb.
3. [x] **Rodar por deuda: la marca en Reportes y pasar a «saldado».** El dueño escogió «1» (las tres piezas) el
   10-oct; mig 198 corrida con PRUEBA OK. ▶️ **Sigue la tanda 2.**

**Tanda 2: defectos claros que no cambian cuánto debe nadie**
4. Firmar en pantalla una liquidación ya cerrada (24 sin ninguna firma, $11,3 millones en juego).
5. «Cerrar sin firma» sin la casilla «Sigue con la empresa» (lo de ANDRÉS).
6. Reportes › Entregas: fotos de otro cliente, fotos pesadas y scroll lento.
7. El registro de cambios del contrato que no se guarda en algunas rodadas.
8. «Este pago cubrió la semana del X al Y» no salta las semanas rodadas.
9. Borrar o mover un pago pierde la referencia o deja el comprobante en la carpeta equivocada.
10. Ventanas aparte con botones invisibles (blanco sobre blanco).
11. El formulario de motos acepta años imposibles (el 0028 de DQL79I).
12. ~~Un aviso antes de cerrar una semana de nómina que todavía no termina.~~ ✅ 27-oct (D-057).
13. Herramientas: la prueba espejo de la plata corre sola antes de subir, revisión automática en GitHub (no
    existe) y el cierre de sesión con la hora de Colombia.

**Tanda 3: defectos que tocan plata (medición antes y después de cada uno)**
14. La entrega que pierde su contrato y le corre la fecha de corte a la liquidación (JORDAN, $93.000).
15. Medir si los demás diarios tienen el problema de ADOLFO.
16. Medir si la fecha límite del acuerdo de base va antes que las cuotas en todos (KATIA).
17. Confirmar que «ampliar acuerdo» ya no cobra doble (la memoria dice arreglado; la lista lo tiene abierto).
18. Usar el saldo a favor en un solo paso dentro de la base (hoy son dos pasos sueltos).
19. Los documentos firmados (contrato, pagaré) que pueden partir una línea entre dos hojas.

**Tanda 4: necesitan una decisión del dueño** (una por una, con dibujo): cobrar y hacer acuerdo a las
motos guardadas temporales (12 motos, $14,8 millones; el plan está escrito) · la fecha de fin (JHON NAIDER) ·
saldos a favor más visibles · que devolver la moto cierre la liquidación abierta · el botón «la empresa
asume una semana» · acuerdo nuevo encima de uno vencido · pagos con la misma referencia: ¿avisar o
rechazar? · JESUS QUIÑONEZ rodado dos veces · bloquear en la base los cambios de estado a mano · la regla
del sobrante · traer por páginas lo que va a crecer · cartera de un día pasado hacia atrás (31-ago y
30-sep) y la proyección.

**Tanda 5: módulos nuevos, cada uno con su plan:** Egresos, informes gerenciales, recibo con logo, validar
papeles, visitas por confirmar, recordatorio de gestiones, completar los datos que faltan, aplicación para
el celular, sirena y apagado reales.

**Ramas locales sobrantes:** `wip/liquidacion-una-pagina` (ya reemplazada por 4fa35fb) y
`wip/cartera-del-dia` (ya traída a main) — se pueden borrar con el permiso del dueño.

---

## P0 — Plata mal contada HOY (y lo que está abierto de seguridad)

Lo que está afectando cifras reales de clientes en este momento.

- [ ] 💻 **(14-dic) La moto prestada que se devuelve el mismo día se sigue cobrando** (D-085, 11-nov: no se cobra).
  La ventana «Devolver la moto prestada» cobra mínimo 1 día (`Math.max(1, …)` en `cuentaAlquiler`,
  `InmovilizacionesView.tsx`) y tampoco pregunta el día real de la devolución. Pasó 3 veces: RAFAEL (RML54H, 26-oct,
  corregido el 11-nov), JOSE (RLZ98H, 13-nov, $68.000 devueltos el 14-dic) y YONAIKER (RML58H, 2-dic, $27.000
  pendientes, ver tablero 0d). 🔴 Además, **el texto de D-085 y D-086 no está en el DECISIONES de `main`**: quedó en
  la rama `claude/quirky-easley-5e1d20` (commits 62c2ae2 y 4bf28fc), que nunca se juntó. Proponer el arreglo y
  esperar el «sí» antes de tocar el código.
- [ ] 💻 **(14-dic) El letrero «N cuotas vencidas» de Cartera cuenta también la semana que vence hoy.** JOSE tenía
  5 vencidas y 1 que vencía hoy, y el letrero decía «6 cuotas vencidas»; el dueño lo leyó como si le cobraran una
  semana de más. Los renglones sí dicen bien «vence hoy». Es solo el texto (`CobrosView.tsx`, `periodosDebe.length`).

- [x] 🧑 **LIQ-0142 — LUIS ANGEL BERMUDEZ (XZI13H): le devolvería $1.430.000 de más** (medido el 28-nov; NO está firmada ni pagada).
  ✅ **9-dic: deja de ser urgente** (medido otra vez: `cerrada`, saldo $1.076.000). Lo que queda pasó a P1, al ítem
  «LIQ-0142: la nómina de ALVAREZ y el corte que toma la última recepción».
  ✅ **2-dic, medido: FIRMADA Y CERRADA** el 28-nov a las 11:12 a. m. por ANGELA, en **$1.076.000** (deudas $234.000, daños
  $87.000; las 6 deudas del contrato quedaron pagadas; contrato Cancelado; XZI13H Disponible). La plata ya no corre peligro.
  Quedan abiertos solo la nómina de ALVAREZ y el defecto del código (abajo).
  La app tomó como fecha de corte el **22-sep** (la última recepción registrada, una retención) y le devuelve **$2.551.000**:
  $1.241.000 de eso es «Pagó adelantado y no alcanzó a usar». El dueño confirmó el 28-nov que **LUIS tuvo la moto hasta el
  20-nov**: después del 22-sep se la devolvieron SIN registrar la devolución, y él siguió pagando su semana (18 transferencias,
  $1.260.000, del 1-oct al 19-nov). Con corte el 20-nov sale **$1.121.000** = base $500.000 − su semana $195.000 + ahorro
  $1.092.000 + ahorro de los días que se le cobran $46.000 − días usados sin pagar $235.000 (lo que le faltó de la semana del
  9-nov $85.000 + lun 16 a vie 20 $150.000) − daños $87.000. Verificado con `cuentaLiquidacion` real: 22-sep da $2.551.000 exacto.
  · ✅ **CORREGIDA el 28-nov (con el sí del dueño), desde la app y sin SQL:** se puso el corte el 20-nov-2026 y «Registrar
    revisión y calcular». Medido en la base después: **$1.121.000 a favor** (antes $2.551.000), estado «calculada», sin
    firmar. Favor $1.397.000 · deudas $189.000 (días usados sin pagar $235.000 − su ahorro de esos días $46.000) · daños
    $87.000. Cada renglón suma su total. El contrato, las deudas, la moto y la orden de taller no se movieron. Los $87.000
    van UNA vez: la deuda que creó el taller el 26-nov la salda el cierre (`cerrar_liquidacion`).
    🔴 **TRAMPA mientras no se arregle el código:** la fecha NO se guarda. Al volver a abrir la LIQ-0142, el campo muestra
    otra vez el **22-09-2026**. Si alguien le da «Registrar revisión y calcular» de nuevo, hay que volver a poner el
    **20-11-2026**, o regresa a $2.551.000. Lo que sigue es «Generar e imprimir documento», que NO recalcula: revisar que
    el borrador diga **$1.076.000** antes de firmar. Ojo: la fecha se vuelve a poner sola en el 22-09 también MIENTRAS se
    edita, cada vez que la app refresca los datos (pasó el 28-nov); ponerla justo antes de darle calcular.
  · ✅ **Multa y lavada de la recogida del 20-nov (28-nov, el dueño: «Sí, por mora» y «Multa y lavada»):** no estaban porque
    al iniciar la liquidación la app creyó que la moto ya estaba guardada y se saltó la pregunta «¿Cómo llegó la moto?»,
    que es la que crea la multa y la lavada. Se registraron desde Cartera (deudas `multa_recoleccion` $30.000 y `lavada`
    $15.000, pendientes, con la nota «recogida por mora el 20-nov-2026») y se agregaron como renglones en la LIQ-0142;
    se recalculó con corte el 20-nov. Medido: **$1.076.000**, deudas $234.000, daños $87.000; solo cambiaron
    `total_deudas`, `saldo_final` y `detalle_deudas`. El papel suma exacto. Al cerrar, `cerrar_liquidacion` salda las tres
    pendientes ($87.000 + $30.000 + $15.000), que la liquidación ya cuenta una sola vez.
  · 🔴→✅ **Se volvió a dañar el 28-nov a las 10:54** (4 minutos después de corregirla): alguien le dio «Registrar revisión y
    calcular» con la fecha del 22-09 y quedó en $2.506.000. No queda rastro de quién: la liquidación no guarda quién
    calcula. **Corregida otra vez a las 10:58 y pasada a «documento generado»** (el dueño: «déjalo listo donde ya sale listo
    para firmar»): $1.076.000, responsable ANGELA MARTINEZ · AUX CONTABLE (el que ya tenía). En ese paso ya no aparece el
    botón de recalcular. Lo que sigue: firma de LUIS (en pantalla o «Imprimir para firmar») o «Cerrar sin firma» →
    «Confirmar cierre» → recibo de egreso de RASTREADOR. Si alguien usa «volver al cálculo», hay que poner otra vez el
    20-11-2026.
  · **Nómina de CARLOS ALVAREZ (sin medir):** la moto figuró «guardada» del 22-sep al 20-nov, así que sus semanas en esta placa
    salieron como «moto guardada» (la del 26-oct en $0). La respuesta del 13-nov le dijo eso y estaba mal (DERRAPES 28-nov).
    Medir cuánto se le debe y decidir si se le manda la respuesta corregida.
  · 💻 **Defecto del código (sin aprobar):** (1) la fecha de corte no se guarda en la liquidación ni sale en el documento (el
    papel dice «hasta el día en que la moto volvió a la empresa», sin la fecha), así que nadie pudo ver que cortaba el 22-sep;
    (2) la pantalla no avisa cuando el cliente pagó DESPUÉS de esa fecha. Arreglo propuesto: guardar `fecha_corte`,
    imprimirla, y avisar «pagó $X en N pagos después de esta fecha: ¿seguro que la moto estaba guardada?». Medido el 28-nov:
    de 151 liquidaciones no anuladas, solo la LIQ-0142 está así (la LIQ-0034 es el defecto de la devolución, memoria
    `proyeccion-liquidacion-rlz95h-y-corte-devolucion`; ver también «La recepción real de una entrega queda huérfana»).
    (3) si el contrato ya figura Suspendido, «Iniciar liquidación» no pregunta «¿Cómo llegó la moto?»: no hay recepción
    con la fecha, ni multa, ni lavada de esa recogida (fue la LIQ-0142).
    Es lógica de plata: primero la prueba del comportamiento actual.
  · 🧑 **Proceso:** una moto retenida que vuelve al cliente se devuelve por Inmovilizaciones → «Motos retenidas» → Devolver.
    Si no, el contrato queda Suspendido: Cartera no lo cobra como mora, la nómina no cuenta la moto y la liquidación corta
    mal. De 58 retenidas hoy, solo la XZI13H tenía pagos semanales después de la retención. Falta saber quién se la devolvió
    y qué día (no quedó rastro).

- [ ] 🧑 🔴 **(Oficina) PAGOS REPETIDOS — confirmar si son copias** (medido el 8-oct, al arreglar el doble toque).
  Un doble toque registraba el mismo cobro dos veces (arreglado: commit 97ba56d + mig 192). Quedan por decidir:
  · ✅ (31-oct, D-060: pagó las dos, se le devuelve la semana con la mig 210) **ARNOL ESPRIELLA (IEW93I), 7-oct:** una transferencia de $248.000 (3:58 p.m.) y un efectivo de $248.000
    (3:59 p.m.); hubo un tercero, la copia del efectivo, que ya se borró el 8-oct y le restó $201.000 de semana
    (y $45.000 del acuerdo). Si pagó UNA vez, sobra la transferencia y hay que rehacer su cuenta; si pagó dos,
    hay que devolverle lo que el borrado le quitó. **No tocar hasta que la oficina diga.**
  · ✅ (14-nov, contado semana por semana: casi seguro real) **ANDRES PEREZ RUIZ (RNN72H), 9-sep:** $200.000
    transferencia y 38 segundos después $200.000 efectivo. Paga una semana cada fin de semana, por adelantado: la
    transferencia (sábado 5-sep) pagó la semana del 7-sep y el efectivo (miércoles 9-sep) la del 14-sep, tres días antes de
    lo que suele. Después no pagó la del 21 ni la del 28-sep y se le hizo acuerdo. Es efectivo: si la oficina tiene el
    recibo del 9-sep, queda cerrado.
  · 🔍 (14-nov: **el único dudoso**) **SAMIR LLAMAS (IGJ83I), 1-oct:** dos efectivos de $40.000 con 6 segundos de
    diferencia, 13 minutos después de crearse la multa de recolección de ese día. No es el «doble toque» del 8-oct (esas
    copias caían en el mismo segundo), pero nada explica por qué $80.000 entraron en dos partes iguales. Con los dos quedó
    todavía atrasado, así que la cuenta no lo delata. **Preguntar a ANGELA o al cliente: ¿el 1-oct pagó $80.000 o $40.000?**
    Si fueron $40.000, se quita el que NO pagó la multa (c579a39f, 11:20:13) y al cliente le faltan esos $40.000.
  · ✅ (14-nov: reales) **LUIS ANGEL BERMUDEZ (XZI13H):** dos transferencias de $30.000 seguidas, el 25-ago y el 9-sep.
    Paga unos $30.000 casi todos los días, y cada transferencia tiene su propio número del banco y su foto (M09248897 y
    M25360442; M22434628 y M08341212): son pagos distintos.
  · 🔴 (2-dic, medido: **LA COPIA SIGUE AHÍ** y es más peligrosa que antes: BRAZON debe justo **$195.000** —su semana del
    lunes 30-nov, 1 día en mora— y tiene los mismos $195.000 de saldo a favor falso; si alguien le da «Aplicar saldo a
    favor», le paga la semana con plata que nunca entró. La copia `5402f292` no llenó ninguna semana (la que llenó fue la
    `f42d7d26`): borrarla deja 60 de 60 cajas igual y el saldo a favor en $0. **El dueño, el 2-dic: «Todavía no».**
    No se toca hasta que él diga.)
  · 🔴 (14-nov: **COPIA CONFIRMADA**) **DAVID JOSUE BRAZON (RMU58H), 13-oct:** dos transferencias de $195.000 con la
    MISMA referencia M13671846, 70 s de diferencia, las dos de ANGELA y confirmadas, y la foto es el MISMO archivo subido
    dos veces (mismo tamaño y misma huella). Paga una semana por semana y está al día (58 de 58) con sus pagos de verdad;
    la copia (5402f292, 10:30 a. m., folio CMP-261013-1030) no llenó semana: dejó **$195.000 de saldo a favor que no
    existe** y que nadie ha usado todavía. Quitarla: Cartera › 🧾 Historial › «🗑️ Eliminar» (solo ADMIN_PRINCIPAL; deja
    rastro). Antes: 58/58 y saldo $195.000 · después: 58/58 y saldo $0. Mientras siga, «Aplicar saldo a favor» le
    pagaría una semana con plata que no entró. Desde la mig 203 ya no puede pasar.
  · ✅ (14-nov: casi seguro real) **JOSUE GRAU (RML59H), 18-ago:** dos efectivos de $202.000 con 67 s (ANGELA). Ese
    día debía 3 semanas (3, 10 y 17-ago); los dos efectivos pagaron 2 y aun así quedó atrasado (después mandó $100.000 por
    transferencia). Una copia lo habría dejado adelantado o con saldo a favor, y no pasó. Contrato ya finalizado.
  · 🆕 **DAVIAN PLAZA:** $350.000 de base por transferencia y $350.000 en efectivo, en DOS fichas de cliente
    («ENRIQUE» y «EMRIQUE»): parece un cliente registrado dos veces.
  ⚠️ **Al borrar una copia, borrar la que NO llenó semana** (la que dice "saldo a favor"): si se borra la otra,
  el motor resta la semana. Y nunca dos copias con el mismo "llenó la semana N": ahí hay que medir antes.
  · ✅ (14-nov, revisado a fondo: **NO es copia**, el dueño tenía razón) **YESID BARRAZA DIAZ (RLT72H), 30-oct:** la
    transferencia de $234.000 (ref M04582196, del 26-oct) y el efectivo de $234.000 son DOS semanas distintas. Su
    contrato es especial ($235.000 la semana; paga $234.000 y aparte $60.000 del acuerdo) y venía atrasado: su pago
    anterior fue el 15-oct (la semana del 12-oct), así que el 30-oct debía la del 19 y la del 26-oct. Del 27-jul al 26-oct
    (su semana 65, la última) se le exigieron 14 semanas y hay 14 pagos de $234.000: uno por semana. Hoy debe $102.000
    ($62.000 de la semana 65 y $40.000 del acuerdo), 19 días en mora, último pago el 30-oct. Lo había marcado por «mismo
    valor con 65 s de diferencia», y mi cuenta de «llenó semana» sumaba el ahorro dos veces (`aplicado_tarifa` ya trae
    adentro `aplicado_ahorro`). 🔑 Antes de llamar copia a un par: contar semanas exigidas contra pagos (ARNOL, D-060,
    también resultó real). Los otros pares desde el 3-nov son dos transferencias con referencias distintas: parecen
    pagos reales.
  · 🔑 (14-nov) **Por qué un efectivo repetido no se puede probar desde la app:** la Caja Diaria se cerró solo 10
    veces, del 29-jul al 13-ago (con el conteo del efectivo y diferencia $0). Desde el 13-ago nadie cuenta en la app el
    efectivo del día, así que un efectivo anotado dos veces no deja ningún rastro. Mientras no se vuelva a cerrar la caja
    cada día, cada caso como estos depende del recibo de papel o de la memoria de quien cobró.

- [x] 🧑💻 **SUPABASE: LA APP DESCARGA MÁS DATOS DE LOS QUE INCLUYE EL PLAN — PLAZO 10-DIC-2026** (medido el
  10-nov en Facturación → Uso).
  ✅ **9-dic: deja de ser urgente. Desde el 24-nov ya no hay riesgo de bloqueo:** el dueño quitó el límite de gasto
  (el detalle está al final de este ítem; ese texto se había quedado en otra copia y se pasó acá el 9-dic). Lo que
  sigue abierto no es de plata ni de plazo: un solo respaldo completo de archivos por ciclo, que ZALA deje de bajar los
  datos personales de todos los clientes (se arregla en ZALA) y lo de la app (P4). Ciclo 14-oct → 14-nov: 308 GB de «salida de datos» (egress) contra 250 GB
  incluidos en el plan Pro (123 %), unos 10 GB por día. El 62 % es la base de datos (lo que bajan las listas de
  la app) y el resto, Storage (fotos y documentos); solo hay 11 usuarios. Con el límite de gasto activo no se
  cobra más, pero si sigue pasándose después del **10-dic** Supabase puede bloquear la app (error 402: nadie
  podría registrar pagos). Dos salidas: (1) el dueño desactiva el límite de gasto y paga lo que se pase
  (US$0,09 por GB: unos US$8 al mes a este ritmo); (2) bajar lo que descarga la app (listas que se bajan
  completas una y otra vez, por ejemplo con cada aviso de tiempo real). Lo sensato es hacer las dos: la
  primera evita que la app se caiga y la segunda ataca la causa.
  **🔴 CAUSA MEDIDA el 10-nov (registros de Supabase, 7 días):** casi todo lo de la base lo baja **un programa en
  Python** (`Python-urllib/3.14`, desde un servidor en Gravelines, Francia; otro `3.12` desde Cartagena) que entra
  con la cuenta **ASISTENTE DE ANÁLISIS** (rol ANALISTA, `784a07f8…`). Corre las 24 horas, incluso el domingo:
  unos 15.000 pedidos y **10,5 millones de filas al día**, 7 millones de ellas de `pagos` (la tabla completa
  unas 1.200 veces al día), más `clientes` completa unas 3.000 veces. Python no pide los datos comprimidos, así
  que le llegan enteros. Domingo 8-nov: la oficina casi no trabajó (290.000 filas) y la base igual sacó **8,4 GB**;
  lunes 9-nov, 11,4 GB, de los que el programa se lleva cerca del 87 %. **Sin ese programa** quedan unos 1,4 GB
  por día de la app y unos 5 GB por día de fotos y documentos en días hábiles: unos 170 GB al mes, por debajo de
  los 250. Lo de la app (P4, después): no volver a bajar todas las tablas cada vez que se vuelve a la pantalla, y
  que los comprobantes no se descarguen de nuevo cada vez (hoy un usuario abrió 68 comprobantes 801 veces).
  ⚠️ El programa también se lleva, cada minuto, los datos personales de los 465 clientes a un servidor de afuera.
  **Es ZALA** (confirmado el 10-nov leyendo su código, sin tocarlo): el servidor de Francia es el de ZALA (OVH,
  desde el 21-oct) y se conectó con la cuenta de análisis por recomendación nuestra. En `servidor-zala.py` un hilo
  (`rueda()`) rehace cada 60 segundos la cuenta de cobros (`cobros.pendientes()`): baja contratos, clientes,
  5.000 pagos, deudas y convenios, día y noche, sin comprimir. El arreglo va en el proyecto de ZALA, no acá.
  **Plan aprobado el 10-nov (D-073):** (1) ya: cada 30 min y solo de 6 a. m. a 9 p. m.; (2) esta semana: la cuenta de
  cobros de ZALA lee `zala.cliente`. Se le pasó la nota a la sesión de ZALA. **Falta acá:** medir en Supabase → Logs
  (mismas consultas del 10-nov) que los pedidos de la cuenta de análisis bajaron, un día después de cada paso.
  **14-nov (medido en Facturación, solo leyendo):** el ciclo 14-oct → 14-nov cerró en **319,7 GB**. Desde el 11-nov
  bajó a unos 2 a 2,5 GB por día (antes, unos 10). El ciclo nuevo (14-nov → 14-dic) iba en 0,56 GB a las 15 horas:
  a ese ritmo cierra muy por debajo de 250 y no se bloquea el 10-dic. ✅ **La factura CASWTC-00007 del 13-nov
  (US$25, el plan Pro) la pagó el dueño el 14-nov** (estaba sin pagar y Supabase avisaba que podía cortar; la tarjeta
  terminada en 0698 ya está puesta; las de septiembre y octubre sí se pagaron). Lo de Logs quedó medido el 18-nov
  (abajo).
  **18-nov (medido en Facturación → Uso y en Logs, solo leyendo, desde el Chrome del dueño):** ✅ **ya no hay riesgo
  de bloqueo el 10-dic.** El ciclo 14-nov → 14-dic lleva **36,3 GB de 250** (15 %). Un día normal gasta 0,7 a 2 GB
  (sáb 14-nov 2,0 · dom 15-nov 0,7 · lun 16-nov 1,3 · 18-nov 0,6 hasta la 1 p. m.); antes eran unos 10. El 17-nov
  salieron 29,2 GB, 26,8 de ellos en archivos: fue el respaldo completo al disco P: (14.897 archivos, 25,48 GB), una
  sola vez. A este ritmo el ciclo cierra en unos 90 a 130 GB. 🔑 Cada respaldo completo de archivos gasta unos 27 GB
  (11 % del plan): no hacerlo más de una o dos veces por ciclo, o bajar solo lo nuevo.
  **La baja sí es ZALA** (registros `edge_logs`, cuenta `784a07f8…`). Del 12 al 16-nov fueron unos 2.000 pedidos y
  1 millón de filas al día (el 10-nov eran 15.000 y 10,5 millones), con `pagos` completa unas 90 veces al día, de
  5 a. m. a 7 p. m. **Desde las 7 p. m. del 17-nov ya no baja `pagos`** (el 18-nov, 1 pedido de 284 filas), y el
  18-nov iba en 209.000 filas a la 1 p. m. De medianoche a 5 a. m. solo quedan 6 pedidos por hora, de 1 fila cada
  uno. Por REST nadie lee `zala.cliente`; si ZALA la lee, entra directo a la base, y eso no se alcanza a ver en estos
  registros.
  **Falta (en el proyecto de ZALA, no acá):** ZALA sigue bajando completas `clientes` (474), `contratos` (464),
  `motos` (410) y `cuentas_bancarias` **con todas las columnas** (`select=*`), más o menos cada 4 minutos, de 5 a. m.
  a 9 p. m. (`clientes`: 334 veces hasta la 1 p. m. del 18-nov). Ya casi no pesa en la cuota, pero **los datos
  personales de todos los clientes siguen saliendo muchas veces al día hacia el servidor de Francia.** Lo que falta
  es que pida solo las columnas que usa, o que lea `zala.cliente`. Lo de la app (P4) sigue igual.
  **24-nov (medido otra vez en Uso, Facturación y Logs, solo leyendo, desde el Chrome del dueño), porque el dueño vio
  el aviso «la organización superó su cuota en el ciclo anterior… restringidos a partir del 10-dic si sigue por
  encima»:** ✅ **el aviso no es nuevo ni contradice lo del 18-nov.** Habla del ciclo ANTERIOR (14-oct → 14-nov,
  319,7 GB de egress) y es el mismo período de gracia que arrancó el 10-nov. El ciclo actual (14-nov → 14-dic) va en
  **44,4 GB de 250 (18 %), 0 GB de más**. Todo lo demás, muy por debajo: archivos guardados 28,1 de 100 GB (28 %),
  egress cacheado 0,1 GB, usuarios del mes 10, funciones 588 de 2 millones, tiempo real 12.356 mensajes de 5 millones
  y 10 conexiones de 500. Del 18 al 24-nov subió 8,1 GB, **unos 1,3 GB por día, sin picos** (19-nov 1,5 · 20-nov 2,1 ·
  21-nov 1,0 · dom 22-nov 0,07 · lun 23-nov 1,4 · 24-nov 0,9 hasta las 7 p. m.; el tiempo real de la app, 5 a 12 MB
  por día). El único pico del ciclo sigue siendo el respaldo del 17-nov. Al 10-dic se llega con unos 65 a 70 GB y el
  ciclo cierra en unos 70 a 80: **el 10-dic no se restringe nada.** Facturas al día (la última, CASWTC-00007,
  pagada), límite de gasto activo, costo proyectado del ciclo US$25. El «problema técnico» de la página de estado de
  Supabase es otra cosa: demoras de su API del 13 al 16-nov, ya mitigadas.
  🔴 **Lo nuevo (documentación oficial de Supabase, «What is a grace period»):** pasado el 10-dic el aviso se queda
  varios ciclos, y **si la organización se vuelve a pasar de cualquier cuota, no le dan otra gracia: la restringen de
  una** (la app responde 402 y nadie registra pagos) hasta que empiece el ciclo siguiente. Se levanta al instante si
  el dueño desactiva el límite de gasto (Facturación → Cost Control). Por eso, desde ahora: **un solo respaldo
  completo de archivos por ciclo** (cada uno gasta unos 27 GB) y mirar Uso antes de hacer otro.
  **ZALA (registros 18 al 24-nov, cuenta `784a07f8…`):** ✅ ya no baja `pagos` (0 pedidos desde el 19-nov). Sigue
  bajando **la lista completa de clientes (unas 480 filas) entre 340 y 1.170 veces al día** (lun 23-nov: 1.170
  veces y 568.000 filas; dom 22-nov: 110 veces). Es cerca de la mitad de lo que saca la base (unos 0,4 GB por día):
  no pone en riesgo la cuota, pero los datos personales siguen saliendo hacia Francia. El arreglo sigue siendo en
  ZALA.
  ✅ **24-nov (noche): EL DUEÑO QUITÓ EL LÍMITE DE GASTO** (lo recomendé; lo hizo él en Facturación → Cost Control).
  Comprobado en Facturación: «Spend cap is disabled». Desaparecieron el aviso de cuota y el del período de gracia; no
  salió ninguna factura nueva (siguen 7, la última del 13-nov) y la próxima se proyecta en US$25. **Desde ahora, si un
  mes se pasa de 250 GB, Supabase cobra US$0,09 por GB de más en vez de apagar la app** (un mes como octubre: unos
  US$6). **Ya no hay riesgo de bloqueo.** Siguen abiertos: un solo respaldo completo de archivos por ciclo (ahora para
  no pagar de más), lo de ZALA (datos personales) y lo de la app (P4).
- [x] ✅ **(11-dic) CERRADO, medido en la base:** el candado (mig 239) está puesto desde el 9-dic a las 5:48 p. m.; de
  78 pagos a deudas confirmados desde el 14-nov ($3.362.500), ninguno cayó en un contrato sin deuda donde bajar. El
  último de la barrida, **RMY17H (JERMIN ZAMBRANO, e40b4562, $5.000)**, no fue el botón: abonó $5.000 el 4-ago a la
  deuda de la migración y la corrección a mano del 31-ago (515.000 → 485.000) borró el abono; el acuerdo del 3-sep se
  armó sobre $485.000. Con el sí del dueño se le devolvieron como saldo a favor (regla de D-107): pago 785cd084 de
  «$5.000 a la deuda» a «$5.000 a favor», saldo $5.000 → $10.000 (app y ZALA), debe hoy $340.000 sin cambio, deudas
  sin tocar, línea en el rastro y nota en Gestiones.
  🔴 **«APLICAR SALDO A FAVOR» SE TRAGA LA PLATA SI LA ÚNICA DEUDA ESTÁ DENTRO DE UN ACUERDO** (medido el
  10-nov, al preparar la liquidación de JAIDER FERRER, YAC80H). `aplicarSaldoFavor()` (`usePagos.ts`) busca deudas
  con `estado <> 'pagada'`, así que cuenta las `en_convenio`; manda el saldo «a la deuda» con reparto explícito,
  pero la base solo baja las `pendiente`. El saldo sale del cliente y no entra a ninguna parte. A JAIDER le pasó
  con $500 el 28-oct. Barrida: de 43 movimientos de saldo a deuda (41 contratos), 6 contratos tienen más plata
  mandada a deudas que lo que sus deudas bajaron, todos con una deuda dentro de un acuerdo: cf28defc $98.000 ·
  217f06f6 $40.500 · 5b2f4f0d $30.000 · 961b0e5c $28.000 · e40b4562 $5.000 (4 de ellos tienen deudas editadas a
  mano, que también descuadran: revisar uno por uno). Falta: arreglar el filtro (solo `pendiente`) con su prueba,
  y decidir con el dueño qué se les devuelve.
  **9-dic:** cf28defc (DPU30I) NO tiene pago doble: los $98.000 bajaron la deuda y 10 minutos después alguien la editó
  a mano (era de $492.000) y la dejó en $394.000 ya descontándolos; eso es lo que entró al acuerdo. 961b0e5c
  (XZI17H): el dueño eligió devolver los $28.000 (bloque de los acuerdos sin lista). Quedan 217f06f6, 5b2f4f0d,
  e40b4562 y RMM66H.
  **14-nov:** sin casos nuevos desde el 10-nov, pero el filtro sigue igual (`usePagos.ts:565`, `.neq("estado",
  "pagada")`). Hoy 11 contratos activos o suspendidos tienen saldo a favor y solo deudas dentro de un acuerdo: si se
  usa el botón un día en que deben, se pierden hasta unos $779.000 (DPU50I $246.000 · YAL63H $202.000 · RMY52H
  $100.000 · RMW28H $85.000 · RLT87H $42.000 · IGC43I $30.000 · ZIB64G $28.000 · IEW55I $20.000 · RMY93H $10.000 ·
  IEW63I $9.000 · RLZ95H $7.000). Posible caso más: RMM66H, $15.000 el 2-sep sin ninguna deuda anterior (confirmar).
  ✅ **14-nov: el botón ARREGLADO y PUBLICADO (d6c57bb, con permiso del dueño):** cuenta solo las deudas `pendiente`,
  igual que `loQueDebe()`; prueba nueva `aplicarSaldoFavor.test.ts` (7 casos, 3 fallaban antes). **Falta:** (1) decidir
  con el dueño qué se les devuelve a los 5 de la barrida del 10-nov (y confirmar RMM66H); (2) el candado en la BASE:
  que el motor devuelva a saldo a favor lo que un reparto explícito mande a deudas y no pueda bajar.
  ✅ **9-dic, noche:** (2) el candado en la base es la mig 239 (D-105), corrida. (1) Se devolvieron como saldo a favor
  GABRIEL (IEW91I) $40.500 y LUIS EDUARDO (DQF58I) $1.000, más XZI17H $28.000 (bloque sin lista). JESUS (RMU62H)
  $30.000 y OMAR $28.000 **no**: pagaron multas de recogidas reales (regla: borrar una deuda ya pagada no cambia lo
  que debe; solo se devuelve si se le vuelve a cobrar lo mismo). DURIS (RMZ48H) sí debía el alquiler: solo una nota.
- [x] ✅ **(11-dic) MEDIDO: de 16 queda 1**, XZN22H $809.000 (ya está en «ESPERANDO A FREDY»: no cuadra). Las demás
  deudas `en_convenio` con plata están en acuerdos activos (38, $14.876.200) o incumplidos (11, $4.010.000; 8 con el
  contrato suspendido): no son este defecto. *(Registro:)*
  🔍 **16 DEUDAS «DENTRO DEL ACUERDO» CON EL ACUERDO YA PAGADO** (medido el 10-nov): siguen `en_convenio` con
  $3.611.000 pendientes aunque su acuerdo está `cumplido`. No le cobran a nadie (Cartera, Cobro Diario y la
  liquidación solo cuentan las `pendiente`), pero la ficha las muestra como pendientes y son las que dejan la puerta
  de arriba abierta. Además, el motor llegó a abonarle directo a una de ellas (JAIDER, $8.000 el 13-sep), que el
  acuerdo ya cubría: revisar si les pasó a más.
  **14-nov:** siguen 16, ahora $3.620.000. De 36 acuerdos cumplidos que tienen deudas, 21 las dejaron pagadas y 15
  no; no depende de la partitura (7 la tienen y 8 no). Falta encontrar qué las cierra en un caso y no en el otro.
  **9-dic: causa encontrada y arreglada para los pagos nuevos (D-101, mig 237; ver el bloque del 9-dic arriba).** Las
  que se cerraron se cerraron por la liquidación. Las demás nunca se descontaron porque el descuento miraba el pago
  antes de que el motor lo repartiera. Los abonos directos a una deuda de adentro (JAIDER el 13-sep, XYZ53H el 19-sep,
  WILLINGTON el 21-sep) cayeron entre la mig 130 y la 183, cuando un acuerdo vencido devolvía sus deudas a
  `pendiente`. El motor de hoy solo baja las `pendiente`. Lo que ya está colgado se corrige aparte.

- [x] ✅ **(11-dic) CERRADO, medido en la base.** El candado está vivo (`trg_a0_tiempo_una_vez`, mig 203). Desde el
  23-oct hubo 110 decisiones y solo 3 se pisan con otra anterior: RML54H y IGC62I son «cobrar» (no crean deuda) y
  RAMON (RLI25H, 2-dic) son las dos actas de incapacidad que hizo el dueño a propósito (D-102). JORGE sigue en 2
  semanas rodadas y JESUS en 3. Quedan 2 huecos chicos, sin daño medido: el candado solo frena las MISMAS fechas
  (un segundo «rodar» con la misma entrada y otra salida sumaría encima), y la ventana suma sobre el contrato que
  tiene cargado la pantalla, no sobre el de la base (D-102). *(Registro:)*
  🧑 🔴 **TIEMPO GUARDADO RODADO DOS VECES (medido el 9-oct, al armar el libro de semanas).**
  ✅ **9-dic, medido: el CANDADO ya existe y está vivo** (mig 203, 23-oct, `trg_a0_tiempo_una_vez`). Después de él
  hubo 2 «repetidos» (RML54H 13-nov y IGC62I 27-nov): misma entrada con OTRA fecha de salida, por eso pasaron; los dos
  son «cobrar» en contratos con motor, no crearon deuda (medido) y no hay ningún «rodar» así. **Lo único que queda es
  corregir a JORGE y JESUS** (decisión del dueño, abajo): hoy tienen 4 y 6 semanas exoneradas. En
  `acuerdos_tiempo_rodado` hay 8 decisiones registradas 2 o 3 veces con segundos/minutos de diferencia
  (doble toque o dos personas a la vez; el mismo mal de los pagos repetidos). Las 6 de «cobrar ahora» no
  hacen daño (solo anotan; no crearon deudas: medido). **Las 2 de «rodar al final» SÍ:**
  · **JORGE BELLO (RLT88H)**, 2-oct 22:33 y 22:34 (SERGIO): guardada 18-sep → 2-oct = 2 semanas; quedaron
    **4 rodadas** (y su acuerdo #1 se corrió dos veces: fecha límite 13-nov → 27-nov → 11-dic).
  · **JESUS RAFAEL QUIÑONEZ (RMU62H)**, 18-sep 16:01 y 16:04 (Brandon): guardada 23-ago → 18-sep = 3
    semanas; quedaron **6 rodadas** (ya estaba en la tanda 4 como «rodado dos veces»).
  Efecto: hoy se les exige 2 y 3 semanas MENOS de lo que deben (Cartera y ZALA les muestran menos deuda y
  menos días de mora; el contrato terminaría más tarde). ✅ **9-dic: corregidos** (JORGE 4 → 2, JESUS 6 → 3, con rastro
  y nota). Falta solo el candado anti-doble. Antes: decisión del dueño para corregirlos (con
  antes/después y rastro) + el candado anti-doble en la ventana de resolver tiempo guardado y en la base.
  **Medido el 10-oct (antes → corregido):** JORGE debe $155.000, 4 días en mora → **$745.000** ($390.000 de 2
  semanas + $355.000 del acuerdo), 18 días; fin 6-sep-2027 → 23-ago-2027; acuerdo #1 vence 11-dic → 27-nov
  (periodos_exonerados 4 → 2). JESUS al día, $0 → **$606.000** (3 semanas), 18 días; fin 18-jul-2027 →
  27-jun-2027. Ninguna semana de nómina cerrada en la app. 🔑 **No fue doble clic:** 82 s y 150 s entre los dos
  registros, y el botón (`ModalResolverTiempoFueraServicio`) YA tenía el bloqueo `guardando`: alguien lo hizo
  dos veces. El candado tiene que ir en la BASE (una misma moto guardada se resuelve una sola vez); para crearlo
  como índice único hay que borrar antes los 6 duplicados de «cobrar ahora» (inofensivos, medido el 9-oct).
  Corregir = invertir lo que hizo la 2ª vez (exoneradas, fecha de fin, acuerdo de JORGE) + borrar el acuerdo
  repetido, con rastro. Espera la decisión (arriba).
- [ ] 🧑 **(Oficina) ALVARO VARGAS PINTO (RMM70H · COSTA): ¿la deuda del Excel viejo era $240.000 o $285.000?**
  (revisado el 21-oct; el dueño: «déjalo para confirmarlo con el Excel»). Sus 16 pagos cuadran ($2.555.000 =
  $2.330.000 a semanas + $225.000 a deudas; saldo a favor $0; ahorro $302.000). Lo único sin confirmar: tiene
  DOS deudas de migración — $45.000 «MIGRACIÓN EXCEL VIEJO» (30-jul, pagada) y «EXCEL VIEJO» (31-jul, nació en
  $60.000 y el dueño la subió a $240.000 a los 5 min; le quedan $60.000). Si en el Excel eran $240.000 que ya
  incluían los $45.000, se le cobraron $45.000 dos veces → bajar la segunda a $195.000 (con rastro).
- [ ] 🧑 **(Oficina) LISTA DEL 9-DIC:** 6 preguntas + las 75 liquidaciones cerradas sin firma ni papel (54 deben
  $23.164.900 · 18 a devolver $6.733.000 · 3 en cero). PDF en Escritorio › `Club Moteros - Documentos` › `4 Cartera` ›
  `2026-12-09 Lista para la oficina`. Medido ese día. Dos casos nuevos:
  · 🔴 **LIQ-0034 (RMZ68H, JOSE LUIS LOPEZ PONCE): liquidación OLVIDADA.** Abierta el 2-sep por incumplimiento y nadie
    la tocó; la moto se le devolvió el 9-oct, el contrato está Activo y sigue pagando (último pago 6-dic). Si la moto la
    tiene él → **anularla** («Se inició por error — anular esta liquidación»: no le quita la moto —queda «Asignada» si
    el contrato está activo— y deja rastro). Decide el dueño.
    ✅ **9-dic: ANULADA desde la app** con su motivo (el dueño eligió «anúlala tú»). La moto sigue Asignada con él y la
    orden de taller quedó Finalizada.
  · **LIQ-0170 (IGC59I, JADER PEÑA): pagó $240.000 en efectivo el 9-nov**, dos días después de que se recogiera por
    mora (7-nov). ¿Se le devolvió la moto? Si sí, falta registrar la devolución y el corte es otro.
- [ ] **(Oficina) ANDRÉS BALLESTAS: que firme la LIQ-0032** (cerrada SIN firma el 6-oct, en $0). Cuando
  venga: Liquidaciones → LIQ-0032 → «Firmar en pantalla». Su moto nueva lleva de base los $150.000 que
  dio el 6-oct (están en su perfil como ingreso inicial). Su transferencia de $35.000 del 6-oct quedó
  SIN registrar a propósito (decisión del dueño): cuando aparezca en el Nequi, darle destino.
- [x] 🧑 **JUAN CARLOS LEAL (YAL68H · RASTREADOR · Carlos Alvarez) — su acuerdo también vence el lunes 12-oct.**
  ✅ **9-dic, medido: ya no aplica.** Su acuerdo #1 está `rodado`: el 5-nov se le hizo «Rodar todo» y pasó a las
  semanas del final. Lo que quedaba de mirar está arriba, en la nómina (ítem del 13-nov: «Los otros dos acuerdos con
  «Rodar todo»»).
  Medido el 9-oct: acuerdo de $616.500 desde el 14-jul, cuota $58.000; le pidió 10 cuotas ($580.000) y pagó 2
  ($116.000, el 30-sep y el 6-oct). Debe $594.000 ($130.000 de semana + $464.000 del acuerdo), 17 días en mora
  (D-030: semana y cuota juntas, desde el lunes 21-sep). De agosto al 25-sep pagaba solo la semana. Se le explicó
  al dueño; no pidió nada. Al vencer queda INCUMPLIDO y se le sigue cobrando (mig 157).

- [ ] 🧑 🔴 **ROTAR LA LLAVE DE ZALA — pasó por el chat.** Estaba anotada en P2 como una tarea más
  de la puesta en marcha de ZALA. **Una llave de producción que circuló por un chat no es un
  pendiente de operación: es una puerta abierta**, y lleva días así. Sube a P0 hasta que se cambie.
  *(Subida el 23-sep · riesgo T8 en `docs/RIESGOS.md`.)*

- [ ] 🧑 **CESAR ESCUDERO (ZHO34G) y RAMON BARON (RLI25H) — falta rodarles el tiempo.** Los dos salieron de la
  pausa del 21-sep (D-007, «dejalos quietos»): RAMON el 2-dic y CESAR el 11-dic. ✅ La cédula de RAMON ya está
  cargada (medido el 12-dic). Lo de CESAR que queda: la tecnomecánica (ver el tablero).
  ✅ **CESAR: RESUELTO el 11-dic** (D-108). La migración del 29-ago le contó 118 semanas pagadas de 104 sin descontar
  las 9 de incapacidad, y le cargó $330.000 de saldo de apertura en vez de $2.475.000 (dato del dueño). La app lo daba
  por terminado y mandaba sus pagos a saldo a favor ($1.070.000). Por SQL (lo corrió el dueño): 9 semanas rodadas al
  final (fin 27-jul-2026), 104 de 104, los $1.070.000 pasaron a la deuda y el resto ($1.075.000) quedó en una deuda
  nueva que paga a $195.000 por semana desde el lunes 14-dic (termina el 18-ene-2027 si paga cada lunes). Medido en la
  app: al día, debe hoy $0, próximo pago lun 14-dic $195.000. Prueba espejo de ZALA: 0 diferencias en 361 contratos.
  ⚠️ No usar «Rodar» con CESAR: `calcular_rodado_por_deuda` deja rodar con pagadas ≥ total (defecto abierto).
  ✅ **RAMON: RESUELTO el 2-dic**: historia corregida, 4 semanas sin recargo y el rodado ROD-0012 (21 semanas al
  final). Medido el 9-dic: ROD-0012 está en la base. Ese día salió el defecto de «Rodar todo» sin acuerdo, que arregló
  la mig 232 (su archivo se perdió y se rescató de la base el 9-dic). ✅ Su cédula ya está cargada (12-dic). El
  12-dic pasó a pagar los lunes (D-110).

- [ ] 🧑💻 **ADOLFO GAMEZ (RLT70H) — $297.000 sin atribuir y ahorro congelado.**
  Contrato DIARIO. Desde el **25-ago** todos sus pagos se registran igual: $27.000 a tarifa y
  **$0 a ahorro**, pague lo que pague (el 15-sep pagó $150.000 y solo se le contaron $27.000).
  Y su ahorro no acumula desde el 19-ago. Decisión del dueño: **se arregla a mano cuando se
  migre a semanal**. ⚠️ Si se migra con el ahorro que muestra la pantalla, el error viaja al
  contrato nuevo.
  **22-oct, la cuenta completa (día por día, del 28-jul al 22-oct, el día de entrega no se cobra):** 87 días ·
  tarifa $2.193.000 · entregó $1.685.000 ($100.000 al registrarse + $1.585.000 en 26 pagos, el último el
  17-sep) → $1.184.000 a tarifa (cubre hasta el 11-sep) y ahorro $501.000 de $510.000 (faltan $9.000) ·
  **debe $1.009.000** (12-sep al 22-oct; $1.036.000 si se cobra el día de entrega). Los $297.000 del «saldo
  a favor» = $289.000 de tarifa + $8.000 de ahorro; el registro del 26-sep los «aplicó» sin ponerlos en
  ningún lado. Plan presentado: (1) SQL que los pone en su lugar y borra el del 26-sep (ahorro 493→501);
  (2) decidir cómo paga los $1.009.000 — OJO: cerrar el diario con esa deuda adentro da −$508.000 y lo manda
  a lista negra; opciones: los paga · acuerdo en el contrato nuevo (cerrar el diario sin cargarla) ·
  descontarla del ahorro (no recomendado); (3) cambio a semanal con «Sigue con la empresa» (semana
  $202.000, puede seguir con la RLT70H). **El dueño: «ya después miramos ese tema» (22-oct).**

- [x] 💻 **¿Le pasa a los demás diarios?** ✅ **9-dic, medido: no hay a quién.** Queda UN solo contrato diario
  vivo (ADOLFO, RLT70H) y de sus 27 pagos confirmados el único descuadrado es el de $297.000 del 26-sep, el de arriba.
  *(Era: comparar `valor` contra `aplicado_tarifa + aplicado_ahorro` en todos los contratos diarios.)*

- [ ] 🧑 **JOSE ENRIQUE CHIRINOS (IEW50I) — $224.000 de semanas marcadas sin plata**, sin poder
  atribuir. Su acuerdo ($483.500, 0 de 11 desde el 5-ago) es viejo y **sin lista**.

- [ ] 🧑 **8 acuerdos viejos sin lista de qué financian.** Bloquean cualquier corrección
  automática. En algunos la lista se deduce sola (JOHAN: $965.800 de deuda + $195.000 de semana
  = $1.160.800 exacto); esos se pueden escribir sin sacar el papel. **5-nov:** escritas 8, la de JUAN CARLOS
  LEAL y las 7 de arriba, JOHAN entre ellas («listas escritas a 7 acuerdos viejos»); quedan 19 activos sin lista.

- [x] 🧑 🔴 **JORDAN (DQL76I / LIQ-0073) — reabierta el 24-sep, falta cerrarla EN LA APP con él
  presente.** ✅ **9-dic, medido: HECHA.** LIQ-0073 está `cerrada`, con firma, huella y papel, y +$157.000 a su
  favor (lo que daba la cuenta). *(Lo de abajo es el registro de cómo se dejó lista.)* La base de datos ya quedó lista y verificada: liquidación `en_taller` · contrato
  `Suspendido` con su ahorro de $40.000 · cliente `Activo` fuera de lista negra · moto
  `Mantenimiento` · **fecha de corte 2026-09-21** (el lunes que la trajo) · deuda del alquiler
  $54.000 pendiente. **Al darle Calcular debe salir +$157.000 a su favor** (verificado llamando a
  `cuentaLiquidacion` con los datos reales — si sale otro número, PARAR).
  **Los pasos, en orden:** finalizar su orden de taller (está en *"Listo para salida"*) → Calcular →
  generar documento → **que JORDAN firme (firma + huella)** → cerrar marcando ☑ *"Sigue con la
  empresa"* con los **$157.000** como base de la moto nueva → le faltarían **$353.000** de los
  $510.000, que se cubren con lo que dé ese día + convenio.
  ⚠️ **Su convenio de base se dejó a propósito en `cumplido`**: es lo que impide que el recálculo le
  vuelva a cobrar los $308.000 sin tener que arreglar el código todavía. **Ese truco NO sirve para
  los otros 5 casos** — ahí hay que arreglar `cuentaLiquidacion.ts`.
  ⚠️ El convenio NUEVO que le abra el wizard nace con el mismo defecto: si algún día vuelve a
  liquidar sin terminar, se lo cobrarán otra vez.

- [x] 💻 **A una liquidación CERRADA solo se le puede subir la FOTO del papel — no se puede firmar
  en pantalla.** ✅ **9-dic, medido: HECHO desde el 24-sep** (f9de0f9, publicado): botón «✍️ Firmar en pantalla» en
  el panel de la cerrada, guarda firma + huella + PDF sin mover estado ni cifras y deja rastro en `contratos_auditoria`.
  🔴 **Lo que sigue abierto es de GENTE, no de código:** hoy **75 de 134 cerradas no tienen ni firma ni papel**
  (~$29,9 millones sumando los saldos). Va a P2 como tarea de la oficina. ⚠️ **Corrección de lo que anoté primero:** dije que *"se puede cerrar sin que el
  cliente firme nada"* como si fuera un hueco. **No lo es: es una salida deliberada** — en el paso de
  la firma hay un botón aparte que dice *"¿El cliente no va a venir y la moto se necesita? Puedes
  cerrarla ya y subir la firma después"*. Y la puerta para firmar después **también existe**: el
  panel de una cerrada sin documento avisa en ámbar *"Liquidación cerrada — SIN FIRMA del cliente"* y
  ofrece **📷 Cámara** y **🖼 Galería / PDF** (`adjuntarFirmaACerrada`).
  **El hueco real es estrecho:** esa puerta solo acepta la **foto del papel**. Si el cliente llega
  hoy en persona, hay que imprimirle el documento, que lo firme a mano y tomarle foto — cuando el
  sistema ya sabe capturar **firma + huella en pantalla** (`firmarDigital`, que se usa antes de
  cerrar). Falta ese botón en el panel de la cerrada.
  ⚠️ `firmarDigital` **no se puede reutilizar tal cual**: pone `estado = 'firmada'`, y eso haría
  retroceder una cerrada. Necesita una variante que guarde firma, huella y fecha **sin tocar el
  estado ni una cifra**.
  **Medido el 24-sep — de las 44 liquidaciones cerradas:** 14 con firma + huella + documento
  completos · 6 con solo el papel subido · **24 sin nada, $11.276.500 en juego**. Las más grandes:
  KELVIN SALAZAR −$2.607.000 · ELIO QUIROGA −$2.164.500 · JAIDER HERNANDEZ −$1.656.000. Y dos **a
  favor del cliente** sin papel firmado: BLEIMER CASTELLANO +$959.000 · ERLEY BASTOS +$851.000.

- [x] ✅ **(11-dic) LAS DOS PARTES HECHAS.** (b) la fecha: D-104 (9-dic), gana la primera entrada después de la última
  devolución. (a) medido el 11-dic: desde el 1-nov las 5 «entregas voluntarias» se guardaron sin contrato ni cliente
  (las otras 175 recepciones, de las otras 5 puertas, sí). La causa: el formulario de recepción de la ficha de la moto
  (`MotosView`) no los pasaba. Arreglado y publicado con el sí del dueño: se guarda pegada al contrato que tiene la
  moto (el Activo; si no hay, el Suspendido más reciente; sin ninguno, como antes) — `contratoParaRecepcion()` en
  `recepcionDelContrato.ts`, 4 pruebas. Las 5 viejas no se tocaron: la lectura ya les asigna el dueño.
  🔲 Medir que la próxima entrega voluntaria real quede con su contrato. *(Registro:)*
  💻 **La recepción real de una entrega queda huérfana y una administrativa le gana la fecha.**
  Mismo caso: la entrega de JORDAN (22-sep, `entrega_voluntaria`, con sus 6 fotos) se guardó **sin
  `contrato_id` ni `cliente_id`**, y al iniciar la liquidación se creó otra (`motivo: liquidacion`)
  con la fecha de HOY. `recepcionDelContrato()` toma **la más reciente** → el corte se corrió del 21
  al 24 y eso le quitaba **$93.000** al cliente. **Dos arreglos:** (a) que la recepción de una
  entrega quede siempre pegada a su contrato y cliente; (b) que iniciar una liquidación **no** cree
  una recepción nueva si ya hay una de entrega sin liquidar — o que no cuente para la fecha de corte.

- [x] 💻 **D-026: SEMANAS DE MÁS — LOS 4 PASOS HECHOS el 26-sep.** 🔲 Solo queda **mirarle la ficha a YESID el lunes 2-nov** (la primera semana de más de verdad) y correr la prueba espejo ese día. *(Registro:)* **D-026: SEMANAS DE MÁS PARA EL QUE TERMINA DEBIENDO — antes del ~26-oct (YESID).**
  Regla del dueño (25-sep): al llenar su última semana, si todavía debe, **sigue pagando su semana
  normal y todo va a lo que debe**, hasta quedar en $0; recién ahí se liquida por cumplimiento.
  Hoy el sistema hace otra cosa: deja de pedir la semana y solo cobra la cuota del acuerdo.
  A quién le toca: YESID ($256.000 → 2 semanas) · LUIS FERNANDO SOLANO ($1.455.200 → 8) · RAMON
  ($1.509.000, en pausa). **Piezas:** (1) no ofrecer "Cumplimiento" mientras deba un peso;
  (2) después de la última semana, exigir la semana normal (o lo que falte, si es menos) y que el
  motor la mande entera a deudas + acuerdo, no solo la cuota; (3) su espejo en la vitrina de ZALA
  + prueba espejo (REGLA DE LA VITRINA). **Respondido por el dueño el 25-sep:** esas semanas se
  cobran **igual que una semana normal** (gabela, mora, mensajes, llamada y recolección), y el
  pago va en el **orden de siempre: primero deudas, después acuerdo**.
  **PLAN APROBADO por el dueño el 26-sep ("listo dale"):**
  lo que se midió: (a) las deudas sueltas YA se pagan completas después de la última semana;
  (b) el acuerdo NO: el freno de la mig 119 le deja recibir solo la cuota exigida (YESID: $60.000
  de $235.000, el resto a saldo a favor); (c) **después de la última semana la mora queda en 0**
  (`desgloseExigible` topa en `total_cajas`, `proximaFecha = null`) → LUIS podría no pagar sus
  $1.455.200 sin entrar nunca en gabela/mora/recolección; (d) nada impide liquidar por
  cumplimiento a quien debe.
  1. ✅ **HECHO 26-sep** (commit f5450c8 + mig 173, registrada) — **Candado:** "Cumplimiento" no se ofrece mientras deba (ModalIniciar-
     Liquidacion + selector de LiquidacionesView), con el aviso *"Todavía debe $X: sigue pagando
     su semana normal hasta quedar en $0"*; y en la base, `cerrar_liquidacion` no deja cerrar un
     cumplimiento con saldo negativo.
  2. ✅ **HECHO 26-sep** (mig 174 registrada + `repartoPago.ts`) — probado en la base con YESID simulado a 65/65: $235.000 → acuerdo $235.000, saldo $0 (antes $60.000 / $175.000); 0 pesos movidos. **Motor:** con TODAS las cajas llenas, el acuerdo recibe todo lo que falte (sin freno). Antes
     de eso el freno sigue igual. Parche por anclas sobre `aplicar_pago_confirmado` VIVA (pedir
     `pg_get_functiondef` al dueño) + espejo `repartoPago.ts` + pruebas.
  3. ✅ **HECHO 26-sep** — `semanaDeCierre()` en `cicloPago.ts` + `loQueDebe` (cuota = la semana de más, `cierre` con el total) + estado y días de mora (param `deudasPendientes`, pasado en las 7 pantallas: Cobros, CobroDiario, Dashboard, Inmovilizaciones, Motos, Reportes, Socio) + etiquetas "Semana de más k de N" en el detalle, la lista y el estado de cuenta (el dueño eligió la opción A: el número grande es la semana). 17 pruebas. **Medido: hoy nadie está en semanas de más** (CESAR y RAMON quedan fuera a propósito: más semanas previas que su total). ⚠️ **No se pudo ver en pantalla con un caso real**: el primero será YESID ~2-nov — **mirarle la ficha ese lunes**. **Semanas de cierre en `cicloPago`** (`desgloseExigible`/`loQueDebe`/`diasEnMoraV2`): semana k
     de cierre vence en `fechaCaja(total_cajas + k)`; lo que toca hoy = `min(deuda actual,
     k × valor semana − pagado a deudas/acuerdo desde el inicio del cierre)`. Se corrige solo si
     paga de más o antes. Mora desde la semana de cierre más vieja sin cubrir.
     ⚠️ Caso borde: quien terminó limpio y meses después le cae una deuda → sus semanas de cierre
     cuentan desde esa deuda, no desde que terminó (si no, amanece con meses de mora).
  4. ✅ **HECHO 26-sep** (mig 175 registrada) — `zala.semana_de_cierre()` gemela de `semanaDeCierre()`, `zala.cuenta_contrato` la usa (vitrina **y Mi Día**, que no hubo que tocar), `zala.cliente` sin contar las deudas dos veces + 4 columnas, diccionario (5 palabras). **Espejo: 325 contratos, 0 diferencias.** Simulado YESID a 65/65 en 4 fechas: pantalla y base idénticas (30-oct $0 · 2-nov $235.000 vence hoy · 6-nov mora 3 días · 10-nov $256.000 mora 7 días). **ZALA:** `zala.dias_en_mora_v2` (mig 129) + cuota en `zala.cliente` + estado nuevo en
     `zala.diccionario` y `docs/DICCIONARIO-ESTADOS.md` + caso en la prueba espejo.
  Fechas: paso 1 ya; pasos 2-4 antes del **~19-oct** (una semana antes de la semana 65 de YESID),
  nunca lunes/miércoles antes de las 6 pm.

- [x] 💻 **25-sep: ARREGLADO EN CÓDIGO** — con motivo `cumplimiento` el ahorro se muestra y se cierra
  con *"Con este ahorro terminó de pagar la moto"* (no suma al saldo); retiro e incumplimiento
  siguen devolviéndolo. La proyección lo aplica solo si ya llenó sus cajas. Cambiar el motivo
  desde/hacia cumplimiento después de calcular devuelve la liquidación al cálculo. 7 pruebas nuevas
  con las cifras reales de YESID. Medido el 25-sep: **$8.753.000** en 5 contratos (YESID $4.366.000
  contando el sobrante de su base). **Lo que salió al medirlo, sin decidir:**
  - 🔴 **Terminar debiendo algo = saldo negativo.** Simulado con YESID a 65/65: saldo a favor
    $109.000 − acuerdo pendiente $256.000 = **−$147.000**. Antes su ahorro lo tapaba; ahora el
    cierre lo mandaría a **lista negra** y no deja imprimir Paz y Salvo. Decidir con el dueño:
    ¿se le cobra lo pendiente ANTES de liquidar por cumplimiento? (Al ritmo de ~$60.000/semana
    al acuerdo, YESID lo termina en ~4 semanas, antes que las 5 que le faltan.)
  - **La fecha de corte de un cumplimiento mueve plata:** si se liquida el lunes que paga la caja
    65, el ajuste le devuelve **$199.000** de la semana que no usó; el 1-nov, $0; el 2-nov le cobra
    un día. ¿Qué fecha manda en un cumplimiento, si la moto no se recibe?
  - **YESID paga $234.000 y su contrato dice $235.000**: el peso que falta sale del ahorro
    ($65.000 en vez de $66.000 por semana). Y su ahorro ganado ($3.801.000) está $159.000 por
    debajo de 60 × $66.000 — la diferencia viene del Excel de la migración.
- [x] ~~💻 🔴 **LA LIQUIDACIÓN NO MIRA EL MOTIVO — $8.043.000 en riesgo, YESID a 5 semanas.**~~ *(lo de abajo es el registro del 24-sep)*
  Regla del dueño **D-023** (24-sep): el ahorro es de la empresa **solo si el contrato termina
  bien**; si liquida sin finalizar, se le devuelve. Pero `cuentaLiquidacion()` **no mira `motivo`
  ni una vez** (verificado por grep: cero coincidencias) → le devuelve todo el ahorro igual al que
  pagó sus 104 semanas y al que entregó la moto a los 7 días.
  **Ya pasó una vez:** ANGELICA PACHECO (LIQ-0007, la única por `cumplimiento` en toda la
  historia) → se le devolvieron **$340.000**. ⚠️ Su saldo quedó en −$289.000 aun devolviéndoselos:
  revisar ese caso aparte, un "cumplimiento" con saldo negativo es raro.
  **Lo que viene:** YESID BARRAZA 60/65 → **$3.801.000** · LUIS FERNANDO SOLANO 98/104 →
  **$2.203.000** · JOSE GOMEZ 12/15 → $172.000. (RAMON y CESAR ya completaron, pero están en pausa
  por decisión del dueño.) **2 contratos ya llenaron sus semanas.**

- [x] 💻 **26-sep: ARREGLADO** — código (a20bdf7): al que se va antes no se le cobra NADA de su
  convenio de base (corregido en 02cbf62: la semana ya la cobra el ajuste de salida);
  por cumplimiento se cobra entera (D-026). Lo usan iniciar liquidación, proyección y la preliquidación
  del estado de cuenta. **Datos (mig 176):** EDER, WILMAR, JORGE LUIS (nuevo, LIQ-0075) −$308.000 ·
  FRAIRON $410.000 → $0 (mig 178: el "pedazo de semana" de $102.000 que le dejé era cobro doble — ya lo cobran los días que usó) · JESUS MARIA −$390.000 → **−$82.000** (volvió a *calculada*: 🧑 **hay que
  reimprimirle el papel**) · RICARDO −$472.000 → **−$164.000** (deuda y lista negra ajustadas; sigue
  sin firmar). 🔲 **Falta MELISSA** (su cuenta no cuadra). *(Registro:)* ~~La liquidación cobra el convenio de base — $2.289.000 en 7 casos.~~ Misma regla
  D-023 vista del otro lado: los $308.000 de la base son ahorro del cliente, y a quien liquida sin
  finalizar se le devuelven — así que cobrarle lo que nunca puso es cobrar algo que habría que
  devolver. `cuentaLiquidacion.ts:160` cobra todo convenio `activo`/`incumplido` sin distinguir.
  | Liquidación | Cliente | Placa | Mal cobrado | Estado |
  |---|---|---|---|---|
  | LIQ-0073 | JORDAN MARTINEZ | DQL76I | $308.000 | 🔲 **reabierta el 24-sep — falta que el dueño la cierre en la app** (ver abajo) |
  | LIQ-0056 | MELISSA BELLO | RMZ65H | $339.000 | 🔴 cerrada · lista negra · ⚠️ **su cuenta no cuadra: puso $404.000 al registrarse (debería deber $106.000) y su Semana 1 aparece SIN pagar. Mirarla aparte antes de tocarle un peso.** |
  | LIQ-0011 | JESUS MARIA DE HORTA | XZP35H | $308.000 | ⚠️ documento ya generado |
  | LIQ-0063 | RICARDO CRUZ | IEW84I | $308.000 | salvable antes de cerrar |
  | LIQ-0049 | EDER LEON | DQW27I | $308.000 | salvable |
  | LIQ-0052 | WILMAR MORENO | XYZ54H | $308.000 | salvable |
  | LIQ-0070 | FRAIRON CASTILLA | IEW54I | $410.000 | salvable — ⚠️ **mixto: $308.000 son ahorro (no se cobran) + $102.000 son primera semana (SÍ se cobran)** |
  Y hay **53 convenios de base vivos**: sin arreglar el código, vuelve a pasar con cada uno.

- [x] 💻 **26-sep: ARREGLADO** — el wizard arma el acuerdo de base solo con el ahorro que falta (54b3791) y la mig 179 bajó JORDAN ($353.000 → $308.000, 11 cuotas, límite 7-dic) y JORGE DAVID ($310.000 → $308.000). 🧑 **Reimprimirles el acuerdo firmado.** *(Registro:)* **El acuerdo de base trae un "pedazo de semana" que el cliente paga dos veces.** Cuando pone
  menos que su primera semana, el wizard arma el acuerdo con TODO lo que falta (semana + ahorro), pero
  esa semana también se la cobra el libro de cajas en sus semanas normales. Activos: **JORDAN $45.000**
  (acuerdo $353.000 → debería ser $308.000) · **JORGE DAVID $2.000** ($310.000 → $308.000). ⚠️ Los
  acuerdos están firmados: **decisión del dueño** para bajarlos, y cambio en el wizard para que el
  acuerdo de base lleve solo el ahorro que falta.

- [x] 💻 **26-sep: ARREGLADO (mig 177)** — lo pagado del acuerdo de base ya suma a `ahorro_apertura`:
  35 clientes, **$3.671.000** (foto: solo cambió eso, en esos 35). Disparador `trg_sumar_pago_de_base`
  para lo que venga (todo lo abonado es base, hasta su parte de base — mig 178; JORGE DAVID +$2.000; sube al confirmar, baja al rechazar o borrar; probado con LUIS ALEJANDRO dentro de
  un rollback: $300.000 → $250.000). Solo actúa si el contrato tiene únicamente su acuerdo de base.
  *(Registro:)* ~~Pagar el convenio de base no suma al ahorro — $3.528.000 de 35 clientes.~~ Tercera cara
  de D-023. Medido: el `ahorro_acumulado` de los 35 coincide **exacto** con la suma de
  `aplicado_ahorro` de sus pagos (lo que dejan las semanas, $26.000 cada una) — la plata del
  convenio entró como `aplicado_convenio` y **no sumó un peso** a su alcancía. Debería crecer
  `ahorro_apertura`, que es *"el remanente de su base"* (`cuentaLiquidacion.ts:110`).
  Los dos que **terminaron** de pagar su base tampoco la tienen: ANYULIS PERTUZ $223.000 ·
  DAVIAN PLAZA $160.000. Los más grandes: LUIS ALEJANDRO GUTIERREZ $300.000 · GERMAN DIAZ $240.000.
  ⚠️ Al construirlo, **cuidado con los convenios mixtos** (base + primera semana, como FRAIRON):
  solo la parte de ahorro sube.

- [ ] 🧑 **Los 53 convenios viejos:** desglose uno por uno contra el acuerdo firmado.

- [ ] 🧑 **ESTARLIS CHIQUILLO** — $368.000 contra $563.000 sin conciliar.

---

## P1 — A medio hacer: cerrar antes de abrir otra cosa

- [ ] 🧑💻 **(17-dic) NÓMINA: lo que encontró la revisión y no se arregló con D-116** (sin aprobar; es lógica de
  plata: primero la prueba del comportamiento actual). (a) El aviso amarillo de una semana pagada dice «la diferencia
  va en la próxima», y no la suma en ninguna. (b) Las semanas viejas se recalculan con el estado de HOY: la cuota del
  convenio solo cuenta si hoy está Suspendido, la visita y el referido se pierden si el contrato se canceló, y se usa
  la moto de hoy (con las semanas cerradas, lo cerrado ya no se mueve). (c) La retención se traga los cobros de esa
  moto en esa semana aunque los haya hecho otro supervisor (sin medir). (d) `cajas_llenadas.fecha` se guarda con la
  fecha UTC (la nómina usa la del pago, no esa). (e) 🧑 Los $45.000 de la ZIB64G de CARLOS ALVAREZ de antes del
  26-oct: se le pagan o no. Detalle en la memoria `nomina-revision-16dic-zib64g-y-retenidas`.

- [ ] 🧑💻 **(9-dic) LIQ-0142: la nómina de ALVAREZ y el corte que toma la última recepción.** La liquidación ya está
  bien (cerrada en $1.076.000, ver P0). Quedan dos cosas, con el detalle en el ítem de P0: (1) 🧑 medir cuánto se le
  debe a CARLOS ALVAREZ por las semanas de la XZI13H que salieron como «moto guardada» y decidir si se le manda la
  respuesta corregida; (2) 💻 el defecto del código (la fecha de corte no se guarda ni se imprime, y no avisa cuando el
  cliente pagó después de esa fecha), sin aprobar. Es lógica de plata: primero la prueba del comportamiento actual.

- [ ] 🧑💻 **(1-dic) LA PESTAÑA «DEUDAS» CON SU HISTORIA — PUBLICADA el 2-dic (8d684f7); la mig 231 CORRIDA.**
  Pedido del dueño a partir de SAMIR LLAMAS (IGJ83I): que se vean todas las deudas y, al tocar una, su estado y su
  historia, porque «cuando pasan a algún otro lado ya no se puede ver el historial». Está en la copia
  `.claude/worktrees/hungry-feistel-f11069` (rama `claude/angry-hermann-77f881`), commit 8d684f7 (D-097). Lo que hace:
  - Cartera › Deudas y la Ficha del cliente usan la misma pieza (`DeudasConHistoria.tsx`): arriba «Deudas por
    cobrar hoy» con su total; abajo, por grupos, las que están dentro del acuerdo, las rodadas, las pagadas y las
    QUITADAS (antes no se veían). Al tocar una sale su historia: quién la anotó, los cambios a mano, si entró al
    acuerdo y cómo va. «Solo lo seguro» (decisión del dueño): no adivina con qué pago se pagó cada deuda.
  - La ventana ✏️ de editar muestra «el cliente ya abonó $X» y avisa antes de guardar si el cambio borra abonos (se
    puede guardar igual). Quitar una deuda con abonos también avisa. Medido el 1-dic: 19 deudas por cobrar tienen abonos.
  - Mig 231 (`motogestion/supabase/231_noticas_de_deudas.sql`): la notica del cambio se escribe SIEMPRE (los 4
    supervisores con «editar deudas» y sin «editar contrato» la perdían sin aviso: de 262 noticas, ninguna edición
    era de ellos), dice de cuál deuda es (`deuda_id`) y la lee quien ve la deuda; `nombres_equipo()` da el nombre.
  - ✅ 2-dic: la 231 corrida por el dueño (`true · 2 · true · 0`; la primera vez falló por la trampa de los claims,
    DERRAPES). Mirado en la app con su sesión a 375 px: LIBINTO y SAMIR muestran sus quitadas, los nombres salen y la
    consola no da errores. ✅ Publicada el 2-dic a mediodía: el dueño eligió «ahora» sabiendo que era miércoles
    de cobro (se le explicó el riesgo: la app no tiene red de seguridad ante un error de pantalla).
    ✅ 2-dic: la copia principal quedó en 8d684f7. Sus cambios sin guardar de `CobrosView.tsx` (7-nov) y
    `DICCIONARIO-ESTADOS.md` (C27) se juntaron sin choques (git merge-file, respaldo antes) y siguen sin guardar,
    iguales línea por línea; tsc, build y 1.346 pruebas en verde.
  - 24 pruebas nuevas (`historiaDeudas.test.ts`, cifras reales: LIBINTO, SAMIR, JAIRO); revisado a 375 px.
  - Destapó (sin plan, sin medir): «Último pago hace N días» de Cartera toma cualquier fila de `pagos` confirmada
    (`CobrosView.tsx`, `ultimoPagoFecha`), también las que solo mueven saldo a favor. Medir si cambia el número y si
    el `dias_sin_pago` de ZALA hace lo mismo.
  Memoria `pestana-deudas-con-historia`.

- [x] 🧑 **(28-nov) YERLIS ELENA QUINTERO (XZN23H) — rodarle al final las 2 semanas de la retención de septiembre.**
  ✅ **Hecho el 28-nov y comprobado el 2-dic:** `cajas_exoneradas` = 2, decisión «rodar_al_final» con documento firmado
  (rango 16-sep → 5-oct, 19 días = 2 períodos), pagó los $16.000 (28-nov), contrato Activo, XZN23H Asignada. El 2-dic
  solo debe su semana de hoy ($202.000) y está al día. La retención del 27-nov quedó como «cobrar» 1 día (con el motor
  v2 no crea deuda).
  Guardada del 16-sep al 3-oct (17 días). El 3-oct LUMAR eligió «cobrar»; el 5-oct se le devolvió la moto con la
  nota «hay que correrle dos semanas», y nunca se corrieron. Arrastra justo ese hueco y el 27-nov la recogieron otra
  vez. Debe $420.000; rodando 2 semanas queda en $16.000, sin recargo. ✅ Se quitó la decisión «cobrar» por SQL,
  con copia en el historial. 🔲 El dueño, con ella: plazo → entregar → Contratos «Resolver tiempo guardado»
  (16/09 a 03/10) → «Rodar 2 períodos» → firma → $16.000. 🔲 Comprobar: `cajas_exoneradas` = 2, la decisión de
  rodar con su papel, Activo, $0. Defectos que destapó (sin plan): una decisión de tiempo guardado no se cambia desde
  la app (mig 203; 2 casos: BRADER y este); rodar con la moto retenida obliga a entregarla antes de que firme.
  Memoria `yerlis-xzn23h-rodar-dos-semanas`.

- [ ] 🧑💻 **(27-nov) WILSON DARIO PETRO (RML46H) — corregido a mano; quedan 2 cosas para el 28-nov.**
  🔴 **2-dic, medido:** debe **$1.038.000** = cuotas $436.000 (15 días en mora; ninguna plata desde el 18-nov) + taller
  $386.000 + alquiler de la prestada $216.000. Con más de 3 días en mora vuelve a salir en Recolección, ahora con SU moto.
  **Los «$80.000 a favor» son plata real que pagó de más:** $6.000 que sobraron del pago del 20-oct ($168.000) y un efectivo
  de $74.000 del 21-oct, cuando su semana ya estaba llena (los dos los registró ANGELA). Nunca se aplicaron a sus cuotas:
  aplicarlos (Cartera → «Aplicar saldo a favor», a mano, regla 5 del libro de cajas) le baja las cuotas a $356.000. Sin convenio, así que
  no le toca la trampa del P0 de «aplicar saldo a favor». La deuda del taller dice «Taller RML46H (18/11/2026): disco de
  clutch, maza trasera, consumo de aceite y eléctrico — [25/11] guardabarro, carenaje, espejos, tren delantero, cachos»:
  sigue faltando la palabra de SERGIO sobre si es de WILSON. El 26-nov
  WILINTON apretó «Recolección por mora» con la RLZ98H, que era una moto PRESTADA (desde el 18-nov, mientras la RML46H
  estaba en el taller). Lo que tocaba era recibirle la prestada y devolverle la suya. **Corregido el 27-nov con un SQL
  que corrió el dueño** y comprobado en la app:
  - préstamo cerrado el 26-nov, con un alquiler de 8 días por $216.000;
  - multa y lavada quitadas (queda la constancia «Deuda ELIMINADA»);
  - la recepción quedó como `prestamo_devolucion`, así la nómina no paga la retención;
  - contrato Activo en la RML46H y RML46H Asignada; RLZ98H Disponible;
  - nota en Gestiones que explica todo y por qué no hay fotos de la salida del taller ni de la entrega.

  Cartera: **debe $836.000**, 10 días en mora, P4 Recolección física. Memoria `wilson-rml46h-prestada-recolectada`.

  **Falta, para el 28-nov:**
  (1) 🧑 **La deuda del taller, $386.000** (`daño_vehiculo`, la anotó SERGIO AGUAS el 25-nov desde la orden de la
      RML46H). El dueño cree que «era para la liquidación pendiente del conductor anterior». Lo medido: la RML46H solo
      la manejó WILSON en el sistema (desde el 8-oct, 17.279 km, 6 fotos), y la liquidación pendiente del conductor
      anterior es de la OTRA moto (RLZ98H, MARCOS, LIQ-0039, $0 de daños). Preguntarle a SERGIO y decidir.
  (2) 🔍 Cartera le muestra **«$80.000 a favor sin usar»**. Sale de sus pagos de octubre (no de la corrección); hay
      que mirar de dónde sale antes de cobrarle.

  Dato raro: al recibir la RLZ98H el 26-nov se anotaron 14.775 km, y el 13-nov tenía 33.221; mirarlo en la moto.

  **Defectos que destapó (sin plan todavía):**
  - recoger por mora a quien tiene una prestada no cierra el préstamo: el alquiler sigue corriendo y el contrato
    queda en la prestada;
  - con el préstamo, el cliente pasa al supervisor de la prestada, porque el alcance va por `contratos.moto_id`;
  - «Devolver» deja la moto original «Asignada» aunque siga en el taller o el contrato esté suspendido
    (✅ 21-dic, D-119: la que sigue en el taller ya no; falta el caso del contrato suspendido);
  - `puedeEntregar` suma el alquiler, y eso choca con la regla del 30-jul;
  - no hay forma en la app de deshacer una recolección equivocada.

  **Por qué pasó (medido en origin/main el 27-nov):** la app dice que una moto es prestada en UN solo lugar,
  Inmovilizaciones → «🔄 Préstamos activos» («Anda en RLZ98H (prestada) · su moto RML46H en taller»). La tarjeta de
  Cartera, «Para hacer hoy», la ventana de Recolección, la ficha y Motos muestran la placa de la prestada como si
  fuera la suya. Y como la RLZ98H es de WILINTON, WILSON le apareció en SU lista como un cliente más con más de 3 días
  de mora, y por eso entró a Recolección.

  **Propuesta para que no vuelva a pasar** (SIN aprobar; cada punto se pregunta aparte):
  (a) una marca «🔁 PRESTADA · su moto RML46H en taller desde 18-nov» al lado de la placa en Cartera, Hoy, ficha y
      Motos (con dibujo antes);
  (b) si el contrato tiene un préstamo activo, la ventana de Recolección pregunta primero «¿Le recibís la prestada y
      le devolvés la suya?» y lleva a «Devolver». Si de verdad es por mora, cierra el préstamo con el alquiler hasta
      ese día (regla por definir con el dueño);
  (c) que durante el préstamo el cliente siga con el supervisor de SU moto (decisión del dueño);
  (d) un botón «Anular recolección», solo para ADMIN_PRINCIPAL, que haga lo mismo que hizo el SQL de WILSON;
  (e) contárselo a los supervisores en la próxima capacitación.
- [ ] 💻 📱 **(17-nov) El estado de cuenta por WhatsApp con su propio mensaje (D-090).** El botón «Enviar por
  WhatsApp» de la ficha falló 121 de 121 veces («falta la plantilla»). Publicado el 17-nov (d8d2e67):
  clave `estado_cuenta`, sus 4 variables y el letrero claro; mig 223 **corrida y comprobada el 17-nov** (una fila,
  diccionario al día). Falta, en orden: (1) ✅ la 223; (2) mandarle a ZALA lo que le toca (está en `PLANTILLAS-WHATSAPP.md` § 11:
  aceptarlo solo con texto mientras tanto, registrar `estado_cuenta_v1` con el botón, mandar el completo al tocarlo, no
  contarlo como cobro); (3) cuando Meta lo apruebe, prenderlo con una línea (`plantilla_meta = 'estado_cuenta_v1'`).
  **ZALA hizo su parte el 17-nov** (a4229c8): si el cliente escribió en 24 h sale el completo; si no, «el cliente no ha
  escrito en las últimas 24 horas». `estado_cuenta_v1` enviada a Meta el 17-nov 13:32, en revisión; ZALA le avisa al
  dueño cuando aprueben. Horario: decidido, se deja como está (D-091). Hablar con Wilinton: usaba este
  botón como ronda de cobro (26 clientes en 7 minutos el lunes 16-nov a las 6:44 a. m.).
- [x] 💻 📱 **(17-nov) «📋 Para hacer hoy»: tres mejoras medidas — las tres cerradas el 17-nov: (a) y (b) publicadas (D-092), (c) D-091** (memoria
  `mensaje-recoleccion-masivo-horario`). (a) «Mensaje» en la tarjeta Recolección manda el aviso de MORA (422 de 502
  en 30 días); el de recolección no ha salido desde el 11-nov (antes lo mandaba la tanda de ZALA, ~1.300). **ZALA
  confirmó el 17-nov que `aviso_recoleccion_v1` está aprobada desde septiembre** → cambiado: el aviso lo decide la tarjeta
  (`baldeDeContrato` + `claveParaBalde`). Cuidado: un cobro al día por cliente, mora o recolección, no los dos. (b) «📨 Enviar mensaje a los …» falla siempre (masivos apagados en ZALA): solo lo tiene
  Wilinton por permiso propio → ✅ el dueño se lo apagó en Usuarios el 17-nov (medido: ya nadie fuera del administrador
  principal lo tiene). (c) 255 de 712 «Mensaje» pedidos fuera del horario de la Ley 2300: preguntarle a ZALA si los
  guarda hasta la hora → **cerrado: D-091**, el dueño decidió dejarlo como está. El 11-nov el dueño ya había pedido
  quitar el botón de enviar a todos («que lo hagan manualmente»): se quitaron el botón, su ventana y la casilla «Enviar mensajes masivos» (D-092).

- [ ] 💻 🔑 **(14-nov) Quitarle a CARLOS ALVAREZ el permiso «Entregar moto retenida con papeles vencidos» y construir la
  autorización a distancia (D-089).** Se le prendió en Usuarios para entregar la ZHO35G con el cliente esperando; el dueño
  dijo «ya después lo arreglamos». Lo aprobado: el administrador principal autoriza desde su celular, una vez por moto,
  solo ese día, la puede usar cualquiera que entregue esa moto y se puede cancelar (tabla nueva con candado en la base).

- [ ] 💻 **Cabos sueltos de la primera cuota del acuerdo (D-056, vistos el 26-oct, sin aprobar).**
  `ModalAmpliarConvenio` y la recuperación del motor todavía calculan `fecha_limite` desde HOY, no desde la
  primera cuota guardada; y el acuerdo impreso no dice cuándo es la primera cuota. No cambian la nómina de hoy.
  Antes de tocar: medir cuántos acuerdos ampliados quedarían distintos.

- [ ] 💻 🔴 **CANDADOS CONTRA REPETIR ACCIONES (pedido del dueño, 10-oct) — EN CURSO (D-054).** ✅ 23-oct mig 203:
  tiempo guardado y referencia de transferencia. ✅ mig 204: recepción (30 min), abono a la base (10 min), una
  liquidación abierta por contrato, deuda (10 min). ✅ Botones: medidos uno por uno, de 64 que guardan 63 ya
  se bloqueaban y 59 decían «Guardando…»; se arreglaron los 5 que faltaban y `src/botonesQueGuardan.test.ts` hace
  fallar `npm test` si un botón nuevo no cumple (el dueño escogió eso en vez de pasar todos a un molde: «sin cambiar
  los que ya funcionan»). ✅ La moto seguía saliendo «por resolver»: encontrado y arreglado (D-055, mig 205). «A todos los botones actuales y los que
  vamos creando, una regla: bloqueado el doble clic y que las peticiones no se envíen dos veces.» La regla de
  pantalla ya existía (CLAUDE.md, anti-doble-clic) pero se aplica botón por botón. Plan presentado (espera su
  «1»): **base** — candado de «una sola vez» en lo que mueve plata o semanas (medir primero cuáles acciones no
  lo tienen: resolver tiempo guardado, acuerdos, deudas, liquidaciones, devoluciones de base…; los pagos ya, mig
  192); **pantalla** — un único componente de botón que guarda (se bloquea y dice «Guardando…») usado en todas
  las pantallas + una revisión automática. Medición gruesa del 10-oct: 22 archivos .tsx escriben en la base;
  5 sin ninguna variable de bloqueo (ModalDescargar, ImportacionView, InmovilizacionesView, MisVisitasView,
  FichaClienteView) — hay que mirar botón por botón, la mayoría escribe por los hooks.

- [ ] 💻 **CAPACITACIÓN DEL TEMA 6 CON EL LIBRO ARREGLADO** (el arreglo del libro se subió el 10-oct, e160c9c;
  el dueño pidió dejar la diapositiva «para después»). Falta: el texto del «Ojo» de la diapositiva 7 (ya es
  cierto, pero conviene decir «el número de arriba»), recapturar `t6-*` con `capturas-capacitacion.mjs` (sesión vía
  `recibe-sesion.mjs`), regrabar el video 5 (`hacer-videos.mjs v5`) y regenerar el PowerPoint (`gen-capacitacion-7oct.js
  6` + `pptx-com.ps1`). Las marcas (círculos) de las diapositivas 6, 9 y 13 hay que volver a medirlas: el
  resumen ahora tiene el bloque rojo de días en mora.

- [ ] 💻 **El libro de semanas + el manual para los supervisores (aprobado el 9-oct: «1») — HECHO salvo la
  capacitación de arriba.** Libro 1c670d6 · tema 6 en PowerPoint (19 diapositivas) + video 5 de 87 s, fuera de git en
  `docs/capacitacion/powerpoint/` y `videos/`. Lo que sigue es la descripción original. Pedido del dueño:
  «no saben identificar las cuentas»; quiere ver cada pago y a qué semana fue, desde cuándo está el cliente
  en el sistema, y un manual o capacitación **bien explicada para los supervisores**.
  · **Dónde:** ficha del cliente → pestaña Pagos: arriba el libro con botón **Lista | Calendario** (escogió
    «las dos»), abajo la lista de pagos de siempre. Desde Cartera, botón «Ver semana por semana».
  · **Primero que las fechas sean ciertas:** las semanas rodadas en su fecha (23 de 24 contratos tienen el
    acuerdo de tiempo con entrada/salida; ZIB64G trae 28 de antes de la app) — esto arregla también la
    frase «Cubre la semana del X al Y» de Cartera (tanda 2, punto 8). Donde el rebobinado no cierra (109 de
    345, casi todos migrados) se muestra el estado de cada semana con los contadores del contrato y se dice
    «no hay detalle de con qué pago»; nunca se inventa.
  · **Terminado =** las dos vistas + el botón · medido en los 345: semanas pagadas del libro = `cajas_pagadas`
    y la de a medias = `caja_actual_pagado` (0 diferencias) · pruebas con un contrato de la app, un migrado,
    uno con rodadas y ZIB64G · 375 px y computador, día y noche · estados de semana en el diccionario de
    ZALA · DESPUÉS el manual (formato `docs/manual-liquidacion/`, capturas reales, para supervisores).
  · Medido el 9-oct: el rebobinado (`rastroDeCubrimiento`) cierra en 236 de 345 (app 132/144, migrados
    104/201); `cajas_llenadas` anota el día en que se llenó cada semana desde el 22-ago.

- [ ] 🧑 **RODAR POR DEUDA (D-044, mig 191) — subido la madrugada del 7-oct, SIN usar todavía con un cliente.**
  · 🧑 Después de la capacitación: prenderle a SERGIO el permiso «Rodar por deuda» (Usuarios). De entrada
    solo lo tiene el dueño.
  · 🧑💻 El primer rodado real hacerlo CON el dueño y revisar: el video grabado DENTRO de la app en su
    celular (la grabadora no se pudo probar en un celular; si falla, quedan los botones Cámara y Galería),
    el documento firmado y el historial del contrato.
  · 🧑 LUIS FERNANDO SOLANO (EXT59H) tiene la cédula «POR DEFINIR»: corregirla antes de rodarle (sale en
    el documento). Su contrato además tiene el empalme abierto (la app avisa).
  · Medido el 6-oct con la vista previa: se pueden rodar 9 de los 10 activos con más de $700.000; RAMON
    BARON (RLI25H) no (su contrato ya pasó su total de semanas; además está quieto).
  · ✅ **VALIDADO DE PRINCIPIO A FIN el 9-oct** (antes del primer uso): 7 deben más de $700.000, se pueden
    rodar 6 (EXT59H, YAL57H, YAL58H, IEW64I, XYZ47H, RLZ94H; RAMON no). Espejo de hoy 345/0 diferencias; el
    "después" simulado en la pantalla = el de la base en los 6, peso a peso. Prueba SQL del dueño (aplicar
    de verdad y deshacer): los 6 BIEN (debe, estado, días, semanas, deudas, acuerdo, liquidación, una sola
    vez, rastro, ZALA); quedaron 0 rodados guardados. Video/firmas/PDF suben a `documentos` (probado con
    archivos de 2 KB a 10 MB, borrados). Ventana recorrida en 375 px sin guardar. Firmas partidas entre dos
    hojas (YAL57H, IEW64I) → arreglado y subido (4974cf4).
  · 🧑 **Datos a corregir ANTES de rodarles:** EXT59H cédula «POR DEFINIR» y sin huella registrada · IEW64I
    sin huella registrada · RLZ94H la cédula de su acompañante dice «NO SABE». En EXT59H ($1.365.000 de
    tarifa atrasada) y RLZ94H ($585.000 de migración) confirmar que esa deuda está bien: el documento la congela.
  · 🧑 **Para el abogado (el dueño decidió el 9-oct NO cambiar el documento por ahora: «solo arréglalo que
    las firmas queden en la misma página y ya»).** Comparado con el contrato, el pagaré y el acuerdo de pago,
    al documento del rodado le falta: nombrar al arrendador (FREDY MORA AVENDAÑO, C.C. 1.047.393.901) y su
    firma (el recuadro queda en blanco) · la huella del cliente (el acuerdo de pago la exige desde el 28-jul) ·
    la cédula de la acompañante y su calidad (codeudora solidaria) · decir qué contrato modifica · una
    autorización para grabar y guardar el video (la de datos del registro, Ley 1581, no cubre video ni voz) ·
    «Hoja 1 de 2 · ROD-xxxx» en cada hoja · guardar el código único (hash) del PDF. Preguntas para el abogado:
    que las semanas de recargo no se lean como intereses sobre la usura; si bastan firma en pantalla + huella
    + video (Ley 527/1999, Dec. 2364/2012) o también papel; el nombre de la empresa (el acuerdo de pago dice
    «Club Moteros de la Costa», los demás «Club Moteros Cartagena»).
  · 💻 Menores, sin arreglar: el video dice «se me ruedan 1 semana» y el documento «1 semana completas»; la
    fecha límite del acuerdo de YAL57H/YAL58H queda más tarde de lo necesario (el acuerdo ya se exigía
    completo, hay que correr más cuotas que las atrasadas; no cambia lo que pagan); la ventana acepta un video
    que no se puede reproducir (si el celular no lee la duración, lo deja pasar); el editor de la partitura
    del acuerdo muestra las deudas «rodada» (no las cobra, pero se podrían enganchar).
  · 💻 Sin hacer: la marca en Reportes («rodado por deuda» en la lista de Cartera) y pasar el rodado a
    saldado cuando termine de pagar las semanas del final. **Plan presentado el 8-oct en la noche (tanda 1,
    punto 3); el dueño pidió guardar antes de responder. ESPERA SU «1» o «2»:**
    1 = las tres piezas (recomendada) · 2 = solo la 1 y la 2 (la 3 queda aquí anotada).
    Medido el 8-oct: **no hay ningún rodado hecho** (la tabla `rodados_por_deuda` está vacía).
    - **Pieza 1 (pantalla):** en todas las listas de Reportes › Cartera, al lado de cómo va el cliente:
      «· deuda rodada al final (ROD-0001)». En la tarjeta «Cómo van pagando hoy», una línea nueva que solo
      sale si hay alguno: «Con la deuda rodada al final del contrato · N» → lista con «ROD-0001 · paga N
      semanas al final · termina aprox. …» y al lado `monto_a_cobrar`. En un día pasado, solo los rodados
      con `fecha` ≤ ese día. Dónde: `ReportesView.tsx` → `comoVa()` (OJO: también la usa la lista «los que más
      deben» del informe para los socios, ~línea 2317, y la frase sale en el Excel) y `abrirDetalleCobranza`;
      la línea nueva en `CobranzaReportes.tsx` (bloque de recolección/taller/retenidas/liquidación). Datos:
      `useRodadosPorDeuda(null)`.
    - **Pieza 2 (base, mig 194):** disparador AFTER UPDATE OF `cajas_pagadas`, `total_cajas` en `contratos`
      (security definer): `cajas_pagadas >= total_cajas` → rodado `vigente`→`saldado`; si vuelve a faltar
      una semana (pago rechazado o borrado) → `saldado`→`vigente`. Es la misma prueba de «terminó de pagar»
      que ya usan `ModalIniciarLiquidacion` y `ModalProyeccionLiquidacion`. Rastro en `contratos_auditoria`
      SIN empezar por «exoneradas N» (la nómina lee ese formato con `rodadasDesdeRegistros`). ZALA ya conoce
      «saldado» (diccionario de la mig 191): no hay estado nuevo. `ContratosView` ya dice «Ya lo pagó».
    - **Pieza 3 (hallazgo, base):** NADA pasa hoy un rodado a `cobrado_en_liquidacion`: la liquidación sí
      cobra lo rodado (`useLiquidaciones` → `rodado_pendiente_liquidacion`), pero el rodado se queda
      «vigente» para siempre y ZALA lo leería como pendiente. Disparador en `liquidaciones` (estados en
      minúscula: `cerrada`, `anulada`): al pasar a `cerrada` → `cobrado_en_liquidacion`; si sale de
      `cerrada` (anulada o devuelta, como la mig 188) → `vigente`. Solo toca rodados `vigente`.
    - **La prueba de la mig 194:** fila de rodado de mentira con `numero = 'ROD-PRUEBA'` puesto a mano (si
      se usa el número por defecto, `nextval` NO se deshace y el primer rodado real saldría ROD-0002);
      completar semanas → saldado; quitar una → vigente; cerrar/reabrir liquidación → cobrado/vigente;
      `raise 'PRUEBA_OK'` para deshacer. El `set_config` de quién corre va FUERA del bloque de prueba (lo
      que falló en el 1er intento de la 193).
    - **Terminado =** `tsc -b` y `npm test` en verde · la mig 194 corrida por el dueño con su PRUEBA OK ·
      la marca vista en Reportes a 375 px (con un rodado de mentira en el navegador, o diciendo que no se
      pudo ver porque no hay ninguno) · subido solo con su permiso.
- [ ] 💻 **CAPACITACIÓN (7-oct) — material en `docs/capacitacion/`.** Lo que se comparte son los 5
  PowerPoint de `powerpoint/` (video adentro, letra incrustada, iconos PNG, «Cómo llegar» en cada pantalla)
  y los 4 MP4 de `videos/` (rearmados: PowerPoint, Windows y celulares los abren). Las fotos, el audio, los
  videos y los PowerPoint NO se suben (datos de clientes). Si la app cambia, se regeneran con los 8 pasos
  del README de esa carpeta.
  · 🧑 **Sin probar en un celular real**: abrir un PPTX y un MP4 en el celular del dueño después de la
    capacitación (se verificó en PowerPoint de Windows y en Chrome).
  · 🧑 Preguntarle cómo le fue y qué preguntas del equipo quedaron sin responder.

- [ ] 💻 🔴 **REPORTES › CARTERA DE UN DÍA PASADO — a medio hacer (D-043, 6-oct).** El dueño aprobó
  "Las dos" y "empieza por el paso 1".
  · ✅ **Paso 1, la base: HECHO.** Mig 190 corrida y verificada el 6-oct: reloj `cartera-cada-noche`
    prendido (55 4 * * * UTC = 11:55 p.m.), 338 contratos anotados el 6-oct que deben $135.322.100
    (= cuenta en vivo). Desde el 7-oct ya se puede escoger el 6-oct.
  · ✅ **Paso 1, la pantalla: TERMINADA el 8-oct** (traída de la rama `wip/cartera-del-dia` a main). Probada a
    375 px con el 6-oct: total $135.322.100 y 270 clientes (= lo anotado esa noche), filtro COSTA $76.074.500 / 167,
    filtro BRANDON $40.310.000 / 72 (= la base), las 7 listas abren con las filas de ese día y sin "Abrir en
    Cartera", Excel "Lo que se debía el 6 de octubre" con total 270 / $135.322.100, y el PDF dice el día, todo en
    pasado y sin el bloque de acuerdos (riesgo que se corrigió: salía con cifras de ese día y título "hoy").
    10 pruebas nuevas (`carteraDelDia.test.ts`).
  · ⏳ **Paso 2, la cuenta hacia atrás** para el 31-ago y el 30-sep (marca "calculado después").
    Medido el 6-oct: reconstruyendo las semanas pagadas hacia atrás con `cajas_llenadas`, 354 de 365
    contratos dieron igual que la foto de la plata del 25-sep; revisar los 11 que no (casi todos
    "pred = foto − 1"). Antes de guardar, medir contra las fotos del 24 y 25-sep y decirle cuántos dan
    exacto. El Resumen ya tiene `estadoAlCierre` (estados, sin plata) que puede servir.
  · ⏳ Después: **#7 Proyección de lo que debería entrar** (lo eligió con la 6). Falta definir con él si
    es por semana, por mes o por grupo — con dibujo.

- [ ] 🧑 🔴 **LIQ-0050 (NELSON ESTUPIÑAN, RMZ58H): corregir su lista de deudas y volver a calcular.**
  Se inició el 11-sep copiando las deudas de ese momento (la del Excel estaba "devuelta" por la mig 130)
  y quedó con el cobro doble: dice −$1.488.000. El cálculo usa la lista guardada en la liquidación, no
  la del sistema: hay que corregirla a mano en Liquidaciones (sigue "calculada", no firmada). Decidido
  con el dueño el 2-oct:
  · Quitar "Deuda de apertura — migración RMZ58H" $870.000 (está dentro del acuerdo).
  · "Saldo de convenio incumplido": $840.000 → **$830.000** (el 26-jul se le acreditaron $10.000). Desde el 8-oct
    (D-046) esto lo hace solo el botón de calcular. NO se recalculó el 8-oct a propósito: con la lista mal sale
    −$1.582.000, otro número equivocado.
  · Agregar "Multa por inmovilización (4 y 7 de julio)" $30.000 (mig 184).
  · Daños que se le cobran: **$387.400 completos** (la orden del taller; el dueño: "todo").
  · ⏸️ **Falta que la oficina confirme:** ¿el motocarro de $50.000 (deuda del 11-sep) es el mismo
    "transporte desde casa a bodega" que ya va dentro de los $387.400 del taller? Si es el mismo, no se
    agrega; si son dos viajes, se agrega. Preguntar también por "ENRRADIADA DE LLANTA DELANTERA" $25.000
    (escrita a mano en la liquidación): el taller ya cobra "rin delantero" y "radios delanteros".
  Al cerrarla, el cierre salda todas las deudas del contrato (incluida la de daños de $387.400) y deja
  una sola deuda con el saldo en contra: no hay cobro doble por cerrar.
- [ ] 💻 ⚠️ **Acuerdo nuevo sobre uno vencido** (riesgo que abre la mig 183, hoy 0 casos): las deudas
  del vencido se quedan dentro de él, así que un acuerdo NUEVO no las recoge, y como se cobra primero
  el activo, lo que falta del vencido dejaría de verse. Decidir si la pantalla de acuerdos lo bloquea
  ("cóbralo o liquídalo") o si el nuevo debe recoger lo que le falta al vencido.

- [x] 💻 **Rediseño de Reportes — TERMINADO el 2-oct** (`docs/REDISENO-REPORTES.md`). Sigue el mismo
  trabajo en el resto de la app, pantalla por pantalla (pedido del dueño, 2-oct): orden propuesto
  Cartera y Cobros → Panel → Mi Día → Clientes y ficha → Contratos → Motos y ficha → Caja, Historial y
  Cobro diario → Liquidaciones → las demás. Lo de abajo es la historia de Reportes. Hechos el 2-oct:
  Resumen, Por grupo, Por admin, el menú de 5 secciones, Flota (Motos, Guardadas, Entregas), Cobranza
  (Cartera, Acuerdos) y Equipo (Nómina, Visitas). Las visitas "sin resultado" quedaron resueltas
  (D-038): eran clientes aprobados con "Aprobar cliente", y su pago en la nómina estaba bien.
  ⚠️ La pestaña **Exportar** (Excel "resumen gerencial" y el PDF) todavía le cuenta a cada cobrador
  todo lo de sus motos de hoy, sin D-035, y su "Mora y cartera vencida" usa la cuenta vieja de la
  pestaña Cartera (sin taller ni liquidación aparte): se arregla al rehacerla.
  Aprobadas como idea, sin construir: **la foto automática de cada noche** (para que "cómo estaban al
  cierre" deje de ser reconstruido) y **"lo que falta por cobrar este mes"**.

- [ ] 🧑 **¿Cómo se les pagó a los cobradores desde la semana del 31-ago?** La pantalla de nómina
  (y el desprendible) mostraba mucho menos de lo real porque traía solo 1.000 registros (D-031,
  arreglado el 2-oct). Ej.: Brandon, semana del 21-sep, $57.500 en vez de $402.500; la semana completa
  $930.000 en vez de $2.006.250. Si se pagó mirando esa pantalla, se les debe la diferencia.
  **Dato del 2-oct:** en la app no hay NINGÚN cierre de nómina guardado (`nomina_cierres` = 0), así
  que nunca se usó "Cerrar y pagar": lo que se les pagó se hizo por fuera. Preguntar al dueño con qué
  cifra les pagó cada semana.

- [ ] 💻 **El registro de cambios del contrato no se guarda en algunas rodadas** (visto el 1-oct). En 7
  de 18 rodadas (las de Lumar, Carlos Ariza y algunas de Carlos Alvarez) no quedó la fila en
  `contratos_auditoria`: el insert falla en silencio (`editarContrato`, `useContratos.ts`), probable
  permiso de SUBADMIN. La rodada sí quedó (y `acuerdos_tiempo_rodado` también). Medir y arreglar.

- [ ] 🧑 **Decisiones pendientes de liquidaciones** (`docs/REVISION-29SEP.md`): (a) las semanas
  rodadas al liquidar ¿se cobran o no? — ✅ 8-oct (D-046): no se cobran, en producción; (b) las 28
  liquidaciones cerradas con el error de la fórmula del ahorro ($1.613.200 de más) + ROGER (cerrada el
  30-sep con $120.000 por encima); (c) ✅ JHEINER PALOMINO LIQ-0076: el ahorro de sus semanas
  financiadas ya se le devuelve solo (D-046), recalculada el 8-oct en −$623.000; (d) MELISSA: el taller confirma daños de RMZ65H y se corrige.

- [x] ✅ (9-dic, corregido 6 → 3) 🧑💻 **JESUS RAFAEL QUIÑONEZ (RMU62H): tiempo rodado DOS veces** (6 semanas en vez de 3) + falta un
  candado para que rodar no se registre dos veces. Medir su cuenta con 3 y decidir.

- [ ] 💻 **Saldos a favor más visibles:** propuesta con dibujo (medido: 95 clientes, $5,1M; 10 en
  recolección con plata a favor). Ver `docs/REVISION-29SEP.md`.

- [ ] 💻 **Saldos a favor más visibles para el funcionario** (pedido del dueño, 28-sep). Que al
  ver al cliente lo tenga claro. **Primero analizar** dónde se muestra hoy (ficha, cartera, cobro,
  recibo, Mi Día, ZALA) y dónde lo necesita el que cobra; después proponer el lugar con dibujo.

- [ ] 💻 **KATIA GONZALES (RNK57H): la fecha límite de su acuerdo de base va una semana antes que
  sus cuotas.** El papel dice 26-oct; con $40.000 cada lunes desde el 14-sep (el acuerdo arranca
  la semana siguiente al prorrateo) la última cuota, de $28.000, cae el 2-nov. Medir en todos los
  acuerdos de base y ver qué hace el sistema cuando pasa la fecha límite con saldo, antes de decir
  si es general.

- [ ] 💻 **El rastro "este pago cubrió la semana del X al Y" no salta las rodadas**
  (`fechasDeLaSemana`, `cubrimientoPago.ts`). Solo informativo, no cobra. Ojo al arreglarlo: con el
  número de rodadas solo se sabe CUÁNTAS, no DÓNDE cayeron; `acuerdos_tiempo_rodado` tiene las
  fechas de entrada y salida de la moto.

- [ ] 💻 **(Parte 1 HECHA el 28-oct, 867b6b4; faltan las partes 2 y 3)** **A una moto guardada TEMPORAL no se le puede cobrar ni conveniar — 12 motos,
  $14.816.500 que la pantalla no puede tocar.** Es **la mitad de un arreglo del 8-sep** que quedó
  sin terminar. Lo levantó el dueño con **XYZ49H (LUIS EDUARDO VEGAS)** el 24-sep: *"la entregó
  voluntariamente pero en Inmovilizaciones no me aparece para hacerle convenio ni rodar tiempo ni
  nada, solo me sale reactivar y tiene deuda"*.
  **Dos candados que se suman** (`InmovilizacionesView.tsx`):
  1. `💵 Cobrar` solo aparece si `!entregable`, y `puedeEntregar()` (línea 615) arranca con
     `m.esTemporal || …` → **para toda temporal la moto ya es entregable, así que el botón de
     cobrar NUNCA aparece.** Deba lo que deba.
  2. `📝 Convenio` y `⏳ Dar plazo` exigen `!faltaMulta` → con la multa pendiente se esconden los dos.
  **El comentario de la línea 1080 cuenta el caso idéntico de BRADER (YAL65H, 8-sep)**: le quitaron
  el `!m.esTemporal` al convenio… y no al botón de cobrar.
  **Y "rodar tiempo" no es un botón**: sale como paso previo de *"✓ Reactivar / entregar"* — o sea
  que el único camino para decidir si se ruedan las semanas guardadas es el mismo que suelta la moto.
  **Las 3 peores — ni cobrar ni conveniar** (multa pendiente y sin convenio): RMZ58H NELSON
  $3.042.400 (multa $80.000) · RNG54H JULIO SAYAS $1.840.000 ($30.000) · **XYZ49H LUIS VEGAS
  $1.190.000 ($25.000)**. Las otras 9 ya tienen convenio, pero igual no se les puede recibir un peso.
  A **8 de las 12** nunca se les resolvió el tiempo guardado.
  **Plan propuesto (falta el sí del dueño):** (a) separar *"¿le entrego la moto?"* de *"¿le recibo
  plata?"* → `💵 Cobrar` visible siempre que deba algo; (b) que la multa **no** trabe el convenio en
  las temporales (en una temporal la moto se entrega igual, así que el candado no protege la plata:
  solo quita la herramienta); (c) sacar **rodar tiempo** a su propio botón.
  ⚠️ **NO hacer (c) mezclando la multa DENTRO del convenio:** hoy el sistema le pone el sello
  `en_convenio` a la deuda pero **no la suma a la meta** → esa plata se perdería. Toca el motor.

- [ ] 💻 **XYZ49H — la cuenta, ya medida** (24-sep, para cuando el dueño decida): entregada el
  **31-ago** (24 días en bodega). Va **36 de 104** semanas. El motor le exige 42 → hueco de
  **$1.165.000**, que son **dos cosas distintas**:
  **$385.000** de ANTES de entregar la moto (semanas del 19 y 26 de agosto) → **se cobran, no se
  ruedan nunca** · **$780.000** de las **4 semanas completas** que la moto lleva en la bodega
  (2, 9, 16 y 23 de sep) → **esas sí se pueden rodar o cobrar**, con documento firmado.
  Son 4 períodos completos exactos, así que la regla de *"rodar solo por períodos completos"* se
  cumple limpio. Multa $25.000 pendiente · saldo a favor $0 · su ahorro $872.000 ·
  ⚠️ **transferencia de $200.000 del 24-sep sin confirmar** · ⚠️ **empalme nunca cerrado**.

- [ ] 💻 **3 liquidaciones fantasma — la moto dice una cosa y la liquidación otra.** Lo levantó el
  dueño el 24-sep con **DRO38I**: *"¿cómo es posible que esté activa en la calle y al mismo tiempo
  en taller para liquidación?"*. Devolverle la moto reactiva el contrato **pero no toca la
  liquidación que ya estaba abierta** → queda huérfana.
  | Placa | Cliente | Qué pasa |
  |---|---|---|
  | **DRO38I** | CLAUDIO ARNEDO | Contrato **Activo** + LIQ-0002 abierta desde el 4-ago (entregó el 4, volvió el 11 y se le devolvió). **Se puede anular desde la pantalla** — el botón existe para las no cerradas; nadie fue a buscarla |
  | **XZP35H** | JESUS MARIA DE HORTA | Moto dice **Asignada** pero está en el taller, con LIQ-0011 con documento generado desde el 20-ago |
  | **RLZ98H** | MARCOS VILLEGAS | Moto ya **Disponible** con LIQ-0039 abierta → **se le puede entregar a otro cliente mientras esa liquidación sigue sin cerrar** |
  Medido: 1 de 74 liquidaciones es contradictoria de verdad; las otras 24 abiertas son trabajo en
  curso. **El arreglo de fondo:** que devolver/reactivar cierre o anule la liquidación abierta.
  🔍 *(27-nov, medido)* La RLZ98H se **prestó dos veces** con la LIQ-0039 abierta: a JOSE GUTIERREZ el 13-nov y a
  WILSON el 18-nov. La LIQ-0039 sigue «en taller» aunque su revisión salió el 22-sep con $0 de daños; nunca avanzó.
  Su cuenta: ahorro $642.000 contra deudas de $986.000, y el contrato de MARCOS sigue Suspendido «temporal» en la
  RLZ98H. De las **26 liquidaciones «en taller»**, a **4 ya les terminó la revisión**: LIQ-0039 (RLZ98H), LIQ-0080
  (IGC57I), LIQ-0108 (IGJ79I) y LIQ-0121 (DQL71I). **3 de esas motos ya tienen cliente nuevo.** 12 de las 26 tienen
  más de 30 días.

- [ ] 💻 🔴 **EL ESTÁNDAR DEL PROYECTO — pasos 4 al 7** → `docs/ESTANDAR.md`.
  ✅ **Paso 1 (23-sep):** decisiones + memoria en git. ✅ **Paso 2 (24-sep):** `CLAUDE.md` de 1.426
  a 966 líneas, la bitácora a `docs/HISTORIAL.md`, y se corrigió todo lo falso.
  ✅ **Paso 3 (24-sep):** `npm run arranque` (lo dispara solo el hook `SessionStart`) y
  `npm run cierre` · mig 168 `migraciones_aplicadas`.
  ⚠️ **Pendiente del paso 3:** correr la **mig 168** en Supabase.
  **Falta, en orden:**
  **(4)** la *foto de la plata* antes/después de cada migración, la regla de la vuelta atrás, y la
  ventana de despliegue (no tocar cartera lunes ni miércoles antes de las 6pm) ·
  **(5)** `RUNBOOK.md` + la sección técnica de riesgos ·
  **(6)** los candados: casos reales → espejos → knip → **CI, que NO existe** (no hay `.github/`) ·
  **(7)** recién ahí, la auditoría técnica (rendimiento, seguridad, código muerto).

- [ ] 🧑 **Probar que el respaldo de Supabase se puede restaurar.** Tienen el plan Pro: hay respaldo
  diario con **7 días** de retención. Nunca se probó restaurarlo, y un respaldo sin probar es una
  ilusión. ⚠️ **Por definir:** 7 días es corto — la mig 124 se descubrió a los 3; si hubiera tardado
  8, el respaldo ya no la alcanzaba. ¿Activar *Point-in-Time Recovery* (extra pagado) o un respaldo
  propio semanal de las tablas de plata?

- [x] ✅ **Las herramientas caídas, arregladas** (24-sep, commit `5facd3d`). La causa, medida:
  `context7` tardaba **34 s** en arrancar y el límite son 30 — `npx` lo bajaba de internet cada vez.
  Instalados en la máquina: **34 s → 1 s** · `sequential-thinking` 7 s → 0 s · `mempalace` 11 s → 3 s.
  De paso se quitó una duplicación (3 servidores declarados en dos archivos) y **`task-master-ai`**
  (D-021: nunca se usó, nunca conectó, y `PENDIENTES.md` hace lo mismo y el dueño lo puede leer).

- [ ] 💻 **Sembrar `DECISIONES.md` con lo de junio a agosto.** Quedaron las 19 más importantes;
  faltan las anteriores, que hay que rescatar de `CLAUDE.md`, `docs/memoria/` y el código. Las del
  plan perdido que no se puedan reconstruir se marcan `⚠️ no recuperada` — sin inventar.

- [x] ✅ **El saldo a favor ya no se puede trabar** — cerrado el **23-sep** (mig 167 + `277ba92`).
  Aplicar saldo cuando el cliente no debía nada dejaba una fila con los 5 campos de reparto en
  cero, que el candado de la mig 160 contaba "en vuelo" por su valor completo: LUIS (IEW57I)
  estuvo **8 días** sin poder usar sus $59.000 y RAFAEL (DPU52I) **1 día** con $100.000, mientras
  la ficha se los mostraba. Las 2 filas se quitaron a mano, y quedó: el candado solo cuenta las
  que el motor SÍ aplicó · el **freno** (`debeHoy` obligatorio en `aplicarSaldoFavor`) · el
  **chequeo #6** de coherencia · el texto de la ficha. Medido sobre los 2.998 pagos: 0 trabados,
  0 filas vacías, y de los 148 movimientos de saldo los 148 que consumieron crédito aplicaron
  algo. → [[saldo-favor-movimiento-atascado]]
  ✅ **Probado en la pantalla real** con LUIS: salió el aviso y no escribió nada (10/10 pagos).
  ⚠️ **Efecto secundario a vigilar:** ya no se puede usar el saldo para **adelantar** una cuota
  del acuerdo que todavía no se le exige. Fue decisión del dueño (23-sep); si estorba, se ajusta.

- [ ] 💻 🔴 **LA FECHA DE FIN NO COBRA NADA — una sola verdad.** *"¿Cómo puede ser que se le
  muestre algo y se le cobre otra cosa?"* (dueño, 22-sep). El contrato termina **por semanas
  pagadas**, pero `fecha_fin_contrato` quedó visible y editable con pinta de importante, y la gente
  la ha editado creyendo que cambiaba el contrato. Medido: **15 de 266 activos** con la fecha
  descuadrada (7 son rodadas legítimas) y **2 contratos con las semanas mal** — los 2 únicos a los
  que alguien les editó los meses, porque `editarContrato` no recalcula nada.
  ✅ **Las 4 reglas están confirmadas por el dueño** (la fecha se mueve solo al rodar con firma;
  el cliente ve una fecha y el funcionario las dos; editar el plazo muestra el impacto y **bloquea**
  si ya pagó más semanas).
  ⚠️ **La lista de 7 puntos de implementación NO está aprobada** — repetírsela y esperar el sí
  antes de escribir una línea. → [[fecha-fin-y-semanas-una-sola-verdad]]

- [ ] 💻 **Bloquear los cambios de estado también en la BASE, no solo en la pantalla.**
  El 22-sep se quitaron los 3 controles que movían un estado a dedo, pero eso es la capa de
  arriba: con las herramientas del navegador todavía se puede. Un candado en la base necesita
  distinguir el cambio *a dedo* del que viene de un flujo bueno (wizard, recolección, taller,
  liquidación, préstamo, cesión) — si se hace de pasada, frena la operación.
  → [[estados-a-mano-y-evidencia-del-prestamo]] · [[permisos-dos-capas-rls]]

- [ ] 🧑 **Los 2 préstamos activos no tienen fotos ni kilometraje de salida** — se hicieron antes
  de la mig 164 y eso no se puede inventar hacia atrás. Al devolverlos, el modal lo va a decir.
  Si alguno vuelve con un daño, no hay con qué comparar.

- [ ] 💻 **No hay botón para "la empresa asume una semana".**
  Se destapó con KEVIN (22-sep): un error de cuentas que no se le puede cobrar al cliente hoy
  **solo se arregla por SQL**. `cajas_exoneradas` únicamente se toca desde
  `ModalResolverTiempoFueraServicio` —que exige que la moto haya estado en taller— y
  `ModalEditarContrato` no lo expone. Debería poder hacerse desde la ficha del contrato, con
  motivo escrito obligatorio y permiso de ADMIN_PRINCIPAL.
  ⚠️ **Por definir:** ¿distinguir en pantalla "rodar" (se cobra al final, exige firma) de "asumir"
  (no se cobra nunca, no exige firma)? Son dos cosas distintas y hoy se hacen con el mismo campo.
  → [[candado-saldo-favor-dos-clics]]

- [ ] 🧑 **KEVIN (RLY45H): revisar si el hueco le cambió alguna decisión de cobro.**
  Del 29-ago al 16-sep su cuenta lo mostró debiendo **$195.000 menos de lo real**. Si en esas
  tres semanas alguien decidió no perseguirlo o no recogerle la moto, esa decisión se tomó con
  un número malo. Su plata está cuadrada y **la semana del 21 ya la asumió la empresa** —
  esto es lo único de su caso que quedó sin mirar. → [[candado-saldo-favor-dos-clics]]

- [ ] 🧑 **Redesplegar la Edge Function `avisar`** — cambió el 22-sep para que el celular respete
  los avisos pospuestos y para que el ADMIN_PRINCIPAL reciba también lo que cae en 'ADMIN'.
  Mientras no se redespliegue, la pantalla y el celular dicen cosas distintas.

- [ ] 💻 **56 acuerdos activos o incumplidos SIN lista de qué financian** (medido el 22-sep; antes
  se hablaba de 8 y de 53 por separado). El aviso de coherencia solo revisa los que SÍ tienen
  lista: los que no la tienen no se pueden comprobar contra nada.


- [ ] 💻 **La regla del sobrante** (decidida **esperar hasta el ~26-sep, a propósito**).
  Cuando a un cliente le sobra plata después de cubrir semana, deudas y la cuota del acuerdo, hoy
  adelanta la semana de los próximos 3 días. Propuesta: que **baje el acuerdo primero**. Se
  pospuso porque el motor se tocó 3 veces en 2 días y el adelanto se volvió visible recién el
  18-sep: había que verlo con casos reales antes de decidir. → [[acuerdo-vencido-se-sigue-cobrando]]

- [ ] 💻 **Un pago de $1.000 revive un acuerdo incumplido.** `aplicar_pago_confirmado` le pone
  `fecha_limite = hoy + cuotas_faltantes × días`. Con la regla nueva de inmovilizar, alguien podría
  abonar cualquier cosa y salirse de la cola. El dueño: *"lo definimos cuando sea necesario"*.

- [ ] 💻 **`aplicarSaldoFavor` trabaja en dos tiempos desde el cliente** (crea el movimiento y
  después le descuenta el saldo, en dos llamadas). La mig 160 le puso candado, pero la raíz sigue:
  debería ser **un solo RPC en una transacción**.

- [ ] 💻 **La prueba espejo `loQueDebe()` ↔ `zala.cliente`** existe como script de navegador. Debería
  correr sola antes de cada despliegue que toque plata.

- [ ] 🧑 **LIQ-0011 (JESÚS DE HORTA)** parada en `documento_generado` desde el 7-sep.

- [ ] 💻 **Al mover un pago de contrato, el comprobante queda en la carpeta del contrato viejo**
  en Storage. Se ve bien, pero está archivado donde no es. (Caso RONAL/ANGEL, 19-sep.)

- [ ] 💻 📋 **Referencia de pagos repetidos.** Hoy **nada impide** registrar dos pagos con la
  misma referencia de transferencia: la misma consignación se puede contar dos veces. Sería el
  mismo tipo de candado en la base que la mig 160 le puso al saldo a favor.
  ⚠️ **Por definir:** ¿avisar y dejar pasar, o rechazar como el del saldo a favor?

- [ ] 💻 **`eliminarPago()` pierde la referencia y el comprobante.**

- [ ] 💻 **`ampliarConvenio` cobra doble** → [[convenios-ahorro-semanas-financiadas]].

- [ ] 💻 **Cesión DPU50I** hecha a mano, sin flujo · **8 partidas de caja sin grupo**.

---

- [ ] 🧑💻 **PLAN: alimentar el sistema con la información que le falta** →
  `docs/PLAN-COMPLETAR-DATOS.md` (medido el 22-sep). Lo grande: **168 contratos migrados sin un
  solo papel**, **82 clientes sin firma de autorización de datos** (eso es la ley de habeas data),
  **97 motos sin fecha de SOAT** y **371 sin tarjeta escaneada**. La estrategia propuesta es que
  el sistema lo pida solo, con cupo diario, en el momento en que el cliente ya está enfrente.
  ⚠️ Tiene 4 preguntas por definir al final del plan antes de construir nada.

- [ ] 🧑 **Los 4 contratos con el plazo dudoso** (22-sep) — entre $2M y $11M cada uno, en las dos
  direcciones. **JHON NAIDER** (IEW88I) y **JOSE LUIS JULIO** (XZN84H): confirmar con SERGIO, que
  fue quien les editó los meses. **KENNY** (RMM69H): sacar su contrato de papel del archivo y ver
  si dice 18 o 24 meses — no está escaneado. **DARGENIS** (RLZ83H): la teoría del typo (2026 por
  2027) no cuadra por 11 semanas; o su total son 80 semanas y no 91, o sus semanas previas de la
  migración están 11 cortas. → [[fecha-fin-y-semanas-una-sola-verdad]]

## P2 — Necesita gente, no código

- [ ] 🧑 **(3-dic) Visto al arreglar a BRYAN y MAURICIO, sin tocar** (medido el 3-dic; volver a medir antes de tocar):
  · BRYAN BOCANEGRA (RMY53H) tiene dos multas de recolección de $30.000 (11-nov y 13-nov) y una sola recogida
    registrada (13-nov). ¿Sobra una?
  · JORGE ELIECRE BONILLA URRUCHURTO: contrato Suspendido con un préstamo activo, y su RML43H figura «Recuperada».
  · 💻 ZALA no tiene la cifra del alquiler de la moto prestada.

- [ ] 🧑 **(1-dic) 14 EDICIONES VIEJAS DE DEUDAS QUE DEJARON MENOS ABONADO — revisarlas con el dueño.** Medido el
  7-nov: de 110 ediciones a mano, 15 dejaron menos abonado del que había ($1.521.500); la DPU50I fue pacto. Quedan
  14; la más grande es JAIRO (RLI14H, $380.000, ANGELA el 18-sep), que parece una corrección a propósito. De cada una
  hay que saber si fue pacto, cifra migrada corregida o cobro doble. Lista en la memoria `editar-deuda-borra-abonos`.
  Con la pestaña nueva, la ventana de editar ya avisa antes de borrar abonos.
  **9-dic (D-106, mig 240):** desde ahora solo el dueño puede editar o borrar deudas, así que no salen casos nuevos.
  El patrón que más perdía abonos: borrar la multa para poder entregar la moto y volverla a crear a mano minutos
  después (DQF58I 18-nov, RMM66H 30-oct y 4-dic). Ya no se puede: la multa se cobra o se le pide al dueño.
  **11-dic:** RMY17H ($5.000, 31-ago) resuelta: se le devolvieron como saldo a favor (ver el P0 del saldo a favor).
  Quedan 13.

- [ ] 🧑 **(Oficina) BRADER GUZMAN WATSON (YAL65H, LIQ-0078): mostrarle su estado de cuenta y que firme.**
  Su liquidación ya dice **−$237.500** (recalculada el 8-oct con D-046). El PDF de dos hojas que lo explica
  está en `docs/estados-de-cuenta/` (no se sube). Si la policía le quitó la moto ANTES del 26-sep, con esa
  fecha se recalcula y le baja (hoy se le cobran 6 días, del 21 al 26 de sep, $186.000).

- [ ] 🧑 **El 28-sep ZALA mandó el mensaje de mora a 4 clientes que estaban al día**: JORGE LUIS
  TOVAR (dos veces), ORLANDO BARRERA, WALTER BAHOQUE y WILLINGTON GARCIA. Era el defecto de las
  semanas rodadas (D-028, ya arreglado). El dueño decide si se les aclara.

- [ ] 🧑 **NÓMINA: los 63 atrasados de BRANDON** (~$330.750) sin verificar, y **nadie ha cerrado
  una semana todavía** — el primer cierre es **irreversible**.

- [ ] 🧑 **Punto 2 de la nómina:** si la semana de una moto guardada debe tener precio propio en vez
  de seguir pegada al atrasado. Abierto desde el 1-sep.

- [ ] 🧑 **ZALA:** que Meta apruebe las 10 plantillas · *(la llave subió a P0)* ·
  formato de la plata.
  *(13-nov: a WILINTON le fallaron 55 mensajes por «falta la plantilla»; ver el bloque del 13-nov.)*

- [ ] 🧑 **Probar con gente real:** Mi Día con un SUBADMIN · los avisos push en un Android ·
  el rol ANALISTA · el portal del SOCIO · los pasos 3 a 6 del wizard en una entrega de verdad.

- [ ] 🧑 **Avisarle a quien registra clientes** del selector *"¿Alguien del equipo lo trajo?"*: si
  nadie lo marca, esos $30.000 de comisión no se pagan y nadie se entera.

- [ ] 🧑 **45 motos guardadas, 463 días sin producir.** Que el sistema exija gestionarlas.

- [ ] 💻 **Verificar en el navegador el cambio de moto / graduación** (migs 114+115, nunca se
  probó): la partitura de **GEOVANNY**, los rodares de **JUAN CARLOS** y **WILLINGTON**, y que
  **ADOLFO** aparezca listo para graduar. → [[graduacion-cambio-moto-flujo]]

- [ ] 🧑 **DQF56I sigue sin devolverse** — anotado el 7-sep en el módulo de taller y nunca cerrado.
  → [[taller-trabajo-y-cobro]]

- [ ] 🧑 **Decisiones sueltas:** 3 deudas `tarifa_atrasada` ambiguas · 6 convenios con sobrante ·
  grupo USADAS sin cuenta bancaria · $152.000 de IEW38I · si `cuentas_bancarias` debe verla el
  SUBADMIN/VISITADOR · la multa cuando hay que salir de la ciudad (valor distinto, sin dónde
  ponerlo) · avisar a los 7 del convenio inflado, a NESTOR (YAL67H) y a JORGE BELLO (RLT88H).

- [ ] 🧑 **Cabo de `fuente_llegada`:** ver si hay clientes con el nombre del cobrador SOLO en ese
  campo y que por eso no se cobran.

- [ ] 💻 📋 **Historial de visitas ya pagadas.** Ver qué visitas se pagaron en la nómina y en qué
  semana, para que no se paguen dos veces. ⚠️ **Por definir:** ¿una pantalla aparte, o una columna
  en el desprendible que ya existe?
  *(19-nov, en la lista del dueño: «que ya salgan pagas las visitas y los referidos que ya se pagaron, para que no
  sigan saliendo ahí como pendientes por pagar». Va con la memoria `referidos-visitas-pagado-nomina` del 17-nov:
  aprobado leerlo del «Cerrar y pagar»; faltan 3 preguntas.)*

- [ ] 🧑 📋 **Cambios de contrato Semanal → Quincenal** — IEW83I (JHON FREDDYS SANCHEZ), XZI08H
  (AILTON UCHIRODRIGUEZ), DQL82I (AGUSTIN TOVAR), RML41H (ALVARO WILCHES).
  🔴 **PARQUEADO por decisión del dueño (19-sep):** *"hay que pensarlo mejor por temas de firmas"* —
  cambiar la forma de pago cambia lo que el cliente firmó. Además mueve todo su calendario de cobro
  (la quincena no son dos semanas: son 15 días con dos fechas fijas del mes).

---

## P3 — Módulos por construir

- [ ] 💻 **(31-dic) BONO DE FIN DE AÑO DE LOS SUPERVISORES 2027: QUE EL SISTEMA LO VAYA CALCULANDO Y GUARDANDO CADA
  SEMANA** (pedido del dueño el 31-dic: «para después hacerlo o implementarlo para el siguiente año y que vaya guardando
  todo para que no se pierda ninguna información»). La regla es la D-123 (30-dic): por moto, según el % de semanas
  pagadas completas y a tiempo cada mes ($0 · $3.000 · $4.000 · $5.000), «pagó su semana» como en la nómina y el %
  del mes leído con un decimal.
  - **Por qué hace falta:** el bono de 2026 se reconstruyó al final del año, en el navegador, con el código de la nómina
    del 30-dic. Antes del 22-ago no había con qué medir, y en agosto y septiembre hubo motos sin un supervisor seguro.
    Si la cuenta de cada semana se guarda cuando la semana termina, al final del año solo se suma y no se pierde nada.
  - **Lo que ya existe y podría servir (sin medir para esto):** los cierres de nómina guardan sus renglones desde el
    14-dic (D-122), y la evaluación semanal guarda la foto de la cartera de cada día (`cartera_del_dia`, migs 224 y
    241).
  - **Cómo se hizo en 2026, para repetirlo a mano si no está listo:** memoria `bono-fin-de-ano-supervisores-30dic`. El
    programa del PDF y los datos están en Club Moteros - Documentos › 2 Supervisores › «2026-11-13 Programa que hace
    las hojas (no se entrega)».
  - ⚠️ **Por definir con el dueño antes de construir:** si la regla sigue igual en 2027 (escalones, desde qué semana, el
    supervisor que entra a mitad de año), quién lo ve en la app y si cada supervisor ve cómo va mes a mes. Cuando toque,
    se propone con dibujo y plan.

- [ ] 💻 **(1-dic) EL RASTRO DE LAS RECOGIDAS, LAS ENTREGAS Y LOS ACUERDOS** — la otra mitad del pedido de SAMIR
  («cuando pasan a algún otro lado ya no se puede ver el historial»). El dueño eligió hacer primero las deudas y esto
  aparte. Sin diseño.

- [ ] 💻 **(1-dic) QUITAR UNA DEUDA YA PAGADA, Y QUE SU PLATA VUELVA A SALDO A FAVOR** — hoy no hay botón: a SAMIR se le
  hizo con SQL. Va junto con guardar con qué pago se pagó cada deuda (hoy no se sabe, y por eso la historia nueva no
  lo dice). «Aparte, después» (decisión del dueño, 1-dic).

- [x] 💻 **«EVALUACIÓN» SEMANAL DE SUPERVISORES DENTRO DE LA APP** (pedido del dueño el 18-nov: «que se pueda sacar
  semana a semana desde la app», «igual a ese y que podamos seguirlo mejorando»). Es el
  PDF del 18-nov (`Club Moteros - Documentos › 2 Supervisores › 2026-11-18 Resumen evaluacion de cartera`) hecho
  pantalla: Reportes → Equipo → «Evaluación», con la cuenta en la base (una función por lunes, mig 224) leyendo las
  fotos de `cartera_del_dia`. Propuesta, dibujo, lista de «terminado» y decisiones en la memoria
  `resumen-evaluacion-supervisores-18nov`. Ya decidido: la ven solo ADMIN_PRINCIPAL y ADMIN (D-093, también en la
  base); sus cifras no van al diccionario de ZALA; «por confirmar» solo en la semana en curso.
  🔨 **18-nov: la mig 224 (`evaluacion_semanas()` + `evaluacion_semana(lunes)`) escrita y CORRIDA** por el dueño
  (verificación: 2 filas, las dos con `true`); el archivo sin commit. **Sigue:** (2) llamar la función desde la app
  con la sesión del dueño para las semanas del 9 y del 2 de noviembre y compararla contra el PDF hasta que cuadre al
  peso · (3) la pantalla · (4) tsc + build + test + 375 px. No publicar hasta que el dueño diga.
  Después, en un paso aparte: anotar en `pagos` la hora de cada confirmación.
  🔴 *(19-nov, el dueño, marcado «Importante»: tener en cuenta los pagos ingresados sin confirmar en las evaluaciones
  de resultado → ver la lista del 19-nov, abajo. Cambia cómo se cuenta «completó la semana»: decidirlo antes de la
  pantalla.)*
  🔨 *(25 al 27-nov)* La 224 ya cuadra con el PDF del 18-nov, pero tiene 2 defectos:
  - las inmovilizadas se cuentan por contrato y no por placa (la XZO72H salía doble);
  - los días y la deuda por placa tienen que salir solo del contrato que está en la calle (RLZ98H; DQL71I tomaba la
    deuda del contrato viejo).

  Por eso está la **mig 229 (`229_evaluacion_por_placa.sql`), escrita y SIN correr**. **Sigue:**
  (1) el dueño la corre;
  (2) comparar contra la 224;
  (3) corregir el PDF del 25-nov: en «Inmovilizados de semanas anteriores» de BRANDON para la semana 16-22, 9 pasa a 8.

  Ojo: en la foto de cartera del 26-nov WILSON sale «retenida» con BRANDON, porque se lo recogió por error (P1,
  arriba), y eso se va a ver en la semana 23-29.

  ✅ **1-dic: informe de la semana 23-29 hecho con el método de siempre.** PDF en `2 Supervisores › 2026-12-01 Resumen
  evaluacion de cartera` (10 hojas + el formato en blanco); programa `hacer-resumen-evaluacion-1dic.py` y cifras en
  `evaluacion-1dic-datos.json`, en la carpeta del programa. Las dos correcciones de la 229 van en el programa (no en la
  base), sin contar lo del error de la RLZ98H. El (3) ya va: la semana 16-22 sale con el 8; «Pagos por confirmar» de
  ÁLVAREZ en 0, porque la IGN01I ya se confirmó. El PDF del 25-nov no se volvió a sacar. Mejoras que pidió el dueño
  (la pantalla también tiene que traerlas): **«semanas seguidas»** (cuántas semanas lleva cada placa en la lista de no
  recogidas) y **las transferencias de la semana que el domingo todavía no estaban en el sistema** (filas debajo de
  «parcial», de «no pagaron» y del %, y una columna en la lista). Resultado: **64 %** (57 la semana anterior), 73 %
  contando esas transferencias.

  ✅ **11-dic: entrega 2 PUBLICADA (D-109).** Mig 241 corrida (con el visto bueno del dueño): `evaluacion_semana`
  suma las transferencias que la foto del domingo no tenía y las semanas seguidas de cada placa; lo de antes quedó
  idéntico en las 10 semanas (la prueba de la migración lo comprobó). En pantalla, celular e informe impreso: filas
  azules debajo de «parcial», «no pagaron», el % y «no se recogieron», y en la lista las semanas seguidas («7+» si
  viene de antes del 12-oct) y la transferencia, con «pagaba todo». **Semana 23-29 contra el 1-dic:** mismas 92
  placas, mismas semanas seguidas y misma deuda; 5 placas traen más transferencia por 6 pagos registrados DESPUÉS de
  sacar el informe (1-dic 1:32 p. m.): YAL55H $120.000, IEW60I $53.000, DPU52I $56.000, IGC61I $55.000 y RML46H
  $100.000 = $384.000 ($4.097.000 hoy contra $3.713.000). Por la IGC61I (fecha 29-nov, registrada el 4-dic) BRANDON
  pasa de 26 a 27 parciales y de 10 a 9 sin pagar. **Medido:** cada semana entran después de la foto entre $1 y $13
  millones en transferencias (casi todas registradas el lunes); $80,8 millones en las 10 semanas.
  **Queda (no aprobado):** guardar la hora en que se confirma cada pago (la «mejora 3»).

### Lista del dueño del 9-dic — lo nuevo (cada una se explica cuando toque hacerla)
El dueño la pasó el 9-dic: «anota estos pendientes también para hacerlos y dejarlos como los demás para ir definiendo y
desarrollando lo más pronto posible». Venía con la foto de la hoja a mano del 19-nov, mandada por tercera vez. No trae
puntos nuevos: todos ya están en la lista del 19-nov, abajo. Dos puntos de la lista del 9-dic ya estaban anotados y lo
nuevo se agregó en su sitio: el inventario de llaves y tarjetas (lista del 19-nov) y el taller (lista del 10-nov).

- [ ] 💻 **Recordatorios y mensajes masivos a los clientes: información periódica y recordatorio de las citas que se
  les hacen.**
  - Lo que hay hoy: los cobros por WhatsApp salen uno por uno desde Cartera. Los envíos masivos están apagados en ZALA,
    y el botón «enviar a todos» se quitó el 17-nov a pedido del propio dueño («que lo hagan manualmente», D-092).
  - Para escribirle a un cliente que no ha escrito en las últimas 24 h, Meta pide una plantilla aprobada.
  - Hay que revisarlo contra la Ley 2300 (memoria `revision-ley-2300-cobro`).
  - ⚠️ **Por explicar cuando toque:**
    - qué información periódica se manda y cada cuánto;
    - qué son «las citas» (¿la visita, el taller, la entrega, la firma, la oficina?) y con cuánta anticipación se
      recuerdan;
    - si sale por ZALA o desde la app;
    - y cómo encaja con la decisión del 17-nov.
- [ ] 💻 **Unir la plataforma del GPS con MotoGestión: un informe de qué motos están reportando y cuáles no, y la base
  para automatizar cosas desde MotoGestión más adelante.**
  - Hoy no hay conexión con el proveedor del GPS: la sirena solo deja registro. Ver «GPS real: sirena y apagado
    remoto», más abajo en esta misma P3, que necesita el mismo puente.
  - Se cruza con las «señales de empeño» de CLAUDE.md (dispositivo sin reportar).
  - ⚠️ **Por explicar cuando toque:**
    - qué plataforma de GPS se usa y si deja sacar sus datos (por conexión directa o con un archivo que se pueda bajar);
    - qué cuenta como «no reporta» (¿cuántas horas sin señal?);
    - quién mira el informe y qué hace con él;
    - qué automatizaciones se quieren después.
- [ ] 💻 **Informe de las motos en bodega: cuántas hay de verdad, en qué estado están, por qué o para qué están ahí y,
  las que están en taller, hacia dónde van cuando salen.**
  - `motos.ubicacion_fisica` no sirve para esto mientras siga desactualizada: el 24-nov, 201 motos con cliente decían
    «bodega». Es el ítem «La ubicación física de las motos está desactualizada», en la lista del 10-nov.
  - El taller ya guarda a dónde va la moto al finalizar (`DestinoAlFinalizar` en `useTaller.ts`).
  - Desde el 4-dic, la orden se marca «lista para salir» o «lista para liquidar» (D-100).
  - Va junto con la ubicación física y con los stickers (punto siguiente).
  - ⚠️ **Por explicar cuando toque:**
    - qué cuenta como «en bodega» (¿Disponible, retenida, taller, garantía, fiscalía, tránsito?) y cuáles son los «por
      qué» posibles;
    - si va en pantalla o en papel para imprimir;
    - cada cuánto se compara contra lo que hay de verdad en la bodega.
- [ ] 💻 🧑 **Diseñar stickers para las motos.** Son dos:
  - (a) uno que diga que la moto ya tiene el GPS instalado;
  - (b) uno para cuando entra a bodega o a taller, que diga de dónde viene, qué proceso va a llevar y a dónde va al
    final.

  Para el (b) ya existe la etiqueta de bodega del 5-nov: un formato en blanco, 9 por hoja carta, que se marca con X.
  Su generador está en `docs/etiquetas-bodega/` (memoria `etiquetas-bodega-formato`), y el (b) puede salir de ahí.
  ⚠️ **Por explicar cuando toque:**
  - el tamaño y el material (¿adhesivo que aguante sol y lluvia, o papel?) y dónde va pegado;
  - qué datos lleva cada uno, y si lleva la placa o un código para escanear;
  - si se llena a mano o lo imprime la app con los datos de la moto.
- [ ] 💻 **Informe de SOAT y tecnomecánica para imprimir los lunes y revisar cada semana: los vencidos y los próximos
  a vencer, para comprarlos a tiempo.**
  - Lo que hay hoy:
    - Reportes ya tiene las listas «vencidos», «por vencer en 30 días» y «sin fecha de SOAT» (`ReportesView.tsx`
      ~1160);
    - Alertas tiene la pestaña «SOAT / Tecno»;
    - sin el SOAT y la tecno al día no sale ninguna moto (28-oct).
  - Falta la hoja para imprimir y la tarea de los lunes.
  - Ojo: el 22-sep había 97 motos sin fecha de SOAT (`docs/PLAN-COMPLETAR-DATOS.md`), y sin esa fecha el informe sale
    corto.
  - ⚠️ **Por explicar cuando toque:**
    - con cuántos días de anticipación se avisa;
    - qué columnas lleva;
    - quién lo recibe y quién marca que ya se compró;
    - si la tarea le aparece a alguien en la app los lunes.
- [ ] 💻 **Informe y tarea: los contratos a los que les faltan 2 meses para terminar, para pedirles los documentos del
  traspaso.**
  - Lo que hay hoy:
    - el aviso «Traspaso» en Alertas y en la campana (`traspaso_proximo`);
    - el Panel del día, que cuenta los «contratos que terminan en menos de 2 meses» (`PanelDelDia.tsx`).
  - Falta la lista para trabajar (quién es, cuándo termina, qué documentos le faltan) y la tarea de pedirlos.
  - Ojo: el contrato termina cuando se pagan todas sus semanas, no en una fecha (libro de cajas), y
    `fecha_fin_contrato` es solo informativa. Un cliente atrasado termina después de su fecha. Antes de construir,
    revisar cómo cuenta hoy el aviso `traspaso_proximo`.
  - ⚠️ **Por explicar cuando toque:**
    - qué documentos se piden para el traspaso;
    - quién los pide y quién los recibe, y dónde se suben;
    - si los 2 meses se cuentan por la fecha o por las semanas que le faltan pagar.

### Lista del dueño del 19-nov — lo que no estaba anotado (cada una se explica cuando toque hacerla)
El dueño la pasó el 19-nov: «déjalo como un bloque aparte las que no estén ya repetidas, para irlas explicando cuando
toquen hacerlas». Las de su lista que ya estaban se anotaron en su sitio: la ubicación en la visita (abajo, lista del
10-nov), Johan (abajo) y las visitas y referidos ya pagados (P2, «Historial de visitas ya pagadas»).

- [ ] 🧑💻 **Registro de quién tiene la moto grande.** Desde la semana del 23-nov, quien tenga la moto grande responde
  por lo que le pase y por el estado en que la reciba. ⚠️ **Por explicar cuando toque:** qué es «la moto grande», si
  el registro va en la app o en papel, y cómo se anota el estado en que se recibe.
- [ ] 🧑 **Seguimiento de los casos más graves con cada supervisor: WILINTON y CARLOS ARIZA.** ⚠️ **Por explicar
  cuando toque:** cuáles son «los más graves», cada cuánto se revisan y si es una reunión o algo en la app. Puede ir
  junto con «El formato de los más buscados» (lista del 10-nov).
- [ ] 🧑 **Ajustar todas las cuentas de Google, la información personal de SERGIO y lo que debe tener «el otro».**
  ⚠️ **Por explicar cuando toque:** qué cuentas, qué hay que ajustar en cada una y quién es «el otro».
- [ ] 🧑💻 **Inventario de llaves y tarjetas:** saber cuáles se tienen hoy y cuáles no. ⚠️ **Por explicar cuando
  toque:** si son las llaves y las tarjetas de propiedad de cada moto, y si va en la app (un dato por moto) o en una
  lista aparte. *(9-dic, el dueño lo volvió a pedir: «me imagino que ya esto será de manera presencial con los
  funcionarios». O sea, el conteo se hace en persona con ellos. La app ya tiene el módulo «Tarjetas y Llaves», para
  préstamo y control (`TarjetasLlavesView.tsx`). Por explicar: si el resultado del conteo se anota ahí.)*

*De la hoja a mano que mandó el mismo 19-nov.* *(23-nov: la volvió a mandar en foto, sin puntos nuevos; el primero
ya lo tiene marcado ✓ en la hoja. 9-dic: la mandó otra vez, igual, con la lista del 9-dic, arriba.)* El primer punto de la hoja, «Módulo de confirmar visitas (si no, no
se paga)», ya estaba: es la regla que se anotó en «Confirmar dónde duerme la moto» (lista del 10-nov), y tiene que ver
con «Módulo de visitas por confirmar» (más abajo).
- [ ] 🧑💻 **Análisis del cliente al hacer la visita (proceso de selección).** ⚠️ **Por explicar cuando toque:** qué se
  analiza, quién lo hace y si cambia cómo se aprueba la visita. Va junto con el punto siguiente.
- [ ] 💻 **Preguntas nuevas en la visita:** si sabe manejar moto y si tiene licencia, hace cuánto maneja moto, cuánto
  tanquea («definir mejor», dice la hoja) y cada cuánto la lava. ⚠️ **Por explicar cuando toque:** si van dentro de
  la entrevista que ya tiene la visita (`visitas.entrevista`) y cuáles son obligatorias.
- [ ] 🧑💻 **Al recibir los documentos, avisarle al cliente que se le puede cobrar la visita si no sale favorable en el
  proceso de selección.** ⚠️ **Por explicar cuando toque:** si es un texto que dice el funcionario, un papel que firma
  el cliente o algo en la app, y cuánto vale la visita.
- [x] 💻 🔴 **IMPORTANTE: contar los pagos ingresados sin confirmar en las evaluaciones de resultado, y que los
  funcionarios los vean más claro y siempre a la vista.** Toca la «Evaluación» semanal (P3, arriba), que hoy solo
  cuenta lo confirmado: un pago que la oficina todavía no confirmó deja al cliente como si no hubiera pagado. Del
  pasado no se puede medir cuáles estaban sin confirmar, porque `pagos` no guarda la hora de la confirmación.
  ⚠️ **Por explicar cuando toque:** cómo se cuentan (¿como pagados, o aparte?) y dónde los ve el funcionario.
  🔨 *(1-dic, al hacer el informe de la semana 23-29)* Medido: el domingo en la noche **no quedó ninguna transferencia
  registrada sin confirmar**. Lo que falta ese día es plata todavía **sin registrar**: 48 transferencias ($3.713.000),
  casi todas del sábado en la tarde y del domingo. La oficina las registra el lunes (el domingo no trabaja; el sábado
  confirmó hasta las 2:51 p. m.). La hora de la confirmación se puede sacar de cuándo el pago llenó su semana
  (`cajas_llenadas.created_at`), pero solo para los pagos que llenan una semana. En el informe el dueño eligió verlas
  **aparte**, sin cambiar el % oficial; confirmar con él que la pantalla haga lo mismo.
  ✅ *(11-dic, D-109)* Confirmado y publicado: la pantalla también las muestra **aparte** (filas azules, «si se cuentan
  esas transferencias»); el % oficial no cambia. Cuentan las sin confirmar y las registradas o confirmadas después de
  la foto; solo transferencias.
- [ ] 🏢 ✅ **Fecha de nacimiento y edad de cada cliente — 22 años o más para ingresar (D-098, 3-dic).** PUBLICADO el
  3-dic, con la 233 corrida ese mismo día (columna, 2 frenos, anotada, 0 clientes de prueba): fecha obligatoria al
  registrar, freno a menores de 22 en la pantalla y en la base, edad en el panel y la ficha, el contrato y la cesión
  la exigen al que entra, y se quitó «Clientes» de Importación Excel. **Falta (oficina):** llenarles la fecha a los 6
  en camino antes de su contrato (Clientes → «Actualizar datos / documentos»): FABIO HERNANDEZ
  ORTIZ, HELLEN CASANOVA PITALUA, YORDAN DAVID ROCHA CORREA y YORDAN FELIPE BELTRAN REYES (aprobados), EMILIO ALMANZA
  ARRIETA (listo para visita) y EDINSON PARRA AMADOR (pendiente de evaluación). 🔴 **XAVIERJOSE JIMENEZ MORALES se
  coló:** su contrato se creó el 3-dic a las 4:22 p. m. y la 233 se corrió a las 4:35 p. m.; ya tiene moto (semanal,
  entregada el 3-dic) y nadie revisó su edad. Hay que mirar su cédula, anotar la fecha y, si tiene menos de 22, que
  el dueño decida (la regla no le aplica hacia atrás sola).

*Pedido por el dueño el mismo 19-nov, en el chat:* «desactivar que se puedan aprobar los clientes por excepción cuando
les falta un documento».
- [ ] 💻 **Quitar la aprobación de clientes por excepción cuando les falta un documento.** Hoy, en Clientes, a un
  cliente con documentos faltantes le sale el botón «Permitir continuar por excepción» (`ClientesView.tsx`); el
  ADMIN o el ADMIN_PRINCIPAL escriben un motivo y un plazo, y el cliente pasa a «Listo para visita» sin los papeles
  (`aplicarExcepcion` en `useClientes.ts`). La base solo deja hacerlo a esos dos roles (guardián de `clientes`, mig
  172). **Medido el 19-nov:** 42 clientes tienen la excepción puesta; a 36 ya se les venció el plazo para traer el
  documento; 31 están Activos (ya con moto) y 6 van en camino (registro, visita o aprobados). Para que no vuelva a
  pasar hay que quitar el botón Y cerrarlo en la base, porque la pantalla sola no protege (regla de las dos capas).
  ⚠️ **Por explicar cuando toque:** qué se hace con los 42 que ya la tienen (sobre todo los 6 que no tienen moto
  todavía), y si queda alguna salida para un caso de verdad urgente o ninguna. No confundir con la excepción de
  papeles vencidos de la MOTO al devolverla retenida (D-088, que es otro permiso).

### Lista del dueño del 10-nov (se hacen junto con los demás pendientes, después de la liquidación de la YAC80H)
*(23-nov: el dueño volvió a mandar en foto el papelito verde con tres de esta lista, que siguen en pie: adjuntar el
documento de garantía, el valor de la multa por inmovilización editable y el documento de recibido cuando se recibe
el vehículo.)*

- [ ] 💻 **Confirmar dónde duerme la moto: que le salga a quien HIZO la visita.** Pasa que una persona hace la visita
  y la visita está asignada a otra; la que fue no puede confirmar dónde duerme la moto. Hay que revisar en el código
  quién puede confirmar hoy (`visitas.asignada_a` contra `visitas.realizada_por`). ⚠️ **Por definir:** ¿la ven las
  dos personas, o solo la que la hizo? *(19-nov, el dueño agrega: «restricción de pago de visita si no se confirma la
  ubicación»: que la visita no se pague si no se confirmó dónde duerme la moto.)*
  🔨 **19-nov: definido y construido (D-094).** Solo la confirma quien la hizo, en el módulo «📍 Confirmar
  ubicación», y se le paga en la semana en que confirma; rige desde las entregas del 19-nov. Migración 225 corrida
  el 19-nov (antes y después: 234 en la cola, 29 avisos). Pantalla publicada el 19-nov (1bacaeb) y revisada en la
  app de internet. **Falta:** probarla con la primera entrega real (y que un supervisor no pueda confirmar la de otro) y decidir qué pasa con el pago si el
  administrador descubre que lo confirmado no era verdad.
- [ ] 🧑💻 **Usuario para Johan con accesos y vistas especiales.** Hay que definirlo en una sesión antes de crearlo:
  qué ve, qué puede hacer y qué rol le corresponde, o si hace falta uno nuevo. *(13-nov: sigue con 0 motos;
  primero decidir qué hace, ver el bloque del 13-nov arriba.)* *(19-nov, en la lista del dueño, debajo de Johan:
  **Motos** — de qué grupo es cada moto · **Contratos** — cuándo empezó y cuándo termina, para las entregas de
  repuestos · **Taller** — sacar las motos que están en taller y por liquidación · **Inmovilizaciones** — solo ver.
  Al hacerlo, confirmar que son sus accesos.)*
  🔨 *(23-nov, el dueño lo arranca: será **asistente administrativo**, con pocas secciones al inicio, y su propio
  usuario es para que **todo lo que haga quede registrado**. Funciones: (1) **entregar las motos que salen del
  taller**, pero solo las que un supervisor le habilite o le pida: en Motos le salen únicamente esas; (2)
  **referidos** como siempre; (3) **visitas** que se le asignen, y la visita la confirma (o le deja confirmarla) el
  supervisor. Pidió recomendaciones de otras funciones. Medido el 23-nov en el código: hoy es SUBADMIN con 0 motos, y
  un SUBADMIN con accesos recortados solo se recorta en la pantalla, no en la base (por eso el VISITADOR nació como rol
  aparte, mig 076); la única tabla de rastro es `contratos_auditoria` (ediciones de contrato); ya existe el módulo
  «Tarjetas y Llaves» (préstamo y control).)*
  🔨 *(24-nov, decidido por el dueño: (a) **rol nuevo, «auxiliar administrativo»**, no un SUBADMIN recortado; (b) de
  Inmovilizaciones ve **solo las que le digan o le dejen ver**; (c) **también recibe motos**, pero solo le aparece la
  que le asigne el supervisor de esa moto, el ADMIN o el ADMIN_PRINCIPAL; (d) el acta de entrega queda para cuando se
  haga bien el taller (ítem siguiente); (e) **le pueden pedir 3 entregas**: la que sale del taller a su cliente,
  la retenida que ya pagó y la prestada de reemplazo (la de cliente nuevo la hace solo el admin, sin Johan: el dueño
  lo corrigió el 24-nov); (f) **él no hace convenios ni rueda el
  tiempo**: eso lo deja listo antes el supervisor, que después la entrega él mismo o se la asigna al auxiliar, para que
  la entregue desde SU usuario y no tenga que usar el del supervisor; (g) **su visita la confirma el supervisor de
  esa moto**, con su propio acceso: a Johan le sale «te falta confirmar la ABC12D · la tiene asignada BRANDON» para
  que se la pida o se cuadren (por ratificar: se le paga a Johan en la semana en que el supervisor confirme). Quedan
  sin decidir: la lista diaria de lo que hizo. Tarjetas y llaves: **no, por ahora** (24-nov). (i) **Motos: le salen
  todas**, como lista con buscador, **sin totales ni cantidades**, solo para ver cierta información; la opción de hacer
  algo con una moto (entregar, recibir) se le habilita solo cuando un supervisor se la pide. El dueño confirmó el
  resumen completo el 24-nov. Memoria `usuario-johan-asistente`.)*
  🔨 *(24-nov, fase 1 construida, sin publicar: rol `AUXILIAR` en la pantalla y en la mig 226 (escrita, SIN
  correr). Ve solo 🏍️ Motos (todas menos vendidas: placa, grupo, marca, modelo, color y estado), 📄 Contratos (activos
  y suspendidos: placa, cliente, inicio y fin) y 🔧 Taller (órdenes abiertas, días y «Por liquidación»), sin plata, sin
  totales y sin botones; más 🏠 Mis visitas, 📍 Confirmar ubicación (solo las suyas) y su cuenta. Lo decidió el
  dueño el 24-nov: Confirmar ubicación sí, con solo las suyas; en Motos el estado y no la ubicación física, que está
  desactualizada (ítem siguiente). La 226 lo deja fuera de todas las tablas de `public` y cierra de paso el hueco
  de que cualquiera se marcara permisos de acción a sí mismo. tsc, build y pruebas en verde. **Falta, en orden:**
  (1) correr la 226 y comparar el resultado; (2) mirar las 3 listas con datos reales a 375 px; (3) publicar
  `manage-users`, que no acepta el rol nuevo hasta entonces (con permiso del dueño); (4) el dueño le cambia el rol
  en Usuarios; (5) probar con la sesión de Johan y ver que la foto de su primera visita real suba; (6) publicar.
  Las fases siguientes (entregar o recibir una moto que le habilite un supervisor, Inmovilizaciones «las que le
  dejen ver», referidos) quedan para después.)*
  🔨 *(24-nov, **cambio del dueño sobre lo de arriba**: en «📍 Confirmar ubicación» Johan **no marca ✓/✗**; sus
  visitas las confirma **el supervisor de esa moto** (el ADMIN o el ADMIN_PRINCIPAL si la moto no tiene supervisor),
  porque «siempre debe tener la ayuda de alguien que tenga acceso a verificar el GPS de esa moto». Johan ve quién la
  confirma y hace cuántos días espera, y tiene «📲 Pedírsela a BRANDON» (abre su WhatsApp con el mensaje escrito).
  El supervisor las ve **en un recuadro aparte** («De JOHAN · te toca confirmarlas · se le pagan a él»), separadas
  de las suyas; su lista vieja de 5 por día no se toca. ✓ → a Johan se le paga esa semana; ✗ → se le devuelve a
  Johan para que vaya al sitio real y lo documente. «¿Seguro?» en cada botón; el número rojo de Johan cuenta solo
  lo que él tiene que hacer; el jefe ve cuántas de Johan espera cada supervisor; la nómina nombra a quien marcó.
  Hecho en la 226 (puntos 9 y 10, con su prueba sobre una entrega real) y en la pantalla; tsc, build y 1.318
  pruebas en verde; mirado a 375 px con la vista del jefe. **El paso (1) de arriba es correr ESTA 226** (la copia
  que tenía el dueño en el portapapeles antes de las 4 p. m. del 24-nov es vieja). Ver D-095 (ajuste del 24-nov).)*
  🔨 *(26-nov, **taller de Johan — fase 1 APROBADA por el dueño, SIN construir**; irá en la mig 230 + pantallas.)*
  **Qué hace:**
  - Johan anota renglones de daño. Cada uno dice **quién paga** (cliente o empresa), con foto opcional y una nota
    de «qué encontró».
  - **«Lista para liquidar»:** los renglones del cliente pasan a `detalle_danos`/`costo_danos` y a
    `observaciones_taller` de la liquidación, solo si la liquidación está `en_taller`.
  - **«Lista para salir»:** UNA deuda `daño_vehiculo` registrada por Johan, y la orden pasa a «Listo para salida».
  - Los renglones de la empresa se suman a `taller.costo`.

  **Frenos:**
  - no se aceptan renglones del cliente en una moto sin contrato, con la liquidación ya calculada, o en una orden
    que ya tiene `deuda_id`;
  - después de «lista» todo queda bloqueado;
  - un doble clic crea una sola deuda.

  **Fase 2 (después):** ingresar y entregar motos cuando se lo pida el supervisor.
- [ ] 💻 **«Actualizar lugar» borra el sitio anterior.** Visto el 24-nov: al volver a documentar dónde duerme una
  moto, `contratos.guardado_lugar` se reemplaza entero y el sitio anterior (con su GPS, quién lo puso y cuándo) se
  pierde. Va contra la regla de «saber siempre de dónde viene». Por decidir con el dueño si se guarda la historia
  de sitios y dónde se muestra; no tocar sin plan.
- [ ] 💻 **La ubicación física de las motos está desactualizada.** Medido el 24-nov: 201 motos «Asignada» (con
  cliente, en la calle) dicen que están en «bodega», además de otras combinaciones que no cuadran entre el estado y
  `motos.ubicacion_fisica`. Por eso al auxiliar se le muestra el estado y no la ubicación. ⚠️ **Por decidir:** si la
  ubicación se pone al día sola cuando cambia el estado (entrega, recolección, taller), se limpia una vez a mano o se
  deja de mostrar; y quién la mantiene. Antes de tocarla, buscar en todo `src/` dónde se muestra y quién la escribe.
- [ ] 💻 **Las fotos del VISITADOR se perderían sin avisar.** Encontrado el 24-nov al revisar la 226: la foto de la
  visita y la del lugar de guardado se suben con «subir o reemplazar» (`upsert: true`), que según la documentación de
  Supabase pide también permiso de abrir y de cambiar el archivo, y las migs 161 y 162 le quitan esos dos permisos al
  VISITADOR. En la visita, si la foto falla la visita se guarda igual sin foto y nadie se entera (en el lugar de
  guardado sí sale el error y no se guarda). Hoy no hace daño:
  hay un solo VISITADOR (JULIO CÉSAR CORREA OSPINO) con 0 visitas. Para el auxiliar ya va resuelto en la 226 (abre y
  cambia solo lo que él subió a `visitas/` y `guardados/`). **Arreglo propuesto, sin aprobar:** darle al VISITADOR la
  misma regla, o subir sin `upsert`; y en la visita, avisar si la foto no subió en vez de seguir callada.
- [ ] 💻 **Quitarle al ADMIN registrar pagos en efectivo como si fuera la caja.** Pedido del dueño el 24-nov («vamos a
  quitar que el admin pueda recibir o ingresar pagos en efectivo como si caja lo recibiera»). Hoy SÍ puede: la acción
  `registrar_efectivo` está en el default del ADMIN en la pantalla (`lib/acciones.ts`, puesta el 15-sep: «Sergio sí
  puede») y en la base (`_acciones_default()`, mig 140), y la cuida el candado `trg_enforce_registrar_efectivo` (migs
  066 y 067). Para quitarla de verdad hay que tocar las dos capas y revisar si algún ADMIN la tiene puesta a mano en
  su lista de acciones. Contradice lo que dice CLAUDE.md («ADMIN… NO registra efectivo»), que el código nunca cumplió.
  ⚠️ **Por explicar cuando toque:** si también se le quita «aplicar saldo a favor» (va junto en el mismo default) y
  qué pasa con el cobro en campo, que el ADMIN sí hace y la SECRETARIA confirma.
- [ ] 💻 **Hacer o pulir todo el módulo de taller.** Pedido del dueño el 23-nov: «hay que hacer o pulir todo el tema
  de taller». Ya se sabe de: motos «en taller» que están en la calle y avisos de taller que no cierran (memoria
  `prestamo-dias-de-mas-y-taller-fantasma`), el trabajo y su cobro (memoria `taller-trabajo-y-cobro`), la DQF56I sin
  devolver (P2), y que la tabla `taller` y el INSERT/UPDATE de `motos` siguen abiertos a cualquier usuario con sesión
  (CLAUDE.md, RLS «pendiente deferido»). Se cruza con la entrega de motos de Johan, con el documento de garantía y con
  el acta de entrega y recibo (D-066). ⚠️ **Por explicar cuando toque:** qué falla hoy en el día a día del taller y
  qué hay que hacer nuevo. *(24-nov, el dueño: el acta de entrega y recibo (D-066) se publica cuando el taller quede
  bien hecho, junto con él.)* *(9-dic, el dueño lo volvió a pedir: «hacer o pulir toda la sección de taller». Desde
  el 4-dic ya está publicada la parte 1 del taller de Johan: la hoja de daños con quién paga, y la orden «lista para
  salir» o «lista para liquidar» (D-100, e0512a2). La parte 2, entregar y recibir motos, sigue sin definir.)*
- [ ] 💻 **El formato de «los más buscados».** Una lista de los más buscados, o sea, a quiénes hay que hacerles
  alguna gestión. ⚠️ **Por definir:** ¿es un papel para imprimir o una pantalla? ¿Quién entra a la lista (mora,
  recolección, moto sin ubicar) y qué datos lleva cada uno?
- [ ] 💻 **Adjuntar el documento de ingreso y de salida de garantía.** Cuando la moto entra o sale de garantía, que se
  pueda subir el papel. ⚠️ **Por definir:** ¿dónde se adjunta (la retención de la moto, la orden de taller) y quién
  lo sube?
- [ ] 💻 **Valor de la multa por inmovilización editable.** Hoy es fija en $30.000 (`MULTA_RECOLECCION` en
  `utils/inmovilizacion.ts`). Es la misma «multa cuando hay que salir de la ciudad» de las decisiones sueltas de P2.
  ⚠️ **Por definir:** ¿quién la puede cambiar, y si se pide el motivo?
- [ ] 💻 **El documento de recibido y de entrega de la moto** (cuando se recibe y cuando se vuelve a entregar). Es el
  **acta de entrega y recibo (D-066)**, que ya está construida hasta la fase 5 y sin publicar: ver el bloque de
  arriba («AL ARRANCAR») y la memoria `acta-entrega-recibo`. Falta la fase 6, que la revise un abogado y publicarla.

- [ ] 💻 📋 **EGRESOS, con detalles y evidencias** — diseñado, sin construir. Hoy la plata que SALE
  no se registra en ningún lado (se vio con ELKIN: no había forma de saber si se le entregó su
  saldo a favor). El dueño pide que lleve **evidencia adjunta**, no solo el monto.
- [ ] 💻 **INFORMES GERENCIALES** — diseñados, sin construir.
- [ ] 💻 **Aviso "salieron $X" en Caja** (no aprobado todavía).
- [ ] 💻 **GPS real: sirena y apagado remoto.** Hoy la sirena solo deja registro de la
  gestión (3 segundos simulados) y el apagado no existe. Las reglas ya están definidas en CLAUDE.md
  (sirena máx 5-10 s y solo con el vehículo detenido; apagado solo detenido, máx 1 hora). Falta el
  puente con el proveedor de GPS. *(Venía de la lista 'Pendiente' de CLAUDE.md, 24-sep.)*

- [ ] 💻 **Recibo como imagen o PDF con el logo.** Hoy el recibo se imprime en la térmica y se manda
  como texto por WhatsApp. ⚠️ Depende del logo, que todavía no existe. *(Ídem.)*

- [ ] 💻 **APK nativo con Capacitor.** Decidido en su momento: empaquetar apuntando a la web en vivo
  (no una copia local), así un cambio de código se refleja sin reinstalar. Solo haría falta para el
  lector de huellas en Android. *(Ídem.)*

- [ ] 💻 📋 **Logo e identidad de marca** (falta el logo) · **Rediseño visual, fase 3: Cartera**.

- [ ] 💻 📋 **Portal del SOCIO: número de motos y portafolio detallado.** Que el socio vea cuántas
  motos tiene y el detalle de su portafolio. ⚠️ **Por definir:** ¿qué cifras exactamente — solo
  cuántas motos y su estado, o también recaudo, mora y rentabilidad del grupo?

- [ ] 💻 📋 **Validar papeles.** Que alguien pueda marcar que los documentos de un cliente
  **fueron revisados y están correctos**, no solo que están subidos. Hoy el sistema sabe que el
  papel existe, pero no que alguien lo miró.
  ⚠️ **Por definir:** ¿quién valida (secretaria, admin), y qué pasa si un papel se rechaza?

- [ ] 💻 📋 **Módulo de visitas por confirmar.** Una pantalla con las visitas ya hechas que esperan
  que el admin las apruebe o rechace. ⚠️ **Por definir:** ¿es una pantalla nueva o le falta algo al
  panel de aprobación que ya existe en Clientes?

- [ ] 💻 📋 **Recordatorio de gestiones de los Sub Admin (hora y detalle).**
  ⚠️ **Por definir, y son dos cosas opuestas:** (a) un recordatorio **para ellos** —"te falta llamar
  a estos 5 hoy"— o (b) un registro **para el dueño**: a qué hora hizo cada gestión y con qué
  detalle, para revisarle el día.

- [ ] 💻 📋 **Total o proyección esperada.** Cuánto **debería** entrar esta semana o este mes si
  todos pagan, contra lo que de verdad entró. ⚠️ **Por definir:** ¿por semana, por mes, por grupo?

- [ ] 💻 📋 **Migración / base de datos local.**
  ⚠️ **Por definir, y cambia todo el trabajo:** ¿es un **respaldo** por si Supabase falla, o poder
  **trabajar sin internet** y sincronizar después? Lo primero es una tarea; lo segundo es un
  proyecto grande.

- [ ] **Módulo de grupos o portafolios** (desarrollo): crear, cambiar el color, apagar y encender grupos desde la
  app. **Diseño aprobado el 7-nov (D-067); nada construido.** Las decisiones y su porqué están en D-067; acá va el cómo.
  - **10-nov: el dueño pidió arrancarlo** (USADAS → CAPITAL MOTOS confirmado; el grupo nuevo lo crea él desde la
    pantalla, con su nombre y color). Se midió la base viva y el código y se cortó ahí; nada escrito. Lo medido y
    el diseño de la 217 están en la memoria `modulo-grupos-portafolios`. Cambia el plan de abajo: `profiles` no
    tiene regla de grupo viva, y hay dos tablas más con grupo que el plan no tenía: `caja_diaria` (10 filas) e
    `ingresos_no_identificados` (238). Antes de escribir la sección Grupos, mostrarle el dibujo al dueño.
  - ✅ **11-nov: la 217 CORRIDA y verificada** (`supabase/217_grupos_portafolios.sql`). La verificación dio lo
    esperado: 5 grupos (COSTA verde, OTRO gris apagado, PRADERA ámbar, RASTREADOR azul, USADAS naranja), 6 llaves,
    0 reglas viejas, 2 políticas, tiempo real y `zala.portafolios` legible; la prueba de adentro (14 pasos) pasó.
    Desde la app con la sesión del dueño, `grupos_uso()` da lo mismo que la base (COSTA 228 motos · PRADERA 56 + 2
    vendidas · RASTREADOR 102 · USADAS 14). Prueba espejo con el código de producción (HEAD): 362 contratos, **0
    diferencias**. Con el código del PC salen 155, todas de los campos del próximo pago: son del arreglo de la
    DPU45I sin publicar y de la 219 sin correr, no de la 217. Siguiente: el dibujo de la sección Grupos (mostrado
    el 11-nov) → las pantallas.
  - ✅ **11-nov: las pantallas y la sección Grupos HECHAS, sin publicar.** La lista y los colores salen de un solo
    lugar (`utils/grupos.ts`, `hooks/useGrupos.ts`, `components/SelectGrupo.tsx`, `components/SeccionGrupos.tsx` y 8
    colores en `index.css`, de día, de noche y al imprimir). Ya no quedan nombres de grupo escritos a mano en `src/`.
    La app ya no escoge RASTREADOR sola (moto nueva, socio, Excel, panel del socio). `manage-users` lee los grupos de
    la tabla (sin publicar). `tsc` limpio, 1.210 pruebas y build bien. Probado en el navegador a 375 px, de día y de
    noche: la sección cuadra con `grupos_uso()` y nada se desborda. **No se apretó «Crear grupo»** (lo hace el dueño).
    - ✅ **13-nov: PUBLICADO (7a98de7)**, solo grupos (Cartera 4 de 12 bloques, Motos 8 de 18; la DPU45I, el acta y
      el candado se quedaron en el PC). **La 218 CORRIDA** por el dueño: la verificación dio lo esperado y desde la
      app CAPITAL MOTOS sale violeta con sus 14 motos, 174 fotos, 1 cuenta y el premio; 0 «USADAS» en pantalla.
      Prueba espejo después de la 218: 154 diferencias, todas del próximo pago (DPU45I + 219), ninguna nueva.
    - ✅ **13-nov: `manage-users` PUBLICADA** (con permiso del dueño, desde su Chrome). Probada: la lista carga los
      15 usuarios y un socio con un grupo que no existe se rechaza con el mensaje nuevo, sin crear a nadie.
    - **Falta, en orden:** (1) el dueño crea el grupo nuevo; (2) las pruebas 7 y 8 de abajo (1 a 6 ya pasaron);
      (3) `CLAUDE.md` (la tabla de grupos dice USADAS) y `DICCIONARIO-ESTADOS`.
    - **Visto y sin tocar (13-nov):** `ImportacionView.tsx:42` traduce «USADAS CLUB» a USADAS, que ya no existe: un
      Excel viejo con «Usadas Club» se rechaza con el aviso de los grupos que hay.
    - **Visto y sin tocar:** en Cobro Diario, `grupoDePagoCaja` no recibe `tipo_registro` y en Caja sí, así que el
      alquiler de una prestada puede caer en un portafolio en Cobro Diario y en otro en Caja. Es de antes.
  - **218 escrita, sin correr** (`supabase/218_usadas_pasa_a_capital_motos.sql`): revisa antes (existe la 217, existe
    USADAS, no existe CAPITAL MOTOS, el violeta está libre, ningún socio es de USADAS), cuenta antes y después (motos,
    fotos, cuentas, premios, abonos, cajas, ingresos, contratos vivos) y se deshace si no cuadra; cambia el nombre y
    el color, el nombre dentro del reparto del premio (la plata no) y deja 2 filas en el historial. Si queda USADAS en
    una columna de grupo, se deshace; si queda dentro de un JSON, solo avisa. Medido hoy: 14 motos, 148 fotos, 1
    cuenta («Llave de Breve») y 1 premio (COSTA $40.000 + USADAS $20.000).
  - **Cuándo:** después del bloqueo del efectivo (D-065) y del acta de entrega (D-066), ya en el otro PC. No publicar
    lunes ni miércoles antes de las 6 p. m.: toca Caja y Cobro Diario.
  - **Antes de editar:** confirmar con el dueño que ningún otro trabajo está tocando los mismos archivos. Se cruza con
    el acta en `MotosView.tsx` y con el efectivo en `CobrosView.tsx` y `CobroDiarioView.tsx`. Las líneas de abajo son
    del 7-nov: buscarlas de nuevo antes de editar.
  - **Base, migración 217 (el módulo):**
    - tabla `grupos` (`codigo` = el nombre corto, `color`, `activo`, `created_at`, `creado_por`) con COSTA, PRADERA,
      RASTREADOR y USADAS prendidos y OTRO apagado, y tabla `grupos_historial` (quién, cuándo, qué, antes, después);
    - las reglas fijas pasan a llave hacia `grupos(codigo)` con `on update cascade`: `motos_grupo_check` (038),
      `profiles_grupo_check` (014; antes, ver con una consulta de solo lectura cuál está viva, porque la de la 010 no
      tenía USADAS) y la de `abonos_base.grupo` (091). `cuentas_grupos_validos` (080) pasa a un disparador;
    - 4 funciones solo para el Administrador principal, con candado `for update` y su fila en el historial en el mismo
      paso: crear, editar (el color siempre; el nombre solo si el grupo está vacío), apagar (0 motos en la empresa) y
      encender. La regla del nombre también va en la base: hasta 14 caracteres, mayúsculas, letras, números y un
      espacio entre palabras, sin `;` ni `:` (el filtro que va de Reportes a Cartera los usa de separador:
      `ReportesView.tsx:1780,1875`, `CobrosView.tsx:1382`, `MotosView.tsx:265`);
    - lectura: el personal ve todos los grupos; el SOCIO, solo el suyo; el historial, solo el Administrador principal;
    - ZALA: vista `zala.portafolios`, permiso a `zala_lector` y sus filas en `zala.diccionario`. Las dos filas que hoy
      listan los 4 grupos fijos, ('cliente','grupo') de la 126 y ('cuentas_pago','grupo') de la 200, pasan a decir
      «los de zala.portafolios»;
    - conteo de motos y contratos vivos por grupo antes y después, en el mismo paso; si no coincide, se deshace;
    - no cambian: `mi_grupo()`, `mis_*_socio()`, las políticas del socio, el disparador de la 031, `handle_new_user`,
      `zala._corte_migracion` ni `CORTE_POR_GRUPO` (USADAS no tiene fecha de corte propia).
  - **Base, migración 218 (USADAS pasa a CAPITAL MOTOS):** 🎨 **y su color pasa de naranja a violeta (D-074, 11-nov)**,
    con su fila «color» en el historial. El nombre cambia en `grupos` (llega solo a sus 14 motos),
    en su cuenta (`array_replace`), en `cartera_del_dia` (96 filas al 6-nov; crecen cada día) y en el premio de
    referidos ya entregado (solo el nombre; la plata no). Fila en el historial y conteos antes y después. Después:
    prueba espejo, `CLAUDE.md` (la tabla de grupos y la fila de grupos válidos en ERRORES PASADOS) y
    `docs/DICCIONARIO-ESTADOS.md`.
  - **Servidor:** `supabase/functions/manage-users/index.ts:17` tiene `GRUPOS_VALIDOS` fijo; pasa a leer los grupos
    prendidos. Volver a publicarla (`supabase functions deploy manage-users`) con permiso del dueño.
  - **Que la app no escoja un grupo sola** (hoy pone RASTREADOR): moto nueva sin grupo puesto
    (`MotosView.tsx:243,668`); en el Excel, un grupo que no existe rechaza la fila con el motivo
    (`ImportacionView.tsx:195`); socio nuevo con grupo obligatorio (`UsuariosView.tsx:115,180,410`,
    `ConfiguracionView.tsx:115,331,359`); un socio sin grupo ve un aviso en vez de RASTREADOR (`SocioDashboard.tsx:89`).
  - **Pantallas (unos 20 archivos):**
    - tipos: `hooks/useMotos.ts:12`, `contexts/AuthContext.tsx:9`, `hooks/useCuentasBancarias.ts:31-33`;
    - colores: `styles/shared.ts:82-85`, `utils/exportar.ts:37`, `pages/FichaMotoView.tsx:32-34`;
    - listas y filtros: `MotosView.tsx:243,351,668,720-724,1149-1153` · `ClientesView.tsx:717` ·
      `ContratosView.tsx:215` · `CobrosView.tsx:1392,4214` · `CobroDiarioView.tsx:50-51` · `CajaView.tsx:23,612` ·
      `DashboardView.tsx:158` · `HistorialPagosView.tsx:19-23` · `ReportesView.tsx:92-94` ·
      `ImportacionView.tsx:15,40-42,166,195` · `ConfiguracionView.tsx:39,115,170-173,331,359,483-486,701` ·
      `UsuariosView.tsx:13,115,180,227-230,410,565-568` · `SocioDashboard.tsx:39-43,89,180` · `App.tsx`;
    - nuevos: `utils/grupos.ts` (con sus pruebas), `hooks/useGrupos.ts` y `components/SeccionGrupos.tsx`, la sección
      Grupos de Configuración, solo para el Administrador principal. Mientras se escribe el nombre, muestra la placa
      con el nombre debajo;
    - no se tocan `Placa.tsx`, los documentos, los recibos, la nómina ni el tiquete: imprimen el grupo de la moto, y el
      grupo ya es el nombre. Medido el 7-nov con el componente real: las 402 placas chicas miden de 66 a 87 px y
      CAPITAL MOTOS, debajo, mide 80.
  - **Orden:** la 217 → las pantallas leen la lista → la sección Grupos con «Crear grupo» → la 218 → las pruebas.
  - **Qué se ve distinto:** un solo color por grupo en todas partes (cambian Caja Diaria y Cobro Diario); orden
    alfabético en todas partes (cambian Reportes y el selector de socio); «Club Moteros Costa» y «Costa» pasan a decir
    COSTA; la sección Grupos; y, después de la 218, CAPITAL MOTOS en vez de USADAS. Ninguna cifra de plata cambia, ni
    lo que ve cada socio.
  - **Terminado** (las 8 pruebas que aprobó el dueño):
    1. `tsc --noEmit`, `npm run build` y `npm test`: 0 errores; todas las pruebas pasan, también las nuevas.
    2. Los nombres de los grupos escritos a mano en `src/`, sin contar las pruebas: 0, salvo la fecha de corte de
       `useContratos.ts`.
    3. Conteo antes y después de la 217: las mismas motos y contratos vivos por grupo.
    4. Las 4 funciones, con un bloque de prueba que se deshace solo: crean, cambian el color, no dejan renombrar un
       grupo con motos ni apagarlo, encienden, y rechazan a quien no sea Administrador principal.
    5. Después de la 218: 0 filas con USADAS fuera del historial; las 14 motos, la cuenta, las fotos y el premio con
       el nombre nuevo.
    6. Prueba espejo de ZALA después de la 217 y de la 218: 0 diferencias.
    7. Pantallas a 375 px, de día y de noche: el grupo nuevo aparece en Motos, Usuarios, Cuentas, Caja, Cobro Diario,
       Cartera, Reportes y Panel, y las sumas dan el total.
    8. Contraste y desborde con las pruebas del kit de diseño: los 8 colores pasan y nada se sale a 280, 320 ni 414 px.

    No se puede probar desde una sesión: entrar como un socio de verdad.
  - **Queda aparte:** cambiar una moto de grupo sigue sin dejar rastro y se lleva su historia en los reportes. Y si
    algún día se renombra RASTREADOR, su fecha de corte del 6-jul está atada al nombre en `useContratos.ts:145` y en
    `zala._corte_migracion` (126:371): se mueven juntas, se corre la prueba espejo y se actualizan las pruebas de
    `corteMigracion.test.ts` (medido el 7-nov: 63 de sus 91 contratos vivos usan ese corte; hoy ninguno cambiaría de
    cifra).

---

## P4 — Limpieza y optimización

- [ ] 💻 **(12-dic) `npm run cierre` dice «pruebas en verde» aunque haya archivos de prueba que no cargaron.** Solo lee
  la línea «Tests N passed (N)». En una copia de trabajo sin `.env`, 16 de 82 archivos no cargaron («supabaseUrl is
  required») y el cierre dijo «1130 pruebas en verde» (eran 1.336). Arreglo: leer también la línea «Test Files» y
  marcar ❌ si alguno falló. Mientras tanto, en una copia de trabajo hay que copiar antes el `.env` de la principal.

- [ ] 💻 **(11-dic) EL RESPALDO DE LA MEMORIA COPIA DE UNA CARPETA VIEJA** (sin aprobar). `npm run cierre` llama a
  `motogestion/scripts/respaldar-memoria.mjs`, que si existe la carpeta `memoria-claude/` (la del disco P:, quieta
  desde el 30-oct) copia de ESA y no de la memoria que se usa hoy (`~/.claude/projects/…/memory`). Medido el 9-dic:
  la viva tiene 216 archivos, la vieja 142 y `docs/memoria/` 181; `MEMORY.md` de la viva 129 líneas, el respaldo 115.
  O sea: el respaldo de las últimas 6 semanas no se está haciendo. Arreglo: que el respaldo use la memoria viva
  (o borrar `memoria-claude/`, con permiso). Ojo: `docs/memoria/` NO se sube a GitHub (regla del dueño); por eso el
  cierre siempre marca «archivos sin commitear» y eso es esperado.

- [ ] 💻 **Reportes › Entregas muestra fotos de otro cliente y baja las fotos completas** (visto el 8-oct al arreglar
  el portal del socio). Las fotos de la entrega viven en la MOTO: si se volvió a entregar, la entrega vieja sale con
  las fotos (y la cara) del cliente nuevo. En PRADERA eran 6 de 22. El portal del socio ya lo resuelve con
  `fotosDeLaEntrega` (`utils/portalSocio.ts`) y la copia liviana (`ImgPrivada ancho`); falta usarlos en
  `ReportesView` (miniaturas de 48 × 48 que hoy bajan la foto de ~3.500 KB). Solo con el sí del dueño.

- [ ] 💻 **Rehacer un acuerdo borra el anterior sin dejar cuánto valía** (8-oct, BRADER). El primer acuerdo (8-ago) se
  borró el 8-sep al rehacerlo y no quedó su total en ninguna tabla: hubo que reconstruirlo con la auditoría (cuadró al
  peso). Debería quedar el rastro (regla LA ESENCIA Y EL RASTRO): total, partitura y abonos del acuerdo reemplazado.

- [ ] **(Código) «Cerrar sin firma» no trae la casilla "Sigue con la empresa"** (6-oct). La casilla solo
  sale en el paso de después de firmar; si se cierra sin firma, el cliente queda Retirado y el contrato
  nuevo no lo ofrece (con ANDRÉS BALLESTAS hubo que dejarlo Aprobado a mano). Mostrar la casilla también ahí.
- [ ] **(Código) Los PDF de contratos, pagarés, liquidaciones y acuerdos de tiempo pueden partir una línea
  entre dos hojas** (5-oct). Es el mismo cortador de `utils/pdf.ts` que partía las filas del informe de
  Reportes. Reportes ya usa `cortesSeguros`; los demás siguen igual porque son documentos firmados:
  antes de activarlo ahí, generar un contrato real y mirar sus cambios de hoja.
- [ ] **(Código) Ventanas aparte que usan los colores de la app (`var(--…)`)** (6-oct). Una ventana
  que se abre aparte no tiene el CSS de la app: esos colores no existen ahí. En Entregas el botón
  «Descargar / Imprimir» del reporte de cada entrega quedaba blanco sobre blanco (arreglado el 6-oct,
  junto con «Imprimir reporte para los socios»). Hay más ventanas así en Cobros, Ficha del cliente,
  Liquidaciones, Taller, la línea de tiempo y otras: revisarlas una por una.
- [ ] **(Oficina) DQL79I tiene la tecnomecánica con año 0028** (debe ser 2028-03-25 o parecido). Por eso sale
  como vencida en Flota y en el PDF. Falta la fecha real del papel. Además, el formulario de motos dejó
  guardar un año imposible: conviene que no lo acepte.

- [ ] 💻 **Traer por páginas todo lo que va a crecer** (propuesta del 2-oct, sin aprobar). Supabase
  entrega máximo 1.000 filas sin avisar (D-031). Hoy piden de un solo viaje: Mi Día (429), recepciones
  (268), historial de ubicaciones (274), visitas (156). Con 1.000 motos, Mi Día pasaría de 1.000.
  Propuesta: una sola función "traer todo por páginas" + una alarma si una consulta llega justo a 1.000.

- [ ] 💻 **`npm run cierre` compara fechas en UTC** (`cierre.mjs`, líneas 77-80): después de las 7 pm de Colombia ya es el día siguiente en UTC y no ve lo registrado hoy en `DECISIONES.md`/`DERRAPES.md` (pasó el 25-sep con D-026). Usar la fecha de Colombia, como `hoyISO()`.
- [x] 💻 **Aviso en "Cerrar y pagar" de la nómina** cuando la semana todavía no terminó. Hoy deja
  cerrar una semana a medias y **no se puede deshacer**. *(Hecho 27-oct, D-057: el botón ahora es
  "Cerrar la semana" y solo se habilita desde el miércoles después de la semana.)*
- [ ] 💻 **`dias_mora` puede contar un hueco de cajas que un acuerdo ya cubrió.** Un solo caso en
  toda la flota (JORGE TOVAR, y se resolvió corrigiéndole el día de pago). **Si aparece un segundo
  caso, ahí sí arreglarlo de raíz** — con dos casos se sabe qué tienen en común.
- [ ] 💻 **Los diarios están fuera del motor de cajas** y su ahorro no acumula bien. Decisión: no se
  crean más diarios y el motor no se toca. Pero quedan activos.
- [ ] 💻 **`cajas_previas` puede superar a `total_cajas`** (3 contratos hoy). Viene de la migración y
  nadie lo valida.
- [ ] 💻 **Permisos escritos descuidadamente (no son huecos, se verificaron el 21-sep).**
  · `contratos` UPDATE "staff de oficina" tiene la primera casilla en `true` ("cualquier
  contrato"); lo que frena es la segunda. Funciona, pero si alguien agrega otro permiso con la
  segunda abierta, ese `true` se vuelve peligroso. Debería decir lo mismo en las dos.
  · `ajustes`, `mensajes_whatsapp` y `pendientes_atendidos` los lee cualquiera con sesión.
  Se revisó qué guardan: el número de WhatsApp de ZALA, textos de mensajes y quién atendió qué.
  Ningún secreto, ningún dato de cliente — por eso no se tocó.
  · `subir comprobantes` (INSERT) no pide rol: cualquiera con sesión sube al bucket
  `comprobantes`. Subir basura no expone datos de nadie, pero tampoco debería poder.

- [ ] 💻 📋 **Scroll lento en el Reporte de Entregas.** La pantalla va pesada. Se mide con el
  navegador y se arregla — probablemente sea que arma la lista completa sin ventana de scroll.

---

## Cerrados recientemente

- [x] **14-dic · La trampa de los claims, arreglada de raíz (mig 244, corrida a las 6:15 p. m.)** — aprobado por el
  dueño ese día («Sí, arréglala»). Había tumbado cinco migraciones (226, 227, 231, 240 y 243): una prueba que se hace
  pasar por un usuario deja `request.jwt.claims` en `''`, y el valor por defecto de `migraciones_aplicadas.aplicada_por`
  lo convertía a json sin mirar. Ahora lo lee con `nullif(…, '')`. Medido antes: era el único lugar de la base con esa
  trampa (funciones, valores por defecto y políticas revisados). La 244 se anotó con el dato vacío a propósito y quedó
  a nombre de `postgres`. No tocó ninguna fila ni función.

- [x] **1-dic · SAMIR LLAMAS (IGJ83I): quitada la lavada del 12-nov, que nunca se hizo** — SQL corrido por el dueño:
  el pago de $177.000 del 12-nov quedó en multa $30.000 + semana $132.000 + $15.000 a favor; la deuda de la lavada,
  quitada (queda su renglón «Deuda ELIMINADA»); la recogida del 12-nov, en «lavado: no», y la nota del porqué. Después
  el dueño aplicó el saldo a favor desde la app. Antes: debía $217.000, 7 días en mora, en recolección física, 13 de
  104 cuotas. Después: $202.000, en gabela, 14 de 104.

- [x] **28-oct · Papeles de la moto e Inmovilizaciones** — sin SOAT/tecno al día no se entrega, presta, cede ni
  devuelve ninguna moto (b8ddd82, f8bfd68); Inmovilizaciones: cobrar a temporales, fecha del tiempo guardado y
  «En liquidación» en vez de cobrar/entregar (867b6b4, 1c33bc1). 1.004 pruebas, revisado a 375 px.

- [x] **26 y 27-oct · LA NÓMINA NUEVA (D-056, D-057)** — 6 subidas (222bbf3, 21ef8b2, 04a39ed, 376d5e6, 71d0a82,
  1508505), migs 206·207·208 corridas por el dueño con sus verificaciones (223·0·2·11 · 77/76/1 · 1·1·1·2) y la
  prueba espejo de ZALA en 0 diferencias (367 contratos). Empezó por DQL76I: pagaba a tiempo y la nómina lo daba
  como parcial (contaba cuotas del acuerdo sin el prorrateo ni las semanas cubiertas, y fechaba con la
  confirmación). Ahora: el día en que pagó el cliente manda (`cajas_llenadas.pago_id`), precorte lunes/martes,
  cierre el miércoles con firma, pago el 15 y el 30 (`nomina_pagos`, `registrar_pago_nomina` con candado).
  Manual + tema 7 + video. 993 pruebas en verde.

- [x] **10-oct · El nombre largo ya no se monta sobre las etiquetas ni las tarjetas** (973aac2) — AILTON
  MIGUELUCHIRODRIGUEZ REYES: en Clientes (celular) pisaba «Activo»/«Tiempo definido»; en la ficha (computador)
  se montaba 50 px sobre las tarjetas; en celular se salía. 6 nombres grandes con `overflowWrap: anywhere`; el de
  Clientes con ancho mínimo 200 px. Fotos de perfil revisadas: 248 de 248 cargan (≈18 KB, <1 s); 127 activos no
  tienen foto (nunca se tomó).

- [x] **10-oct · Rodar por deuda: la marca en Reportes y el rodado se cierra solo** (mig 198 corrida + app) —
  Reportes › Cartera dice «· deuda rodada al final (ROD-xxxx)» al lado de cómo va cada cliente, y «Cómo van pagando
  hoy» trae «Con la deuda rodada al final del contrato · N» con su lista (visto a 375 px con un rodado de mentira
  solo en el navegador: todavía no hay ninguno). En la base: pasa solo a «saldado» al pagar todas sus semanas (y
  vuelve a «vigente» si le falta una) y a «cobrado_en_liquidacion» al cerrar la liquidación; cada cambio con rastro.
  Prueba de la mig: vigente → saldado → vigente → cobrado → vigente, 4 rastros, todo deshecho; próximo número sigue
  ROD-0001.

- [x] **10-oct · RAUL GOMEZ SAN MARTIN (IEW56I): el dueño escogió «1», no tocar nada.** Medido el 10-oct: acuerdo
  $153.500 (4 cuotas de $48.000), abonado $96.000, le faltan $57.500; vence el lunes 12-oct. Para cumplirlo ese día
  tendría que pagar $339.500 ($282.000 de semanas + $57.500); paga $200.000–250.000 por semana. Si no completa,
  queda INCUMPLIDO y se le sigue cobrando (mig 157); gasta 1 de sus 3 acuerdos.

- [x] **10-oct · El libro de semanas arreglado** (e160c9c + mig 194 corrida) — «esta» ya no queda en una semana
  vieja cuando hoy cae en tiempo rodado (RMZ68H, DQG87I: la fila rodada dice «hoy»); la fila de moto guardada dice
  las fechas reales (22 de 22: JOSE LUIS «del 13 ago al 9 oct · 57 días»); y un solo número de días en mora, el de
  Cartera, dicho de dónde sale (168 de 168 iguales; JUAN CARLOS LEAL 18 días, desde el lunes 21-sep, semana +
  cuota). Espejo del libro 349/0. Falta la capacitación (P1).
- [x] **10-oct · El acuerdo atrasado se cobra antes que las deudas sueltas** (a1f1bdc + mig 197 corrida, D-049) —
  solo pagos nuevos (el dueño escogió no rehacer cuentas). Prueba adentro con JONATHAN KENDRI (DPU30I): $100.000 →
  $96.000 al acuerdo y $4.000 al repuesto, deshecha; 0 pesos movidos; espejo de la vitrina 349/0. Hoy le cambia a
  4 clientes (JONATHAN, LIBINTO, JARLIN, OSVALDO). JUAN CARLOS LEAL se deja como está (se le va a rodar o resolver).

- [x] **9-oct · Reportes: vuelven a salir los que pagaron una parte** (7ce31c0 + mig 196 corrida, D-048) — «En
  mora» partido en Parcial (entró plata en el período) y No pagó, en el Resumen (hoy y al cierre), el Excel por
  cobrador y por grupo y el PDF. Medido: 132 en mora → esta semana 83/49, este mes 114/18, igual por la cuenta
  aparte. 🔲 Opcional: partirlo también en Cobranza y Portafolios (hoy dicen «En mora» entero) — preguntar.
  Verificado antes: las filas del Excel de Carlos Alvarez = Cartera (93 de 93 en plata; días iguales en los 82
  no retenidos). Hallazgo sin arreglar: «Últ. pago» cuenta como pago la aplicación de saldo a favor o el registro
  interno de la base (14 de 93); Cartera usa la misma regla — preguntar si se cambia.
- [x] **9-oct · Referidos: lista por fecha y filtro de quién lo trajo; lo del equipo ya no suma premios** (3740dbd
  + mig 195 corrida, D-047) — por «recibió la moto» (por defecto) o «se registró»; filtro clientes / equipo / cada
  supervisor; bloque «Los trajo el equipo» (Johan 18, Lumar 12, Carlos Alvarez 11, Carlos Ariza 4, Brandon 3).
  Premios: 18 → 8 alcanzados, 48 → 40 personas que refieren; ninguno de los supervisores había recibido premio.
- [x] **9-oct · Capacitación tema 6 y videos con letras** (f345165) — PowerPoint del tema 6 (19 diapositivas) y
  video 5 (87 s); los 5 videos regrabados con letras (desde el 7-oct salían sin ellas). Revisión de videos: los 5
  BIEN, voz a tiempo ±0,02 s. ⚠️ La diapositiva de los colores tiene un error (ver P1, arreglar el libro).

- [x] **8-oct · El documento de liquidación cabe en una hoja carta** (4fa35fb) — medido imprimiendo de verdad
  con Chrome las 85 liquidaciones reales: antes 12 se partían en dos hojas; ahora las 85 caben en una (la
  más larga ocupa 913 de los 964 px de la hoja). Solo se apretaron los espacios entre bloques; la letra y el
  recuadro de la firma (104 px) quedaron iguales. No cambia ninguna cifra.
- [x] **8-oct · La ventana de hacer un convenio cabe en la pantalla** (42608be) — medida: era una columna de 500 px con
  2.040 px de contenido en un portátil (2.371 en celular); el total, la firma y el botón quedaban abajo sin aviso.
  Ahora título y total con botones fijos, solo el medio se desliza; en computador 920 px y dos columnas (1.218 px),
  en celular "Desliza para ver más". Mismo componente en las 4 puertas. No cambia ninguna cuenta.
- [x] **8-oct · La entrega de la moto se guarda de un solo golpe** (a62d414 + mig 193 `activar_entrega`) — antes
  eran 5 guardados sueltos que no miraban si fallaban (un corte en la mitad dejaba la entrega a medias sin aviso,
  y una foto que no subía se perdía). Medido antes: 130 entregas de la app, ninguna a medias. La prueba de la
  migración entregó y deshizo la de JOSE SANMARTIN (RMY55H). Primer intento de la mig falló al registrarse
  (el "a nombre del dueño" dentro de la prueba quedaba vacío al deshacerla) y no dejó nada: corregido.
- [x] **8-oct · Base de datos de NANO a MICRO** (lo hizo el dueño, +$0/mes) — el aviso "Disk IO Budget" era la
  memoria: 0,5 GB no alcanzaban y la máquina usaba el disco como memoria (Swap). La base pesa 62 MB y el 100 % de
  las lecturas salía de memoria: no eran las consultas. Reinicio de 4:41 a 4:44 p.m.; ningún pago quedó a medias
  ni repetido (el último guardado fue 4:34). 🔲 **Mañana:** mirar si el Swap bajó en las gráficas.

- [x] **8-oct · Un doble toque ya no registra el mismo cobro dos veces** (97ba56d + mig 192, corrida por el dueño a
  las 4:08 p.m.) — candado inmediato en Registrar pago, cobro en la calle y Cobro diario (probado: dos toques en el
  mismo instante = 1 intento) + en la base los pagos de un mismo contrato se procesan en fila. Corregidos: **BRYAN
  BARBOZA (IGJ80I)** semana 4 → "Al día" (la pantalla le cobraba $202.000 que ya pagó) · **YERLIS QUINTERO
  (XZN23H)** 3 semanas del 5-oct → debe $592.000 (antes $1.042.000), 14 días en mora (antes 35) · **JONATAN
  PINEDA (IGA80I)** copia borrada → sin el saldo a favor falso de $202.000. Y el detalle de Cartera ya no dice
  "Corte de la cartera" en los contratos hechos en la app (decía "6 jul" a uno entregado el 11-sep).

- [x] **8-oct · Portal del socio › Entregas** (259b630) — de portada la foto "Persona + moto" (280 px, encuadrada
  arriba), todas las entregas por páginas de 6 dentro de un recuadro con scroll, dos columnas en computador, solo
  fotos de ESA entrega (6 de 22 en PRADERA mostraban a otro cliente) y copia liviana de la portada: de 3.510 KB a
  33-50 KB. Al entrar se bajan 4 fotos, 165 KB.

- [x] **8-oct · Al liquidar se le da al cliente lo justo (D-046)** (237eed8) — el acuerdo resta lo abonado de
  verdad desde su firma; los días guardados que se rodaron no se cobran (día por día, nunca el del corte); si se
  cobra un acuerdo entero se devuelve el ahorro de sus semanas. 22 pruebas con BRADER. Recalculadas desde la app,
  cada una con la fecha que ya tenía y comprobada contra la medición: **LIQ-0078 BRADER −$447.500 → −$237.500 ·
  LIQ-0074 +$371.000 → +$408.000 · LIQ-0025 −$317.900 → −$345.900 · LIQ-0076 JHEINER −$419.000 → −$623.000**
  (en 0025 y 0076 sube lo que deben por el arreglo del 30-sep, "ahorro caja por caja", que ya decía que
  cambiarían al recalcular; el de hoy les baja $50.000 y $56.000). Las 6 "en taller" (0039, 0065, 0066, 0072,
  0077, 0086) salen bien solas cuando la oficina registre la revisión. LIQ-0050 quieta (su lista, en P1).

- [x] **8-oct · Cuadro cobrador × grupo en Reportes (D-045)** — Portafolios › Cruzado (5 vistas + Excel de 5
  hojas), Flota › Motos (Motos y Paradas), enlace en Equipo, Excel de Flota con Debe hoy y Días en mora.
  Cuadró cifra por cifra con Portafolios, Flota y Cobranza. En producción (71d5c75).
- [x] **8-oct · Manual de Reportes v3, por preguntas** — 31 páginas: índice «¿Qué quiere saber?» con 23
  preguntas y una página por pregunta con su camino de botones y la foto real del 8-oct. PDF fuera del repo
  (`docs/manual-reportes/COMO-USAR-REPORTES.pdf`); herramienta nueva `revisar-paginas.mjs`.

| Fecha | Qué |
|---|---|
| 6-oct | **ANDRÉS BALLESTAS: LIQ-0032 cerrada en $0** (decisión del dueño): se le perdonó la deuda vieja ($1.339.000) cruzándola con su ahorro ($910.000) y su base ($300.000); retrovisores fuera. Cerrada sin firma; él quedó Aprobado, sin deuda ni lista negra, con $150.000 de base para la moto nueva. Antes (migs 188) se había devuelto porque se cerró el 14-sep sin validar ahorro ni deudas |
| 6-oct | **Borrar una deuda vuelve a dejar rastro** (mig 189) — la protección de la mig 101 nunca quedó viva en producción: ni un renglón "Deuda ELIMINADA" en toda la base. Se puso de nuevo con una prueba que borra una deuda de mentira y comprueba el renglón (se deshace sola). Verificado: activa, 0 restos de la prueba |
| 6-oct | **Manual de Reportes v2** — números al borde de cada foto con una línea hasta lo que explican y anillo azul donde hay que tocar; las señales se miden en la pantalla real al tomar las fotos (`poner-senales.mjs`). 24 hojas. Y el botón «Descargar / Imprimir» del reporte de cada entrega ya se ve |
| 5-oct | **Reportes: los archivos revisados abriéndolos** — cifras: las 48 filas del Excel de LUMAR iguales a la base, 65 clientes y $43.886.400; toda la empresa $147.436.100 (la única diferencia, $27.000 de ADOLFO, el diario). Arreglado: columnas que salían cortadas en los Excel (en todos los de la app), cada Excel dice con qué filtro se bajó, el total de Acuerdos ponía lo que falta bajo "Lleva abonado", "Cómo va" dice "al día, le toca pagar hoy" / "con plazo extra" / "la moto ya la tiene otro cliente" (las palabras de ZALA), y el PDF de Reportes ya no parte filas entre hojas y cada sección empieza en hoja nueva |
| 5-oct | **Reportes: descargar en cada sección y filtros de a varios** (D-040) — Excel y PDF donde se está viendo, lo que baja es lo que se ve; un cobrador sale partido por grupo y un grupo por cobrador; Reportes recuerda dónde estabas. Manual en `docs/manual-reportes/` (PDF de 24 páginas con pantallas reales) |
| 2-oct | **Reportes terminado: Descargar nuevo** — informe para los socios (PDF o impreso) con las 5 secciones y las mismas cifras de cada pantalla, más tres anexos ya con D-035; listas en Excel. El PDF viejo le daba a cada cobrador plata de motos que no eran suyas ($26.898.200 en septiembre). `docs/REDISENO-REPORTES.md` |
| 2-oct | **XYZ51H y YAV66H vendidas, dadas de baja** (D-039, migs 186·187) — estado nuevo "Vendida": salen de Motos (filtro "Vendidas"), Flota, Reportes, Panel, portal del socio y nómina; su historia se queda. Contrato de JESUS DAVID SABALLET cerrado y él Retirado (sus $260.500 quedan anotados; las 14 semanas no). La entrada al taller de XYZ51H cerrada. Flota 376 → 374, retenidas 42 → 41, lo que se debe hoy −$3.088.500 |
| 2-oct | **Borradas las 3 motos de prueba de USADAS** (mig 185): ZZB01T, ZZC01T y ZZC02T ("MOTO DE PRUEBA - BORRAR", sin contratos ni pagos), con los 2 movimientos de prueba de ZZC02T. La primera vez el seguro encontró esos movimientos y se detuvo sin tocar nada. USADAS queda en 0 motos |
| 2-oct | **Las 8 visitas "sin resultado"** (D-038) — 7 eran clientes aprobados con "Aprobar cliente" en la decisión final, que no marcaba la visita (todos ya con su moto); la otra, ORLANDO JAVIER FRANCO, espera la decisión. Reportes las cuenta como aprobadas o "esperando decisión", y aprobar al cliente ahora marca la visita. Septiembre: 60 aprobadas de 65 (antes 55 y 5 "sin resultado") |
| 2-oct | **Reportes: Equipo nuevo** (D-037) — Nómina: cobros, visitas y referidos por separado (antes "cobros" traía los referidos), si quedó pagada en la app (ninguna lo está), cada cobrador con las motos que ya tenía esa semana, las semanas de cada cobrador juntas desde el 14-sep, filtro de grupo (sin poder pagar recortado). Visitas: resultados, cuántas terminaron en moto entregada y en cuántos días, GPS y fotos, quién las hizo. Motos: volver a escoger el mismo cobrador ya no le cambia la fecha. `docs/REDISENO-REPORTES.md` |
| 2-oct | **Reportes: Cobranza nueva** — Cartera: lo que se debe hoy partido (cuotas del contrato, de acuerdos y deudas), qué tan cobrable es, quién tiene la deuda por grupo y cobrador, los que más deben, la plata a favor de los clientes. Acuerdos: cómo van, los 31 que vencen en 14 días con $6.331.500 por pagar, quién los lleva y los pagos de cada uno. Con filtro de grupo y cobrador, todo se toca. El atrasado de los acuerdos cuadra con Cartera por dos caminos ($21.786.000). `docs/REDISENO-REPORTES.md` |
| 2-oct | **Comprobado: los acuerdos ya reciben** (verificación de D-024). De 26 acuerdos que el 24-sep tenían $0 aunque el cliente pagaba: 11 ya reciben, 11 no han vuelto a pagar, 1 ya está cumplido (BRAYAN) y 3 pagaron después pero debían semanas, que van primero por la regla (LUIS EDUARDO PEREZ DQF58I le faltan $12.000 de la semana, ANTONY CABARCAS IGJ76I y YAIR DIAZ YAL54H debían semanas). El motor está bien |
| 2-oct | **NELSON ESTUPIÑAN (RMZ58H): la multa de inmovilización de julio, aparte** (mig 184) — el 9-jul se le sumaron $30.000 a mano a la deuda del Excel (840 → 870) y el acuerdo se firmó por $840.000. Ahora: Excel $840.000 dentro del acuerdo + multa $30.000 pendiente. Debe $3.227.400, igual en pantalla y ZALA |
| 2-oct | 🔴 **El acuerdo vencido ya no se cobra dos veces** (D-036, mig 183) — la mig 130 devolvía sus deudas a 'pendiente' y desde el 17-sep el acuerdo también se cobraba. 6 clientes, $2.718.000 de más (ARISMEL MUÑOZ RMY48H $889.000 → $447.000). ZALA ya ve el acuerdo vencido (era el pendiente de WILLINGTON y ARISMEL). La prueba espejo ahora elige el acuerdo como la pantalla: 330 comparados, 0 diferencias |
| 2-oct | **Reportes: arreglo corto tras la revisión con agentes** — el Resumen ya no se recorta con filtros que no muestra; "Cargando" en vez de $0 con sello verde; el sello compara de verdad (grupos contra pagos, cada peso repartido, estados contra vigentes); lo pagado al acuerdo de base va a la parte del cliente ($3.644.000 en septiembre); la nómina no deja pagar ni imprimir con datos a medias ni muestra el cierre de otra semana; los pagos de a 1.000 ya no se repiten ni se pierden en el borde (toda la app). `docs/REDISENO-REPORTES.md` |
| 2-oct | **Reportes: Resumen nuevo** — filtros de período, grupo y cobrador que mandan sobre todo lo de abajo; cada número se toca y abre la lista de quiénes son, con "Abrir en Cartera" ya filtrada y descarga; columna "hoy" contra "al cierre" del período; recaudado separado empresa / ahorro / base; sello que revisa que las cifras cuadren; modo oscuro sin textos ilegibles (0 de 119). `docs/REDISENO-REPORTES.md` |
| 2-oct | 🔴 **Recolección y días de mora del acuerdo** (D-030, mig 182) — la moto guardada sin prestada no va a recolección (REGINALDO, JAIRO MARIMON); con acuerdo los días se cuentan sobre el conjunto (REINEL 1 → 15 días); sin mínimo de plata. Cola 36 → 55. Foto de la plata 0, espejo 330/0 |
| 2-oct | 🔴 **Nómina: semanas rodadas y las 1.000 filas** (D-031) — se paga como estaba el día del cobro; la pantalla y el desprendible traen todos los registros (semana del 21-sep: $930.000 → $2.017.500, impreso = pantalla) |
| 30-sep | **Reportes, bloque 2** — visitas suman, clientes con contrato, retenidas por mora separadas, aviso de SOAT separado, motos reasignadas fuera de la cuenta, y las 11 pestañas caben en el celular. `docs/AUDITORIA-REPORTES.md` |
| 30-sep | 🔴 **Liquidación: el ahorro de los días usados caja por caja** (93c442d) — ROGER $30.000 → $4.000, MELISSA +$9.000; 4 abiertas cambian al recalcularlas |
| 29-sep | 🔴 **Reportes dice la verdad (bloque 1)** (D-029) — "en mora" 187 → 65 (igual a Cartera, 0 diferencias), aviso de recolección 50 → 58, los grupos suman el total ($13.297.200 que faltaban), un solo "vs anterior", y el período se mide por cumplimiento (cambia con la fecha). Medido en la app. `docs/AUDITORIA-REPORTES.md` |
| 28-sep | 🔴 **Los días de mora saltan las semanas rodadas** (D-028, commit 879ae45 + mig 180) — 6 clientes salían en mora cuando les tocaba pagar ese día (ELKIN CARDALES, KEVIN, ORLANDO, WALTER, WILLINGTON, JORGE LUIS TOVAR) y 7 con días inflados (LUIS ARMANDO 27 → 6). JORGE LUIS TOVAR tenía su semana saltada: $55.000 → $250.000. Foto de la plata 0, espejo 325/0. Subido en horas de cobro por decisión del dueño |
| 26-sep | 🔴 **D-023 cerrada por sus tres caras** — el que termina no se lleva el ahorro (f5c2ce1) · al que se va antes no se le cobra la base que no pagó (a20bdf7 + mig 176: RICARDO −$472.000 → −$164.000, JESUS MARIA −$390.000 → −$82.000, FRAIRON, EDER, WILMAR, JORGE LUIS) · lo pagado del acuerdo de base suma a su base (mig 177: 35 clientes, $3.671.000). Queda MELISSA aparte |
| 26-sep | 🔴 **D-026 completa: nadie termina debiendo** — no se liquida por cumplimiento debiendo (mig 173), el motor manda la semana de más entera a lo que debe (mig 174), la cartera la cobra como cualquier semana con mora y recolección ("Semana de más k de N"), y ZALA y Mi Día dicen lo mismo (mig 175, espejo 0 diferencias). Primer caso real: YESID ~2-nov |
| 25-sep | 🔴 **El que termina su contrato ya no se lleva el ahorro** (D-023, commit f5c2ce1) — con motivo cumplimiento el ahorro se muestra y se cierra con "Con este ahorro terminó de pagar la moto". Medido: $8.753.000 en 5 contratos. Salió D-026 (nadie termina debiendo), plan arriba en P0 |
| 25-sep | 🔴 **Devolver la base ya no se registra dos veces** (mig 172, commit 6ebc3dd) — la secretaria quedaba frenada en el último paso y repetía: OMAR YANCES 4 veces, FELIPE SEMBERGMAN 2, JOSE LUIS VASQUEZ 2 = $2.082.000 de más, corregidos. Ahora una sola transacción con candado; probado en producción |
| 25-sep | **La firma sale en pantalla completa** en Devolver base y Ceder contrato (commit b210b16) — la ventana centrada con transform la encerraba |
| 22-sep | 🔴 **El saldo a favor ya NO puede ser negativo** (mig 166, probada) — KEVIN (RLY45H) estuvo en −$195.000 tres semanas y la pantalla decía $0. Candado diferido que deshace cualquier operación que lo deje en rojo. **Era el único de la flota** (2.938 pagos auditados) |
| 22-sep | **La revisión de coherencia corre sola** (mig 165) — 5 chequeos pasan a ser avisos de Mi Día, bloque "Revisión del sistema". Las fórmulas medidas contra los 2.938 pagos: 0 descuadres, 3 casos de cajas (los conocidos) |
| 22-sep | **Se pueden posponer avisos** con fecha y motivo (solo el jefe), para lo que ya se sabe y no depende de nosotros |
| 22-sep | **El ADMIN_PRINCIPAL ve también lo que cae en 'ADMIN'** — eran 8 avisos que el jefe no veía, incluidos 3 SOAT y 1 tecnomecánica por vencer |
| 22-sep | **La moto prestada deja evidencia** (mig 164) — 6 fotos + km al salir y al volver; el km compara y dice cuánto rodó. Era el único traspaso de moto sin rastro |
| 22-sep | **Los estados ya no se cambian a mano** — fuera el selector de Motos y los botones Suspender/Reactivar de Contratos |
| 22-sep | **El menú de novedades dice la consecuencia** — cada opción avisa si el contrato sigue cobrando o se suspende; "Entrega voluntaria" → "El cliente para un tiempo" |
| 22-sep | **JORDAN MARTINEZ (DQL76I)** destrabado: su contrato estaba suspendido por error, se le prestó la YAT46H |
| 21-sep | 🔒 **LA BODEGA DE ARCHIVOS QUEDÓ CERRADA** — los 2 buckets en privado. El enlace viejo devuelve **400**; el camino nuevo, **200 · 783.675 bytes**. Comprobado con 8 documentos reales y las 6 piezas del mecanismo → `docs/COMPROBAR-ANTES-DE-CERRAR-BUCKETS.md` |
| 21-sep | 🔴 **El registro de usuarios de Supabase estaba ABIERTO** — cualquiera en internet podía crearse cuenta (sin confirmar correo siquiera), quedar sin perfil y descargar los documentos de los 269 clientes. **Apagado.** Nadie había entrado (0 cuentas sin perfil). Ver también: *anonymous sign-ins* ya estaba apagado |
| 21-sep | **mig 161** — el VISITADOR ya no lee los documentos: 5 políticas PERMISIVAS se sumaban y anulaban su exclusión |
| 21-sep | **mig 162** — para tocar los documentos hay que tener un rol de verdad (`NULL IS DISTINCT FROM 'X'` es TRUE) |
| 21-sep | **Las imágenes de los documentos también piden enlace firmado** — sin esto, cerrar la bodega hacía que el contrato y la liquidación salieran impresos SIN FIRMA, en silencio |
| 21-sep | **Los 19 enlaces** que abrían la URL pública ahora piden enlace firmado que caduca en 60 min |
| 21-sep | Al revisar se encontró que **dos ítems ya estaban resueltos**: el adelanto en el estado de cuenta impreso (quedó en `1fc87c7`), y las fechas UTC de TallerView (ya usa `fmtFechaCorta`) |
| 19-sep | **Candado del saldo a favor** (mig 160) — ya no se puede aplicar dos veces |
| 19-sep | YERLIS: doble clic deshecho · JORGE TOVAR: día de pago corregido · pago movido de IEW59I a IEW65I |
| 18-sep | **El acuerdo vencido se sigue cobrando** — 4 piezas (migs 157·158·159) |
| 18-sep | La semana adelantada por fin se ve en pantalla |
| 17-sep | ELKIN: liquidación cerrada revertida · RONAL: moto equivocada corregida |
| 16-sep | Los 6 pendientes dictados (wizard, excedente de base, fiscalía, liquidaciones…) |

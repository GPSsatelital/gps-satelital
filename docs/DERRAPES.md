# DERRAPES — dónde me equivoqué y qué lo evita ahora

> Registro de las veces que **afirmé algo que resultó falso**. No es autoflagelación: es que
> **cada derrape tiene que terminar en un candado**, o vuelve.

**Por qué existe** (23-sep-2026). Cuando me equivoco, se corrige y se sigue — pero no queda registro
del **patrón**, así que el mismo tipo de error regresa. Ese día me equivoqué **cinco veces** y las
cinco las cazó el dueño, no yo.

**Se llena en el cierre de cada sesión**, respondiendo: *"¿en qué me equivoqué hoy?"*. Si la
respuesta es "en nada", es sospechosa.

**Formato:**

```
### DD-mmm-AAAA · Qué afirmé
**Lo que dije:** …
**Lo que era verdad:** …
**Por qué me equivoqué:** la causa, no la excusa.
**Quién lo cazó:** …
**Qué lo evita ahora:** el candado concreto. Si no hay, se dice "todavía nada".
```

---

## Lo histórico (el peor)

### 7-sep-2026 · Reescribí dos disparadores "copiándolos" de una migración vieja
**Lo que dije:** que la mig 124 reconstruía los disparadores de convenios tal como estaban.
**Lo que era verdad:** los copié del archivo de la mig 099/098, y entre esa y hoy la **mig 116** les
había agregado la partitura y la marca `fuente='convenio'`. Las borré sin querer. **12 convenios
nacieron sin partitura y 11 cajas quedaron rotuladas como cobradas para la nómina.**
**Por qué me equivoqué:** confié en el archivo de una migración anterior en vez de leer la función
**viva** de la base.
**Quién lo cazó:** el dueño, tres días después, revisando un caso real (JOSE SANMARTIN).
**Qué lo evita ahora:** la regla de parchar con `pg_get_functiondef` (escrita, y aplicada en las
migs 165/166/167). 🔲 **Falta el candado de verdad:** la *foto de la plata* antes/después de cada
migración — `docs/ESTANDAR.md` sección L. Sin eso, esto puede repetirse.

---

## 23 de septiembre de 2026

### Dije que el movimiento en ceros era "solo cosmético"
**Lo que dije:** que la fila de saldo a favor con todo en cero solo afectaba el texto de la ficha, y
que *"el daño no es la plata"*.
**Lo que era verdad:** le estaba **trabando $59.000 a LUIS desde hacía 8 días**, y a RAFAEL $100.000.
El candado de la mig 160 contaba esa fila "en vuelo" por su valor completo.
**Por qué me equivoqué:** miré el efecto de la fila sobre el **saldo calculado** (donde suma cero) y
no sobre **quién más la lee**. No busqué todos los consumidores de ese dato.
**Quién lo cazó:** el dueño, al darle al botón en producción y ver *"solo quedan $0 disponibles"*.
**Qué lo evita ahora:** mig 167 + el chequeo #6 de coherencia. Y la regla: **antes de llamar algo
"cosmético", buscar quién más lee ese dato.**

### Recomendé el camino equivocado (mover la función a un RPC)
**Lo que dije:** que la solución correcta era mover `aplicarSaldoFavor` a un RPC en la base.
**Lo que era verdad:** el arreglo correcto era **una condición** en el candado existente — diez veces
más chico y sin tocar lógica de plata. El RPC habría sido reescribir código que funciona, empujado
por un defecto chico: exactamente la lección de la mig 124.
**Por qué me equivoqué:** salté a la solución "arquitectónicamente correcta" sin medir el costo
contra el tamaño del problema.
**Quién lo cazó:** el dueño, preguntando *"¿es el mejor camino?"*.
**Qué lo evita ahora:** la regla de **la segunda mirada** (`docs/ESTANDAR.md` sección I): antes de
construir algo que toque plata o arquitectura, escribo el caso **en contra** de mi propia propuesta.

### Reporté mal el saldo de dos clientes
**Lo que dije:** que LUIS tenía $0 de saldo y RAFAEL $8.500.
**Lo que era verdad:** $9.000 y $100.000. **La base estaba perfecta; mi consulta venía cortada.**
**Por qué me equivoqué:** Supabase entrega **máximo 1.000 filas** y **no avisa**. Pedí los ~3.000
pagos de la flota y me dio el primer tercio sin error.
**Quién lo cazó:** yo mismo, porque los números no cuadraban con lo que había medido antes — pero
solo después de habérselos dicho al dueño.
**Qué lo evita ahora:** la trampa y la función paginada quedaron en
[[consultar-base-desde-el-navegador]]. 🔲 **Falta:** un candado que avise cuando una consulta
devuelve exactamente 1.000 filas — riesgo T6 en `docs/RIESGOS.md`.

### Dije "la flota está limpia" con una revisión que tenía un punto ciego
**Lo que dije:** el 22-sep, que los 5 chequeos de coherencia daban todo en cero y la flota estaba sana.
**Lo que era verdad:** era cierto **solo para lo que esos chequeos miran**. Había dos clientes con la
plata trabada y ninguno de los cinco lo veía (la fórmula hace `entra − sale`, y en una fila vacía
los dos lados son cero).
**Por qué me equivoqué:** confundí *"los chequeos pasaron"* con *"no hay problemas"*.
**Quién lo cazó:** el dueño, al día siguiente, pidiendo revisar una placa al azar.
**Qué lo evita ahora:** el chequeo #6 (mig 167). Y la regla de decir siempre **qué NO cubre** una
verificación, no solo qué cubre.

### Escribí en mi propio plan que el CI "ya existía"
**Lo que dije:** en el plan del estándar — *"`.github/workflows/ci.yml` ya existe; se le agregan los
tres candados"*.
**Lo que era verdad:** **no hay carpeta `.github/` en este repo.** No existe ningún CI: las 668
pruebas solo corren si yo me acuerdo de correrlas a mano.
**Por qué me equivoqué:** lo di por cierto desde **otro** archivo de instrucciones (el del sistema de
diseño, que describe otro repositorio) sin verificarlo contra este. Es decir: **creí un documento en
vez de mirar** — el error exacto que ese plan pretende arreglar, cometido dentro del plan.
**Quién lo cazó:** yo, al verificar antes de cerrar — pero recién a la cuarta vuelta de revisión.
**Qué lo evita ahora:** la regla de **medir antes de afirmar**, aplicada también a lo que escribo en
un plan. Y `npm run arranque`, que reportará el estado real en vez de dejarlo a la memoria.

---

## 24 de septiembre de 2026

### Mi propio script de verificación me dio siete falsos negativos
**Lo que mostré:** una tabla con **7 ❌** al verificar que `CLAUDE.md` ya no tuviera frases falsas.
**Lo que era verdad:** las 7 estaban en **0**. El error era de mi script: `grep -c` devolvía el
número en su propia línea y mi comparación leía un texto de varias líneas en vez de un número.
**Por qué me equivoqué:** escribí la verificación de apuro, en una sola línea de shell, en vez de
hacerla de la manera aburrida y legible.
**Quién lo cazó:** yo, al mirar los números al lado de los ❌ — pero se los mostré mal primero.
**Qué lo evita ahora:** las verificaciones que importan salen de un script con nombre
(`arranque.mjs`, `cierre.mjs`), no de una línea improvisada.

### Dije que `CLAUDE.md` quedaría en ~940 líneas y quedó en 966
**Por qué:** no conté el encabezado nuevo que yo mismo estaba agregando.
**Qué lo evita ahora:** nada, y no hace falta — fue una estimación anunciada como tal, no un dato
presentado como medido. Queda como recordatorio de decir "estimo" cuando estimo.

## 25 de septiembre de 2026

### Di por arregladas las herramientas sin haber leído el registro
**Lo que hice el 24-sep:** vi que 5 herramientas no conectaban, medí que `npx` las bajaba en cada
arranque, las instalé globales, y **lo di por resuelto**. Escribí en la memoria
*"las 5 herramientas caídas, arregladas"*.
**Lo que pasó al día siguiente:** tres seguían caídas. El dueño: *"arreglemos el tema de las skills
que no están funcionando"*.
**Lo que era verdad:** eran **dos problemas distintos con el mismo síntoma**, y yo arreglé medio uno.
- Las que quedaban lentas **no eran lentas por `npx`**: se pelean la máquina al arrancar todas
  juntas (`codebase-memory` pasa de 132 ms a 13.198 ms). Faltaba subir `MCP_TIMEOUT`.
- Y `context7`/`mempalace` **nunca fueron un problema de tiempo**: el `.mcp.json` del proyecto
  jamás se aprobó (`enabledMcpjsonServers` vacío). `claude mcp list` lo decía con todas las letras.
**Por qué me equivoqué:** encontré **una** causa que explicaba **parte** del síntoma y paré ahí.
No leí el registro de errores —que existe y estaba lleno— ni corrí `claude mcp list`, que en una
línea dice el estado real de cada herramienta. Teoricé sobre lentitud en vez de mirar.
**Y lo peor:** lo escribí en la memoria como hecho cerrado, con un ✅. La sesión siguiente arrancó
creyéndolo.
**Qué lo evita ahora:** queda en **D-025** el par de comandos que dan el estado real —
`claude mcp list` y los registros en `mcp-logs-<nombre>/`— con la regla: **leer el registro antes
de teorizar**. Y la de fondo, que ya estaba escrita: **no marcar algo como arreglado sin volver a
medir el síntoma original.** Ayer medí que arrancaban más rápido; nunca medí que conectaran.

### Rompí el build y dije que todo estaba bien
**Lo que pasó:** la prueba nueva de los manuales usa `node:fs`, y el tsconfig de la app declara
`"types": ["vite/client"]` **a propósito**, para que el código de pantalla no pueda importar `fs`.
`npm test` pasaba (vitest no type-checkea), pero **`tsc -b` fallaba**. Lo commiteé y lo subí.
**Por qué me equivoqué:** corrí **solo `npm test`**. La convención del proyecto dice
*"siempre resolver errores TS antes de hacer push; `npm run build` debe pasar"* — y yo tenía en la
cabeza "las pruebas pasan, está bien". **Las pruebas y el build no son lo mismo.**
**Cuánto duró:** unos minutos. Lo encontré al responderle *"¿dejaste todo funcionando?"* — o sea,
**lo encontré porque él preguntó**, no porque yo revisara.
**Qué lo evita ahora:** las pruebas que leen el disco viven en `motogestion/pruebas/`, incluida en
`tsconfig.node.json` (el que sí tiene los tipos de node). La protección de `src` queda intacta.
Y la regla, que ya estaba escrita y no seguí: **`npm test` + `tsc -b` + `npm run build`, los tres,
antes de subir.** Los tres están en `npm run cierre` — que también corrí, y que **no mira el build**.
🔲 Pendiente chico: que `cierre.mjs` corra también el build, no solo las pruebas.

### 🔴 Entregué un manual sin mirarlo, con dibujos en vez de pantallas
**Lo que entregué:** 22 diapositivas 16:9 con pantallas **dibujadas a mano en CSS**, sin abrirlo ni
una vez. **Lo dije yo mismo al entregarlo** — *"no lo he mirado renderizado"* — y lo entregué igual.
**Lo que el dueño encontró en dos minutos:** *"no se ven las pantallas reales del sistema y está
como todo simple… hay letras que se sobreponen una con la otra… no me gustó, el que hiciste
anteriormente era mejor"*. Las tres cosas, ciertas.
**Por qué me equivoqué, en orden de gravedad:**
1. **No reusé lo que ya existía.** `motogestion/scripts/manual/capturas.mjs` y
   `docs/manual/manual-operacion.html` llevaban desde el 10-sep tomando **capturas reales** y
   maquetando en A4. Inventé un formato nuevo sin buscar el que ya funcionaba —
   [[regla-reusar-flujo-existente]], que está escrita hace meses.
2. **Me salté el paso de revisar.** El propio prompt que él me pasó dice, en el punto 6:
   *"convierte cada diapositiva en imagen y mírala… no entregues sin esta vuelta"*.
3. **Dejé que "rápido" decidiera la calidad.** Él pidió rápido; yo entendí "entregá algo".
   Rápido era **reusar la máquina**, que habría sido más rápido *y* mejor.
**Qué costó:** rehacerlo entero. Y al mirarlo de verdad aparecieron **dos errores más** que el
dibujo tapaba: una página con la foto de otro paso (la liquidación avanzó de etapa entre el guion y
la corrida) y un botón con el nombre viejo («Imprimir documento» por **«Imprimir para firmar»**).
**Qué lo evita ahora:**
- `src/utils/manualesAlDia.test.ts` — saca los nombres de botón de todo manual y comprueba que
  sigan existiendo en el código. **Probado rompiéndolo a propósito.** Responde además su pedido de
  que los manuales *"se actualicen por sí solos"*.
- `docs/manual-liquidacion/README.md` deja escrito que **las liquidaciones avanzan de etapa** y que
  hay que mirar el PDF página por página antes de entregar.
- Y la regla de fondo: **antes de construir un entregable, buscar si ya existe uno igual en el
  repo.** Acá existía, con su máquina de capturas y su formato probado.

### 🔴 Afirmé que cobrar los $308.000 de la base estaba mal, sin haber verificado la otra cara
**Lo que dije:** *"esos $308.000 son el ahorro que él debía guardar y nunca guardó… es plata suya,
no un servicio que la empresa le prestó. La empresa no perdió nada, así que no hay nada que
cobrarle."* Lo dije como un hecho, con el respaldo de que `CLAUDE.md` los llama *"ahorro inicial"*.
**Lo que era verdad:** el sistema trata esos $308.000 como **plata de la empresa** de forma
coherente, por los dos lados: si no los pagaste te los cobra, y si los pagaste **no te los devuelve
como ahorro** (35 clientes, **$3.528.000**, medido). **No era un error del código: era una regla que
yo no conocía**, y que apunta al revés de lo que afirmé.
La regla real resultó ser una tercera que no estaba en ninguna parte y solo vivía en la cabeza del
dueño: *"es de la empresa si termina el contrato satisfactoriamente; si liquida sin finalizar, hay
que devolvérselos"* (**D-023**).
**Por qué me equivoqué:** verifiqué **una sola cara** de la regla. Miré qué pasa cuando el cliente
**no** paga la base, y de ahí saqué una conclusión sobre qué ES esa plata — sin mirar nunca qué pasa
cuando **sí** la paga. Con una sola cara, dos reglas opuestas se ven idénticas.
**Qué casi costó:** si hubiéramos arreglado solo la liquidación, quedaba una injusticia visible —
al que **no** pagó se le perdona, y al que **sí** pagó nunca se le devuelve. Y peor: al no conocer
la regla completa, no habría aparecido que `cuentaLiquidacion()` **no mira el motivo** y le devuelve
todo el ahorro al que termina bien — **$8.043.000**, con YESID BARRAZA a cinco semanas.
**Quién lo cazó:** yo, pero solo porque el dueño me hizo hacer un paso más. Su pregunta
*"¿qué diferencia haría cada opción?"* me obligó a explicar el mecanismo en vez de repetir la
conclusión, y ahí salió.
**Qué lo evita ahora — regla nueva:** cuando una cifra puede ser *"del cliente"* o *"de la
empresa"*, **no alcanza con mirar el caso en que no se pagó.** Hay que medir las DOS caras —
qué pasa cuando entra la plata y qué pasa cuando no — y si las dos apuntan al mismo lado, **ese es
el criterio que el sistema ya tiene**, y hay que preguntarlo antes de cambiarlo, no después.

### Le di un plazo de pago a YESID sin haber medido su acuerdo
**Lo que dije:** que YESID *"paga unos $60.000 por semana al acuerdo y lo termina en unas 4
semanas, antes que las 5 que le faltan"* — y con eso le quité urgencia a lo que pasa si alguien
termina su contrato debiendo.
**Lo que era verdad:** al medir el acuerdo ($556.000 en 10 cuotas de $60.000, lleva 5) le faltan
**5 pagos** (4 de $60.000 y uno de $16.000): termina **la misma semana** que el contrato, no antes.
Si se atrasa uno, llega a la semana 65 debiendo.
**Por qué me equivoqué:** dividí $256.000 entre $60.000, redondeé para abajo y lo dije como hecho,
sin abrir el acuerdo. Un plazo es una cifra, y las cifras se miden antes de decirlas.
**Qué casi costó:** poco, porque lo corregí en el siguiente mensaje. Pero era justo el argumento
para decidir si la regla del que termina debiendo (D-026) era urgente o no.
**Quién lo cazó:** yo, al medir el acuerdo para explicarle al dueño por qué la cuenta salía negativa.
**Qué lo evita ahora:** ningún plazo ("en N semanas", "antes de", "termina el día") se dice sin
abrir el registro que lo define — igual que un monto.

### Reporté una prueba espejo corrida con el código viejo
**Lo que dije:** *"Prueba espejo: 325 contratos comparados, 0 diferencias"*, como prueba de que la
migración 175 dejaba a ZALA diciendo lo mismo que la pantalla.
**Lo que era verdad:** la pestaña del navegador tenía en memoria la versión VIEJA de `cicloPago.ts`
(la recarga en caliente había fallado horas antes). La comparación no ejercitó el código nuevo. El
resultado era el mismo por casualidad —hoy nadie está en semanas de más—, pero no probaba nada del
cambio. Lo descubrí al siguiente paso, cuando `cp.semanaDeCierre` "no era una función".
**Por qué me equivoqué:** confié en que el módulo importado era el actual sin comprobarlo, en una
pestaña que ya había mostrado errores de recarga.
**Qué casi costó:** reportar como verificado un espejo que no verificaba; si la simulación de YESID
no hubiera fallado, el "0 diferencias" se habría quedado como prueba.
**Quién lo cazó:** yo, por el error del paso siguiente. Recargué, comprobé que el módulo tenía la
función nueva, y repetí la prueba: 325 / 0, esta vez de verdad.
**Qué lo evita ahora:** antes de una prueba en el navegador, **comprobar que el módulo cargado es el
nuevo** (que exista la función que se acaba de escribir) y, si la pestaña mostró errores de
recarga, recargarla primero.

### Dejé un cobro doble de $102.000 a FRAIRON por seguir una nota sin comprobarla
**Lo que hice:** al arreglar que la liquidación no cobre la base a quien se va antes (mig 176), dejé
cobrando "la primera semana" que traía su acuerdo de base: a FRAIRON le quedó una línea de
$102.000, y a la regla automática de la base le puse "primero se cubre la semana" (mig 177).
**Lo que era verdad:** esa semana ya la lleva el libro de cajas. Mientras el cliente está activo se
la cobran sus semanas normales, y al liquidar el ajuste de salida la cuenta por los días que usó la
moto: a FRAIRON ya le faltaban $82.000 de días, semana incluida. La línea de $102.000 era la misma
semana otra vez.
**Por qué me equivoqué:** la nota de pendientes del 24-sep decía "$102.000 son primera semana (SÍ
se cobran)" y la tomé como regla verificada. No revisé si la liquidación ya la cobraba por otro lado.
**Qué casi costó:** $102.000 a FRAIRON al calcular su liquidación, y $2.000 de base mal reconocidos
a JORGE DAVID.
**Quién lo cazó:** yo, horas después, al reconstruir la cuenta de MELISSA y ver que la liquidación
le devolvía días no usados de esa misma quincena.
**Qué lo evita ahora:** una nota de pendientes es una pista, no una regla. Antes de cobrar un
renglón, **buscar si el mismo peso ya entra por otra puerta** de la cuenta (semanas, días usados,
deudas, acuerdo) — la misma lección de las cuentas que se separan.

### Construí "rodar" restando las semanas del monto pero no de la fecha
**Lo que hice:** en la mig 078 (31-jul) rodar tiempo se hizo restando las semanas rodadas de
`cajas_exigidas`. `diasEnMoraV2` y las fechas de `desgloseExigible` siguieron contando desde el
arranque del libro sin restarlas, y su espejo en ZALA copió lo mismo.
**Lo que era verdad:** si el monto se corre N semanas, la fecha de la deuda también. El 28-sep, 13
de los 16 clientes con semanas rodadas salían con más días de mora de los reales: ORLANDO "en mora
desde el 7-sep" con la moto en nuestra bodega, KEVIN "desde el 21" (la semana que la empresa
asumió). A 4 les salió el mensaje de mora de ZALA ese mismo día.
**Por qué no se vio en dos meses:** la prueba espejo compara pantalla contra base, y **las dos
tenían el mismo defecto**: daba 325/0. Y las pruebas de rodar solo miraban el monto. En el mismo
archivo, `semanaDeCierre` (D-026) sí sumaba las rodadas a la fecha: dos partes de `cicloPago.ts`
contaban el calendario distinto y nadie las comparó.
**Quién lo cazó:** yo, revisando la cuenta de ELKIN CARDALES a pedido del dueño: "debe 1 semana" y
"13 días en mora" no pueden ser verdad a la vez.
**Qué lo evita ahora:** `moraConSemanasRodadas.test.ts` prueba la FECHA y los DÍAS con casos
reales, no solo el monto. Y la lección: **el espejo prueba que las dos cuentas son iguales, no que
estén bien.** Cuando un campo (acá `cajas_exoneradas`) mueve el calendario, buscar en todo el código
cada lugar que calcula una fecha de caja y confirmar que lo use.

### Anuncié cuánto iba a bajar una cifra sin medirlo (2-oct)
**Lo que hice:** al proponer dar de baja YAV66H le dije al dueño que "lo que se debe hoy" bajaría
$260.500 (la deuda de migración de JESUS DAVID SABALLET). Lo dije razonando, sin medir.
**Lo que era verdad:** bajó **$3.088.500**. Al cerrar su contrato suspendido también dejaron de
contarse 14 semanas ($2.828.000) que el libro de cajas le seguía exigiendo.
**Quién lo cazó:** yo, al verificar después en la app; se lo dije y él decidió ("dejarlo así, eso
no es del todo cierto").
**Qué lo evita ahora:** antes de anunciar el efecto de un cambio de datos, **medir el desglose
actual del caso** (`estadoHoy`/`loQueDebe` de ese contrato) y decir cada parte, no solo la que se ve.

### Cerré una entrada al taller por la fecha y el sistema la lee por el estado (2-oct)
**Lo que hice:** en la mig 186 le puse `fecha_salida` a la entrada abierta de XYZ51H y lo di por
cerrado sin revisar cómo se lee "abierta".
**Lo que era verdad:** la vista `pendientes` (y la pantalla de Taller) leen `estado_tecnico <>
'Finalizado'`. El aviso "Lleva días en el taller" siguió saliendo; hizo falta la mig 187.
**Quién lo cazó:** yo, al verificar los avisos después de correr la 186.
**Qué lo evita ahora:** antes de "cerrar" algo a mano en la base, **leer la condición con que lo
leen la pantalla y las vistas** (grep del campo en `supabase/*.sql` y en `src/`) y cambiar ESE campo.
También: dije "aquí está el SQL" y no lo pegué; el dueño no tenía cómo correrlo. Revisar que lo que
anuncio esté en el mensaje.

### 🔴 Volví a hacer un manual sin el formato que ya estaba definido (5-oct)
**Lo que hice:** el dueño pidió un manual de Reportes y escribí `docs/MANUAL-REPORTES.md`: solo texto,
sin una sola pantalla. No busqué antes cómo se hacen los manuales en este proyecto.
**Lo que era verdad:** está definido desde el 10-sep y se reafirmó el 24-sep (este mismo archivo, el
derrape del manual de liquidación): **PDF A4 con capturas REALES de la app**, pantalla a la izquierda
y explicación a la derecha, lenguaje sencillo, el PDF fuera del repo (datos de clientes), los nombres
de botón en `<span class="boton">` para el candado `manualesAlDia.test.ts`, y mirarlo página por
página antes de entregar. Receta en `docs/manual-liquidacion/README.md`.
**Quién lo cazó:** el dueño: *"¿ya no habíamos definido cómo iban a ser los manuales?"*.
**Qué lo evita ahora:** es la segunda vez del MISMO error, así que la regla sube al índice de la
memoria (Reglas de trabajo): **un manual nuevo = copiar `docs/manual-liquidacion/` y su guion de
capturas**, nunca un formato nuevo. Antes de cualquier entregable, buscar si ya existe uno igual.

### Dije que lo que se descarga coincidía con la pantalla sin abrir un solo archivo (5-oct)
**Lo que hice:** le respondí al dueño que lo descargado era lo mismo que se veía. Lo había medido con
las cifras dentro del navegador, pero nunca generé un archivo para mirarlo como lo mira él.
**Lo que era verdad:** las cifras sí cuadraban (las 48 filas de su archivo de LUMAR, la prueba espejo
332 contratos y 0 diferencias), pero los archivos tenían defectos que solo se ven abriéndolos: columnas
cortadas en casi todos los Excel ("otas del contra", "Deud"), el total de Acuerdos con lo que FALTA
($77.438.900) bajo "Lleva abonado" (lo abonado era $23.908.000), ningún Excel decía con qué filtro se
bajó, y el PDF partía filas por la mitad entre una hoja y otra.
**Quién lo cazó:** el dueño, con la foto del Excel abierto: *"¿probaste generando y descargando los
archivos para ver qué significa cada fila?"*.
**Qué lo evita ahora:** `exportar.test.ts` (anchos, notas y total) y `pdfCortes.test.ts` (dónde se
corta cada hoja). Y la regla: **una descarga se da por buena solo después de generar el archivo y
leerlo**: el Excel celda por celda contra la base, el PDF pasado a imágenes y mirado en cada cambio de hoja.

### Prometí que borrar una deuda dejaba rastro solo, sin mirar si esa protección estaba viva (6-oct)
**Lo que hice:** en la mig 188 escribí "el borrado deja su rastro solo (mig 101)" y se lo dije al dueño
como un hecho. Lo saqué del archivo de la migración, no de la base.
**Lo que era verdad:** la protección de la mig 101 nunca estuvo viva en producción: no había ni un
renglón "Deuda ELIMINADA" en toda la base. Lo vi al comprobar después de correr la 188.
**Quién lo cazó:** yo, al verificar después; se lo dije al dueño y se arregló con la mig 189 (con una
prueba que borra una deuda de mentira y se deshace sola).
**Qué lo evita ahora:** lo que una migración vieja promete se comprueba EN LA BASE antes de contar con
ello (`pg_trigger`, `pg_proc`, una fila de prueba), igual que la lección de la mig 124.

### Le mandé al dueño un mensaje entero en inglés (6-oct)
**Lo que hice:** los pasos para terminar la liquidación de ANDRÉS salieron en inglés.
**Quién lo cazó:** el dueño: *"siempre haz todo en español"*.
**Qué lo evita ahora:** revisar el idioma antes de mandar, sobre todo los mensajes largos con tablas
(quedó también en la memoria de comunicación).

### Le pasé la migración 191 con un error que solo saltaba al escribir un aviso (7-oct)
**Lo que hice:** en la función de la cuenta del rodado pegué textos sueltos a una lista de avisos
(`v_avisos || 'texto'`). En Postgres eso no es un texto: lo lee como una lista mal escrita y revienta.
La migración quedó guardada (el error salió en la consulta de verificación, después del `commit`), y la
función fallaba en cuanto un cliente tenía un aviso (el primero fue RAMON, que está quieto).
**Quién lo cazó:** el dueño, al correrla: *"malformed array literal"*. Hubo que pasarle un segundo SQL.
**Qué lo evita ahora:** en plpgsql, todo texto que se pega a una lista va con `::text`; y una función
nueva se prueba contra un caso que pase por CADA rama (avisos, razones, acuerdo) antes de pasar el SQL.

### Le hice preguntas con la explicación tapada por la ventana (6-oct, noche)
**Lo que hice:** escribí la comparación de las opciones y abrí la ventana de preguntas encima.
**Quién lo cazó:** el dueño: *"no me dijiste nada"*.
**Qué lo evita ahora:** si la pregunta necesita explicación, va en texto y él contesta con el número
(memoria `feedback-preguntas-sin-ventana`).

### Entregué videos que "se reproducían" sin probarlos donde se iban a ver (7-oct, madrugada)
**Lo que hice:** grabé los 4 videos con Chrome, comprobé que Chrome los reproducía de corrido y los metí al
PowerPoint. Chrome entrega el MP4 "en pedazos", con duración 0 en el índice: PowerPoint, Windows y los
celulares no lo abren. Y cuando quise revisar saltando a la mitad, mi servidor de prueba no sabía entregar
pedazos del archivo (`Range`), así que la revisión decía "no salta" sobre un archivo que estaba bien.
**Quién lo cazó:** el dueño: *"los videos no se reproducen"*.
**Qué lo evita ahora:** `hacer-videos.mjs` rearma cada MP4 y lo comprueba solo (duración, saltar a tres
puntos, la voz a tiempo), y la prueba de PowerPoint es preguntarle al propio PowerPoint por COM cuánto
dura el video que tiene adentro. Regla: lo que va a salir del PC se prueba con el programa y el servidor
que lo van a abrir, no con el que lo hizo.

### Dije «los tipos pasan» con un comando que no revisaba nada (hasta el 8-oct)
**Lo que dije:** varias veces, mientras trabajaba, «los tipos pasan» o «los tipos están bien».
**Lo que era verdad:** usaba `npx tsc --noEmit -p .`, y el `tsconfig.json` de la raíz tiene `files: []`:
ese comando no revisa ni un archivo. Lo descubrí cuando `CalendarDays` se usaba sin importarlo y el
comando no dijo nada. A producción no llegó ningún error, porque antes de subir siempre corre
`npm run build` (= `tsc -b`), que sí revisa.
**Por qué me equivoqué:** nunca comprobé que el comando fallara con un error a propósito.
**Quién lo cazó:** yo, el 8-oct.
**Qué lo evita ahora:** la revisión de tipos es `npx tsc -b --noEmit` o `npm run build` (anotado en la
memoria `kit-diseno-pruebas-estado`). Regla: un chequeo que nunca vi fallar no prueba nada.

### La portada del portal del socio cortaba las caras (8-oct)
**Lo que hice:** puse la foto de portada con un alto fijo, «encuadrada arriba», y la di por buena
mirándola en un solo ancho de pantalla.
**Lo que era verdad:** con un alto fijo, en una pantalla más ancha el recorte cambia y se comía la
cabeza de la persona.
**Quién lo cazó:** el dueño, con una captura: *«mira que se corta la parte superior donde se le ven los
rostros»*.
**Qué lo evita ahora:** la portada es cuadrada (1:1, alto máximo 420 px) y encuadrada al 8 % de arriba,
así que el recorte es el mismo en todos los anchos. Regla: una foto recortada se mira en celular Y en
computador antes de entregarla.

### Le pasé la migración 193 y falló al correrla (8-oct)
**Lo que hice:** puse el «a nombre del dueño» (`set_config` de quién corre) DENTRO del bloque de prueba.
La prueba se deshace al final, y con ella se borró ese dato; después `registrar_migracion` lo leyó vacío
y reventó con *«invalid input syntax for type json»*.
**Quién lo cazó:** el dueño, al correrla. No quedó nada guardado (lo comprobé antes del segundo intento) y
hubo que pasarle el SQL otra vez. Es la segunda migración seguida que le paso con un error (la 191 el 7-oct).
**Qué lo evita ahora:** el `set_config` va arriba, fuera de la prueba (escrito en el encabezado de la 193).
Todavía nada automático: yo no puedo correr una migración antes de pasársela.

### Se me volvió a salir el inglés en los avisos de avance (8-oct)
**Lo que hice:** algunas notas mientras trabajaba salieron en inglés.
**Quién lo cazó:** el dueño: *«habla siempre en español»*. Es la segunda vez (la primera, el 6-oct).
**Qué lo evita ahora:** quedó reforzado en la memoria `comunicacion-espanol-ingles`: también los avisos
cortos de avance van en español, no solo los mensajes largos.

### Dije que los videos ya tenían letras sin mirarlos (9-oct)
**Lo que dije:** que los videos de la capacitación ya traían letras.
**Lo que era verdad:** desde el 7-oct salían sin ellas: en `grabar-video.html` un `Object.assign` pisaba el
texto de cada escena con un número. Los 4 videos que se compartieron el 7-oct no tenían letras.
**Por qué me equivoqué:** lo afirmé por cómo estaba escrito el código, sin abrir un video.
**Quién lo cazó:** el dueño: *«los videos que tengan letras o subtítulos»*.
**Qué lo evita ahora:** `comprobar-video.html` revisa que cada paso tenga letras en su caja (más de 800
puntos claros a la mitad de cada escena) y falla si no; se probó que falla con el video malo.

### Puse en la capacitación que el libro de semanas dice los mismos días que Cartera (9-oct)
**Lo que dije:** en la diapositiva de los colores del tema 6 y en el texto de la mig 194: «los días que dice
"venció el… (11 días)" son los mismos días en mora de Cartera».
**Lo que era verdad:** el libro cuenta desde el día que venció; Cartera le quita el día de gracia. Siempre
uno de diferencia (medido en 21 clientes: libro 4, Cartera 3).
**Por qué me equivoqué:** el espejo comparó FECHAS (0 diferencias) y yo lo extendí a los días sin medirlos.
**Quién lo cazó:** yo, al revisar el Excel de Reportes que trajo el dueño.
**Qué lo evita ahora:** arreglado el 10-oct (e160c9c): el libro muestra un solo número de días, calculado con
la MISMA función de Cartera (`moraDelLibro` → `diasEnMora`), medido 168 de 168 iguales; las semanas solo dicen
la fecha. Al medir apareció además que con acuerdo la diferencia era grande (3 contra 17, D-030). Falta corregir
la capacitación (P1). Regla: lo que dice «es lo mismo que X» se mide contra X en la cifra exacta, y mejor aún,
se calcula CON la función de X.

### El libro de semanas marca «esta» en una semana de agosto (9-oct)
**Lo que hice:** la semana de hoy se calcula como «período de hoy − semanas rodadas». Si hoy cae DENTRO del
tiempo rodado (la moto acaba de volver), el «esta» queda en la última pagada, que es de antes de guardarla.
Y la fila rodada muestra las semanas del calendario de pagos, no las fechas en que de verdad estuvo guardada.
**Quién lo cazó:** el dueño, con JOSE LUIS LOPEZ PONCE (RMZ68H): *«¿por qué las rodadas están después de la
actual?»*. Medido: «esta» mal puesta en 2 de 25 contratos con rodadas; fechas del calendario en 22 filas.
**Qué lo evita ahora:** arreglado el 10-oct (e160c9c) con 4 pruebas del caso RMZ68H (hoy dentro del tiempo
rodado: ninguna semana «esta», la fila rodada «hoy» con sus fechas reales; y pasado el tiempo, la 44 vuelve a ser
la de hoy). Regla: las pruebas de un calendario incluyen el caso «hoy cae en el hueco».

### El aviso de recolección leía una lista por su posición (9-oct)
**Lo que hice:** al agregar «Pagaron una parte» a los estados del Resumen, el aviso «N en la cola de
recolección» (que leía `estadosR[3]`) pasó a decir 83 en vez de 37.
**Quién lo cazó:** yo, revisando la pantalla antes de entregar. No llegó a producción.
**Qué lo evita ahora:** el aviso busca la fila por su clave. Regla: nunca leer una lista por su número de
posición; se busca por el nombre.

### Propuse el arreglo de los días antes de medir a los clientes con acuerdo (10-oct)
**Lo que dije:** que el libro quedaría «con la misma cifra de Cartera» quitándole a cada semana el día de gracia
(«venció el 5 oct · 3 días en mora»).
**Lo que era verdad:** eso solo cuadraba en los 107 sin acuerdo; en los 66 con acuerdo Cartera cuenta semana +
cuota juntas (D-030) y daba otra cosa (JUAN CARLOS LEAL: 3 contra 17).
**Por qué me equivoqué:** medí el caso que vi (21 clientes) y no la flota antes de proponer.
**Quién lo cazó:** yo, al medir antes de escribir el código. Costó dos vueltas de preguntas al dueño.
**Qué lo evita ahora:** el libro ya no hace su propia cuenta: llama la función de Cartera. Regla: antes de
proponer «queda igual a X», medir la flota entera contra X, no el caso que se tiene a mano.

### Busqué las marcas del motor con el texto de migraciones viejas (10-oct)
**Lo que hice:** para la mig 197 le pedí al dueño una consulta que buscaba «-- 3) Deudas» y «-- 4) Convenio»,
sacados de la mig 119. En la función viva esos títulos ya no existen. Salió vacía y hubo que pedirle dos consultas
más (las marcas y luego el tramo de líneas).
**Por qué me equivoqué:** la regla ya decía «leer la función VIVA, nunca un archivo viejo» (lección de la mig 124)
y la apliqué al parche pero no a la búsqueda de las marcas.
**Quién lo cazó:** la propia consulta (0 resultados). No se tocó nada.
**Qué lo evita ahora:** primero se pide la lista de comentarios de la función viva (una consulta, solo lee) y de
ahí salen las anclas; recién después se escribe el parche.

### Le di permiso de partir la palabra al nombre y quedó una letra por renglón (10-oct)
**Lo que hice:** para que «MIGUELUCHIRODRIGUEZ» no se saliera, le puse `overflowWrap: anywhere` a los nombres
grandes. En el resumen de Clientes (celular) el nombre compartía renglón con las etiquetas y tenía `flex: 1`: al
poder partirse, las etiquetas le quitaron todo el espacio y quedó una letra por renglón.
**Quién lo cazó:** yo, mirando la pantalla antes de subir. No llegó a producción.
**Qué lo evita ahora:** el nombre tiene ancho mínimo (`flex: 1 1 200px`) y las etiquetas bajan. Regla: cuando un
texto puede partirse, revisar qué más comparte su renglón; un `flex: 1` con ancho base 0 se encoge hasta nada.

### Le dije al dueño que pagar antes del rodado «dejaba todo igual» (22-oct)
**Lo que dije:** que si OMAR AGUSTIN pagaba los $147.000 antes de rodar, el rodado quedaba igual.
**Lo que era verdad:** el rodado exige deber más de $700.000 y él debía $702.000: cualquier pago antes lo bloqueaba.
**Por qué me equivoqué:** miré la cuenta de semanas y no las condiciones de entrada del rodado.
**Quién lo cazó:** yo, al revisar el flujo completo antes de que fuera al patio. Se lo corregí antes de que pasara.
**Qué lo evita ahora:** antes de dar instrucciones de un proceso, revisar sus condiciones de entrada con las cifras
del día (en el rodado «todo», D-050, el mínimo se mide con todo lo que debe).

### Afirmé dos cosas de ZALA sin medirlas (16-oct)
**Lo que dije:** que el usuario de análisis podía leer la tabla de cuentas (lo saqué del archivo de la mig 100) y
que la vitrina era lo único que ZALA podía ver (revisé tablas y vistas, no funciones).
**Quién lo cazó:** el dueño: «¿estás seguro de eso?». Se lo separé en medido / deducido / sin medir y le pasé la
consulta para cerrarlo.
**Qué lo evita ahora:** la regla de siempre, también para permisos: la base VIVA, no el archivo.

### Los heredoc de Git Bash se comieron las barras invertidas otra vez (22-oct)
**Lo que pasó:** al escribir rutas de Windows (`P:\Proyectos\...`) con heredoc y sed, quedaron sin barras; y dos
scripts de Python dentro de un heredoc no corrieron por lo mismo.
**Quién lo cazó:** yo, al ver la salida. Se rehizo con Edit.
**Qué lo evita ahora:** ya estaba escrito en `P:\NOTAS-DEL-DISCO.md`: rutas de Windows solo con Edit/Write, nunca
con heredoc ni sed.

### Le dije «40-50 botones sin bloqueo» con una búsqueda gruesa (23-oct)
**Lo que dije:** que unas 40-50 acciones que guardan no se bloqueaban, y armé un plan de «molde para todos los botones».
**Lo que era verdad:** de 64 botones que guardan, 63 ya se bloqueaban y 59 decían «Guardando…»; faltaban 5. La
búsqueda contaba funciones internas (subir fotos, pasos de un asistente) que se llaman desde un botón ya bloqueado.
**Quién lo cazó:** yo, al revisar botón por botón antes de tocar el código. Se lo corregí al dueño en la cara y
escogió arreglar solo los 5 + una prueba automática, sin rehacer los 59 que andaban.
**Qué lo evita ahora:** una búsqueda gruesa sirve para buscar, no para anunciar una cifra: medir el caso real
(botón por botón) antes de decir el número.

### La migración 204 falló la primera vez: traté un uuid como texto (23-oct)
**Lo que pasó:** `nullif(r.quien_recibe, '')` — `quien_recibe` es uuid, y la prueba de adentro falló con «invalid
input syntax for type uuid». La migración se deshizo sola (para eso está la prueba adentro); no quedó nada a medias.
**Quién lo cazó:** la prueba de la migración, al correrla el dueño.
**Qué lo evita ahora:** antes de escribir un trigger, mirar el TIPO de cada columna que se compara o se muestra
(en la migración que creó la tabla, o mejor en la base viva), no suponerlo por el nombre.

### Tomé el «antes» de la nómina con los datos a medio cargar (2-nov)
**Lo que pasó:** para comparar la nómina antes y después del libro de asignaciones, la primera foto de la semana del
19-oct decía $2.749.000 y 122 motos sin gestión; con todo cargado son $3.063.750 y 124. Solo revisé que la pantalla
no dijera «Cargando»; no revisé «No se pudo traer» ni que las cajas hubieran llegado completas.
**Quién lo cazó:** yo, porque el «antes» no cuadraba con la pantalla de ese momento. Se rehízo: código viejo y nuevo
sobre los MISMOS datos, en el mismo momento, en las 3 semanas. Salieron iguales.
**Qué lo evita ahora:** comparar viejo contra nuevo con los mismos datos al mismo tiempo, nunca dos fotos tomadas a
horas distintas; y antes de leer una cifra, que no diga «Cargando» ni «No se pudo traer».

### Dije «antes de responderte reviso algo» y no le respondí al dueño (2-nov)
**Lo que pasó:** a mitad de la nómina el dueño preguntó si había entendido lo del referido del equipo. Revisé el
formulario y los datos, y volví a la nómina sin contestarle. Su pregunta quedó sin respuesta toda la tarea.
**Quién lo cazó:** yo, al cerrar.
**Qué lo evita ahora:** una pregunta del dueño que llega en medio de una tarea se contesta en el siguiente mensaje,
aunque sea corto, antes de seguir con lo demás.

### Le volví a hablar en inglés al dueño (2-nov, cuarta vez)
**Lo que pasó:** mientras arreglaba la frase de la tarjeta y subía todo, los avisos cortos de avance salieron en inglés.
El dueño: *«¿por qué estás hablando en inglés?»* y *«piensa siempre en español»*. Ya había pasado el 6-oct, el 8-oct y
el 31-oct, y estaba escrito en la memoria. Pasó después de un resumen automático de la conversación escrito en inglés
y de avisos del sistema en inglés: me puse a pensar en inglés, y los avisos salieron en el idioma en que pensaba.
**Quién lo cazó:** el dueño.
**Qué lo evita ahora:** pensar en español también, desde la primera línea, aunque el resumen o los avisos del sistema
vengan en inglés. Si lo que pienso está en español, lo que escribo sale en español.

**Y otra vez, minutos después (2-nov):** con la entrada de arriba ya escrita y pensando en español, otros dos avisos de
avance salieron en inglés. El dueño mandó la foto: *«aja y entonces?»*. La causa de verdad no era solo el pensar: esos
avisos los escribo cuando el sistema me recuerda que le cuente al dueño cómo voy, y ese recordatorio llega en inglés;
lo contesté en su idioma. **Qué lo evita ahora:** antes de mandar cualquier aviso, por corto que sea, mirar que esté en
español. El recordatorio del sistema dice CUÁNDO avisar, no en qué idioma.

### La sexta vez, y la causa de fondo (3-nov)
**Lo que pasó:** al retomar la sesión, otros avisos de avance salieron en inglés («The project is intact…»). El dueño
mandó la foto: *«¿cómo podemos solucionar que hables o escribas en inglés los comandos o comentarios?»*.
**Quién lo cazó:** el dueño.
**La causa de fondo:** las cinco veces anteriores lo arreglé con promesas y notas en mi memoria, y la memoria me llega
como recordatorio de fondo, no como orden. Claude Code trae un ajuste, `language`, que le pasa el idioma a Claude como
orden del programa, y no estaba puesto en ningún archivo de ajustes.
**Qué lo evita ahora:** `"language": "spanish"` en `~/.claude/settings.json` (el del usuario; el `.claude/settings.json`
de la raíz del repo no sirve para esto, porque en las sesiones abiertas en `motogestion/` no se lee: en la conversación
del 3-nov el arranque del proyecto corrió 0 veces y el hook del usuario 12) y la REGLA DE IDIOMA arriba del CLAUDE.md.
Comprobado: apenas se guardó el ajuste, la orden «responde siempre en español» apareció en las instrucciones de esa
misma sesión. Si vuelve a pasar, el siguiente refuerzo es un recordatorio que se pegue a cada mensaje del dueño (hook
`UserPromptSubmit`).

### Le dije «6 ya no vuelven con su cliente» y eran 21 (3-nov)
**Lo que pasó:** al proponer mejoras al cuadro de motos guardadas por supervisor, conté las que ya no vuelven con su
cliente por el MOTIVO de la última recepción («Liquidación de contrato» o «Entrega voluntaria»): 6. Al revisar antes de
construir, con la regla que ya usa Inmovilizaciones (contrato con liquidación ni cerrada ni anulada), eran 21.
**Por qué:** cuando la moto ya estaba retenida por mora y después se le inicia la liquidación, no se hace otra
recepción, así que el motivo sigue diciendo «Retención por mora». El motivo no es la fuente de verdad de la liquidación.
**Quién lo cazó:** yo, antes de construir nada; se lo corregí al dueño en el mismo mensaje.
**Qué lo evita ahora:** si la app ya cuenta un concepto en otra pantalla (aquí, «En liquidación» de Inmovilizaciones),
se mide con ESA cuenta, no con un texto que se le parece.

**Y la etiqueta (3-nov, el mismo día):** el dibujo aprobado decía «21 en liquidación», pero en Reportes → Resumen la fila
«En liquidación» (hoy 5) cuenta otra cosa: contratos detenidos cuya moto ya tiene otro cliente. Lo vi al escribir la
fila del diccionario, antes de subir; quedó «con liquidación abierta» y la ayuda explica la diferencia. **Qué lo evita:**
antes de ponerle nombre a una cifra nueva, buscar ese nombre en el mismo módulo (regla 2 de las cifras), no solo el cálculo.

### Escribí «no es ZALA» y era ZALA (10-nov)
**Lo que pasó:** al medir quién se comía la salida de datos de Supabase (308 de 250 GB), encontré un programa en Python
que entraba con la cuenta de análisis y lo anoté en la memoria y en PENDIENTES como «no es ZALA (ZALA entra por el
pooler con `zala_lector`)». Le pregunté al dueño qué programa era. Contestó: *«eso lo hicimos por recomendación tuya»*.
Al leer el código de ZALA, era ZALA: además de la vitrina, su `datos.py` lee las tablas por REST con la cuenta de
análisis, y un hilo rehace la cuenta de cobros cada 60 segundos.
**Por qué:** concluí con UNA puerta conocida (la vitrina) que no tenía otra, sin abrir el código que podía decirlo.
**Quién lo cazó:** el dueño, con su respuesta; lo comprobé leyendo el código antes de proponer nada.
**Qué lo evita ahora:** antes de escribir «no es X», buscar en el código de X la cuenta, la dirección o el programa
que se vio en los registros (aquí, `Python-urllib` y la cuenta de análisis). Y una regla escrita (la de la vitrina)
no prueba que el código la cumpla: se mide.

### Le mostré dos tableros a la vez y no entendió; y leí «el siguiente lunes» como «el 16» (11-nov)
**Lo que pasó:** al armar la pizarra de los supervisores «tipo Trello» le puse al dueño, en una sola pregunta, dos
tableros para escoger (el día de cada supervisor y los encargos). Respondió «explícame mejor y más gráfico»; con un
dibujo animado de los dos, «aún no logro entender bien». Se entendió cuando le mostré **una sola** pizarra, como una
pizarra de oficina con papelitos, a las 8 a. m. y a las 5 p. m. Más tarde dijo «eso lo empezaremos a regir a partir del
siguiente lunes» y yo lo leí como «el lunes 16-nov»: preguntó «¿qué me entendiste?». Quería decir «arranca un lunes,
cuando esté lista» (D-083).
**Por qué:** dos opciones abstractas a la vez, sin antes una sola idea clara, es justo el «menú sin ejemplo» que prohíbe
la regla 1 de NO ROMPER. Y «el siguiente lunes» tenía dos lecturas y escogí una sin decirlo.
**Quién lo cazó:** el dueño, las dos veces.
**Qué lo evita ahora:** una idea nueva se muestra **una sola**, con algo que él conoce (la pizarra de la oficina), y solo
después se ofrecen variantes. Cuando una frase suya tiene dos lecturas (fechas, «eso»), se le dicen las lecturas antes
de planear sobre una.

### Puse la visita única a correr desde el 26-oct sin preguntar, y escribí un archivo fuera del proyecto (11-nov)
**Lo que pasó:** en la revisión de la nómina de CARLOS ARIZA (D-084), en la lista de «terminada» puse que la visita
repetida dejaba de pagarse desde la semana del 26-oct, con la misma fecha que el orden de pago. El dueño corrigió:
*«no eso cuenta como una sola visita siempre lo de repetir visitas»*. Y al publicar, para guardar la huella de los
archivos antes de tocarlos, escribí con una ruta relativa (`../../../../huella_antes.tmp`) que cayó en
`Documents\GitHub`, fuera del proyecto. Lo borré en la misma revisión.
**Por qué:** le apliqué a la visita la fecha de arranque del otro arreglo sin preguntar si era un error de siempre (vale
para todas las semanas) o una regla nueva (arranca un día). Y la ruta relativa dependía de la carpeta en que estaba la
consola en ese momento.
**Quién lo cazó:** el dueño, lo de la visita; yo, el archivo suelto, al leer lo que mostró el comando.
**Qué lo evita ahora:** cuando un arreglo trae fecha de arranque, preguntar por cada parte si es un error de siempre o
una regla desde un día. Los archivos de trabajo se escriben siempre con la ruta completa de la carpeta temporal de la
sesión, nunca con una ruta relativa.

### Otra vez en inglés, con el ajuste ya puesto (13-nov, séptima vez)
**Lo que pasó:** en la revisión de las placas de la nómina, el razonamiento que se ve en pantalla y algunos avisos
cortos salieron en inglés. El dueño: *«porque me hablas en ingles?»*. El ajuste `"language": "spanish"` del 3-nov
seguía puesto.
**Por qué:** era una sesión larga, con medidas de la flota y salidas de comandos; el ajuste manda en las respuestas,
pero el razonamiento se me fue al idioma de los avisos del sistema y de las salidas.
**Quién lo cazó:** el dueño.
**Qué lo evita ahora:** pensar en español desde la primera línea también en las tareas largas, y mirar cada aviso antes
de mandarlo. Si vuelve a pasar, queda el refuerzo que se propuso el 3-nov: un recordatorio pegado a cada mensaje del
dueño (hook `UserPromptSubmit`), que se pone solo con su sí.

### Dos maneras de contar la plata anotada tarde que movían a otros clientes (13-nov)
**Lo que pasó:** para que la nómina contara la plata del cliente por el día en que la pagó (D-087), probé primero que
lo «devuelto» (lo que no fue a semanas) contara para siempre: le corría a octubre un pago de agosto a la IEW64I. Después
probé contar solo lo que metieron los pagos anotados tarde: dejaba atrasada la semana del 2-nov de la RNN72H, que sí se
había pagado a tiempo con su saldo a favor.
**Por qué:** cambié la regla mirando las placas de la revisión, y cada manera arreglaba unas y movía otras que nadie
había preguntado.
**Quién lo cazó:** yo, midiendo toda la flota antes y después de cada manera, no solo las placas de la revisión.
**Qué lo evita ahora:** con la nómina, como con la cartera, cada cambio se mide en toda la flota y se mira placa por
placa todo lo que se mueve, también lo que no estaba en la lista. Las dos trampas quedaron como pruebas automáticas.

### Llamé «pago repetido» a dos semanas que el cliente pagó juntas (14-nov)
**Lo que pasó:** anoté a YESID BARRAZA (RLT72H) como pago repetido: el 30-oct ANGELA registró una transferencia de
$234.000 y un minuto después un efectivo de $234.000. El dueño: *«no parece ser así como dices»*. Tenía razón: el
cliente venía dos semanas atrasado y pagó las dos ese día; hay 14 pagos para las 14 semanas que se le exigieron.
**Por qué:** lo marqué solo por «mismo cliente, mismo valor, segundos de diferencia», sin contar cuántas semanas debía.
Y la cifra con que dije que «los dos llenaron semana» estaba mal sumada: `aplicado_tarifa` ya incluye el ahorro y yo
le volví a sumar `aplicado_ahorro` (de un pago de $234.000 me daba $299.000).
**Quién lo cazó:** el dueño.
**Qué lo evita ahora:** antes de llamar copia a un par, poner al lado las semanas exigidas y los pagos de ese contrato,
semana por semana. Si cada pago tiene su semana, no es copia. Y `aplicado_ahorro` nunca se suma encima de
`aplicado_tarifa`: es una parte de él.

### Mapeé la ventana y no la puerta (14-nov)
**Lo que pasó:** para la excepción de papeles (D-088) cambié el candado de la ventana «Entregar moto», pero antes de
abrirla Inmovilizaciones ya frenaba la moto con su propio aviso de papeles. Con solo la ventana, FREDY nunca habría
llegado al recuadro rojo.
**Quién lo cazó:** yo, al probarlo en la pantalla con la ZHO35G antes de publicar (no salía la ventana).
**Qué lo evita ahora:** antes de tocar una regla, buscar en todo `src/` la función que la dice (acá `textoBloqueo(`),
no solo el archivo que uno tiene en la cabeza, y probar el camino completo desde el botón que usa la persona.

### Leí «en una nueva sesión» al revés (18-nov)
**Lo que pasó:** el dueño escribió «en una nueva sesion / por otro lado ya solucionamos el tema de la saturacion en
supabase?». Yo entendí que la Evaluación se seguía en otra sesión y lo anoté así en la memoria y en PENDIENTES. Él:
*«nooo que en una nueva sesion ibas a abrir para revisar eso que te dije etendiste mal»*. Lo que pedía era abrir otra
sesión para revisar lo de Supabase.
**Por qué:** pegué la frase a lo que veníamos haciendo y no a la pregunta que venía justo después.
**Quién lo cazó:** el dueño.
**Qué lo evita ahora:** cuando el dueño dice «en una nueva sesión …», va con lo que dice al lado: se abre la tarjeta
de sesión aparte (`spawn_task`) para eso, y lo que se está haciendo sigue aquí.

### Le pregunté dos veces lo del diccionario de ZALA como si fuera del negocio (18-nov)
**Lo que pasó:** antes de hacer la Evaluación le pregunté si sus cifras iban al diccionario de ZALA. No entendió: *«como
las pueden pedir fuera de la app? porque zala diria algo asi?»*. Se lo volví a explicar y me contestó *«que tiene que
ver zala con eso, aun no entiendo»*.
**Por qué:** era papeleo mío, que sale de la REGLA DE LA VITRINA, y se lo presenté como si fuera una decisión del
negocio.
**Quién lo cazó:** el dueño.
**Qué lo evita ahora:** antes de preguntar, ver si es una pregunta de su negocio o de mi procedimiento. Si es de mi
procedimiento, la decido yo con la regla escrita y se la digo en una línea. Quedó como D-093: las cifras internas del
equipo no van al diccionario.

### 24-nov-2026 · Le di la 226 «lista para correr» y falló en la prueba
**Lo que dije:** que la 226 estaba completa y coherente, y que no se iba a cancelar por falta de datos.
**Lo que era verdad:** falló en la línea 58 de la prueba con `record "t" has no field "moto_id"`. En ese bloque `t`
era la variable de los ciclos y la usé también como nombre de la tabla de taller, y Postgres tomó la variable. Y
traía una segunda falla que todavía no había salido: la trampa de los claims en `''` al anotar la migración
(`aplicada_por` los lee como json). **Esa ya estaba anotada en la memoria por la sesión de la 227** («la 226 de
Johan tiene la misma trampa»), y yo no la leí antes de entregarla. Como todo iba en un `begin … commit`, no quedó
nada (medido después: ni la función nueva ni la anotación).
**Por qué me equivoqué:** releí la migración a ojo, y un bloque de prueba solo se revisa de verdad cuando corre:
Postgres compila cada línea la primera vez que llega a ella. Y no busqué en la memoria lo que otras sesiones
sabían de esa misma migración.
**Quién lo cazó:** el editor de Supabase, cuando la corrió el dueño.
**Qué lo evita ahora:** antes de entregar una migración, (1) buscar su número en la memoria (`grep -l "22[0-9]"`),
porque otra sesión puede haber anotado algo de ella; (2) pasarle el revisor de choques entre letras de tabla y
variables de cada bloque (está en la conversación del 24-nov, en `node -e`: se puede volver a escribir en un minuto);
y (3) si hay pruebas que cambian quién está conectado, poner `request.jwt.claims` en `'{}'` antes de anotar.

### 24-nov-2026 · La 227 falló al anotarse por la misma trampa de los claims que ya estaba resuelta
**Lo que dije:** que la 227 estaba lista para correr.
**Lo que era verdad:** la guarda y la prueba pasaron, pero `registrar_migracion` dio `22P02 invalid input syntax for
type json`. La prueba entra como una persona de cada rol, y al deshacerse deja `request.jwt.claims` en `''`;
`aplicada_por` los lee como json. Las migs 212, 215, 217 y 220 ya ponían `'{}'` antes de anotarse, y la memoria lo
tenía escrito. Como todo iba en `begin … commit`, no quedó nada.
**Quién lo cazó:** el editor de Supabase, en la primera corrida del dueño.
**Qué lo evita ahora:** lo mismo que la entrada de la 226, punto 3. Toda prueba que simula usuarios termina con
`perform set_config('request.jwt.claims', '{}', true);`.

### 24-nov-2026 · Cuatro migraciones creían cerrar funciones con `revoke … from public`, y `anon` seguía entrando
**Lo que se creía:** que `revoke execute … from public` dejaba una función solo para quien inicia sesión (migs 065,
068, 076 y 117).
**Lo que era verdad:** Supabase le da el permiso a `anon` **directo**, no a través de PUBLIC, cada vez que se crea una
función. Seis funciones con llave maestra (SECURITY DEFINER) se podían llamar sin iniciar sesión, solo con la llave
pública que va dentro de la app; tres de ellas ni siquiera tenían `revoke`. Lo cerró la mig 227.
**Quién lo cazó:** la auditoría del 24-nov, midiendo con `has_function_privilege('anon', …)` en la base viva.
**Qué lo evita ahora:** al crear o abrir una función se escribe `revoke execute … from public, anon` y luego el
`grant` a quien sí. Y se comprueba con `has_function_privilege('anon', …)`, no leyendo el archivo.

### 24-nov-2026 · Dije que «alguien» había cambiado las plantillas, y había sido la primera corrida de la 228
**Lo que dije:** que la 228 no cambió nada porque «alguien lo hizo antes», y me puse a buscar qué sesión había sido.
**Lo que era verdad:** la 228 corrió bien a las 19:09: las tres filas y su anotación tienen esa misma hora. El error
que me trajo el dueño era de una segunda corrida, y la guarda hizo lo correcto. Pero su mensaje («estas filas no están
como se esperaba») parecía decir otra cosa, y yo lo creí sin mirar el registro.
**Por qué me equivoqué:** saqué la conclusión del texto del error y no del dato. El registro de migraciones lo
resolvía en una línea (regla 4 de CLAUDE.md: antes de culpar, verificar con fechas).
**Quién lo cazó:** la consulta de solo lectura que le pedí al dueño, en la columna `ultimas_migraciones`.
**Qué lo evita ahora:** (1) ante un «no está como se esperaba», mirar primero `migraciones_aplicadas` y la hora del
cambio; (2) la guarda de una migración revisa primero si ya está anotada y lo dice con todas las letras: «ya se corrió
el …, no hace falta volver a correrla». La 228 ya lo hace.

### 27-nov-2026 · Puse como prueba en una nota permanente un kilometraje que no había cruzado con nada
**Lo que hice:** en la primera versión del SQL de WILSON, la nota que queda para siempre en su ficha decía que la
RLZ98H «tiene sus 6 fotos y 14.775 km del 26-nov», como prueba de cómo se recibió.
**Lo que era verdad:** el 13-nov esa misma moto tenía 33.221 km. Los 14.775 casi seguro están mal escritos, y la nota
los habría dejado como un hecho comprobado.
**Por qué me equivoqué:** copié el dato de la recepción sin mirar el historial de la moto. Lo traté como evidencia
porque estaba en un formulario.
**Quién lo cazó:** yo, antes de que el dueño lo corriera, al medir las recepciones de la RLZ98H por otra razón (la
pregunta del dueño sobre la deuda del taller).
**Qué lo evita ahora:** ninguna cifra entra a una nota de corrección sin compararla con el registro anterior de esa
misma moto o ese mismo contrato. Si no cuadra, la nota la nombra como dato por revisar, no como prueba.

### 27-nov-2026 · Le ofrecí al dueño cómo cobrar la retención de WILSON antes de preguntarle si la retención era correcta
**Lo que hice:** al retomar el caso le pregunté cómo resolver la retención (pagar todo, o multa más convenio), y él
contestó «multa + convenio».
**Lo que era verdad:** la recolección había sido un error de botón; tocaba recibirle la prestada y devolverle su moto.
El dueño lo tuvo que aclarar después («esa moto se marcó como retenida y lo que había que hacer era…»), y su primera
respuesta hubo que descartarla.
**Por qué me equivoqué:** pregunté el CÓMO antes del QUÉ. La opción «fue un error» estaba en mi lista, pero en el
último lugar, como si fuera la rara.
**Quién lo cazó:** el dueño.
**Qué lo evita ahora:** en un caso que alguien reporta como «confusión», la primera pregunta es si lo registrado
estuvo bien o fue un error. Recién después se pregunta cómo se cobra (regla «preguntar el POR QUÉ, no solo el qué»).

### 28-nov-2026 · Le respondí a CARLOS ALVAREZ que la XZI13H estaba «guardada desde el 22-sep» sin cruzarlo con los pagos
**Lo que dije:** el 13-nov, en la respuesta a su reporte de nómina: «La moto está guardada desde el martes 22 de septiembre.
El cliente sigue abonando por pedazos».
**Lo que era verdad:** LUIS ANGEL BERMUDEZ tuvo la moto hasta el 20-nov (lo confirmó el dueño el 28-nov). Después de la
retención del 22-sep se la devolvieron sin registrarlo, y él pagó su semana 7 semanas seguidas. El mismo dato falso hizo que
la LIQ-0142 le devolviera $1.430.000 de más.
**Por qué me equivoqué:** tomé el estado del sistema (contrato «Suspendido», moto «Recuperada») como la verdad, y cuando los
pagos lo contradecían los expliqué como «abonos por pedazos» en vez de preguntar. El supervisor reclamaba justo eso.
**Quién lo cazó:** el dueño, al pedir revisar la LIQ-0142; apareció al rehacer la cuenta.
**Qué lo evita ahora:** antes de afirmar que una moto estuvo guardada, se miran los pagos posteriores a la retención: si pagó
semanas completas, la moto estaba en la calle y se pregunta. Falta el aviso en la pantalla de liquidación (PENDIENTES P0,
LIQ-0142).

### 28-nov-2026 · Di una cifra de pagos sin sumarla
**Lo que dije:** que después del 22-sep LUIS pagó «unos $1.239.000 en 20 pagos».
**Lo que era verdad:** $1.260.000 en 18 transferencias (del 1-oct al 19-nov), más $200.000 el mismo 22-sep.
**Por qué me equivoqué:** la calculé leyendo la lista a ojo en vez de sumarla con la consulta.
**Quién lo cazó:** yo, minutos después, al medir la flota con la consulta; lo corregí en el mismo mensaje del diagnóstico.
**Qué lo evita ahora:** ninguna cifra de plata sale al chat sin haberla sumado con código.

### 28-nov-2026 · Dejé la LIQ-0142 en «calculada», con la trampa a la vista, y dije que quedaba lista
**Lo que hice:** la corregí a $1.076.000 y la dejé en el paso «calculada». Ahí sigue a la vista el botón «Registrar revisión
y calcular», y la fecha vuelve sola al 22-09. Le dije al dueño que la tarea estaba terminada y le avisé de la trampa por
escrito.
**Lo que pasó:** 4 minutos después alguien le dio ese botón y quedó en $2.506.000. No se sabe quién. A esa hora la LIQ-0142
también estaba abierta en el navegador de mi sesión, con ese botón a la vista.
**Por qué me equivoqué:** dejar una trampa anotada no la cierra. El paso siguiente, «documento generado», quita ese botón,
y no lo propuse. Tampoco cerré la liquidación abierta en mi navegador antes de irme.
**Quién lo cazó:** el dueño («parece que dañaron la liquidación»).
**Qué lo evita ahora:** cuando una pantalla tiene una trampa que sigue viva, se deja el registro en el paso donde la trampa
ya no aparece (o se pregunta si llevarlo allí), y no se dejan pantallas abiertas con botones de plata al terminar.

### 28-nov-2026 · Le di al dueño un paso a paso que la base iba a rechazar
**Lo que dije:** para rodarle a YERLIS (XZN23H) 2 semanas ya decididas como «cobrar», le pasé 4 pasos en la app y le
aseguré que la ventana de Contratos «no frena por haber ya una decisión de cobrar en esas fechas».
**Lo que era verdad:** la pantalla no frena, pero la base sí (candado de la mig 203: una decisión por cada tiempo
guardado). El paso 3 habría fallado con la cliente sentada esperando firmar.
**Por qué me equivoqué:** revisé el componente y di por hecho que lo que la pantalla deja, la base lo deja; no busqué
los triggers de la tabla.
**Quién lo cazó:** el dueño, al preguntar «¿no importa si sale como cobradas y después como rodadas?».
**Qué lo evita ahora:** antes de darle al dueño un paso a paso que guarda en una tabla, se buscan en `supabase/` los
`create trigger … on <tabla>` y sus políticas, y se dice qué puede rechazar la base.

### 2-dic-2026 · La 231 falló al anotarse por la trampa de los claims: tercera vez
**Lo que dije:** que la 231 (noticas de deudas) estaba lista para correr.
**Lo que era verdad:** la prueba pasó entera, pero `registrar_migracion` dio `22P02 invalid input syntax for type
json`. Es la misma trampa de la 226 y la 227: la prueba hace de CARLOS ARIZA con `set_config('request.jwt.claims', …)`,
al deshacerse la deja en `''`, y `migraciones_aplicadas.aplicada_por` la lee como json. Como todo iba en
`begin … commit`, no quedó nada (medido desde la app: ni la columna `deuda_id` ni `nombres_equipo` existían). Se
corrigió anotando la migración ANTES de la prueba, y la segunda corrida dio `true · 2 · true · 0`.
**Por qué me equivoqué:** escribí una migración con prueba de usuario sin buscar en DERRAPES ni en la memoria
«claims» o «registrar_migracion». Las dos entradas del 24-nov decían qué hacer, y no las leí.
**Quién lo cazó:** el editor de Supabase, en la primera corrida del dueño.
**Qué lo evita ahora:** una regla que hay que recordar ya falló tres veces, así que el arreglo de verdad es quitar la
trampa: que `aplicada_por` lea los claims con `nullif(…, '')` antes de pasarlos a json (propuesto el 2-dic en
PENDIENTES › P4, sin aprobar). Mientras no se haga, toda migración con prueba de usuario se anota antes de la prueba,
o termina con `perform set_config('request.jwt.claims', '{}', true);`.

### 3-dic-2026 · El aviso de la edad mandaba al funcionario a un botón «Editar» que no existe
**Lo que dije:** el aviso del contrato y de la cesión decía «Llénela en Clientes, con Editar».
**Lo que era verdad:** en el panel del cliente no hay ningún botón «Editar»: el que abre el formulario se llama
«Actualizar datos / documentos». La secretaria habría buscado un botón que no está. Se corrigió antes de publicar.
**Por qué me equivoqué:** escribí el texto de memoria, por cómo suelen llamarse esos botones, sin abrir la pantalla
real que el funcionario tiene delante.
**Quién lo cazó:** yo, en la revisión a 375 px, al ir a apretar el botón que mi propio aviso nombraba.
**Qué lo evita ahora:** todo texto que mande al funcionario a otra pantalla («vaya a…», «con el botón…») se escribe
copiando el nombre del botón de la pantalla real (o con `grep` del texto del botón en `src/`), nunca de memoria.

### 3-dic-2026 · Después del resumen automático volví a pensar y avisar en inglés
**Lo que dije:** los avisos cortos entre paso y paso de la publicación de la edad mínima («The wizard closed without
saving…», «Published on main…», «Production is…»), en inglés; el razonamiento también.
**Lo que era verdad:** la regla de idioma (arriba del CLAUDE.md) pide español en TODO lo que el dueño ve, también cada
aviso corto y el razonamiento. Solo los mensajes largos salieron en español.
**Por qué me equivoqué:** la conversación se resumió sola a mitad de trabajo; el resumen llega en inglés y el
recordatorio automático de idioma solo viene con cada mensaje del dueño, así que lo primero que leí al retomar fue
inglés y seguí en inglés. Es la misma causa del 2-nov.
**Quién lo cazó:** el dueño: «¿por qué no usas la regla de siempre hablar y pensar en español?».
**Qué lo evita ahora:** al retomar después de un resumen, la primera línea del razonamiento y de cada aviso se revisa
antes de enviarla. Y desde el 3-dic (el dueño: «Sí, ponlo») hay un aviso automático justo después de cada resumen
(`SessionStart` con `"matcher": "compact"` en `~/.claude/settings.json`) que recuerda retomar todo en español, para
que el hueco no dependa de mi memoria.

### 9-dic-2026 · Le di la 237 «revisada y lista» y falló por un CASE dentro de un IF
**Lo que dije:** que la 237 estaba revisada contra la base viva y lista para correr.
**Lo que era verdad:** en la línea 445 había un `CASE … THEN … END` sin paréntesis dentro de la condición de un
`IF … THEN`. PL/pgSQL lee la condición hasta el primer `THEN` que encuentra, así que la cortó a la mitad («syntax error
at end of input»). La transacción se deshizo sola y no se guardó nada. Con el paréntesis corrió bien a la segunda.
**Por qué me equivoqué:** revisé nombres de columnas, frenos y la cuenta de la plata, pero no la gramática de PL/pgSQL.
Y acá no hay dónde compilar una función antes de pasársela al dueño.
**Quién lo cazó:** el editor de Supabase, en la primera corrida del dueño.
**Qué lo evita ahora:** un `CASE` dentro de la condición de un `IF`, `ELSIF`, `WHILE` o `EXIT WHEN` va **siempre entre
paréntesis**. Antes de entregar una migración se buscan esas condiciones con un script; el que encontró esta tarda un
segundo.

### 9-dic-2026 · Le reenvié la 237 con «dale Run» un miércoles antes de las 6 p. m.
**Lo que hice:** después del error de la línea 445 le pegué el bloque corregido con «pega todo el bloque y dale Run».
No le recordé que ese día era de pago. Lo corrió a las 11:50 a. m.
**Lo que era verdad:** la regla de despliegue (CLAUDE.md) dice que lo que toca cartera no se corre lunes ni miércoles
antes de las 6 p. m. El dueño había elegido «después de las 6», y la cabecera de la 237 lo decía. Pero un aviso dentro
de 600 líneas de SQL no lo lee nadie.
**Por qué me equivoqué:** estaba pendiente del error y di por hecho que la hora ya estaba acordada. No miré el reloj.
**Quién lo cazó:** yo, a las 12 m., al ver en `migraciones_aplicadas` la hora en que quedó anotada. No hizo daño: los
pagos siguieron entrando y el único con plata al acuerdo (NHT24I) quedó bien.
**Qué lo evita ahora:** antes de pegar un bloque que toca plata, miro la fecha y la hora (`date`). Si es lunes o
miércoles antes de las 6, el bloque no se pega todavía: se dice que está listo y a qué hora se puede correr.
O el bloque trae su propia guarda de hora al principio: si se corre lunes o miércoles antes de las 6, se detiene
sin tocar nada. La corrección de la flota del 9-dic ya la trae.

### 9-dic-2026 · La 240 se frenó al anotarse: la prueba de «hacerse pasar» dejó vacío el dato del usuario
**Lo que dije:** que la 240 estaba ensayada contra la base viva (la prueba de antes corrió bien, con rollback).
**Lo que era verdad:** ensayé solo la prueba de antes, no la migración entera. Esa prueba se hace pasar por otras
personas con `set_config('request.jwt.claims', …, true)` dentro de un sub-bloque que se deshace; al deshacerse, el
dato queda como texto vacío (no como «sin dato»). La columna `migraciones_aplicadas.aplicada_por` tiene por defecto
`current_setting('request.jwt.claims', true)::json ->> 'email'` sin `nullif`, y un texto vacío no es json: «invalid
input syntax for type json» en `registrar_migracion`. Todo iba en una sola transacción: no se guardó nada.
**Por qué me equivoqué:** di por bueno el ensayo de una parte como si fuera el de todo el bloque. Y la trampa ya era
conocida: está en PENDIENTES desde el 2-dic («quitar la trampa de los claims», rompió la 226, la 227 y la 231). No la
busqué antes de escribir una migración que se hace pasar por otros usuarios.
**Quién lo cazó:** el editor de Supabase, en la primera corrida; la causa salió corriendo la misma 240 terminada en
`rollback` (el error dice la función y la línea).
**Qué lo evita ahora:** (1) toda migración que se hace pasar por otro usuario deja `set_config('request.jwt.claims',
'{}', true)` antes de anotarse, como la 240; (2) el ensayo es la migración ENTERA con `commit` cambiado por `rollback`,
no un pedazo. La columna frágil sigue en PENDIENTES (P4, «quitar la trampa de los claims», sin aprobar); no se
cambió de paso.

### 11-dic-2026 · Le confirmé el caso de CESAR (ZHO34G) en el idioma de la base y tuvo que pedir «EXPLICALO MEJOR»
**Lo que hice:** el dueño me dio los datos de CESAR (entrega, 9 semanas de incapacidad, $2.475.000 al 31-ago) y me
preguntó si había entendido. Le contesté con lo que yo había medido: semanas previas, pagadas contra el total,
exoneradas.
**Lo que era verdad:** la regla 1 de «no romper lo que ya funciona» (CLAUDE.md) pide explicar en palabras sencillas y
con un ejemplo concreto, y si el dueño no entiende, el problema es la explicación. Contestó «EXPLICALO MEJOR».
**Por qué me equivoqué:** venía de medir tablas y le hablé en el idioma de las tablas, no en el de su negocio.
**Quién lo cazó:** el dueño.
**Qué lo evita ahora:** el caso de un cliente se explica con una línea de tiempo de SUS fechas (entrega, incapacidad,
migración, hoy) y con lo que va a pagar cada lunes; los nombres de campos no salen en la explicación. Eso fue lo que
funcionó la segunda vez y lo que llevó a la decisión (D-108).

### 12-dic-2026 · Le ofrecí al dueño «cobrar o rodar» el tiempo guardado de la RML54H sin mirar antes qué se había decidido y qué había firmado el cliente
**Lo que hice:** encontré que el préstamo de la RML54H le había frenado el cobro (D-111) y le puse al dueño a elegir
qué hacer con las 9 semanas en que la moto estuvo guardada: «A cobrar / B rodar», recomendando B. Dijo «me enredé».
**Lo que era verdad:** el 9-nov ya se había decidido «cobrar» ese tiempo (`acuerdos_tiempo_rodado`), y lo que firmó
el cliente (ROD-0005) no decía nada de ese tiempo. El dueño lo tuvo que preguntar dos veces («¿no se le cuadró ya ese
tiempo?», «¿no firmó también…?»), y en el camino cambié la recomendación dos veces.
**Por qué me equivoqué:** medí la plata (semanas, pagos, deudas) y no los PAPELES: las decisiones guardadas y lo
firmado. Una decisión de tiempo guardado vive en `acuerdos_tiempo_rodado`, no en los pagos.
**Quién lo cazó:** el dueño, con sus preguntas.
**Qué lo evita ahora:** antes de ponerle al dueño a decidir algo sobre un cliente, leer qué se decidió y qué se firmó
para ese mismo tiempo (`acuerdos_tiempo_rodado`, `rodados_por_deuda`, convenios) y empezar la explicación por ahí.
De paso: el número de decisión se mira en `origin/main` (con `git fetch`) justo antes de escribirlo; el 14-dic otra
sesión subió la D-110 mientras yo escribía la mía, y en la base quedó «D-110» en vez de D-111.

### 14-dic-2026 · Le dije al dueño que un segundo rodado para JOSE (RML54H) era «un cambio pequeño en la base», sin haber mirado quién lee los rodados
**Lo que hice:** el dueño preguntó si se podía rodar también la deuda nueva de JOSE ($936.000), que ya tenía el
ROD-0005. Le contesté que un segundo rodado era un cambio pequeño: quitar el freno de «uno por contrato».
**Lo que era verdad:** tres funciones de la base (`rodado_pendiente_liquidacion`, `rodado_revisar_saldado`,
`rodado_por_liquidacion`) y dos pantallas (Contratos y Reportes) toman UN solo rodado por contrato (`limit 1`,
`.find`). Con dos, la liquidación le cobraría solo el último y se perderían las semanas del primero. Lo encontré
después, al mapear, y se lo tuve que corregir. Al final se hizo lo que el dueño había propuesto: anular el ROD-0005
y hacer un solo rodado nuevo con todo junto (ROD-0013), sin tocar código.
**Por qué me equivoqué:** dimensioné el cambio por el freno que se veía (el índice único), no por todo lo que depende
de esa regla. Es la REGLA DE MAPEO INTEGRAL, saltada en la respuesta, no en el trabajo.
**Quién lo cazó:** yo, al mapear antes de escribir nada; no se tocó nada con la cuenta equivocada.
**Qué lo evita ahora:** antes de decirle al dueño el tamaño de un cambio, buscar en la base (`pg_get_functiondef`,
migraciones) y en `src/` todo lo que lee esa tabla o esa regla; el tamaño se dice después del mapa, no antes.

### 14-dic-2026 · La 243 se cayó al anotarse por la misma trampa de la 240, y yo la había dado por probada
**Lo que dije:** que la 243 estaba probada en seco y lista para correr; la dejé cargada en el editor.
**Lo que era verdad:** había ensayado la prueba interna (cerrar y reabrir la LIQ-0103), no la migración entera. Al
correrla el dueño (5:50 p. m.) se cayó en `registrar_migracion` con «invalid input syntax for type json»: la prueba
se hace pasar por el dueño dentro de un sub-bloque que se deshace, y deja `request.jwt.claims` en texto vacío. Es el
derrape del 9-dic (la 240), y antes rompió la 226, la 227 y la 231. No dejó nada (medido).
**Por qué me equivoqué:** no leí DERRAPES antes de escribir una migración que se hace pasar por otro usuario. Leí la
242 para copiarle el formato y no vi la línea que la protegía (`set_config('request.jwt.claims', '{}', true)`).
**Quién lo cazó:** el editor de Supabase, en la corrida del dueño.
**Qué lo evita ahora:** las dos reglas del 9-dic, que esta vez no cumplí (la línea antes de anotarse y el ensayo de la
migración ENTERA con el `commit` cambiado por un `raise`; así se ensayó la 243 corregida y pasó). Y como ya van
cinco, se le vuelve a proponer al dueño la causa de fondo, de una línea: P4 «quitar la trampa de los claims».
**✅ Arreglado de raíz el mismo día (mig 244, 6:15 p. m.):** `aplicada_por` lee el dato con `nullif(…, '')`. Ya no
hace falta acordarse de la línea `'{}'`, aunque dejarla no hace daño.

### 29-dic-2026 · En la revisión de los «Aprobados» con moto dije dos datos sin medirlos
**Lo que dije:** (1) que la moto de uno de los tres clientes era su moto propia; (2) que no hacía falta quitarle la
visita asignada a dos clientes porque el supervisor «los ve por las visitas que él mismo les hizo».
**Lo que era verdad:** (1) ese cliente tiene un préstamo activo, y durante el préstamo `contratos.moto_id` apunta a la
moto PRESTADA; la foto de después del SQL salió con la otra placa. El SQL estaba bien (usó el `moto_id` medido); lo
que estaba mal fue la placa que nombré. (2) Según la mig 026, el supervisor ve a un cliente por la moto a su cargo, por
`clientes.visita_asignada_a` o por una visita con `asignada_a` = él, no por quién la hizo. La conclusión (no tocar) no
cambia, porque no tocarla no le quita nada a nadie, pero la razón la dije sin leerla.
**Por qué me equivoqué:** nombré la moto por el contrato sin mirar si había préstamo, y expliqué el acceso de memoria
en vez de leer `mis_clientes_subadmin()`.
**Quién lo cazó:** yo, con la foto de después (1) y al releer la función antes de cerrar (2). No se tocó nada con el
dato equivocado.
**Qué lo evita ahora:** al decir «la moto de X», mirar primero si tiene un préstamo activo; al decir quién ve qué,
citar la función de la base que lo decide (`mis_clientes_subadmin`, `mis_visitas_asignadas`) y no la intuición.

### 30-dic-2026 · En el bono de los supervisores conté como «pagada» una semana que la nómina no paga
**Lo que dije:** que una moto contaba como «pagó su semana» aunque el cliente no hubiera abonado esa semana la cuota
del acuerdo, y le mostré al dueño totales armados así.
**Lo que era verdad:** en la nómina la semana y la cuota del acuerdo van juntas: si la cuota llega en otra semana, se
paga como atrasada, y si no llega, no se paga. Mi cuenta daba por pagadas 32 semanas que se cubrieron con un acuerdo
(papel, sin plata) y 163 en que la cuota llegó en otra semana. Medido con `nominaSemanaDetallada()`: la nómina pagó
152 de esas 163 como atrasadas. Con la regla de la nómina, el total era $2.753.217.
**Por qué me equivoqué:** clasifiqué los renglones por su nombre (`pago_otra_semana`, `acuerdo_cubrio`) sin leer qué
hace la nómina con cada uno.
**Quién lo cazó:** yo, al leer el código de la nómina para contestarle al dueño «¿cómo se está pagando la nómina
actualmente?». Se le explicó, eligió la regla de la nómina y el PDF salió con esa.
**Lo otro del mismo día:** cuatro veces el dueño dijo que no entendía («aun no entendi», «no me has entendido?»). La
explicación iba dentro de la ventana de la pregunta, que tapa el resto. Entendió cuando se lo expliqué en el mensaje,
con un ejemplo y una tabla.
**Qué lo evita ahora:** cuando una cuenta nueva diga que «es como la nómina», leer en `nominaCobradores.ts` qué hace
la nómina con cada caso y medir las dos cuentas lado a lado antes de mostrarle una cifra al dueño. Y las explicaciones
van en el mensaje, con un ejemplo; la ventana de la pregunta lleva solo la pregunta.

### 31-dic-2026 · La prueba de la migración 248 esperaba «true» y la base escribe «t»
**Lo que pasó:** le entregué al dueño la 248 diciendo que tenía su prueba adentro. Al correrla, la prueba la frenó:
«PRUEBA 248 (a) falló: false|true|t|1|t|…». La función había hecho todo bien (guardó, el reintento dijo «ya estaba»,
la segunda recolección no entró, contrato Suspendido, multa y lavada). Lo que estaba mal era lo que la prueba esperaba:
`concat_ws` escribe un sí/no como `t`/`f`, y yo había escrito `true`. La parte (b) tenía el mismo defecto.
**Por qué me equivoqué:** escribí el resultado esperado de memoria y no lo comparé con una corrida real. Probé la
ventana con una base de mentira, pero la prueba de la base solo se puede correr en la base, y eso lo hace el dueño.
**Quién lo cazó:** la prueba misma, en la base, al correrla el dueño. No se guardó nada: medido después (13:03), la
función no existía y la 248 no estaba anotada.
**Qué lo evita ahora:** en una prueba que arma un texto con `concat_ws`, los sí/no se esperan como `t`/`f` (o se
convierten antes con `::text`, que sí da `true`/`false`). Y antes de entregar una migración con prueba, leer línea
por línea cómo sale cada pedazo del texto esperado.

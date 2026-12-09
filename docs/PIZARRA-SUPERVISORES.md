# La pizarra de los supervisores («tipo Trello»)

*Pedido del dueño el 11-nov-2026: «recuerdas lo que dije de hacerlo así tipo Trello?». Armado ese día, pregunta por
pregunta, con los dibujos que vio en el chat. **Es una propuesta: nada está construido.** Se aprueba parte por parte
(sección 10). Las decisiones que faltan están en la sección 11.*

De dónde sale:
- el plan de trabajo de los supervisores, hablado en la sesión en la nube «Plan de trabajo supervisores cartera»;
- la investigación de Trello del 3-nov, en `docs/INVESTIGACION-TRELLO.md`;
- lo que se midió en la base el 3-nov y el 11-nov, solo leyendo.

---

## 1. En pocas palabras

Cada supervisor tiene una **pizarra con papelitos**. Cada papelito es un trabajo de hoy: un cliente que debe pagar,
una moto por recoger, una visita, un encargo del jefe. El papelito **se corre solo** de columna cuando el supervisor
hace el trabajo con los botones de siempre, o cuando pasa la cosa de verdad, por ejemplo cuando el cliente paga.

El jefe ve la pizarra de cada uno y una pantalla con todos juntos. Al final del día, lo que nadie hizo se ve en rojo,
y el supervisor no puede cerrar el día sin reportarlo (sección 7).

---

## 2. Por qué así (lo medido)

| Qué | Cifra | Cuándo se midió |
|---|---|---|
| Gestiones anotadas desde Cartera → Hoy, donde un toque abre WhatsApp y deja la constancia | 1.666 en 30 días | 3-nov |
| Avisos marcados como atendidos a mano | 6 en cinco semanas | 3-nov |
| Encargos montados en «Mi Día» | 2 en dos meses, las dos cancelados (eran la prueba) | 11-nov |
| Avisos que caen en un puesto y no en una persona (secretaría, ADMIN) | 231 | 3-nov |
| Contratos activos que pagan el lunes | 271 de 310 (el miércoles, 32) | 11-nov |
| Motos por supervisor | CARLOS ÁLVAREZ 94 · CARLOS ARIZA 83 · BRANDON ROJAS 80 · LUMAR 50 · WILINTON MORA 30 | 11-nov |

Lo que dicen esos números:
1. **Lo que se anota solo al trabajar, se anota. Lo que pide un paso de más, no se hace.** Por eso en la pizarra
   cada paso se marca solo con algo que el supervisor ya hace.
2. **Los encargos no se usan porque no avisan:** al supervisor no le suena el celular. WhatsApp sí suena.
3. **Los lunes hay demasiado para mirarlo de una vez:** un supervisor puede tener 80 papelitos. Hay que mostrar
   pocos y los más urgentes primero.

---

## 3. La pizarra

### 3.1 Las cuatro columnas (iguales para todo trabajo)

| Columna | Qué quiere decir |
|---|---|
| **Por hacer** | Nadie lo ha empezado |
| **Haciendo** | Ya arrancó y le faltan pasos |
| **Esperando a otro** | El supervisor ya hizo lo suyo. Falta el cliente (prometió pagar), la secretaría (confirmar el efectivo) o el jefe (decidir) |
| **Hecho** | Se cerró solo |

«Esperando a otro» es la columna que muestra dónde se atasca el trabajo sin que sea culpa del supervisor.

```
 LA PIZARRA DE BRANDON · lunes · 11:30 a. m.            (las placas son inventadas)
 ┌────────────────────┬────────────────────┬────────────────────┬────────────────────┐
 │ Por hacer          │ Haciendo           │ Esperando a otro   │ Hecho              │
 ├────────────────────┼────────────────────┼────────────────────┼────────────────────┤
 │ [Cobro] KKK00K     │ [Recolección]      │ [Cobro] QQQ00Q     │ [Cobro] AAA00A     │
 │ 16 días en mora    │ LLL00L             │ prometió pagar hoy │ pagó $202.000      │
 │ (rojo, va arriba)  │ ✓ recogerla, fotos │                    │                    │
 │                    │ ☐ dejarla en bodega│ [Efectivo]         │ [Visita]           │
 │ [Encargo] GGG00G   │                    │ $404.000 entregado │ enviada para       │
 │ tarjeta de         │ [Cobro] NNN00N     │ falta que          │ aprobar            │
 │ propiedad          │ ✓ mensaje 9:05     │ secretaría confirme│                    │
 │ (naranja: era para │ ☐ llamar           │                    │                    │
 │ las 10:00)         │                    │ [Moto guardada]    │                    │
 │                    │                    │ RRR00R · 34 días   │                    │
 │ [Visita] Olaya     │                    │ espera al jefe     │                    │
 │ ver 2 más          │                    │                    │                    │
 └────────────────────┴────────────────────┴────────────────────┴────────────────────┘
```

### 3.2 Los tipos de papelito y sus pasos

Cada papelito lleva una etiqueta de color según su tipo y, adentro, su lista de pasos (las «subtareas»).

| Papelito | Aparece solo cuando… | Sus pasos | Cómo se marca cada paso |
|---|---|---|---|
| **Cobro** | el cliente paga hoy, está en gabela o en mora | depende del día (D-076, ver abajo) → promesa → pagó | los botones «Mensaje» y «Llamar» de Cartera (`gestiones_cobro`), la «Promesa de pago» de la ventana de gestión y el pago confirmado |

**Los pasos del papelito de cobro según el día (regla del dueño, 11-nov, D-076):**

| El cliente está en… | Pasos | Cuándo se pone naranja |
|---|---|---|
| **Su día de pago** | Mensaje (es un recordatorio). La llamada, solo si prometió una hora y a esa hora no pagó | 9 a. m. sin mensaje; o la hora que prometió, sin pago y sin llamada |
| **Gabela** (el día de gracia) | Mensaje en la mañana y, si todavía no hay pago registrado, llamada en la tarde. *«Todavía tienen ese día de gracia para ponerse al día»* | 9 a. m. sin mensaje; en la tarde (hora por fijar) sin pago y sin llamada |
| **Mora** | Gestión hasta que pague o se retenga la moto: mensaje, llamada (siempre, aunque haya contestado); desde el primer día, marca «ya se puede recoger», y con 2 días, recolección (D-077) | 9 a. m. sin mensaje; 11 a. m. sin llamada |
| **Recolección** | lleva 2 días en mora (D-077; antes, más de 3). Desde el primer día de mora, el papelito de cobro lleva la marca «ya se puede recoger» | recogerla con fotos → dejarla en bodega | la ventana de Recolección que ya existe (fotos y multa de $30.000 automática). «Dejarla en bodega» **hoy no se anota**: sería un toque nuevo |
| **Efectivo** | cobró en la calle | cobrar → entregarlo a secretaría antes de las 4:30 → secretaría confirma | cobro en campo (`tipo_registro='campo'`), «entregué a secretaría» (`entregado_caja`) y la confirmación |
| **Visita** | ADMIN o el dueño se la asigna (`visitas.asignada_a`) | ir, con GPS → entrevista y fotos → enviar para aprobar | el formulario de visita |
| **Moto guardada** | la moto queda retenida o en taller | cobrar lo que debe → devolverla; o, pasados 30 días, que el jefe decida | Inmovilizaciones (y el cuadro de guardadas de Reportes, D-063) |
| **Encargo** | el jefe lo monta (`tareas`, mig 140) | los que el jefe escoja: ir, foto, ubicación, comentario, firma | el supervisor sube la prueba; si no pudo, escribe por qué (la base ya lo exige) |

### 3.3 Las reglas de la pizarra

1. **Nadie arrastra papelitos con el dedo.** El papelito se corre cuando pasa la cosa de verdad. En la app, un estado
   mueve plata y motos: si se pudiera arrastrar, alguien podría poner «Pagó» sin que haya entrado la plata.
2. **Cada paso se marca solo** con algo que ya se hace. Las únicas excepciones son «dejarla en bodega» y la prueba de
   los encargos.
3. **La pizarra no inventa trabajo:** los papelitos de cobro, recolección y moto guardada salen de las mismas cuentas
   de Cartera (`loQueDebe()`, `diasEnMora()`, `vaARecoleccion`). Si Cartera dice una cosa, la pizarra dice la misma.

---

## 4. Lo que escogió el dueño (11-nov)

- ✅ **Hora límite:** si pasó la hora y nadie lo gestionó, el papelito se pone naranja solo.
- ✅ **Lo urgente arriba y pocos a la vez:** el más viejo en mora va a la punta; se ven unos pocos y el resto queda en
  «ver más».
- ✅ **«Prometió pagar»:** el papelito queda en «Esperando a otro» con la promesa; si no paga, vuelve en rojo.
  ⚠️ Hoy la «Promesa de pago» guarda **el día**, no la hora (`fecha_compromiso` es una fecha). Que vuelva en rojo a
  una hora exacta pediría guardar también la hora.
- ✅ **El jefe ve a todos en una pantalla:** una barra por supervisor, con lo que pagó (verde), lo gestionado (azul) y
  lo que nadie ha tocado (rojo).
- ❌ **«La plata arriba»** («pagó $606.000 de $1.414.000»): no la escogió.

```
 TODOS LOS SUPERVISORES · lunes · 11:30 a. m.          (cifras de ejemplo)
 CARLOS ÁLVAREZ   ██████████▒▒▒▒▒▒▒░░░    4 sin tocar
 CARLOS ARIZA     ██████▒▒░░░░░░░░░░░░   19 sin tocar
 BRANDON ROJAS    █████████▒▒▒▒▒▒░░░░░    5 sin tocar
 LUMAR            ████████▒▒▒▒▒▒▒▒▒▒▒░    1 sin tocar
                  █ pagó   ▒ gestionado   ░ nadie lo ha tocado
```

---

## 5. El reloj del día

La pizarra trabaja al ritmo del horario del plan de supervisores:

| Hora | Qué hace la pizarra sola |
|---|---|
| **8:00** | El supervisor **abre el día**: la lista de hoy queda fija y es su compromiso. Lo que llegue después entra marcado «nuevo» |
| **9:00** | Hora del mensaje: a quien no le han escrito, su papelito se pone naranja |
| **11:00** | Hora de la llamada para los que están en **mora**: al que no lo han llamado, naranja, aunque haya contestado el mensaje (D-076) |
| **En la tarde** | Llamada de **gabela** si todavía no hay pago (la hora está por fijar). Y, a cualquier hora, la llamada al que prometió pagar a esa hora y no pagó |
| **12:00** | Corte de recolección: los que llevan 2 días en mora (D-077) y no pagaron pasan a «Recolección», en orden de qué va primero |
| **2:00 a 4:00** | Calle: lo que pide salir (recolecciones, visitas, cobros en campo, encargos), en un mapa para armar la ruta |
| **4:30** | Entrega del efectivo: si cobró en la calle y no lo ha entregado, el papelito se pone rojo |
| **5:00** | El supervisor **cierra el día** (sección 7) |
| **Sábado** | El marcador de la semana para la reunión de 10 a 12 sale solo de la pizarra |

---

## 6. El marcador de la semana

Sale de lo que pasó en la pizarra, sin que nadie llene nada:
- cuántos papelitos cerró cada uno, y cuántos a tiempo;
- cuánta mora resolvió al día siguiente;
- cuánto se quedó en «Esperando a otro», y esperando a quién;
- cuántos pasó para mañana o le quitaron, y con qué motivo.

Recomendación: **las primeras 4 semanas solo mide, sin consecuencias.** Las metas del plan (90 % al día, 100 % de la
mora resuelta en un día) están muy lejos de lo que pasa hoy: al 11-nov, entre 31 y 71 % al día y entre 15 y 31 % de
mora resuelta al día siguiente. Con esas metas, la primera semana todos quedarían mal y el marcador dejaría de importar.
Pasadas las 4 semanas, la meta se pone con las cifras reales de cada uno.

---

## 7. Cerrar el día — regla del dueño (11-nov, D-075)

Textual: *«las actividades que no le alcancen a hacer en ese día deben ser reportadas para poder cerrar el día y su
jefe es quien les permite rodar o quitar las actividades que tienen pendiente para ese día y aunque deberían cerrar a
las 5 ellos se podrían extender un poco más».*

Lo que queda decidido:
1. **Sin reportar lo pendiente, no se cierra el día.** Cada papelito que quedó sin hacer lleva su motivo, con frases ya
   escritas («no contestó», «número equivocado», «viajó», «no alcancé») y espacio para escribir.
2. **El supervisor no decide qué pasa con lo pendiente: lo decide su jefe.** El jefe le permite, papelito por
   papelito, **pasarlo para mañana** o **quitarlo**.
3. **El cierre es a las 5, pero el supervisor se puede extender un poco más.**

En la pantalla, «rodar» se va a llamar **«pasar para mañana»**. En la app, «rodar» ya quiere decir otra cosa (correr
cajas de un contrato al final, mig 078 y D-044), y usar la misma palabra para las dos confundiría a todo el equipo.

Cómo se vería el cierre:

```
 CERRAR EL DÍA · BRANDON · lunes · 5:10 p. m.
 Hechos: 14 · Quedan 4 sin hacer. Para cerrar, dígale a su jefe por qué:

 [Cobro] EEE00E   Motivo: (•) no contestó  ( ) número equivocado  ( ) viajó  ( ) otro: ____
 [Cobro] FFF00F   Motivo: ( ) no contestó  (•) no alcancé  ...
 [Encargo] GGG00G Motivo: ...
 [Recolección] LLL00L  Motivo: ...
                                                    [ Enviar al jefe ]

 EL JEFE RECIBE:                                     por cada papelito:
 [Cobro] EEE00E · no contestó                        [ Pasar para mañana ]  [ Quitar ]
```

Qué significa cada botón según el tipo de papelito (**confirmado por el dueño el 11-nov, D-082**):
- **Encargo** (lo montó una persona): «pasar para mañana» le cambia la fecha; «quitar» lo cancela. Las dos cosas ya
  existen en la tabla de encargos.
- **Cobro, recolección, moto guardada** (los saca la app de la cartera): la deuda no desaparece porque el jefe la
  quite de la pizarra. Si mañana el cliente sigue debiendo, el papelito vuelve a salir solo. Entonces «quitar» quiere
  decir **«no se le cuenta como incumplido hoy al supervisor»**, y «pasar para mañana» quiere decir **«mañana sale de
  primero, marcado como pasado»**.

---

## 8. Más mejoras

1. **Que suene el celular** cuando le llega un encargo, cuando un papelito suyo se pone naranja y cuando el jefe le
   responde el cierre del día. Requisito: que cada persona tenga prendidos los avisos.
2. **Encargos con plantilla:** «recoger tarjeta de propiedad», «buscar moto», «verificar dirección», «llevar al
   taller», ya con sus pasos. El jefe lo monta en dos toques desde la ficha de la moto o del cliente.
3. **Lo que nadie mueve, sube:** si un papelito pasa cierto tiempo sin moverse, le llega al jefe.
4. **Una pizarra para la oficina:** los 231 avisos sin persona (transferencias por confirmar, plata sin identificar,
   liquidaciones sin firma) con dueño y pizarra, igual que los supervisores.
5. **Notas dentro del papelito:** el jefe le escribe al supervisor ahí mismo («ese cliente me llamó, paga mañana»);
   queda guardada con el cliente y no se pierde en WhatsApp.
6. ~~**Cubrir a un compañero**~~ — **descartada el 11-nov (D-079):** si un supervisor falta, se le reasignan las motos
   como hoy.
7. **Pocas recolecciones abiertas a la vez:** por ejemplo máximo 3 en «Haciendo». Que termine una antes de empezar otra.

---

## 9. Lo que NO se copia de Trello

1. **Arrastrar papelitos** para cambiar un estado (sección 3.3).
2. **Llevar la operación a Trello:** se digitaría todo dos veces, los datos de los clientes quedarían en un servicio de
   afuera (Ley 1581) y Trello no sabe qué motos tiene cada supervisor.
3. **Pizarras con cientos de papelitos:** es el problema de hoy, no la solución.

---

## 10. Las partes, en orden

| Parte | Qué trae | Toca plata |
|---|---|---|
| **1** | La pizarra de cada supervisor y la pantalla del jefe con todos, armadas con lo que ya se anota (cobro, recolección, efectivo, visita, moto guardada); lo urgente arriba y la hora límite en naranja | No, solo muestra |
| **2** | Abrir y cerrar el día (sección 7) y el marcador del sábado, las primeras 4 semanas sin consecuencias | No |
| **3** | Encargos con plantilla, que suene el celular, lo que nadie mueve sube, la pizarra de la oficina y las notas | No |
| **4** | El mapa para la calle (la más grande) | No |

**Cuándo arranca (D-083):** un lunes, el primero después de que la parte esté lista y probada, para que la semana
empiece completa con ella. Lo que toque cartera se publica a más tardar el sábado anterior.

Cómo se arma por dentro, para que no se dañe con el tiempo:
- **La cuenta se hace en la base, no en el celular.** Así no se gastan más datos de Supabase (D-073): la pizarra pide
  la lista ya armada.
- **Los papelitos de cobro salen de las mismas funciones de Cartera.** No es una cuenta nueva.
- **Cada supervisor ve solo lo suyo**, con las mismas reglas de siempre (`useScope()` en la pantalla y RLS en la base).
- **No se mueve «Mi Día»:** la pizarra va donde ya trabajan, en Cartera, y los encargos de Mi Día se vuelven papelitos.
- **Si crea un estado o una cifra que se muestra, va al diccionario de ZALA** (regla de la vitrina de `CLAUDE.md`).

### Qué significa «terminada» la parte 1 (propuesta, a confirmar antes de escribir código)

1. `tsc`, `npm run build` y `npm test` sin errores, con pruebas nuevas de cómo se arma la lista.
2. Para cada supervisor, los papelitos de cobro de la pizarra son **los mismos** de su Cartera → Hoy: mismos clientes y
   mismos días de mora, 0 diferencias, medido con los 5 supervisores.
3. Cada supervisor ve solo sus papelitos (probado con un usuario SUBADMIN real), y el jefe ve a todos.
4. El papelito se corre solo: un mensaje anotado lo pasa a «Haciendo» y un pago confirmado a «Hecho», probado en la app.
5. A 375 px, de día y de noche, nada se desborda; un lunes con 80 papelitos se ve en orden.
6. Lo que pesa cargar la pizarra, medido, para el plazo de datos de Supabase.

---

## 11. Lo que falta decidir (se pregunta de una en una, en este orden)

1. ✅ **Decidida el 11-nov (D-076): cuándo se llama.** Día de pago: el mensaje es un recordatorio y basta; se llama
   solo si prometió una hora y no pagó. Gabela: mensaje en la mañana y llamada en la tarde si no hay pago. Mora:
   gestión hasta que pague o se retenga, con llamada aunque haya contestado. **Queda pendiente** que un abogado diga
   si la ley de abajo cubre el arriendo de motos, y la hora de la llamada de gabela (decisión 9). Para que el papelito
   vuelva a la hora prometida, la «Promesa de pago» tiene que guardar también la hora (hoy guarda solo el día).

   Lo que se le explicó al dueño antes de decidir. **La ley de cobranza (Ley 2300 de 2023).** Según la revisión del
   3-nov, que quedó a medias (memoria
   `revision-ley-2300-cobro`):
   - una vez hay contacto directo con el cliente, no más de un contacto al día, ni por varios canales en la misma
     semana (art. 3);
   - de lunes a viernes de 7 a. m. a 7 p. m. y los sábados de 8 a. m. a 3 p. m.; nunca domingos ni festivos;
   - no se cobra con visitas a la casa, salvo que no haya otra forma de contacto y quede registrado (art. 6).

   ZALA ya manda el mensaje de la mañana. Si a las 9 le escriben y a las 11 lo llaman, pueden ser dos contactos. Si la
   ley cubre un arriendo de motos, y cómo, lo confirma un abogado. ¿Cómo quedan los pasos del papelito de cobro?
2. ✅ **Decidida el 11-nov (D-077): Recolección con 2 días en mora, para todo el sistema.** Desde el primer día de mora
   el papelito de cobro lleva la marca «ya se puede recoger»; con 2 días (el jueves, si paga el lunes) pasa a
   Recolección. Cambian juntas la pizarra, Cartera → Hoy y ZALA. Antes de construirlo, medir cuántas motos entrarían.
   La lista de lugares donde vive hoy el «más de 3» está en la D-077.
3. ✅ **Decidida el 11-nov (D-078):** el domingo la pizarra no saca cobro; el festivo es un día normal. Los festivos
   quedan para el abogado, con lo demás de la Ley 2300.
4. ✅ **Decidida el 11-nov (D-079):** no existe «cubrir a un compañero»; si alguien falta, se le reasignan las motos.
5. ✅ **Decidida el 11-nov (D-080):** «el jefe» es ADMIN o el Administrador principal; cualquiera de los dos decide.
6. ✅ **Decidida el 11-nov (D-081):** cierra hasta las 7 p. m. sin pedir permiso; después de las 5 queda marcado «cerró
   tarde».
7. ✅ **Decidida el 11-nov (D-082):** la propuesta de la sección 7, tal cual. La deuda nunca se toca desde la pizarra.
8. **¿Qué papelitos trae el lunes de arranque?** La propuesta era: cobro, recolección, efectivo, visita y moto guardada,
   y los encargos después, cuando ya suene el celular. El dueño respondió **«¿no podemos dejar todo listo
   enseguida?»**. Se le propuso: construir todo (partes 1, 2 y 3: papelitos, abrir y cerrar el día, marcador,
   encargos con plantilla y aviso al celular, lo que nadie mueve sube, pizarra de la oficina y notas) y arrancarlo
   **completo un lunes**, dejando solo el mapa (parte 4) para después; unas dos semanas de trabajo con pruebas
   (cálculo, sin medir). **Sin respuesta todavía:** pidió seguir en una sesión nueva. Retomar con esa pregunta.
9. **¿A qué hora de la tarde** se pone naranja la llamada de gabela si no hay pago?
10. **¿Qué pasa si a las 7 p. m. no ha cerrado el día?** Propuesta: se cierra solo y lo que no reportó queda como «no
    reportado», que cuenta en el marcador y le llega al jefe igual.

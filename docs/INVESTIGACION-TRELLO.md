# Trello y las aplicaciones parecidas: qué son, cómo funcionan y qué nos sirve

*Pedido del dueño el 3-nov-2026: «investiga sobre la aplicación trello y sus derivados de organización y desarrollo
de tareas para equipos de trabajo, todas sus funciones, mejoras que podríamos adaptar y como funciona».*

- Los precios de Trello salen de su página oficial, consultada el 3-nov-2026. Los de las otras aplicaciones salen de
  reseñas de octubre de 2026: hay que confirmarlos en la página de cada una antes de pagar.
- Las cifras de MotoGestión se midieron el 3-nov-2026 hacia las 3 p. m., con la sesión del dueño y solo leyendo.
- Las fuentes están al final.

---

## 1. En pocas palabras

Trello es una pizarra en la pantalla. La pizarra tiene columnas, y en cada columna hay papelitos. Cada papelito es
un trabajo por hacer. Cuando el trabajo avanza, el papelito pasa a la columna siguiente. Así todo el equipo ve de un
vistazo qué falta, quién lo tiene y qué está atascado.

La idea no es de Trello: viene del método **Kanban**, que nació en las fábricas de Toyota (sección 4).

**Lo más importante que salió de la investigación no es de Trello, sino de nuestra propia app:** MotoGestión ya
tiene casi todo lo que hace Trello, pero el equipo solo lo usa en Cartera. La sección 6 lo muestra con números, y la
7 dice qué se podría adaptar.

---

## 2. Cómo funciona Trello

Tres piezas:

| Pieza | Qué es | Ejemplo con nuestro negocio |
|---|---|---|
| **Tablero** | La pizarra completa, de un solo tema | «Motos quietas» |
| **Lista** | Una columna: un paso del trabajo | «Retenida», «En taller», «Lista para salir», «Produciendo» |
| **Tarjeta** | Un papelito: una cosa por hacer | «Moto AAA00A, lleva 12 días, la tiene el supervisor A» |

Dibujo (las placas son inventadas):

```
 Tablero: MOTOS QUIETAS
 ┌──────────────┬──────────────┬──────────────┬──────────────┐
 │ Retenida     │ En taller    │ Lista para   │ Produciendo  │
 │              │              │ salir        │ (terminado)  │
 ├──────────────┼──────────────┼──────────────┼──────────────┤
 │ AAA00A       │ BBB00B       │ CCC00C       │ DDD00D       │
 │ 12 días      │ 41 días      │ 2 días       │              │
 │ Supervisor A │ Supervisor B │ Supervisor A │              │
 ├──────────────┤              │              │              │
 │ EEE00E       │              │              │              │
 │ 3 días       │              │              │              │
 └──────────────┴──────────────┴──────────────┴──────────────┘
   Cuando la moto avanza, la tarjeta se arrastra a la columna de la derecha.
```

Trello es de Atlassian, la misma empresa de Jira. Funciona en el navegador y tiene aplicación para iPhone y Android,
en español.

---

## 3. Todas sus funciones

### 3.1 Lo que lleva una tarjeta

- **Responsables:** las personas a cargo. Trello les avisa cuando las agregan.
- **Etiquetas de color, con nombre:** por ejemplo «Urgente» o «COSTA».
- **Fechas:** de inicio y de vencimiento, con recordatorio antes de que venza. El recordatorio les llega a los
  responsables y a quienes siguen la tarjeta.
- **Lista de chequeo:** los pasos de la tarea. En los planes pagos, cada paso puede tener su responsable y su fecha.
- **Archivos y fotos:** 10 MB por archivo en el plan gratis y 250 MB en los pagos.
- **Campos propios:** texto, número, fecha, lista de opciones o casilla. Hasta 50 por tablero, desde el plan Standard.
- **Ubicación:** para ver las tarjetas en un mapa.
- **Comentarios y menciones** (@persona), y el historial de todo lo que le pasó a la tarjeta.
- **Seguir una tarjeta:** para recibir sus avisos sin ser responsable.
- **Espejo:** la misma tarjeta en dos tableros a la vez; lo que se cambia en uno se ve en el otro (desde Standard).
- **Plantillas de tarjeta:** una tarjeta modelo para lo que se repite.

### 3.2 Las formas de mirar el trabajo (vistas)

| Vista | Qué muestra | Plan |
|---|---|---|
| Tablero | Las columnas con sus tarjetas | Gratis |
| Tabla | Como una hoja de Excel, para cambiar muchas a la vez | Premium |
| Calendario | Cada tarjeta en el día en que vence | Premium |
| Cronograma | Barras en el tiempo, para ver qué se cruza con qué | Premium |
| Panel | Gráficas: cuántas tarjetas por columna, por persona, por etiqueta, vencidas | Premium |
| Mapa | Las tarjetas que tienen ubicación | Premium |

Premium también trae la tabla y el calendario de **todos los tableros juntos**.

### 3.3 La automatización (antes se llamaba Butler)

Cinco tipos:

1. **Regla:** «cuando pase esto, haga aquello». Ejemplo: cuando una tarjeta llega a «Terminado», archívela.
2. **Programada:** a una hora fija. Ejemplo: todos los lunes, ordenar una columna.
3. **Por vencimiento:** un día antes de que venza la tarjeta, ponerle la etiqueta «Urgente».
4. **Botón en la tarjeta:** un toque hace varias cosas juntas (moverla, etiquetarla, asignarla).
5. **Botón del tablero:** un toque mueve muchas tarjetas a la vez.

Cada automatización hace hasta 20 cosas y puede exigir varias condiciones juntas. Se cuenta cada vez que corre:
250 veces al mes en el plan gratis, 1.000 en Standard y sin límite en Premium.

### 3.4 Los complementos (Power-Ups)

Son extensiones: hay cientos (Google Drive, Slack, Jira y muchas más), y desde hace un tiempo el plan gratis admite
todas las que se quieran. Dos las hace Trello mismo, gratis, y son justo las ideas de Kanban:

- **Envejecimiento de tarjetas:** la tarjeta que nadie toca se va desvaneciendo a la semana, a las dos y a las
  cuatro. Lo olvidado se ve sin tener que buscarlo.
- **Límite por columna:** si una columna pasa de cierta cantidad de tarjetas, se pone roja.

### 3.5 Bandeja de entrada y Planificador (desde mayo de 2025)

- **Bandeja:** un lugar personal donde caen las cosas por hacer, mandadas por correo, Slack o Teams, para ordenarlas
  después.
- **Planificador** (desde Standard): se conecta al calendario de Google o de Microsoft, y uno arrastra cada tarea a
  la hora del día en que la va a hacer.

### 3.6 Inteligencia artificial

Desde Standard: lee un correo o un mensaje reenviado y saca de ahí la tarea, la fecha y la prioridad; también sugiere
automatizaciones según lo que el equipo hace seguido.

### 3.7 Conexión con otros programas

- Tiene una API y avisos automáticos a otros sistemas cuando algo cambia («webhooks»).
- **Correo a tablero:** un correo se vuelve tarjeta.
- **WhatsApp no viene incluido.** Solo se conecta con servicios intermediarios (Zapier, n8n y parecidos), que se
  pagan aparte.

### 3.8 Precios (dólares, página oficial, 3-nov-2026)

| Plan | Por persona al mes | Lo principal |
|---|---|---|
| Gratis | $0 | Hasta 10 personas por espacio de trabajo y 10 tableros; archivos de 10 MB; 250 automatizaciones al mes; Bandeja |
| Standard | $5 pagando el año ($6 mes a mes) | Tableros sin límite; campos propios; listas de chequeo con responsable; espejo; Planificador; 1.000 automatizaciones; inteligencia artificial |
| Premium | $10 pagando el año ($12,50 mes a mes) | Las vistas de tabla, calendario, cronograma, panel y mapa; automatización sin límite; administración y seguridad; exportar los datos |
| Enterprise | $17,50 pagando el año | Para empresas grandes (según reseñas, desde unas 50 personas); permisos para toda la organización |

Ejemplo: 10 personas en Standard = $50 dólares al mes pagando el año.

---

## 4. El método de fondo: Kanban

- Nació en Toyota a mediados del siglo XX (las fuentes no se ponen de acuerdo en el año), con Taiichi Ohno. La idea
  salió de mirar cómo un supermercado repone solo lo que se vendió: se produce lo que hace falta, cuando hace falta.
- En 2010, David J. Anderson lo adaptó al trabajo de oficina.
- Sus seis prácticas, en simple:
  1. Que el trabajo se vea (la pizarra).
  2. Limitar cuántas cosas tiene abiertas cada uno a la vez.
  3. Cuidar que el trabajo avance, no que la gente parezca ocupada.
  4. Reglas claras y escritas de cuándo una tarjeta pasa de columna.
  5. Revisar seguido cómo va.
  6. Mejorar entre todos, poco a poco.
- **La lección más fuerte:** cuantas más cosas abiertas tiene cada persona, más se demora cada una en terminar. Una
  pizarra sin límite deja de ser una herramienta de trabajo y se vuelve un cartel que muestra el estado de las cosas.

---

## 5. Las aplicaciones parecidas

| Aplicación | Para qué es mejor | Gratis hasta | Desde (por persona al mes) |
|---|---|---|---|
| **Trello** | Equipos pequeños que quieren algo visual y sin enredos | 10 personas | $5 |
| **Asana** | Proyectos con muchas áreas y fechas que dependen unas de otras | 2 personas (cuentas nuevas desde nov-2025) | unos $11 |
| **monday.com** | Tableros tipo hoja de cálculo para casi cualquier proceso (ventas, operación) | 2 personas | unos $9, mínimo 3 personas |
| **ClickUp** | Todo en uno (tareas, documentos, chat, metas); cuesta aprenderlo | Sin límite de personas, pero 60 MB de espacio | unos $7 |
| **Notion** | Documentos y manuales con tablas: la «biblioteca» de la empresa | Uso personal | unos $10 |
| **Jira** | Equipos de programación (es de Atlassian, como Trello) | No lo revisé | unos $8 |
| **Microsoft Planner** | Quien ya paga Microsoft 365 para empresas | Incluido en ese plan | — |
| **WeKan, Kanboard** | Tener la pizarra en un servidor propio (código abierto) | Gratis, pero hay que instalarlo y mantenerlo | El costo del servidor |

Ojo: Focalboard (otro de código abierto) dejó de recibir arreglos en septiembre de 2023, y de Planka hay que revisar
la licencia antes de usarlo.

---

## 6. Lo que ya tenemos en MotoGestión (medido el 3-nov)

| Idea de Trello | Lo que ya existe en la app | ¿Se usa? |
|---|---|---|
| Tarjetas que aparecen solas por reglas | Los pendientes que calcula el servidor: 22 clases (mora, gabela, recolección, taller demorado, SOAT por vencer, transferencias por confirmar…) | Hoy hay **631**. Marcados como atendidos desde el 30-sep: **6 en total** |
| Tarjeta a mano con responsable, fecha y prueba | Las tareas de Mi Día (desde el 10-sep): piden foto, ubicación, comentario o firma; «no se pudo» exige motivo; dos listas, «Mis tareas» y «Las que mandé» | **2 en total, las dos canceladas el 10-sep** (la prueba). Las tareas se siguen pidiendo por WhatsApp |
| Botón que hace el trabajo y deja la constancia | Cartera → Hoy: «Mensaje» abre WhatsApp y anota la gestión | **Sí:** 1.666 gestiones en 30 días (1.343 mensajes, 171 llamadas, 47 recolecciones…), de 7 personas, en 28 de los 30 días |
| Columnas por paso | Liquidaciones (6 pasos), estados del cliente, Guardadas (por no pagar / taller con cliente / taller sin cliente) | Se usan como listas |
| Envejecimiento de tarjetas | Los días de cada moto guardada (1 a 7, 8 a 30, más de 30) y «más de 30 días» por supervisor (D-063) | Desde hoy |
| Avisos al celular | Resumen a las 7 a. m. y a las 2 p. m. | No se puede saber desde la base cuántas personas los tienen prendidos: cada quien solo ve sus propios aparatos (así se hizo a propósito) |
| Historial de la tarjeta | La línea de tiempo del cliente | Sí |

### Lo que dicen esos números

1. **Cuando dejar la constancia sale sola al hacer el trabajo, el equipo la deja.** En Cartera, un toque abre
   WhatsApp y la gestión queda anotada: 1.666 en un mes. **Cuando es un paso de más, no:** marcar un pendiente como
   atendido, 6 veces en cinco semanas; tareas a mano, ninguna de verdad.
2. **Las tareas a mano no avisan.** Si a alguien se le monta una tarea, su celular no suena: ni en el momento, ni en
   el resumen de las 7 y las 2, que solo cuenta los pendientes automáticos (revisado en el código: nada lee la tabla
   de tareas para avisar). Se entera solo si abre Mi Día. En Trello, la persona recibe el aviso enseguida. Por eso
   WhatsApp le gana: allá el mensaje sí llega.
3. **Hay demasiadas tarjetas por persona.** De los 631 pendientes, 400 tienen una persona con nombre: a cada uno de
   los 5 supervisores le tocan entre 21 y 111, y 5 personas más tienen 1 cada una. Los otros 231 caen en la bandeja
   de un puesto, sin persona: 152 a secretaría, 77 a ADMIN y 2 al dueño. Lo que más se acumula ahí: dinero sin
   identificar (64), liquidaciones sin firma (51) y transferencias por confirmar (37). Con cien cosas por persona, la
   lista deja de ser una lista de trabajo: es el cartel de estado del que advierte Kanban.

---

## 7. Mejoras que podríamos adaptar

Ordenadas de la más barata y útil a la más grande. **Ninguna está aprobada ni construida**: son propuestas.

### A. Que la tarea suene en el celular

Idea de Trello: el responsable recibe el aviso apenas le asignan algo.
Cuando se monta una tarea, avisarle a la persona en ese momento, y sumar sus tareas al resumen de las 7 y las 2.

```
 ┌───────────────────────────────────────────────┐
 │ MotoGestión                                   │
 │ Tarea nueva: Recoger tarjeta de propiedad     │
 │ Moto AAA00A · para hoy · pide foto y ubicación │
 └───────────────────────────────────────────────┘
```

Requisito: que cada persona tenga prendidos los avisos (el botón «Activar» arriba de Mi Día). Eso se revisa
celular por celular, porque la base no deja verlo.

### B. Montar una tarea en dos toques, con plantillas

Ideas de Trello: plantillas de tarjeta y captura rápida.
Un botón «Pedir una tarea» en la ficha de la moto y en la del cliente, con las tareas de siempre ya escritas:
recoger la tarjeta de propiedad, buscar una moto que no llegó a la cita, verificar una dirección, llevar una moto al
taller. La moto o el cliente quedan ligados solos, sin escribirlos.

### C. Tablero «Lo que pedí»

Idea de Trello: la pizarra de quien reparte el trabajo.
Hoy Mi Día ya tiene la lista «Las que mandé». La idea es verla en tres columnas, con los días de atraso en rojo.

```
 LO QUE PEDÍ
 Pendiente (3)            Cumplida (5)            No se pudo (1)
 ┌────────────────────┐   ┌────────────────────┐  ┌────────────────────┐
 │ Recoger tarjeta    │   │ Verificar dirección│  │ Buscar moto        │
 │ AAA00A             │   │ BBB00B · con foto  │  │ CCC00C             │
 │ 2 días de atraso   │   │                    │  │ «no abrió nadie»   │
 └────────────────────┘   └────────────────────┘  └────────────────────┘
```

### D. Pocos a la vez, y lo que nadie atiende sube

Ideas de Trello: límite por columna y reglas por vencimiento.
- Mi Día muestra primero los 5 más urgentes de cada persona; el resto queda debajo.
- Lo que cae en la bandeja de un puesto y nadie lo toma en cierto número de días pasa a una persona con nombre o
  al dueño.
- Un límite por supervisor: si pasa de cierto número de motos guardadas, o una lleva más de 30 días, se pone en
  rojo en su Mi Día.

### E. Calendario de vencimientos

Idea de Trello: la vista de calendario.
SOAT y tecnomecánica (hoy 47 y 6 por vencer), traspasos, acuerdos que vencen y citas de devolución: todo en un mes,
día por día.

### F. Mapa del día para el que sale a la calle

Idea de Trello: la vista de mapa.
Las motos por recoger (hoy 128 en la lista de recolección), las visitas y los cobros en campo, en un mapa, para
armar la ruta. Es la más grande: necesita la ubicación de cada caso y una herramienta de mapas.

---

## 8. Lo que NO conviene copiar

1. **Arrastrar una tarjeta para cambiar un estado.** En la app, cambiar un estado mueve plata, motos y permisos, y
   eso lo controlan reglas de la base. Una pizarra sirve para mirar; el cambio se sigue haciendo en la pantalla de
   siempre, con sus reglas.
2. **Llevar la operación a Trello.** Habría que digitar todo dos veces, los datos de los clientes quedarían en un
   servicio de afuera (Ley 1581 de 2012, protección de datos personales) y Trello no sabe qué motos le tocan a cada
   supervisor.
3. **Pasar `docs/PENDIENTES.md` a un tablero.** Ya pasó con Taskmaster (D-021): dos listas de lo mismo terminan
   diciendo cosas distintas.
4. **Tableros con cientos de tarjetas.** Es el problema de hoy, no la solución.

---

## 9. ¿Y usar Trello aparte?

Sirve para lo que **no** es la operación diaria y no lleva datos de clientes: compras de motos, contratación, el logo
y la marca, mejoras de la oficina. El plan gratis alcanza (hasta 10 personas y 10 tableros). Una regla si se usa:
nada de cédulas, documentos ni placas con el nombre del cliente.

---

## 10. Recomendación

1. **Primero una pregunta, no código:** ¿por qué el equipo sigue pidiendo las tareas por WhatsApp? Los datos
   muestran que la tarea no avisa, pero puede haber más razones (que no sepan que existe, que nadie les enseñó, que
   WhatsApp sea más rápido).
2. **Si la razón es el aviso, empezar por A y B** (aviso al celular y plantillas). Son cambios chicos sobre lo que ya
   existe, no tocan plata, y se miden en dos semanas: cuántas tareas se montan, cuántas se cumplen y a tiempo.
3. **Después C y D**, solo si A y B se usan de verdad.
4. **E y F**, más adelante.

---

## Fuentes

Trello (oficiales):
- [Precios de Trello](https://trello.com/pricing)
- [Trello 101](https://trello.com/guide/trello-101)
- [Crear y manejar automatizaciones](https://support.atlassian.com/trello/docs/create-and-manage-automations/)
- [Resumen de la automatización](https://support.atlassian.com/trello/docs/automation-overview/)
- [Tarjetas espejo](https://support.atlassian.com/trello/docs/mirroring-cards/)
- [Campos propios](https://support.atlassian.com/trello/docs/using-custom-fields/)
- [Agregar y personalizar tarjetas y listas](https://support.atlassian.com/trello/docs/add-and-customize-cards-and-lists/)
- [El nuevo Trello: Bandeja y Planificador](https://www.atlassian.com/blog/trello/new-trello-is-here)
- [Complemento de envejecimiento de tarjetas](https://trello.com/power-ups/55a5d917446f517774210012)
- [Avisos automáticos a otros sistemas (webhooks)](https://developer.atlassian.com/cloud/trello/guides/rest-api/webhooks/)

Sobre Trello (de terceros):
- [Atlassian renueva Trello: Bandeja y Planificador (Techzine)](https://www.techzine.eu/blogs/applications/129033/atlassian-revamps-trello-introduces-new-inbox-and-planner/)
- [Precios de Trello 2026 (Automation Atlas)](https://automationatlas.io/answers/trello-pricing-explained-2026/)
- [El límite por columna, contado por su creador](https://khanh.io/blog/trello-list-limits/)
- [Trello y WhatsApp (TimelinesAI)](https://timelines.ai/integrating-trello-with-whatsapp)

Kanban:
- [Qué es Kanban (Kaizen Institute)](https://kaizen.com/insights/what-is-kanban/)
- [Kanban, sus prácticas y medidas (Scrum Intelligence)](https://scrumintelligence.org/blog/kanban-guide/)

Las aplicaciones parecidas:
- [Alternativas a Trello (Zapier)](https://zapier.com/blog/trello-alternatives/)
- [El mejor software de proyectos (Asana; es su propia guía)](https://asana.com/resources/best-project-management-software)
- [El plan gratis de Asana (CostBench)](https://costbench.com/software/project-management/asana/free-plan/)
- [Cuántas personas permite cada plan gratis (Clever Project Management)](https://cleverprojectmanagement.com/free-software/free-project-management-plans-how-many-users/)
- [Pizarras de código abierto (TechRepublic)](https://www.techrepublic.com/article/open-source-kanban-boards/)
- [Alternativas para instalar en un servidor propio (Kaneo; es competidor)](https://kaneo.app/guides/self-hosted-trello-alternatives)

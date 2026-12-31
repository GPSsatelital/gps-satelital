# DECISIONES — qué se decidió, cuándo y por qué

> 🔴 **Este archivo SOLO SE AGREGA. Nunca se edita una decisión ya escrita.**
> Si una decisión cambia, se escribe una **nueva** que dice a cuál reemplaza. Así siempre se puede
> reconstruir *qué se pensó en un principio* y **por qué** cambió.

**Por qué existe** (23-sep-2026). `PROCESOS.md` dice *cómo funciona*, `RIESGOS.md` *qué puede
fallar*, `PENDIENTES.md` *qué falta*. Ningún archivo decía **"esto se decidió el día X, así, por
esta razón"** — así que las decisiones vivían dispersas en prosa y en planes sueltos. Y se
perdieron: `CLAUDE.md` todavía manda leer un plan con *"40+ decisiones confirmadas pregunta por
pregunta"* que **ya no existe**. Este archivo es para que eso no vuelva a pasar.

**Formato** — corto a propósito, o nadie lo escribe:

```
## D-000 · DD-mmm-AAAA · Título en una línea
**Decidió:** quién.
**Qué se decidió:** una o dos frases.
**Por qué:** el caso real que lo disparó.
**Consecuencia aceptada:** lo que se pierde o cambia (si aplica).
**Dónde vive:** archivo, función o migración.
**Reemplaza a:** D-XXX (o —).
```

⚠️ **Siembra incompleta.** Acá están las decisiones de esta semana y las reglas madre del dinero.
**Faltan las de junio a agosto**, que hay que rescatar de `CLAUDE.md`, de `docs/memoria/` y del
código. Está en `PENDIENTES.md`. Las del plan perdido que no se puedan reconstruir se marcarán
`⚠️ no recuperada` — sin inventar.

---

## Las reglas madre del dinero (sembradas el 23-sep desde `CLAUDE.md` y la memoria)

### D-001 · 30-jul-2026 · El crédito viejo salda primero lo viejo
**Decidió:** el dueño.
**Qué se decidió:** al aplicar un saldo a favor, primero baja la **deuda**, después la cuota.
**Por qué:** los pagos digitados con fecha anterior al corte de migración quedaban 100% en saldo a
favor, y al aplicarlos tapaban una semana que el cliente todavía no había pagado.
**Dónde vive:** `usePagos.aplicarSaldoFavor` (la rama de deuda, antes del reparto del motor).
**Reemplaza a:** —

### D-002 · 30-jul-2026 · Rodar tiempo: solo períodos COMPLETOS
**Decidió:** el dueño.
**Qué se decidió:** si a un cliente se le rueda tiempo, se rueda por semanas enteras. Nunca días
sueltos.
**Por qué:** textual — *"rodar 3 días de una semana descuadra muchas lógicas y cuentas"*.
**Consecuencia aceptada:** si la moto estuvo guardada 3 días, no se rueda nada.
**Dónde vive:** `contratos.cajas_exoneradas` · `ModalResolverTiempoFueraServicio` · mig 078.
**Reemplaza a:** —

### D-003 · 10-jul-2026 · Tarifa primero, ahorro de último
**Decidió:** el dueño (*"la lógica correcta que debimos hacer desde un principio"*).
**Qué se decidió:** cada peso que entra a la cuota cubre primero la parte de la empresa; solo los
**últimos** pesos son ahorro del cliente. Un abono parcial da $0 de ahorro.
**Por qué:** el reparto proporcional daba cifras torcidas ($13.333 de ahorro en un abono parcial).
**Dónde vive:** `calcularAhorroAplicado` en `cicloPago.ts`.
**Reemplaza a:** el reparto proporcional anterior (sin número; queda solo como respaldo para pagos
viejos sin `aplicado_ahorro`).

### D-004 · 12-ago-2026 · El saldo a favor se MUESTRA, nunca se resta solo
**Decidió:** el dueño.
**Qué se decidió:** el saldo a favor se ve al lado de lo que debe, pero **no se descuenta
automáticamente**. Se aplica a mano.
**Por qué:** la cifra que se cobra tiene que ser la que el funcionario le pide al cliente; mezclar
el saldo la volvía ambigua.
**Dónde vive:** `loQueDebe()` → `saldoAFavor` va aparte de `totalFalta`.
**Reemplaza a:** —

### D-005 · 8-sep-2026 · La multa de recolección es siempre $30.000
**Decidió:** el dueño.
**Qué se decidió:** $30.000 cada vez que se recolecta (no una sola vez de por vida). Solo varía si
hay que salir de la ciudad.
**Consecuencia aceptada:** ⚠️ hoy el sistema **no tiene dónde poner** ese valor distinto — sigue
pendiente.
**Dónde vive:** `MULTA_RECOLECCION` en `utils/inmovilizacion.ts`.
**Reemplaza a:** —

### D-006 · 9-sep-2026 · Las DOS cuentas de días no se mezclan
**Decidió:** el dueño.
**Qué se decidió:** *"días en mora"* (desde que le tocaba pagar y no lo hizo; **un abono parcial no
la reinicia**) manda para recolección y orden de la lista. *"Días desde su último pago"* es
informativa y **cualquier abono la reinicia**. Nunca usar una donde va la otra.
**Por qué:** la pantalla decía *"Xd sin pagar"* mostrando la segunda con el nombre de la primera.
**Dónde vive:** `diasEnMora()` · `zala.cliente.dias_mora` · `docs/DICCIONARIO-ESTADOS.md` parte 2.
**Reemplaza a:** —

---

## Septiembre 2026

### D-007 · 21-sep-2026 · CESAR (ZHO34G) y RAMON (RLI25H) quedan en pausa
**Decidió:** el dueño — textual: *"dejalos quietos"*.
**Qué se decidió:** no se retoman sus correcciones de tiempo rodado sin que él los saque de la pausa.
**Por qué:** necesitan que el cliente venga para reconstruir cuánto tiempo no tuvo la moto.
**Dónde vive:** `docs/PENDIENTES.md` P0, marcado ⏸️.
**Reemplaza a:** —

### D-008 · 22-sep-2026 · Los estados no se cambian a mano
**Decidió:** el dueño.
**Qué se decidió:** se quitan de la pantalla todos los controles que movían un estado a dedo (el
selector de Motos y los 2 botones de Contratos). Si hay que cambiar un estado, se hace por SQL con
él presente.
**Por qué:** textual — *"para que no hayan errores de clicks o intenciones no adecuadas que puedan
entorpecer el sistema y su veracidad operativa"*.
**Consecuencia aceptada:** un cambio legítimo de estado ahora requiere una sesión, no un clic.
**Dónde vive:** `MotosView` · `ContratosView` · [[estados-a-mano-y-evidencia-del-prestamo]].
**Reemplaza a:** —

### D-009 · 22-sep-2026 · El saldo a favor no puede ser negativo
**Decidió:** el dueño — *"¿por qué siquiera debería existir la posibilidad de que haya saldo a favor
negativo si se supone que saldo a favor es porque es A FAVOR?"*.
**Qué se decidió:** un candado en la base deshace cualquier operación que deje el saldo en rojo.
**Por qué:** KEVIN (RLY45H) estuvo **tres semanas en −$195.000** y la pantalla mostraba "$0", porque
el cálculo termina en `Math.max(0)`.
**Consecuencia aceptada:** rechazar o borrar un pago cuyo sobrante el cliente ya gastó **queda
bloqueado**, y hay que deshacer primero el uso del sobrante.
**Dónde vive:** mig 166 (`trg_saldo_favor_no_negativo`, diferido) · `saldo_favor_actual()`.
**Reemplaza a:** —

### D-010 · 22-sep-2026 · La empresa asume la semana de KEVIN ($195.000)
**Decidió:** el dueño.
**Qué se decidió:** no se le cobran los $195.000 que faltaban. Se exonera una caja
(`cajas_exoneradas 0→1`, `total_cajas 100→99`).
**Por qué:** se le había dicho que debía $600.000, pagó $795.000 para quedar tranquilo hasta el 27,
y el error fue nuestro. Textual: *"ya no se le puede decir que debe más"*. No requiere firma porque
el contrato termina el mismo día.
**Dónde vive:** SQL a mano, con rastro en `contratos_auditoria`.
**Reemplaza a:** —

### D-011 · 22-sep-2026 · La fecha de fin de contrato: las cuatro reglas
**Decidió:** el dueño.
**Qué se decidió:**
1. La fecha **solo se mueve al rodar** una semana con documento firmado. **No** se mueve por
   atrasos ni por pagar adelantado.
2. El **cliente ve una** fecha; el **funcionario ve las dos** (*"Pactado … · Con N rodadas: …"*).
3. Al editar el plazo: **mostrar el impacto y BLOQUEAR** si el cliente ya pagó más semanas de las
   que quedarían.
4. Manda la cuenta de las semanas, no la fecha escrita.
**Por qué:** *"¿cómo puede ser que se le muestre algo y se le cobre otra cosa?"*. Medido: 15 de 266
activos con la fecha descuadrada; 2 contratos con las semanas mal, los 2 únicos a los que alguien
editó los meses.
**Dónde vive:** 🔲 **sin construir.** La lista de 7 puntos de implementación **no está aprobada**.
`docs/PENDIENTES.md` P1 · [[fecha-fin-y-semanas-una-sola-verdad]].
**Reemplaza a:** —

### D-012 · 23-sep-2026 · No se aplica saldo a favor si el cliente no debe nada
**Decidió:** el dueño (eligió *"no dejar, y avisar por qué"* entre tres opciones).
**Qué se decidió:** si no hay nada pendiente que cubrir, el botón no crea nada y sale un aviso.
**Por qué:** el movimiento quedaba con todo en cero y el candado de la mig 160 lo contaba "en vuelo"
por su valor completo — **LUIS (IEW57I) estuvo 8 días sin poder usar sus $59.000** y RAFAEL
(DPU52I) 1 día con $100.000, mientras la ficha se los mostraba.
**Consecuencia aceptada:** ya **no se puede adelantar** con el saldo una cuota del acuerdo que
todavía no se le exige.
**Dónde vive:** `usePagos.aplicarSaldoFavor` (parámetro `debeHoy`, obligatorio) · mig 167.
**Reemplaza a:** —

### D-013 · 23-sep-2026 · Se arregla el candado, no se reescribe `aplicarSaldoFavor`
**Decidió:** el dueño, al preguntar *"¿es el mejor camino?"*.
**Qué se decidió:** en vez de mover la función a un RPC en la base, se le agrega **una condición** al
candado de la mig 160: que no descuente las filas donde el motor no aplicó nada.
**Por qué:** el RPC significaba reescribir en SQL lógica de plata que funciona (deuda-primero, saldo
dirigido a un convenio) empujado por un defecto chico. Es la lección de la mig 124.
**Consecuencia aceptada:** la raíz (que la función trabaje en dos tiempos) **queda abierta** en
`PENDIENTES.md`, para hacerse por su propio mérito y con calma.
**Dónde vive:** mig 167.
**Reemplaza a:** —

### D-014 · 23-sep-2026 · El número grande de un movimiento de saldo muestra las dos cifras
**Decidió:** el dueño (eligió la "Forma 3" entre tres dibujos).
**Qué se decidió:** cuando un movimiento cubre menos de lo que se mandó a aplicar, la tarjeta dice
**"$50.000 de $59.000"**, y debajo *de dónde vino*, *cuánto volvió a guardarse* y *cuánto queda*.
**Por qué:** la tarjeta decía "$59.000" arriba y "Convenio $50.000" abajo — **los $9.000 restantes no
aparecían en ninguna parte y nada decía de qué pago salió esa plata**.
**Dónde vive:** `src/utils/saldoFavor.ts` (`rastroSaldoFavor`, FIFO) · `CobrosView` · `lineaTiempo`.
**Reemplaza a:** —

---

## Decisiones sobre CÓMO TRABAJAMOS (no son del negocio, pero mandan igual)

### D-015 · 19-sep-2026 · Preguntar hasta que los dos entendamos lo mismo
**Decidió:** el dueño.
**Qué se decidió:** antes de construir, repetirle el plan **con sus números** y esperar el sí.
Preguntar el **porqué**, no solo el qué.
**Por qué:** hubo que escribir esta regla **dos veces** (19-sep y 23-sep) — señal de que no se
estaba cumpliendo.
**Dónde vive:** [[feedback-preguntar-hasta-que-quede-claro]].
**Reemplaza a:** —

### D-016 · 23-sep-2026 · Que no quede mocho
**Decidió:** el dueño — *"lo que no quiero es que ya yo piense que algo está listo y vamos a ver que
no"*.
**Qué se decidió:** **antes** de escribir la primera línea se acuerda qué significa TERMINADO, como
lista medible. Al cerrar se responde **una por una con el número real**, más lo que **no** quedó
cubierto.
**Por qué:** ese mismo día dije dos veces algo que resultó falso, y lo cazó él.
**Dónde vive:** [[feedback-nada-queda-mocho]] · el protocolo de cierre en `docs/ESTANDAR.md`.
**Reemplaza a:** —

### D-017 · 23-sep-2026 · Avisar al arrancar qué herramientas no conectaron
**Decidió:** el dueño — *"si las skills no estaban activas yo no me enteré, deja eso también como
regla"*.
**Qué se decidió:** toda sesión empieza reportando qué herramientas están caídas, en especial las
que el proyecto da por activas.
**Por qué:** ese día no conectaron **cinco** (`codebase-memory`, `context7`, `sequential-thinking`,
`mempalace`, `task-master`) y `CLAUDE.md` declara `codebase-memory` como *"SIEMPRE ACTIVA"*.
**Dónde vive:** `docs/ESTANDAR.md` → protocolo de arranque.
**Reemplaza a:** —

### D-018 · 23-sep-2026 · La memoria se respalda completa dentro del repo
**Decidió:** el dueño (eligió guardarla completa, con nombres de clientes).
**Qué se decidió:** los 125 archivos de memoria se copian a `docs/memoria/` y viajan en git.
**Por qué:** vivían solo en `C:\Users\USER\.claude\…`, sin respaldo. En esa misma carpeta ya se
perdió `sunny-brewing-island.md` con 40+ decisiones.
**Consecuencia aceptada:** el repo contiene nombres de clientes y montos — igual que
`PENDIENTES.md`, y el repo es privado.
**Dónde vive:** `npm run memoria:respaldar` · `docs/memoria/`.
**Reemplaza a:** —

### D-022 · 24-sep-2026 · Con acuerdo, la semana y la cuota del acuerdo son UNA sola cosa
**Decidió:** el dueño.
**Qué se decidió:** para un cliente con acuerdo activo, lo que se le exige cada día de pago es
**un conjunto**: la semana **+** la cuota del acuerdo — *"es como si su tarifa cambiara"*. Dentro
del conjunto se cobra **primero la semana y después el acuerdo**. Si el pago no alcanza, lo que
falte **se arrastra** al siguiente pago.
Textual: *"tomarlo como un conjunto para los que tienen convenio… y que si queda faltando algo que
se complete con el siguiente pago, pero que quede detallado ese movimiento de dónde se completó, y
creo que también los pagos digan qué cubre y de qué fecha a qué fecha"*.
**Por qué:** medido el 24-sep — **31 clientes están pagando y NADA llega a su acuerdo**. El motor
reparte las semanas vencidas primero, así que mientras haya una semana atrasada el acuerdo nunca
recibe. YAL68H pagó **$1.664.000 en 10 pagos** desde julio y su acuerdo sigue en cero. Los primeros
vencen el **12 y el 19 de octubre**, y al tercer acuerdo incumplido va liquidación obligatoria —
se estaría castigando a quien sí paga.
**Alcance:** ⚠️ **SOLO DE AQUÍ EN ADELANTE.** No se re-reparte ni un peso de lo ya pagado.
**Consecuencia aceptada:** las semanas avanzan un poco más lento (con $250.000 hoy avanza 1,24
semanas; con la regla nueva avanza 1), así que los contratos se alargan algo. La misma plata entra,
más tarde — coherente con que el contrato es **por pagos, no por tiempo**.
**Incluye además:** que cada pago diga **qué cubre y de qué fecha a qué fecha**, y que cuando una
cuota se complete con un pago posterior quede escrito de dónde salió ([[regla-esencia-y-rastro]]).
**Dónde vive:** 🔲 **sin construir.** Toca el motor de reparto — lo más delicado del sistema.
**Reemplaza a:** el orden de aplicación de `CLAUDE.md` (cuota → deuda → convenio → saldo) **solo
para los contratos con acuerdo activo**. Sin acuerdo, todo sigue igual.

### D-020 · 24-sep-2026 · Las herramientas se instalan en la máquina, no se bajan al arrancar
**Decidió:** el arquitecto (decisión técnica), tras el pedido del dueño de arreglar las caídas.
**Qué se decidió:** los servidores MCP se configuran apuntando al **programa instalado**, nunca a
`npx`, que los resuelve y descarga en cada arranque.
**Por qué:** medido — `context7` tardaba **34 segundos** en arrancar con `npx` y el límite son 30, así
que **nunca conectaba**. Instalado: **1 segundo**. `sequential-thinking` pasó de 7 s a 0 s. El único
que venía funcionando (`codebase-memory`) era justamente el único ya instalado.
**De paso:** `context7`, `codebase-memory` y `sequential-thinking` estaban declarados **dos veces**
(en `.claude.json` y en `.mcp.json`). Se dejó una sola declaración por servidor.
**Dónde vive:** `.mcp.json` (proyecto) · `~/.claude.json` (usuario). Copias de seguridad con fecha.
**Reemplaza a:** —

### D-021 · 24-sep-2026 · Se quita `task-master-ai`
**Decidió:** el dueño — *"no lo necesitamos"*.
**Qué se decidió:** sale de la configuración. El paquete queda instalado por si algún día se quiere
volver a poner.
**Por qué:** era para partir trabajos grandes en tareas numeradas con dependencias. **Nunca se usó**,
y el proyecto terminó resolviendo lo mismo mejor con `docs/PENDIENTES.md` — que además **el dueño
puede leer**, mientras que las tareas de Task Master viven en archivos que solo lee la máquina. Eso
contradice la regla de que él no dependa de que yo le traduzca. Además nunca conectaba: a los 20
segundos seguía inicializándose y buscaba su configuración en una carpeta que no existe.
**Consecuencia aceptada:** si algún día hace falta un desglose con dependencias, se hace a mano en
`PENDIENTES.md` o se vuelve a conectar.
**Dónde vive:** quitado de `~/.claude.json`.
**Reemplaza a:** la línea de `CLAUDE.md` que lo sugería para *"trabajo grande multi-etapa
dependiente"* — 🔲 hay que quitarla en el paso 2 del estándar.

### D-019 · 23-sep-2026 · `CLAUDE.md` es la especificación; la bitácora se muda
**Decidió:** el dueño.
**Qué se decidió:** las ~437 líneas de bitácora de julio salen de `CLAUDE.md` y se mudan a
`docs/HISTORIAL.md`. **No se borra nada.** Regla de oro: *si una frase puede volverse falsa sola con
el paso del tiempo, no va en `CLAUDE.md`*.
**Por qué:** ese 31% del archivo le dice hoy a cada sesión nueva que vamos por la migración 029
(vamos por la 167), que se trabaja en una rama que no existe, y que lea un plan borrado.
**Dónde vive:** 🔲 **pendiente de ejecutar** — `docs/ESTANDAR.md` paso 2.
**Reemplaza a:** —

### D-023 · 24-sep-2026 · 🔴 El ahorro es de la empresa SOLO si el contrato termina bien
**Decidió:** el dueño.
**Qué se decidió, textual:** *"es de la empresa si termina el contrato satisfactoriamente; o si
liquida sin finalizar, hay que devolvérselos"*.

O sea, **el ahorro es la alcancía con la que el cliente compra la moto**:
- **Llega al final y se lleva la moto** → esa alcancía ya se gastó comprándola. **Es de la empresa.**
- **Se va antes de terminar** → no compró nada. **La alcancía es suya y se le devuelve.**

Aplica a **todo** el ahorro: los **$308.000** de la base inicial **y** los $26.000 que deja cada
semana pagada.

**Por qué importa tanto:** de esta regla salen tres defectos que hoy están vivos, y apuntan para
lados opuestos. Medido el 24-sep:

| Cara de la regla | Qué hace el sistema hoy | Plata |
|---|---|---|
| Termina bien → es de la empresa | `cuentaLiquidacion()` **no mira el motivo ni una vez**: le devuelve todo el ahorro igual al que pagó sus 104 semanas y al que entregó la moto a los 7 días | **$8.043.000** en riesgo (YESID BARRAZA a 5 semanas con $3.801.000) · ya pasó una vez: ANGELICA PACHECO, LIQ-0007, $340.000 |
| Se va antes → se le devuelve | La liquidación **cobra** como deuda el convenio de base no pagado | **$2.289.000** en 7 liquidaciones |
| Se va antes → se le devuelve | Pagar el convenio de base **no suma al ahorro** del cliente | **$3.528.000** en 35 clientes |

**Consecuencia aceptada:** al que se va sin terminar y nunca pagó su convenio de base **no se le
cobra nada** por eso — cobrárselo sería cobrarle algo que en el mismo acto habría que devolverle.
Neto cero. (Es lo que destrabó a JORDAN: su saldo real es **+$64.000**, no −$244.000.)

**Dónde vive:** 🔲 **el código NO está arreglado.** Hoy solo se corrigió **un** caso a mano
(JORDAN / LIQ-0073, 24-sep, 7 de 7 verificado, 1 sola cifra movida en 362 contratos). Los tres
arreglos quedaron en `docs/PENDIENTES.md` → P0.
**Corrige la lectura de:** `CLAUDE.md`, que llama a los $308.000 *"ahorro inicial"* sin decir bajo
qué condición son del cliente. La plata es suya **condicionalmente**, y esa condición faltaba.
**Reemplaza a:** —

### D-024 · 24-sep-2026 · Se descarta el aviso «acuerdo sin recibir» (la mig 169)
**Decidió:** el arquitecto, con el sí del dueño.
**Qué se decidió:** **NO** correr la migración 169, y **borrarla del repo**. Queda solo esta
entrada como memoria de por qué.
**Por qué:** el aviso se escribió **antes** de tener el arreglo de fondo. Con la **mig 171** ya
corrida (D-022), el problema que el aviso iba a señalar **se arregla solo desde el próximo pago**.
Medido el 24-sep, de los **34 casos** que habría mostrado:
- **20 ya salían avisados** por la rama `acuerdo_sin_pagos` que ya existe (*"Acuerdo sin un solo
  peso — firmó hace N días y no ha entrado nada"*) o por `acuerdo_incumplido`.
- Los **14 restantes** son acuerdos recién firmados donde el cliente pagó **una semana exacta
  ($202.000)** y vencen en **39 a 83 días**: con el motor arreglado, el próximo pago ya les entra.

Sumar 34 avisos —20 duplicados— sobre los **351** que ya tiene la pantalla es **ruido que tapa lo
importante**.
**Consecuencia aceptada:** un cliente cuyo acuerdo no reciba por otra razón no tendrá un aviso
propio; lo cubre `acuerdo_sin_pagos`. Si algún día hace falta el matiz de *"está pagando y aun así
no le entra"*, se **mejora esa rama**, no se agrega otra al lado.
**La excepción que sí queda viva:** **RAUL GOMEZ SAN MARTIN** — su acuerdo vence el **12-oct** y
el arreglo no alcanza a salvarlo. Anotado en `PENDIENTES.md` → P0.
**Verificación pendiente:** el **1-oct**, comprobar que los 14 ya tienen abonos. Si no, el motor
necesita otra mirada.
**Regla que deja:** **un aviso nuevo se agrega solo después de medir cuántos casos NO cubre uno que
ya existe.** Acá eran 14 de 34, y de esos 14 ninguno necesitaba el aviso.
**Reemplaza a:** —

### D-025 · 25-sep-2026 · Las herramientas se configuran en el repo, no en cada máquina
**Decidió:** el arquitecto, con el pedido del dueño de *"dejar todo funcionando bien"*.
**Qué se decidió:** el arranque de las herramientas queda resuelto en **dos ajustes versionados**,
no en pasos manuales por PC:
- `.claude/settings.json` → **`"MCP_TIMEOUT": "120000"`**
- `.claude/settings.json` → **`enabledMcpjsonServers: [codebase-memory, context7, sequential-thinking]`**
- `mempalace` sale de `.mcp.json`: **ya viene como plugin** y estaba declarada dos veces.

**Por qué — eran DOS problemas distintos con el mismo síntoma**, y por eso el intento del 24-sep
(hacerlas más rápidas quitando `npx`) no alcanzó:

1. **Se pelean la máquina al arrancar.** Medido el 25-sep, el mismo servidor solo vs. acompañado:
   `codebase-memory` **132 ms → 13.198 ms** (100 veces más lento) · `sequential-thinking`
   **567 ms → 21.405 ms**. `superpowers` cruzaba los 30 s por defecto aunque solo arranca en 4,3 s.
   **No estaban rotas: no les daba el tiempo.**
2. **Las de `.mcp.json` nunca se aprobaron.** `claude mcp list` las mostraba
   *"⏸ Pendiente de aprobación"* — `enabledMcpjsonServers` estaba vacío desde siempre.
   Las que sí funcionaban (`codebase-memory`, `sequential-thinking`) era **porque además estaban
   declaradas en el `~/.claude.json` global**, que no pide aprobación.

**Cómo se comprobó:** `claude mcp list` antes y después. Antes: 2 pendientes de aprobación y
superpowers caída. Después: **las 6 conectadas, cero pendientes.**
**Consecuencia aceptada:** abrir una sesión puede tardar unos segundos más, porque ahora espera a
que arranquen todas en vez de rendirse a los 30 s.
**Regla que deja:** **cuando una herramienta no conecta, leer el registro antes de teorizar** —
`%LOCALAPPDATA%\claude-cli-nodejs\Cache\<proyecto>\mcp-logs-<nombre>\`. Ahí dice si fue tiempo,
si se murió, o si nunca la dejaron arrancar. Y **`claude mcp list` da el estado real de cada una**
sin tener que abrir una sesión nueva.
**Reemplaza a:** el arreglo del 24-sep (quitar `npx`), que era correcto pero solo la mitad.

### D-026 · 25-sep-2026 · 🔴 Nadie termina debiendo: se le agregan semanas hasta quedar al día
**Decidió:** el dueño.
**Qué se decidió, textual:** *"para cuando el tiempo del contrato termine y aún siga debiendo, se
debe colocar más tiempo en semanas dependiendo de lo que tiene pendiente hasta que quede
totalmente al día"*. Y de las dos formas que se le mostraron, eligió la **A**:
- **Sigue pagando su semana normal** (la misma de siempre, ej. YESID $235.000) y **todo va a lo
  que debe** (acuerdo + deudas). No se le cobra arriendo por esas semanas de más.
- **Cuando queda en $0**, recién ahí se liquida por cumplimiento y la moto pasa a ser suya.
- Descartada la **B** (pagar solo la cuota del acuerdo, $60.000): tardaba más del doble.

**Por qué:** D-023 (el ahorro del que termina pagó la moto) dejó al descubierto que el ahorro
tapaba las deudas en silencio. Sin esta regla, quien termina debiendo sale con liquidación
**negativa**, y el cierre lo manda a **lista negra** y no deja imprimir el Paz y Salvo — a alguien
que sí terminó su contrato. Caso con el que se decidió: YESID simulado a 65/65 → −$147.000.

**A quién le toca (medido el 25-sep):** YESID BARRAZA (60/65, debe $256.000 → 2 semanas de más) ·
LUIS FERNANDO SOLANO (98/104, debe **$1.455.200** → 8 semanas a $195.000) · RAMON BARON (ya
terminó, $1.509.000, en pausa por el dueño). JOSE GOMEZ y CESAR terminan en $0.
**Dónde vive:** 🔲 **el código NO lo hace todavía.** Hoy, al llenar la última semana, el sistema
deja de pedir la semana y solo cobra la cuota del acuerdo — es decir, hace la B. Plan en
`docs/PENDIENTES.md` → P0. **Fecha límite real: ~26-oct**, cuando YESID paga su semana 65.
**Reemplaza a:** —

### D-027 · 26-sep-2026 · Cómo se ven y se cobran las semanas de más (completa D-026)
**Decidió:** el dueño, pregunta por pregunta.
**Qué se decidió:**
- **Las semanas de más se cobran igual que cualquier semana:** gabela, mora, mensajes, llamada y
  recolección si no paga.
- **El pago va en el orden de siempre:** primero las deudas sueltas, después el acuerdo.
- **Opción A para la pantalla:** el número grande es lo que se le cobra ESA semana (su semana
  normal, o lo que falte si es menos) y debajo va *"Todavía debe $X en total"*. Se descartó la B
  (el total en grande): el cobrador vería una cifra que no le toca cobrar esa semana, y el número y
  la mora dirían cosas distintas.
- **Aprobó el plan de 4 pasos** ("listo dale") y quedó construido el mismo día: migs 173·174·175
  + `semanaDeCierre()` en `cicloPago.ts`.
**Por qué:** D-026 decía QUÉ (nadie termina debiendo); faltaba CÓMO se cobra y cómo se ve.
**Dónde vive:** `cicloPago.ts` (`semanaDeCierre`, `loQueDebe.cierre`, `etiquetaSemanaDeMas`) ·
`zala.semana_de_cierre()` · `zala.cuenta_contrato` · `zala.cliente` · `docs/DICCIONARIO-ESTADOS.md` C18.
**Reemplaza a:** —

### D-028 · 28-sep-2026 · Los días de mora saltan las semanas rodadas, y se subió en día de cobro
**Decidió:** el dueño, después de ver los casos de ORLANDO, LUIS ARMANDO, ELKIN y KEVIN.
**Qué se decidió:**
- **La mora cuenta desde la fecha corrida por las semanas rodadas**, igual que el monto. Si a un
  cliente se le rodaron N semanas, la semana más vieja que debe se le exige N semanas más tarde.
  Así nadie queda "en mora desde" un día en que la moto estaba en nuestra bodega o una semana que
  la empresa asumió (KEVIN, D-010).
- **Se subió el lunes en horas de cobro**, como excepción a la ventana del lunes y el miércoles.
  Se le explicaron los riesgos (Cartera sin abrir un rato, dos versiones a la vez, el número que
  cambia a media jornada) y eligió "apenas pase las pruebas": ese día a 6 clientes los estaba
  marcando en mora y a 4 les salió el mensaje de mora de ZALA.
- **JORGE LUIS TOVAR (ZIB64G)** pasa de $55.000 a $250.000 en pantalla y en ZALA: su semana
  estaba saltada (sin fecha) y solo se le cobraba el acuerdo. Es lo que exige el motor y lo que él
  pagó el lunes anterior. Único caso en los 371 contratos con motor.
**Por qué:** rodar (mig 078) ya restaba las semanas del CUÁNTO, pero no del DESDE CUÁNDO. El
monto y los días de un mismo cliente se contradecían ("debe 1 semana" y "13 días en mora").
**Dónde vive:** `cicloPago.ts` (`diasEnMoraV2`, `desgloseExigible`) · `zala.dias_en_mora_v2` y
`zala.cuenta_contrato` (mig 180) · `moraConSemanasRodadas.test.ts`. Espejo 325/0, foto de la plata 0.
**Reemplaza a:** —

### D-029 · 29-sep-2026 · En Reportes, un período se mide por cuánto se cumplió; el estado es de hoy
**Decidió:** el dueño, entre tres opciones (cumplimiento del período · cómo quedó cada cliente al
cierre · dejar el estado de hoy aclarado).
**Qué se decidió:**
- Al elegir un período, cada cobrador y cada grupo muestra su **cumplimiento**: de lo que vencía en
  ese período (semanas y cuotas de acuerdo), cuánto quedó pagado. El ranking de cobradores se ordena
  por eso y cambia con la fecha.
- **Si un cliente paga de más, cuenta hasta el 100% de lo suyo**; el resto sale aparte como
  "recuperó atrasos", para que un cliente que se pone al día no tape a otro que no pagó.
- Al día / gabela / en mora son **de hoy**, con la misma cuenta de Cartera, y la pantalla lo dice.
- Toda la plata del período queda en algún grupo y en algún cobrador (también la de clientes con la
  moto retenida y la de contratos ya cerrados): las partes suman el total.
**Por qué:** la auditoría del 29-sep (`docs/AUDITORIA-REPORTES.md`): cambiar la fecha no movía el
"al día" ni el ranking, había tres cifras de recaudado para el mismo mes, y "en mora" decía 187
cuando eran 65.
**Dónde vive:** `src/utils/reportesCifras.ts` · `src/pages/ReportesView.tsx`.
**Reemplaza a:** —

### D-030 · 2-oct-2026 · Días de mora del conjunto, recolección sin mínimo y la moto guardada no se recoge
**Decidió:** el dueño, en tres pasos (29-sep, 1-oct y 2-oct).
**Qué se decidió:**
- **Moto guardada** (taller, garantía, fiscalía, tránsito) y el cliente **sin moto prestada**: no
  entra a recolección, porque no hay moto que recoger. Sigue en mora, con mensajes y llamadas. En
  Cartera el paso del protocolo dice "Llamada (moto guardada)", y con plazo extra vigente no dice
  "Recolección física", para que el letrero coincida con la cola.
- **Con acuerdo, los días de mora se cuentan sobre el CONJUNTO** (semana + cuota del acuerdo, la
  misma idea de D-022): se suma todo lo que le falta y se mira desde cuándo lo debe.
- **Sin mínimo de plata para recolección**: lo que lleve más de 3 días de mora va, sean $2.000 o
  $200.000. Textual: *"si le faltaron $2.000 no pagó completo, y tienen que guardarlo o que
  cancele; no tendría que pasar al siguiente pago debiendo"*. Reemplaza el mínimo de una cuota que
  se había elegido el 29-sep.
**Por qué:** REGINALDO (IEW53I) estaba en la cola con la moto en garantía. REINEL (XYZ53H) debía 5
cuotas del acuerdo y cada día de pago salía "al día"; varios salían "en mora con 0 días". Contar
el acuerdo por separado tampoco servía: antes del 24-sep el motor metía la plata en las semanas y
el acuerdo no recibía nada, y JAIDER (YAC80H) habría salido con 58 días cuando como conjunto son 9.
**Medido el 2-oct:** la cola de recolección pasó de 36 a 55 (entran 21, salen REGINALDO y JAIRO
MARIMON). Ni un peso cambia. Pantalla y vitrina: 330 contratos, 0 diferencias.
**Dónde vive:** `diasDelConjunto` y `vaARecoleccion` en `src/utils/cicloPago.ts` · mig 182
(`zala.dias_conjunto`, `zala.se_puede_recolectar`) · pruebas en `src/utils/recoleccionYAcuerdo.test.ts`.
**Reemplaza a:** el mínimo de una cuota del acuerdo (decisión del 29-sep, nunca subida).

### D-031 · 2-oct-2026 · La nómina paga cada semana según cómo estaba el día del cobro, y trae todos los registros
**Decidió:** el dueño (opción A, 30-sep) y el arreglo de las 1.000 filas (2-oct).
**Qué se decidió:**
- Una semana rodada se exige más tarde. La nómina lo respeta **desde el día en que se registró la
  rodada**: lo cobrado antes sigue como estaba ese día (atrasado = $3.750); lo cobrado después, con
  la fecha corrida. Las fechas salen de `acuerdos_tiempo_rodado` y de la semana que asumió la empresa
  (KEVIN, 22-sep).
- La nómina trae los registros de cajas llenadas **por páginas**: Supabase entrega máximo 1.000 sin
  avisar, y desde la semana del 31-ago la pantalla y el desprendible mostraban mucho menos de lo real
  (Brandon, semana del 21-sep: $57.500 en vez de $402.500).
**Medido:** 5 semanas (24-ago a 27-sep), por las rodadas: Brandon +$11.250, Carlos Alvarez +$15.000,
Carlos Ariza +$7.500, Lumar −$3.750. Desprendibles impresos de la semana del 21-sep: renglones y
totales iguales a la pantalla ($2.017.500). Cuesta ~1 segundo más al abrir la pestaña Nómina.
**Dónde vive:** `src/utils/nominaCobradores.ts` (`rodadasDesdeRegistros`, `exoneradasAlDia`) ·
`src/hooks/useRodadas.ts` · `src/hooks/useCajasLlenadas.ts`.
**Reemplaza a:** —

### D-032 · 2-oct-2026 · En Reportes, "se pagó" y "se recuperó" cuentan solo plata; lo que pasó a un acuerdo va aparte
**Decidió:** el dueño (opción A).
**Qué se decidió:** una semana que se pasa a un acuerdo **no cuenta como pagada** en el cumplimiento
ni como "atrasos recuperados". Solo cuenta lo que se pagó con plata. Lo que pasó a un acuerdo se
muestra aparte ("pasado a acuerdo"), y el acuerdo cuenta a medida que el cliente paga sus cuotas.
**Por qué:** en septiembre, Por grupo decía "se cubrió $189.237.300" y "se recuperaron $55.070.300 de
atrasos": $244 millones cuando entraron $231.951.802. Las semanas financiadas por acuerdos firmados
en el período (el 1-oct, dos acuerdos se llevaron 5 semanas sin que entrara un peso) contaban como
llenadas. Lo pagado y lo recuperado nunca deben sumar más de lo que entró.
**Dónde vive:** 🔲 por construir — `cumplimientoDelPeriodo` en `src/utils/reportesCifras.ts`
(`llenasA` resta las `cajas_financiadas`, pero las cuenta como llenadas dentro del período).
**Reemplaza a:** precisa D-029 (el período se mide por cumplimiento): el cumplimiento es con plata.

### D-033 · 2-oct-2026 · "Retenidas" son las motos de contratos detenidos por no pagar que no tienen otro cliente, estén donde estén
**Decidió:** el dueño (opción A).
**Qué se decidió:** en Reportes, "retenidas por no pagar" = las motos de los contratos detenidos
(suspendidos) que todavía no tienen otro cliente, estén en el parqueadero, en el taller o en
fiscalía; al tocar el número se ve dónde está cada una. Las que ya trabajan con otro cliente cuentan
como "trabajando" (producen) y el cliente viejo sale aparte como "en liquidación".
**Medido el 2-oct:** 50 contratos detenidos → motos: 23 en el parqueadero, 16 en el taller, 1 en
fiscalía, 1 marcada disponible, 9 ya con otro cliente. Retenidas = 41, en liquidación = 9. Antes Flota
decía 23 (solo el parqueadero), el Resumen 50 y Por admin / Por grupo 45-46.
**Dónde vive:** 🔲 por construir — las filas de `baseGestion` en `ReportesView.tsx` y Flota.
**Reemplaza a:** —

### D-034 · 2-oct-2026 · El cliente con contrato andando y la moto en el taller va aparte: ni al día ni atrasado
**Decidió:** el dueño (opción A), confirmando su pedido del 22-ago (commit 642d478).
**Qué se decidió:** en Reportes, el cliente cuyo contrato sigue corriendo pero tiene la moto guardada
en la empresa (taller, garantía, fiscalía, tránsito) sale en su propia línea, "con la moto en el
taller", con lo que debe a la vista. No cuenta como atrasado ni entra al porcentaje del cobrador.
Sigue debiendo su semana (regla del 30-jul): esto es cómo se cuenta en los reportes, no cuánto debe.
**Por qué:** sin la moto no puede producir, y contarlo como atrasado le dañaba el porcentaje al
cobrador. El Resumen nuevo (3955e28) los contaba como atrasados — error mío del 2-oct: lo di por
decidido sin revisar el pedido del 22-ago. Medido el 2-oct: 4 clientes.
**Dónde vive:** 🔲 por construir — `baseGestion` y el Resumen en `ReportesView.tsx`.
**Reemplaza a:** —

### D-035 · 2-oct-2026 · A cada cobrador se le cuenta solo lo de sus motos desde que las tiene
**Decidió:** el dueño (opción A).
**Qué se decidió:** en Reportes, la plata y el cumplimiento de una moto cuentan para su cobrador
**desde la fecha en que se la asignaron** (`motos.subadmin_asignado_desde`). Lo que esa moto pagó
antes sale aparte ("además entraron $X de antes de que fueran suyas"), y lo que se le vencía antes
tampoco entra en su porcentaje. Los totales de la empresa y de cada grupo no cambian: esa plata entró.
**Por qué:** a 200 de las 346 motos con cobrador se les asignó su cobrador actual en septiembre. Ese
mes, $26.898.200 se le contaban a un cobrador que todavía no tenía la moto (Carlos Alvarez
$11.537.000, Carlos Ariza $11.588.200, Lumar $3.773.000). El sistema no guarda quién la tenía antes
(mig 058: solo la asignación actual), así que esa plata no se le puede atribuir a nadie.
**Dónde vive:** 🔲 por construir — filas de `baseGestion` y Por admin en `ReportesView.tsx`.
**Reemplaza a:** el aviso de Por admin "todo su recaudo aparece en el cobrador de ahora".

### D-036 · 2-oct-2026 · Las deudas de un acuerdo se quedan dentro de él aunque se venza
**Decidió:** el dueño ("si hazla").
**Qué se decidió:** cuando un acuerdo se incumple, sus deudas NO vuelven a cobrarse aparte: siguen
dentro del acuerdo, y lo que se cobra es lo que le falta al acuerdo (la regla del 17-sep, mig 157: el acuerdo vencido se sigue cobrando). ZALA ve el acuerdo vencido igual que la app.
**Por qué:** la mig 130 (7-sep) devolvía las deudas a 'pendiente' y las migs 157-159 (17-sep) seguían
cobrando el acuerdo: desde el 17-sep se cobraban las dos cosas. Medido el 2-oct: 6 clientes con
$2.718.000 de más (ARISMEL MUÑOZ RMY48H: $889.000 en vez de $447.000). Nadie había pagado todavía a
esas deudas devueltas.
**Dónde vive:** mig 183 (`convenio_incumplido_devuelve_deudas`, las 6 deudas, `zala.cliente`).
**Reemplaza a:** la mig 130 en su mitad "al incumplirse, las deudas vuelven a cobrarse".

### D-037 · 2-oct-2026 · Las semanas de cada cobrador, desde el 14-sep y con las motos que ya tenía
**Decidió:** el dueño (pidió mi recomendación y la aprobó: "Sí, y arregla la fecha").
**Qué se decidió:** en Nómina, "de cuántas motos le generaron pago" cuenta solo las motos que el
cobrador **ya tenía al empezar esa semana** (`motos.subadmin_asignado_desde`; sin fecha = de antes de
la mig 058). Las semanas de cada cobrador, juntas, se muestran **desde el 14 de septiembre** (las
últimas 6). Las semanas viejas se siguen viendo una por una, con un aviso de que se calculan con el
cobrador de hoy. Y en Motos, volver a escoger el **mismo** cobrador ya no le cambia la fecha.
La plata de la nómina no cambia: sigue saliendo de `nominaSemanaDetallada`.
**Por qué:** entre el 7 y el 13-sep se les puso fecha nueva a 176 de las 346 motos con cobrador, y no
se sabe si cambiaron de cobrador o se guardaron otra vez con el mismo (`asignarSubadmin` ponía la
fecha de hoy aunque el cobrador fuera el mismo). Según esas fechas, Carlos Alvarez y Carlos Ariza no
tenían motos antes del 7-sep, y la nómina de agosto, vista hoy, les contaba 41 y 43. Desde el 14-sep
el 93% de las motos ya tenía su cobrador de hoy.
**Dónde vive:** `EquipoReportes.tsx` + `ReportesView.tsx` (Equipo) · `useMotos.asignarSubadmin`.
**Reemplaza a:** "motos asignadas" contadas con las de hoy en cualquier semana.

### D-038 · 2-oct-2026 · Aprobar al cliente aprueba su visita
**Decidió:** el dueño ("Las dos cosas").
**Qué se decidió:** una visita hecha que no quedó marcada, cuyo cliente ya se aprobó (o ya recibió su
moto), cuenta como **aprobada** en Reportes, con la nota "se aprobó el cliente, no la visita". Si el
cliente sigue en "Pendiente evaluación", la visita sale como **esperando decisión**. Y desde ahora,
"Aprobar cliente" en la decisión final también marca la visita como aprobada. Las visitas viejas no
se tocan en la base: Reportes las lee con esta regla.
**Por qué:** hay dos botones para aprobar. "Aprobar visita" marca la visita; "Decisión final → Aprobar
cliente" aprobaba al cliente sin marcarla. Medido el 2-oct: 8 visitas sin resultado; 7 con la moto ya
entregada (MIGUEL ANGEL DIAZ, JAVIER POSSO, MARIA CONCEPCION TORRES, EVER LUIS DE LA ROSA, MANUEL
MENDOZA, MARGARITA LABIOSA, ROIMAN VILLALBA) y ORLANDO JAVIER FRANCO esperando la decisión. El pago
de esas visitas en la nómina estaba bien: la regla no pide resultado, se paga al entregar la moto.
**Dónde vive:** `resultadoDeVisita` en `ReportesView.tsx` (pantalla, Excel e impresión) ·
`DetalleClienteContenido` en `ClientesView.tsx`.
**Reemplaza a:** "sin anotar el resultado" para visitas cuyo cliente ya se aprobó.

### D-039 · 2-oct-2026 · Las motos vendidas se dan de baja, no se borran
**Decidió:** el dueño ("Darlas de baja", "Se vendieron", "cerrarlo y darlo de baja enseguida, que no
siga saliendo en las cuentas ni en ningún lugar que no deba", "Sí, hazlo así").
**Qué se decidió:** una moto que la empresa vende pasa al estado **"Vendida"**: sin cobrador, sin
fechas de SOAT ni tecno (quedan escritas en la nota), y sale de la lista de Motos (con un filtro
"Vendidas" para encontrarla), de la Flota y los Reportes, del Panel, del portal del socio, de la
nómina y de las listas para escoger moto. Su historia —contratos, pagos, liquidaciones— se queda y
se sigue viendo con la placa. Primeras: XYZ51H y YAV66H (PRADERA). El contrato de JESUS DAVID
SABALLET (YAV66H, suspendido) se cerró y él pasó a Retirado; sus $260.500 de deuda de migración
quedan anotados en el contrato cerrado, como los de los otros 20 clientes que salieron debiendo.
Las 14 semanas que el sistema le exigía a su contrato suspendido ($2.828.000) NO se anotan como deuda
(el dueño: "dejarlo así, eso no es del todo cierto"); al cerrar el contrato dejaron de contarse, y
"lo que se debe hoy" bajó $3.088.500 en total.
**Por qué:** borrarlas se llevaba la historia (el contrato y los pagos de BLEIMER, la LIQ-0053). Y
los avisos de SOAT del servidor no miran el estado de la moto: XYZ51H habría avisado en noviembre.
**Dónde vive:** mig 186 · `enLaEmpresa` en `useMotos.ts` · `dondeEstaCadaMoto` las salta.
**Reemplaza a:** la propuesta "Fuera de la empresa" de PENDIENTES (2-oct).

### D-040 · 5-oct-2026 · Se descarga donde se está viendo, y lo que baja es lo que se ve
**Decidió:** el dueño ("es lo más práctico, profesional y funcional?" → "Sí, con el ajuste").
**Qué se decidió:** cada sección de Reportes tiene su Excel y su PDF al lado del "Viendo:", con los
mismos filtros y las mismas cifras de la pantalla; ya no hay una pestaña "Descargar" aparte. Grupo y
cobrador se marcan de a varios y se combinan. El Excel sale en bloques: con un cobrador escogido, por
grupo; con un grupo, por cobrador (se puede cambiar). El PDF abre con la sección donde se está marcada
y las demás a un toque. Reportes recuerda pestaña, período y filtros al volver.
**Por qué:** "que la información quede centralizada y separada como estaba antes" — un supervisor
con motos de varios grupos tiene que poder ver solo lo suyo, y un grupo con varios supervisores
también. Y el informe estaba en otra pestaña, lejos de lo que se estaba mirando.
**Dónde vive:** `DescargarSeccion.tsx` · `BarraFiltros.tsx` · `EXCEL_DE_TAB` y `bloquesPor` en
`ReportesView.tsx`.
**Reemplaza a:** la pestaña Descargar del 2-oct y los botones de descarga sueltos de cada pantalla.

### D-041 · 6-oct-2026 · Los manuales señalan con números al borde y una línea, no con recuadros
**Decidió:** el dueño. Pidió señales "más gráficas, que hasta un niño que apenas sabe leer lo entienda";
vio una muestra con recuadros rojos y dijo "que se vea más profesional y no tan empachado"; con la
segunda muestra: "Sí, así en todas".
**Qué se decidió:** en las fotos del manual, cada cosa que se explica lleva un número azul oscuro al
borde de la foto con una línea fina hasta ella, y el mismo número en el texto; el botón que hay que
tocar lleva un anillo azul. La foto queda limpia: sin recuadros ni letreros encima.
**Por qué:** que se entienda sin leer mucho, sin que la foto quede cargada.
**Dónde vive:** `docs/manual-reportes/` (estilos `.call` y `.anillo`) · las medidas las toma
`capturas-reportes.mjs` (`SENALES`) y las pinta `poner-senales.mjs`. Los manuales que vengan, igual.

### D-042 · 6-oct-2026 · ANDRÉS BALLESTAS: se le perdona la deuda vieja y sigue con otra moto
**Decidió:** el dueño ("se le va a condonar la deuda para que quede al día", "A. Empieza de cero",
"cerremos en 0 y que los 150 queden ahí para la siguiente moto").
**Qué se decidió:** su liquidación LIQ-0032 se cierra en $0. Lo que debía al guardar la moto
($1.339.000: acuerdo y tarifas del sistema viejo) se perdona, cruzado con su ahorro ($910.000) y su
base ($300.000); los retrovisores ($35.000) tampoco se le cobran en la liquidación. Sigue con la empresa:
los $150.000 que dio el 6-oct son la base de su moto nueva. Su transferencia de $35.000 del 6-oct quedó
sin registrar a propósito.
**Por qué:** se le va a entregar otra moto y el dueño prefirió dejarlo al día que cobrarle una deuda
que el sistema nunca tuvo registrada (entró con COSTA sin empalme).
**Dónde vive:** el historial de su contrato (`contratos_auditoria`, notas del 6-oct) · mig 188 ·
`docs/PENDIENTES.md` (falta su firma). Es una decisión de UN caso, no una regla para los demás.

### D-043 · 6-oct-2026 · El cuaderno de la cartera: cada noche se anota cuánto se debía
**Decidió:** el dueño ("La cartera en una fecha pasada"; ante las dos formas de lograrlo: "Las dos
(Recomendado)"; y "Sí, empieza por el paso 1").
**Qué se decidió:** Reportes → Cobranza → Cartera va a poder mostrar cómo estaba la cartera un día
pasado, con un cuadrito "Día". Se hace de dos maneras:
1. **El cuaderno de cada noche** (hecho, mig 190): a las 11:55 p.m. de Colombia la base copia, contrato
   por contrato, lo que debía ese día (cuotas, acuerdo, deudas), su plata a favor y cómo iba (al día,
   gabela, mora, taller, retenida, en liquidación). Copia la MISMA cuenta de la pantalla
   (`zala.cliente` = `loQueDebe()`), no una nueva. Desde el 6-oct, cada día queda exacto.
2. **La cuenta hacia atrás** (pendiente, paso 2): solo para el 31-ago y el 30-sep, con la marca
   "calculado después (aproximado)". Antes de guardarla se compara contra las fotos de la plata del 24 y
   25-sep; si salen muchos mal, no se guarda. Antes del 22-ago no se puede (no hay `cajas_llenadas`).
**Lo que no sabe, y se dice en la pantalla:** anota lo que la app sabía esa noche (un pago de ese día
confirmado al otro día sale como no pagado), y los contratos Diario no traen cifra (hoy solo ADOLFO).
**Por qué:** la app nunca guardaba cómo quedaba la cartera cada noche; sin cuaderno, un día pasado solo
se puede sacar hacia atrás y aproximado. Cada noche sin cuaderno es un día que ya no se ve exacto.
**Dónde vive:** `supabase/190_cartera_del_dia.sql` (tabla `cartera_del_dia`, `anotar_cartera_del_dia()`,
`cartera_fechas()`, reloj `cartera-cada-noche`) · la pantalla en la rama `wip/cartera-del-dia`
(`useCarteraDelDia.ts`, `utils/carteraDelDia.ts`, `ReportesView.tsx`, `CobranzaReportes.tsx`,
`BarraFiltros.tsx`). Quién lo lee: los mismos que pueden ver ese contrato (la regla de `contratos`).
ZALA no lo lee.

### D-044 · 6-oct-2026 · Rodar por deuda: a unos pocos clientes que deben más de $700.000
**Decidió:** el dueño, pregunta por pregunta, la noche del 6-oct ("solo semanas completas" · "siempre
una más hasta la 4ta y de ahí en adelante por cada dos más una adicional" · "semanas normales" · "si se va
antes se le cobra lo rodado sin el recargo" · "las deudas de repuestos no se ruedan en tiempo" · "solo yo o
Sergio ya después de la capacitación" · "también debe decir en el video la fecha del día").
**Qué se decidió:**
1. **Para qué:** que a unos pocos clientes con deudas grandes no les siga saliendo esa deuda en mora; se
   les cobra al final del contrato, con un poco más por el desgaste extra de la moto.
2. **A quién:** solo contratos **Activos y semanales**, que deban **más de $700.000** en total. Ni retenidos
   ni en liquidación. **Una sola vez por contrato.** No a CESAR (ZHO34G) ni a RAMON (RLI25H), que están quietos.
3. **Qué se rueda: solo lo que es TIEMPO** — semanas atrasadas del contrato, deudas de `tarifa_atrasada` y
   de `migracion`. **NO se ruedan** (son plata y se siguen cobrando en plata): préstamo de repuesto,
   préstamo por eventualidad, daño del vehículo, alquiler de la moto prestada (su cuenta nunca se mezcla),
   multa de recolección y lavada.
4. **Solo semanas completas:** lo rodable se pasa a semanas enteras del valor semanal; lo que sobra (menos
   de una semana) lo paga ahora.
5. **Las cuotas atrasadas del acuerdo de pago** no se pasan a las semanas del final: se **corren al final
   del mismo acuerdo** (mecanismo `periodos_exonerados`, mig 118), que sigue andando con su cuota.
6. **La regla de las semanas de más:** hasta 4 semanas rodadas, **una más**; desde la 5ª, **una más por
   cada 2 semanas completas** (el par incompleto no suma). 3→4 · 4→5 · 5→6 · 6→8 · 7→9 · 8→11 · 10→14.
7. **Son semanas normales** (con su ahorro, igual que cualquier semana).
8. **Si se va antes de terminar:** en la liquidación se le cobra lo rodado, **sin el recargo** (esas
   semanas las usó; el recargo era por usar la moto más tiempo).
9. **Quién:** permiso nuevo "Rodar por deuda", de entrada **solo ADMIN_PRINCIPAL**; a Sergio se le prende
   después de la capacitación, desde Usuarios.
10. **Documento** con las cifras, la fecha aproximada de fin y la advertencia de que **la empresa no cubre
    SOAT ni tecnomecánica durante el tiempo extra**; lo firma el cliente (y su acompañante si tiene).
11. **Video obligatorio** (máximo 1 minuto), grabado en la app, donde el cliente dice **la fecha del día**,
    que acepta el rodado, cuántas semanas debía, cuántas pagará y la fecha aproximada de fin.
12. **Rastro:** ficha del cliente, historial del contrato (quién, cuándo, cifras, documento, video) y marca
    en Reportes.
**Por qué así:** usa los dos mecanismos probados desde agosto (`cajas_exoneradas` y `periodos_exonerados`)
y no toca la cuenta de los demás clientes; lo único nuevo es pasar deudas de tiempo a semanas del final.
**Dónde vive:** `supabase/191_rodado_por_deuda.sql` (tabla `rodados_por_deuda`, `calcular_rodado_por_deuda`, `aplicar_rodado_por_deuda`, `rodado_pendiente_liquidacion`, vista `zala.rodado`) · `ModalRodadoPorDeuda.tsx` (Contratos → el contrato → «Rodar por deuda») · `utils/rodadoPorDeuda.ts` (documento, lo que dice el video, la regla 4→5 con pruebas) · la liquidación agrega lo rodado sin pagar (`useLiquidaciones`).
**Medido el 6-oct con la vista previa:** 9 de los 10 contratos activos que deben más de $700.000 se pueden rodar; RAMON BARON (RLI25H) no (su contrato ya pasó su total de semanas: el candado lo detiene; además está quieto).
**Subida de madrugada del miércoles 7-oct (día de cobro):** autorizada por el dueño ("hagamos todo hoy, debemos dejar todo listo y bien hecho antes de la presentación"). El módulo no cambia ninguna cuenta hasta que alguien lo usa, y de entrada solo él puede usarlo.

### D-045 · 8-oct-2026 · Cada cobrador en cada grupo: un cuadro, con un lugar dueño
**Decidió:** el dueño ("hazlo así"), después de pedir que se viera en Equipo las motos de cada uno por
grupo y en Flota quién tiene las de cada grupo, y de preguntar si era "lo más práctico, óptimo y
profesional".
**Qué se decidió:**
1. **Un solo cuadro** cobradores × grupos, con un selector de vista: Motos, Paradas, Debe hoy (de hoy),
   Recaudado y Cumplimiento (del período escogido). Cada vista dice de qué fecha es.
2. **Su lugar dueño es Portafolios › Cruzado** (pestaña nueva), con las 5 vistas y su Excel (una hoja por
   vista). **Flota › Motos** lo muestra solo con Motos y Paradas. **Equipo › Nómina no lo repite**: en
   "Por cobrador" lleva un enlace «Ver sus motos por grupo».
3. **No hay cuentas nuevas:** reparte las mismas filas de Flota, Cobranza y Portafolios. Lo pagado antes
   de que la moto fuera del cobrador de hoy (D-035) va en su propio renglón, «Antes de asignar».
4. **Tiene que cuadrar:** cada columna da lo mismo que "Por grupo" y cada fila lo mismo que "Por cobrador".
   La tarjeta compara Motos/Paradas contra Flota y Debe hoy contra Cobranza, y avisa si no cuadran.
5. El Excel de Flota trae dos columnas más: **Debe hoy** y **Días en mora**, del cliente que tiene la moto.
**Por qué así:** cada pregunta con un lugar dueño evita tablas repetidas que empujan lo demás en el
celular; una sola pieza en dos pantallas no puede dar dos cifras distintas.
**Medido el 8-oct, al construirlo:** las 5 vistas cuadraron cifra por cifra con Portafolios (por grupo y
por cobrador), Flota y Cobranza. El total "Debe hoy" del Excel de Flota es menor que el de Cobranza en
$14.271.500: son 11 clientes cuya moto ya tiene otro cliente (10 en liquidación y 1 retenida); el archivo
lo explica en su leyenda.
**Dónde vive:** `utils/reportesCruzado.ts` (+ 13 pruebas) · `components/reportes/CuadroCruzado.tsx` ·
`ReportesView` (pestaña `cruzado`, `abrirCeldaCruzado`, `excelCruzado`, columnas nuevas de `excelFlotaMotos`).
**Reemplaza a:** —

### D-046 · 8-oct-2026 · Al liquidar, al cliente se le da todo lo que es justo, y explicado
**Decidió:** el dueño, revisando la liquidación de BRADER GUZMAN WATSON (YAL65H, LIQ-0078): *"todo lo que en
realidad sea justo de él hay que dárselo, pero todo debe quedar bien explicado"*.
**Qué se decidió:**
1. **Lo abonado de verdad a un acuerdo se descuenta**, aunque no complete una cuota. (La liquidación contaba
   solo cuotas completas: a BRADER le ignoraba $8.000.)
2. **Una semana rodada no se cobra como "días que usó la moto"**: estaba guardada en la empresa. (La cuenta de
   salida recorre el calendario y no miraba las rodadas. Cierra la pregunta abierta desde el 29-sep,
   `docs/REVISION-29SEP.md`.)
3. **El ahorro de las semanas metidas en un acuerdo se le devuelve** cuando la liquidación le cobra ese acuerdo
   entero: con su ahorro está pagando esas semanas. (Regla del 13-ago: el ahorro se gana al pagar el acuerdo.)
4. **El cliente recibe la explicación por escrito**: sus pagos uno por uno, qué pasó con cada acuerdo, lo que
   ahorró y cómo queda (estado de cuenta de una página, `docs/estados-de-cuenta/`, fuera de git).
**El caso que lo destapó:** BRADER, sistema −$447.500 → justo −$237.500 ($8.000 + $176.000 neto de la semana
rodada + $26.000). Sus dos acuerdos cuadran al peso: el primero ($943.500, 8-ago) se rehízo el 8-sep y el
nuevo ($1.008.500) reunió lo que ya debía por fuera (semana 30 y lavada): antes debía $1.012.500, después
$1.008.500.
**Falta:** que el sistema lo haga solo (PENDIENTES P0) — medir antes cuántas liquidaciones lo tienen.
**Reemplaza a:** —

### D-047 · 9-oct-2026 · Lo que trae el equipo se paga en la nómina y no suma premios de referidos
**Decidió:** el dueño, al ver que cinco supervisores salían con premios pendientes en Referidos: *"para ellos
los referidos se manejan de otra manera y se les pagan aparte como en las visitas en la nómina"*.
**Qué se decidió:**
1. **Si a un cliente lo trajo alguien del equipo** (`clientes.referido_por_funcionario`, mig 153), ese referido
   **no cuenta para el programa de premios** (guantes, intercomunicador, casco, combo). Se paga en la nómina
   ($30.000 cuando el cliente recibe la moto), como hasta hoy.
2. **Referidos tiene una lista por fecha**, contando por el día en que el referido **recibió la moto** (por
   defecto: es cuando cuenta y cuando paga la nómina) o por el día en que **se registró** — el dueño pidió las
   dos. Se filtra por quién lo trajo: clientes, equipo o cada supervisor.
**El caso que lo destapó:** los 48 clientes que trajeron los supervisores también estaban anotados con la
cédula del supervisor como "referido por". Así Lumar y Johan llegaban al casco, Carlos Alvarez al
intercomunicador, Brandon y Carlos Ariza a los guantes. No se había entregado ninguno. Con la regla: 40
personas que refieren (antes 48), 49 referidos (antes 97), 8 premios alcanzados (antes 18), todos guantes.
**Dónde vive:** `utils/referidosPorFecha.ts` (+ 9 pruebas) · `components/ReferidosPorFecha.tsx` ·
`ReferidosView` (`esDelEquipo` en el conteo de premios, en "sin cédula" y en "referidos activos").
**Reemplaza a:** —

### D-048 · 9-oct-2026 · En Reportes vuelven a salir los que pagaron una parte
**Decidió:** el dueño: *"vamos a colocar como antes que salgan los que pagaron parcial"* (escogió la regla "1" y el
lugar "1").
**Qué se decidió:**
1. Los que están **en mora hoy** (la misma cuenta de Cartera) se parten según el período escogido:
   **Parcial** = entró plata suya en el período · **No pagó** = no entró nada. El saldo a favor aplicado no cuenta
   como plata que entra. No cambia quién está en mora ni sus días.
2. Sale en **la pantalla** (Resumen → «Cómo están los clientes»: «Pagaron una parte» y «No pagaron nada», debajo de
   «En mora», hoy y al cierre del período), en **el Excel** por cobrador y por grupo (columna «Estado hoy» y hoja
   Resumen) y en **el PDF** del informe (tabla de estados y la lista completa de mora, con lo que pagó).
**El caso que lo destapó:** su Excel de Carlos Alvarez del 9-oct decía «En mora» igual para RAFAEL VEGA, que pagó
$244.000 y le faltan $3.000, que para JOSE JOSE LARA, que no pagó nada. Medido el 9-oct: 132 en mora → esta semana
83 Parcial y 49 No pagó; este mes 114 y 18.
**De paso:** el aviso «N en la cola de recolección» leía la fila de estados por su lugar (`estadosR[3]`); con la
fila nueva habría dicho 83 en vez de 37. Ahora la busca por su nombre.
**Reemplaza a:** la mora sin partir del 29-sep (`b1c2e53`), solo en cuanto a mostrar si pagó algo.

### D-049 · 10-oct-2026 · El acuerdo se cobra antes que las deudas sueltas (solo pagos nuevos)
**Decidió:** el dueño: *"ya para todos el reparto de un pago debe ser primero a la semana, después a lo que pactó
de convenio para que queden juntos y ya de último las deudas y demás que ya definimos"*. Escogió **dejar lo ya
repartido como está** y cambiar solo los pagos de ahora en adelante (se le mostró qué pasaría rehaciendo todo:
semanas, ahorro, recibos, nómina y liquidaciones cerradas dejarían de cuadrar; lo que debe cada uno no cambia).
**Qué se decidió:** orden de cada pago = semana → su cuota del acuerdo (D-022, ya así desde el 24-sep) → **las
cuotas del acuerdo que quedaron atrasadas** → deudas sueltas (multa → lavada → antiguas) → saldo a favor. Con la
moto retenida, la multa y la lavada siguen primero. También en las semanas de más (D-026 no había fijado el orden).
**El caso que lo destapó:** JUAN CARLOS LEAL (YAL68H): 8 cuotas del acuerdo atrás porque de agosto al 25-sep su
plata se repartió con la regla vieja (todas las semanas primero); desde el 30-sep ya va semana + cuota. El dueño:
lo de él se deja así (se le va a rodar o resolver aparte). Medido el 10-oct: 136 con acuerdo, 43 con cuotas atrás
sin su semana, 4 de ellos con deudas sueltas (JONATHAN KENDRI, LIBINTO PATERNINA, JARLIN ORTIZ, OSVALDO MONCARIS).
**Dónde vive:** mig 197 (parche de la función viva `aplicar_pago_confirmado`, con prueba de JONATHAN adentro) ·
espejo `repartirPagoV2` en `src/utils/repartoPago.ts` (+3 pruebas, 3 actualizadas).
**Reemplaza a:** el orden «cajas → deuda → convenio» de la especificación del 11-jul y el de D-022 (deudas antes
del acuerdo atrasado).

### D-050 · 22-oct-2026 · Rodar por deuda: se puede rodar TODO, también el acuerdo entero (sin construir)
**Decidió:** el dueño, con el caso de OMAR AGUSTIN RODRIGUEZ BUSTO (RMM66H): *"vamos a rodar todo hasta lo que no
se ha vencido del convenio, todas las deudas son todas"* · recargo: «1» = sobre todo, con la regla de siempre ·
*"la huella siempre debe ir"*.
**Qué se decidió:** además del rodado de D-044 (semanas atrasadas + cuotas atrasadas del acuerdo corridas al final
del mismo acuerdo), se puede rodar en un solo conjunto **lo que le falta al acuerdo completo** (también las cuotas
que no han vencido): el acuerdo se cierra y todo pasa a semanas al final del contrato, con el recargo de siempre
sobre el total. El documento del rodado lleva **la huella** del registro del cliente (sin huella no se firma); la
firma del acompañante es opcional. Con Omar (cifras del 22-oct): $3.064.000 → 15 semanas, al final paga 21.
**Por qué:** que al cliente le quede solo su semana desde el lunes siguiente, sin la cuota del acuerdo encima.
**Estado:** NO construido (se paró para migrar el proyecto al disco). Diseño y lo medido en `docs/PENDIENTES.md`
(bloque rojo de arriba). Omar firma cuando esté listo.
**Reemplaza a:** D-044 punto 5 (las cuotas del acuerdo se corrían al final del mismo acuerdo), solo cuando se
escoge rodar todo.

### D-051 · 21/22-oct-2026 · Las cuentas para pagar salen de MotoGestión; COSTA solo el Nequi
**Decidió:** el dueño: *"coloca que solo mande el nequi de costa, que la cuenta bancolombia no la mande"*,
*"solo muéstrale lo que te digo"* y *"terminemos lo de las cuentas para que ZALA quede bien"*.
**Qué se decidió:** ZALA lee las cuentas de `zala.cuentas_pago` (solo las encendidas en Configuración → Cuentas
bancarias; apagar una la saca al instante) y no de una lista propia. COSTA: solo Nequi 3128317132 (Yeiner Acosta);
la Bancolombia 78400006116 queda apagada.
**Dónde vive:** mig 200 · `docs/ZALA-CUENTAS-PARA-PAGAR.md` (los dos cambios que faltan del lado de ZALA: que su
protección deje pasar los `numeros` de la vista y que conteste con ella). Escribir el Nequi con un espacio no
sirvió (probado con JOHAN ANDRES PEREZ el 21-oct).

### D-052 · 23-oct-2026 · Rodar todo: el pedazo que sobra se rueda si es de $100.000 o más
**Decidió:** el dueño, con el caso de OMAR AGUSTIN (RMM66H), al construir D-050: *"lo ideal es que cuando el cliente
llegue a hacer esa gestión lo que le sobre debe cancelarlo entonces dejémoslo más equitativo y que se le ruede la
semana cuando sea 100 o más y cuando sea menor a 100 que los pague el mismo día de la gestión o que le quede como
saldo negativo"* · y antes: *"agreguémosle solo la adicional o la que quedó mocha"* (la semana del pedazo no suma
recargo) · *"Confirmo la regla así"*.
**Qué se decidió (rodar todo):** (1) se suma todo lo que debe en tiempo, como un solo conjunto: semanas atrasadas +
lo que le falta al acuerdo entero + deudas de tiempo sueltas; (2) se cuentan las semanas completas; (3) el recargo sale
de esas semanas completas, con la tabla de D-044; (4) el pedazo que sobra: **$100.000 o más → una semana completa
más, sin recargo**; menos de $100.000 → lo paga el día de la gestión o le queda como deuda pendiente; (5) el mínimo de
$700.000 se mide con todo lo que debe. Si se corre una semana que estaba a medio pagar, lo ya abonado pasa a su
próxima semana (no se cobra dos veces).
**Con Omar:** debe $3.064.000 → 15 completas, sobran $139.000 → 16 rodadas + 6 de recargo = **22 al final**; hoy $0;
su próxima semana $147.000 (los $48.000 que ya tenía abonados pasan ahí); al final paga $8.000 más de lo que debía.
⚠️ En el chat del 23-oct le dije primero «el lunes $195.000 y $56.000 de más»: estaba mal, contaba dos veces sus
$48.000. Lo correcto es lo de esta línea.
**Dónde vive:** mig 201 (`_calcular_rodado_todo`, `calcular_rodado_por_deuda(…, p_todo)`,
`aplicar_rodado_por_deuda(…, p_todo)`; el acuerdo queda en estado `rodado`) · `ModalRodadoPorDeuda` (botón «Rodar
todo», huella del registro obligatoria) · `htmlRodadoPorDeuda` · pruebas en `rodadoPorDeuda.test.ts`.
**Reemplaza a:** D-044 «solo semanas completas; lo que sobra se paga ahora», solo cuando se escoge rodar todo.

### D-053 · 23-oct-2026 · Acta de entrega: paso final del wizard, con las firmas del contrato
**Decidió:** el dueño: *"cuando se entrega un vehículo por primera vez se genere un documento como un acta de
entrega y un breve resumen del contrato y sus políticas más importantes, que lo firmen como paso final del
wizard, y que quede en los documentos para descargarlo"* · *"que el acta quede con las firmas iniciales para que
no sean tantas firmas"* → escogió «1»: las del contrato (paso 3) · *"y que salga también la información del
acompañante"* · aprobó la lista de 10 condiciones con el punto del ahorro según D-023.
**Qué se decidió:** paso 7 del wizard. El acta (lo que recibe, cliente y acompañante con sus datos, lo pactado,
las 10 condiciones, checklist, 6 fotos, firmas del contrato + huellas del registro) se guarda en PDF ANTES de
activar el contrato; sin acta guardada el contrato no se activa. Solo entregas nuevas: las viejas quedan sin acta.
**Dónde vive:** mig 202 (`contratos.acta_entrega_pdf_url`) · `generarHTMLActaEntrega` y `condicionesActaEntrega`
en `useDocumentos.ts` · `WizardContrato` paso 7 · Documentos del contrato, ficha del cliente y Reportes → Entregas
(chip que no cuenta para «documentos completos») · pruebas en `actaEntrega.test.ts`.

### D-054 · 23-oct-2026 · Candados contra repetir: en la base Y en el botón
**Decidió:** el dueño (pedido del 10-oct: *"todo botón bloqueado contra doble clic y que las peticiones no se envíen
dos veces"*); el 23-oct propuso *"que los botones digan cargando mientras hace el proceso"* y escogió «1»: las dos cosas.
**Por qué las dos:** medido el 23-oct, las copias NO fueron doble toque: el botón de tiempo guardado ya se bloqueaba
y aun así hubo 9 decisiones repetidas (de 1 s a 4 min; dos personas a la vez en 2 casos), y una transferencia de
$195.000 registrada dos veces con la misma referencia 70 s después (BRAZON, 13-oct). El botón frena el toque rápido;
solo la base frena la segunda vez, la otra persona y la misma consignación.
**Qué se decidió:** (1) el tiempo guardado se resuelve UNA vez por contrato y fechas; cambiar la decisión, un
administrador; (2) una referencia de transferencia, un solo pago (se RECHAZA, como el saldo a favor; de 3.158
referencias nunca hubo un uso legítimo doble); (3) después: recepción, abonos a la base, liquidación y deudas a
mano; (4) un solo botón de guardar para toda la app que dice «Guardando…» y se bloquea. Las copias que ya existen
no se tocan solas: las decide la oficina.
**Dónde vive:** mig 203 (`tiempo_guardado_una_vez`, `referencia_una_vez`) y mig 204 (`recepcion_una_vez` 30 min,
`abono_base_una_vez` 10 min, `liquidacion_una_abierta`, `deuda_una_vez` 10 min), cada una con su prueba adentro.

### D-055 · 23-oct-2026 · Recepciones y tiempo guardado: una sola lista que se entera al momento
**Decidió:** el dueño: *"haz el arreglo así: la lista compartida que se refresca al guardar y la migración que prende el
aviso en las 3 tablas"*.
**Por qué:** 8 de las 9 decisiones de tiempo guardado repetidas salieron de Inmovilizaciones › Devolver moto. JORGE BELLO
(RLT88H, 2-oct, Sergio): resolvió 10:33:24 p.m., entregó 10:34:29, y repitió las dos cosas 10:34:46 y 10:35:54. La moto
seguía saliendo «retenida · tiempo por resolver» porque (1) cada una de las 14 pantallas que leen estas tablas tenía su
propia copia y la que guardaba solo refrescaba la suya, y (2) la base no avisaba: `recepciones_vehiculo`,
`acuerdos_tiempo_rodado` e `historial_ubicaciones` no estaban en `supabase_realtime` (medido el 23-oct).
**Qué se decidió:** las tres tablas pasan al store compartido (`createTableStore`, el mismo de pagos y contratos) y cada
escritura lo refresca antes de devolver; la mig 205 prende el aviso para los demás celulares.
**Dónde vive:** `useUbicaciones.ts` · mig 205. Los candados de la mig 203/204 siguen frenando la repetición en la base.

### D-056 · 27-oct-2026 · La primera cuota del acuerdo se guarda al firmar; la nómina cuenta cuotas igual que Cartera
**Decidió:** el dueño: *"cuando se firma el acuerdo, ¿no se dice ahí mismo cuándo le toca cancelar la siguiente tarifa?
Debe ser igual a eso"* y *"Sí, apruebo los 4 puntos"*.
**Por qué:** DQL76I (EVER LUIS DE LA ROSA, cobrador Carlos Ariza) pagó completo cada lunes y la nómina le pagaba las
semanas como atrasadas o "no pagó". La nómina contaba las cuotas del acuerdo por su cuenta (semanas desde la firma) y no
sabía del prorrateo ni de las semanas cubiertas: a 91 de 201 contratos con acuerdo les pedía una cuota de más. En 10
semanas, $956.250 menos a los cuatro cobradores. La fecha límite tenía el mismo defecto: a 72 de 171 acuerdos les quedó
una semana corta y 11 se marcaron INCUMPLIDOS el 27-oct con su última cuota el 2-nov.
**Qué se decidió:** (1) `convenios.fecha_primera_cuota`: la ventana del acuerdo la propone con la cuenta de Cartera y se
puede cambiar; Cartera, nómina y ZALA cobran desde la guardada. (2) La fecha límite se cuenta desde la primera cuota.
(3) Los acuerdos existentes se rellenan con la fecha que Cartera ya cobraba (1.338 cuentas comparadas: lo que debe cada
cliente no cambia) y a los 72 se les alarga la fecha límite; los 30 que la tenían más tarde no se tocan. (4) Los 11
vuelven a activo. Sin fecha guardada, un acuerdo firmado en día de pago empieza el día de pago siguiente (antes Cartera
lo cobraba ese mismo día; 0 casos al decidirlo).
**Dónde vive:** `cicloPago.ts` (`cuotaConvenioDelPeriodo`, `primeraCuotaConvenio`, `ultimaCuotaConvenio`,
`periodosConvenioCorridos`) · `nominaCobradores.ts` · `ModalConvenio.tsx` · mig 206 (columna, ZALA, relleno, límites, los 11).
**Queda aparte:** el papel firmado del acuerdo todavía no imprime la primera cuota; `ModalAmpliarConvenio` y el motor al
recuperar un incumplido (mig 093) siguen calculando su fecha límite desde hoy.

### D-057 · 27-oct-2026 · Nómina: el día en que pagó el cliente, precorte, corte los miércoles y pago el 15 y el 30
**Decidió:** el dueño: *"se hará un precorte los días actuales y se hará un corte definitivo semanalmente los miércoles
dando plazo a lunes y martes para ingresar los pagos que hagan falta, así nadie pierde nada; los funcionarios cerrarán o
firmarán cada semana pero los pagos serán quincenales los 15 y los 30 de cada mes"*.
**Por qué:** en la semana del 19-oct, de 98 pagos "atrasados", 29 eran transferencias pagadas dentro de la semana y
confirmadas el lunes siguiente o después: la nómina contaba el día de la confirmación (`cajas_llenadas.fecha`), no el
día en que pagó el cliente. $108.750 de menos solo esa semana. Los otros 69 eran atrasos reales.
**Qué se decidió:**
1. Si fue a tiempo o atrasado lo decide el día en que pagó el cliente (`pagos.fecha`). El renglón se paga en la semana
   en que pagó; si esa semana ya está cerrada para ese supervisor, en la de la confirmación (nadie lo pierde).
   `cajas_llenadas.pago_id` dice qué pago llenó cada semana (mig 207, sin tocar el motor).
2. Arranca con la semana del 26-oct (`INICIO_CORTES_NOMINA`); las anteriores se pagaron por fuera y cuentan como cerradas.
3. Lunes y martes: precorte (se ve, no se cierra; avisa las transferencias sin confirmar). Miércoles: corte definitivo y
   firma de cada supervisor ("revisé y estoy de acuerdo"). Si un supervisor no está de acuerdo, su semana no se cierra
   hasta aclarar.
4. Cada 15 y 30 se pagan las semanas ya cerradas que no se hayan pagado. El día no lo fija el sistema: se registra el día
   en que se paga (el mismo 15/30, o un día antes o después) y entran las cerradas hasta ese día.
5. Cierran y registran el pago ADMIN y ADMIN_PRINCIPAL (como hoy).
**Dónde vive:** `nominaCobradores.ts` (`fechaReal`, `ubicar`, `semanaCerrada`, `INICIO_CORTES_NOMINA`) · mig 207. Los
puntos 3 y 4 (precorte, corte del miércoles, pago quincenal) se construyen aparte.

### D-058 · 31-oct-2026 · Nómina: también las semanas de antes del 26-oct se cuentan con el día en que pagó el cliente
**Decidió:** el dueño, al revisar la nómina de BRANDON (semanas del 12 y del 19-oct): *«sí corrígelo»*.
**Por qué:** la mig 207 (D-057) guardó qué pago llenó cada semana solo desde el 26-oct. Para las de antes, la nómina
seguía usando el día en que se CONFIRMÓ el pago: una transferencia pagada dentro de su semana y confirmada después salía
atrasada ($3.750 en vez de $7.500). Ej.: DPU42I pagó el 14 y se confirmó el 21; IEW83I pagó el 15 y se confirmó el 20;
RMY88H pagó el 16 y se confirmó el 19. Verificado semana por semana con la regla del dueño: si el pago primero completó
una semana anterior, esa sigue atrasada (RMY88H: su semana del 5-oct sigue en $3.750).
**Qué se decidió:** completar el pago de las semanas llenadas antes del 26-oct con el mismo método de la mig 207 (el pago
anotado en el mismo instante o el último anotado antes). Si un pago aparece en dos momentos separados (más de 10 min),
solo cuenta el primero. Cada una queda marcada (`pago_deducido`) y se puede deshacer.
**Efecto:** 2.237 semanas corregidas; 758 siguen sin pago (629 del corte de migración, 124 adelantadas con la base, 5
dudosas) y ninguna le paga al supervisor. Del 24-ago al 25-oct: Ariza +$161.250 · Alvarez +$105.000 · Lumar +$101.250
· Brandon +$97.500 (+$465.000). Brandon: semana del 12-oct $387.500 → $395.000, del 19-oct $466.250 → $503.750 (visto
en la pantalla). La semana del 26-oct no cambia.
**Dónde vive:** mig 209 (`cajas_llenadas.pago_deducido`). El código de la nómina no cambió.
**Ojo:** esas semanas se pagaron por fuera. Lo que dice la app ahora menos lo que se le pagó a cada uno es lo que falta;
no sumarle encima el Excel del 30-oct («lo que faltó antes del 26-oct»), que ya incluía parte de esta misma causa.

### D-059 · 31-oct-2026 · Pagos anotados en desorden: aviso al confirmar y nómina en el orden en que pagó el cliente
**Decidió:** el dueño, al revisar la nómina de BRANDON: *«sí, las dos partes»* y *«listo súbelo»*.
**Por qué:** PEDRO FLOREZ (IEW90I) pagó su semana del 12-oct el 14 y el 15, y la del 19-oct el 21 y el 23 (comprobantes
del Nequi COSTA). La oficina anotó primero las transferencias nuevas. El motor llena siempre la semana más vieja con lo
que se confirma primero, y un pago solo llena las semanas que ya se cobraban a su fecha (mig 119): la plata del 14 y el
15 cayó a saldo a favor, el cliente apareció debiendo hasta que se aplicó a mano el 27, y la nómina vio las dos semanas
atrasadas ($3.750 + $3.750) cuando el cliente pagó todo a tiempo ($7.500 + $7.500).
**Qué se decidió:**
1. **Aviso al confirmar una transferencia** (no bloquea, la secretaria decide; el efectivo nunca lo muestra porque
   siempre es de hoy). Caso A: hay otra transferencia más vieja sin confirmar del mismo contrato → «confirme primero la
   más vieja». Caso B: ya se confirmó un pago más nuevo que llenó semanas → «esta plata puede quedar como saldo a favor;
   aplíquelo desde el detalle del cliente». Si cancela, no se confirma ni se imprime recibo.
2. **La nómina cuenta la plata en el orden de los días en que pagó el cliente**, solo en los contratos con pagos
   anotados en desorden (un pago que cayó a saldo a favor después de que se anotó uno más nuevo). La regla del dueño se
   mantiene: la plata primero completa la semana más vieja que falte. El saldo a favor aplicado cuenta con el día del
   pago que lo generó; el del cuaderno, con el día en que se aplicó. Las semanas que cubrió un acuerdo cuentan solo la
   parte que fue plata (su partitura). Dónde se paga cada renglón no cambia (semana cerrada → semana en que se anotó).
**Efecto:** 29 contratos con desorden; 62 semanas cambian. Del 24-ago al 1-nov: Lumar +$41.250 · Alvarez +$37.500 ·
Brandon +$18.750 · Ariza +$18.750 (+$116.250); nadie baja. Semana del 26-oct (la primera que se cierra en la app, el
4-nov): Brandon +$7.500, Alvarez +$3.750, Lumar +$3.750. Brandon: 19-oct $503.750 → $507.500, 26-oct $588.750 →
$596.250. Medido con el código real y visto en la pantalla.
**Dónde vive:** `semanasEnOrdenDePago()` en `nominaCobradores.ts` · `avisoOrdenDelPago()` en `ordenDelPago.ts`, que
llama `confirmarPago()` en `usePagos.ts` (el embudo de los 3 botones de Cartera y el de Caja Diaria). Sin migración.
**Ojo:** lo de antes del 26-oct se pagó por fuera, igual que en D-058: lo que dice la app menos lo pagado es lo que falta.

### D-060 · 31-oct-2026 · Nómina de CARLOS ARIZA: la semana de ARNOL, la hora de las retenciones, la cuota de retenida y las etiquetas
**Decidió:** el dueño, al revisar la nómina de Ariza (semanas del 12 y del 19-oct, 26 motos): *«Sí, los 4»*.
**Qué encontró la revisión:** 7 motos ya salían pagadas (arreglo del 30-oct, la última cuota del acuerdo). 11 de
Ariza decían «No pagó su semana» en la semana del 12 y sus clientes sí pagaron: se confirmó el lunes 19 y se les paga
en la del 19 (a Brandon le pasaba con 9, a Lumar con 7, a Alvarez con 6). Varias estaban bien por las reglas (paquete
con acuerdo, atrasadas, adelantadas, quincenal). Y tres errores de verdad:
1. **ARNOL ESPRIELLA (IEW93I):** el borrado del 8-oct (copia de un doble toque) le restó una semana que sí pagó. Lo
   que pagó para semanas suma $1.622.000 y su ahorro trae 8 semanas, pero el contador decía 7 ($1.421.000). Pagó dos
   veces: la transferencia del 2-oct es real (comprobante No. 0000032600) y él paga una vez por semana, siempre.
2. **La hora de las retenciones:** se fechaban con el día de Londres (la base guarda UTC). Las 4 que hizo Ariza el
   sábado 25-oct entre 7 y 9:30 p.m. (IGC51I, IGC53I, RML58H, RLT86H) quedaban en la semana del 26; las del domingo
   11-oct en la noche (DPU46I, RMM71H), en la del 12.
3. **La cuota de acuerdo de una retenida** se pagaba también en semanas en que la moto todavía no estaba retenida
   (el estado "Suspendido" es el de hoy). Esas cuotas ya iban dentro de su semana. 9 casos, $33.750.
**Qué se decidió:**
1. Devolverle la semana a ARNOL (mig 210, con guardas y rastro en la auditoría).
2. La retención se fecha con el día de Colombia (`diaColombia`).
3. La retención cubre lo que el cliente PAGÓ en su semana (`pagadoEl`), no lo que se confirmó en ella: no se come una
   semana pagada antes (IGC53I y RML58H pagaron la suya el 17), y lo que pagó en su semana para recuperarla no se paga
   aparte aunque se confirme después.
4. La cuota de una retenida cuenta solo desde el día en que se retuvo la moto (sin registro de la retención, como antes).
5. Las motos que no generaron pago dicen la verdad: «Pagó el 16 de oct y se confirmó el 19 de oct: se le paga en la
   semana del 19 al 25 de oct», «Pagó la semana el 7 de oct y la cuota del acuerdo el 16 de oct…», «Esta semana ya la
   tenía pagada: la pagó por adelantado el 1 de oct», «Quincenal: esta semana no le tocaba pagar», y «Retenida» solo
   desde la semana en que la retuvieron. En la pantalla y en el desprendible.
**Efecto medido con el código real (24-ago a 1-nov):** Ariza +$15.000 (semana del 5-oct +$42.500, 12-oct −$38.750,
19-oct +$77.500, 26-oct −$66.250, y ±$3.750 en dos semanas viejas) · Lumar −$7.500 · Brandon −$7.500 (cuotas de
retenida de RML49H y RMU62H) · Alvarez −$3.750. Cuando se corra la mig 210, Ariza +$18.750 más (ARNOL a tiempo desde
la semana del 5-oct). Semana del 12-oct de Ariza: $618.750 → $580.000; la de Brandon sigue en $395.000. Visto en la
pantalla a 375 px y en el desprendible.
**Dónde vive:** `nominaCobradores.ts` (`diaColombia`, `pagadoEl`, motivos `pago_otra_semana`, `adelantada`,
`no_tocaba`), `ReportesView.tsx`, `generarDesprendibleNomina.ts`, mig 210.
**Ojo:** la semana del 26-oct es la primera que se cierra en la app: a Ariza le bajan ahí $66.250 porque las 4
retenciones del sábado 25 pasan a la semana del 19, que se paga por fuera; hay que sumárselas a lo que le falta.
YAL58H (Lumar, semana del 28-sep): una cuota del 30-sep, el día en que le devolvieron la moto tras una retención
anterior, ya no cuenta ($3.750); no hay registro de cuándo termina una retención para decidirlo mejor.


**Corrección a D-060 (31-oct, misma tarde):** el 25-oct fue **domingo**, no sábado. Las 4 retenciones de Ariza fueron el domingo 25 entre las 7 y las 9:30 de la noche: en hora de Londres ya era el lunes 26, por eso saltaban a la semana siguiente. La prueba automática se corrigió para usar un domingo en la noche (con un sábado el error no se veía).

### D-061 · 2-nov-2026 · El libro de asignaciones: la nómina le paga a quien tenía la moto ese día
**Decidió:** el dueño, el día en que entró WILINTON MORA y se le iban a pasar motos con la semana del 26-oct sin
cerrar: *«Libro de asignaciones»* · *«Del que la recibe»* · *«dale a la que recomiendas»*.
**Por qué:** `motos.subadmin_id` guarda solo el supervisor de HOY. La nómina le paga cada moto al que la tiene hoy: si
una moto cambia de supervisor antes de cerrarse su semana, lo de esa semana se le va al nuevo y se le quita al que la
trabajó. No quedaba registro de quién la tenía antes.
**Qué se decidió:**
1. Un libro (`motos_asignaciones`, mig 211): un renglón por cada supervisor que tuvo cada moto, desde y hasta cuándo.
   Lo escribe solo un disparador cada vez que cambia `motos.subadmin_id`, con la hora y quién lo hizo.
2. La nómina le paga cada renglón a quien tenía la moto el día en que el cliente pagó; la retención, a quien la tenía
   en ese momento. Visitas y referidos no cambian.
3. **El día del cambio cuenta para el que RECIBE la moto**: se mira quién la tenía al final de ese día.
4. Antes del primer renglón del libro, la moto es del primero que aparece en él (como hasta hoy).
5. Reportes → Por admin (D-035, «Antes de asignar») también usará el libro, después del cierre del miércoles 4-nov.
**Efecto:** mig 211 corrida el 2-nov a las 2:20 p. m. y verificada: 400 motos = 400 renglones abiertos, 0 que no
coinciden con `motos`, disparador prendido y ninguna moto pasada entre la foto de la 1:33 p. m. y la corrida. Leído
también desde la app con la sesión del dueño (400). Hasta que suba el cambio de la nómina, la nómina sigue igual.
**Dónde vive:** mig 211 (`motos_asignaciones`, `anotar_asignacion_moto()`). La foto de la 1:33 p. m., con fechas:
`docs/informes-nomina/asignaciones-antes-2nov-2026.txt` (carpeta privada, ignorada por git).
**Ojo:** NHT27I y NHT95I pasaron a Wilinton a las 12:05, antes de la foto: el libro las tiene de él desde ahí
(contratos nuevos del 29 y el 31-oct; no le dejaron nómina a nadie). Mientras no suba el cambio de la nómina, no cerrar
la semana del 26-oct a ningún supervisor que haya entregado o recibido motos.

### D-062 · 2-nov-2026 · La tarjeta «Referido por» se llena sola cuando lo trajo alguien del equipo
**Decidió:** el dueño, el 2-nov: *«al seleccionarlo en la tarjeta de referido opcional salga ya el nombre y cedula de
la persona que se selecciono»*; el plan, con *«Sí, apruebo»*.
**Por qué:** la oficina escribía a mano el nombre y la cédula de la persona del equipo. De los 73 clientes que trajo el
equipo, 8 llevan una cédula distinta de la que más se repite para esa persona, y una misma cédula aparece como la de
tres supervisores. La app no guardaba la cédula de la gente del equipo.
**Qué se decidió:**
1. La cédula de cada persona del equipo se guarda una vez, en Usuarios (campo «Cédula», solo para SUBADMIN y
   VISITADOR: los que salen en «¿Alguien del equipo lo trajo?»). Vive en una tabla aparte, `equipo_cedulas` (mig 212),
   y no en `profiles`, porque la secretaria —que es la que registra clientes— no puede leer los perfiles de los demás,
   y así la cédula tiene sus propias reglas: la escribe solo el ADMIN_PRINCIPAL; la leen el ADMIN_PRINCIPAL, el ADMIN y
   la SECRETARIA. Un supervisor no ve ninguna, ni la suya.
2. En el formulario del cliente (el mismo para registrar y para editar): al escoger a la persona, la tarjeta sale con
   su nombre en mayúscula y su cédula, y no se puede cambiar a mano; para cambiarla se escoge otra persona. «Nadie»
   deja la tarjeta vacía. Si la persona todavía no tiene cédula guardada, sale el nombre y la cédula se escribe a mano,
   como antes, con un aviso que lo dice. A quien no puede leer las cédulas le pasa lo mismo, pero sin el aviso.
3. Las tarjetas de los clientes ya registrados no se tocan: la app no cambia sola ninguna. Una tarjeta vieja que
   coincide con lo guardado sale bloqueada; una que no coincide queda como estaba y se puede corregir a mano. Corregir
   las 8 que tienen otra cédula es una decisión aparte.
4. No toca plata, nómina ni premios (lo del equipo ya no cuenta para premios, D-047).
**Efecto:** mientras la mig 212 no esté corrida y las cédulas no estén guardadas, el formulario funciona como antes. Probado
en la app a 375 px, de noche y de día, con una cédula de prueba puesta solo en la pantalla (no se guardó nada): la
tarjeta sale llena y bloqueada, con el aviso; «Nadie» la deja vacía; sin cédula guardada sale el nombre y la cédula
queda para escribirla. Contraste medido de la tarjeta bloqueada: 11,78 de noche y 16,3 de día; el aviso, 6,97 y 6,49.
10 pruebas nuevas (`referidoEquipo.test.ts`).
**Dónde vive:** mig 212 (`equipo_cedulas`, sus 4 reglas y una prueba adentro: si un supervisor alcanza a leer o a
escribir una cédula, la migración se deshace sola) · `src/utils/referidoEquipo.ts` · `src/hooks/useCedulasEquipo.ts` ·
Usuarios (`ModalEditar`) · Clientes (`renderClienteForm`).
**Ojo:** primero se corre la mig 212 y después se escriben las cédulas; al revés, Usuarios dice «Usuario guardado, pero
falló guardar la cédula». Las cédulas del equipo son datos personales: no van en el repo ni en el chat.

**Mig 212 corrida (2-nov, 4:11 p. m.):** dio tabla 1 · rls true · reglas 4 · cedulas 0, así que la prueba de adentro pasó:
el supervisor de la prueba no vio ni escribió ninguna cédula, y la secretaria (hay 1) y el dueño sí la vieron. Leída
también desde la app con la sesión del dueño: 0 cédulas, sin error. Anotada en `migraciones_aplicadas`.

**Subido el 2-nov a las 4:23 p. m. (2e3d428), un día antes de lo planeado (D-061 y D-062):** el dueño pidió *«sube todo
hoy mismo si no daña nada»*. Era lunes de cobro y antes de las 6, pero nada de lo subido toca el motor, la cartera, los
pagos ni el reparto: la nómina con el libro (D-061), la tarjeta del referido y su frase (D-062) y documentos. Y publicar
no le recarga la app a nadie: sale el aviso «Hay una versión nueva de la app» con su botón. Antes de subir: tipos sin
errores, armado bien y 1.058 pruebas en verde. Después: comprobado en la versión publicada que la pantalla de clientes
trae la tarjeta nueva y que Reportes lee el libro.

### D-063 · 3-nov-2026 · Reportes: las motos guardadas por supervisor
**Decidió:** el dueño, el 3-nov: *«hagamos porfa en reportes de las motos que están guardadas o retenidas por categoría
de supervisor»* · *«lo del valor o plata que se pierde no es necesario»* · *«Sí, constrúyelo»*.
**Por qué:** Guardadas decía cuántas motos están quietas y cuántos días llevan, pero no de qué supervisor son. Para
pedirle cuentas a cada uno había que revisar la lista moto por moto.
**Qué se decidió:**
1. En Reportes → Flota → Guardadas, un cuadro «Por supervisor · hoy»: una fila por supervisor que tenga motos guardadas
   (por nombre), «Sin supervisor» al final y el Total. Cada fila dice cuántas motos y cuántos días suman, y debajo las
   tres clases de la lista: por no pagar, taller con cliente y taller sin cliente.
2. Si aplica, dos líneas más por fila: cuántas llevan más de 30 días (y cuántos días lleva la más vieja) y cuántas
   tienen la liquidación abierta.
3. Tocar un número deja en la lista de abajo solo esas motos, con el aviso «Mostrando…» y el botón «Ver todas».
4. El supervisor es el que tiene la moto HOY (`motos.subadmin_id`), no el libro de asignaciones: el libro es para la
   nómina (D-061) y aquí la pregunta es de quién son hoy.
5. «Con liquidación abierta» se cuenta con la regla de Inmovilizaciones (ni cerrada ni anulada): son 21, no las 6 que
   dije al principio con otra cuenta (DERRAPES, 3-nov). No se llama «En liquidación» porque en el Resumen de Reportes
   ese nombre ya cuenta otra cosa (diccionario C19).
6. Sin atajo a Motos: allá «Sin supervisor» son 79 motos (todas, no solo las guardadas) y la ficha de la moto no deja
   asignar supervisor, así que el atajo llevaría a otra cuenta.
7. Sin la plata que se deja de ganar (el dueño no la quiso). En la lista y en el Excel de Guardadas, «Sin cobrador»
   pasa a decir «Sin supervisor».
**Efecto:** medido en la app con la sesión del dueño, el 3-nov: 55 motos y 846 días, igual que el recuadro de arriba
(44 por no pagar, 5 en taller con cliente, 6 en taller sin cliente); 9 con más de 30 días (la más vieja, 87); 21 con
liquidación abierta, 20 de ellas sin supervisor. Las 26 cifras que se pueden tocar dan exactamente las motos de la
lista. 19 motos no tienen fecha de entrada y no suman días. 6 pruebas nuevas; 1.064 en verde.
**Dónde vive:** `guardadasPorSupervisor()` en `src/utils/reportesFlota.ts` (con sus pruebas) · `CuadroPorSupervisor`
en `src/components/reportes/FlotaReportes.tsx` · `ReportesView` (la lista de Guardadas ahora lee las liquidaciones) ·
diccionario C26.
**No toca:** plata, nómina, Motos, la ficha de la moto, Inmovilizaciones ni el Resumen. ZALA no lo usa.

### D-064 · 5-nov-2026 · Rodar por deuda: el mínimo baja a $500.000 hasta el 30 de noviembre
**Decidió:** el dueño, el 5-nov: *«baja el límite de 700 a 500 por este mes»*; y a la propuesta (las dos formas de
rodar, hasta el 30-nov, y el 1-dic vuelve sola a $700.000): *«Sí, así»*.
**Por qué:** necesitan rodar a varios clientes ya, y el mínimo de $700.000 (D-044, D-052) dejaba por fuera a los que
deben entre $500.000 y $700.000.
**Qué se decidió:**
1. Hasta el 30-nov-2026 se puede rodar a quien deba más de $500.000, en «Solo lo atrasado» y en «Rodar todo». El resto
   de la regla no cambia: una sola vez por contrato, solo semanales, el recargo y el pedazo de $100.000.
2. El 1-dic-2026 vuelve sola a $700.000: la fecha está escrita en la base y en la app. Ese día no hay que correr nada.
3. El botón de Contratos y el permiso en Usuarios dicen el mínimo del día. El manual de rodar sigue diciendo $700.000:
   es la regla de siempre, la que vuelve en diciembre.
**Dónde vive:** `public.rodado_minimo()` (mig 214), que leen `_calcular_rodado_por_deuda` y `_calcular_rodado_todo` ·
su espejo `minimoRodado()` en `src/utils/rodadoPorDeuda.ts` (con su prueba) · `ContratosView` · `acciones.ts`.
**No toca:** las cifras, las semanas, el recargo, las demás razones para no rodar, pagos, Cartera ni ZALA.

### D-066 · 7-nov-2026 · Acta de entrega y recibo cada vez que la moto cambia de manos
*(D-065 queda para el bloqueo del efectivo sin firma o huella, aprobado el 6-nov y todavía sin anotar.)*
**Decidió:** el dueño, el 7-nov. Lo pidió así: *«un documento legal de entrega y recepción del vehículo [...] donde
diga la modalidad de alquiler con opción de compra, para quitar cualquier responsabilidad como empresa de lo que el
conductor hizo o no con el vehículo»*, y después: *«que quede el tiempo, las condiciones y todo claro para que si hay
algún inconveniente legal se pueda demostrar quién fue responsable del vehículo y en qué tiempo; en el sistema los
clientes solo firmarán y ya el resto lo hace o lo genera el sistema»*. Eligió, una por una: un solo papel por cada
cambio de manos; firmarlo cada vez que la moto vuelve y también cada vez que sale (*«que se le dé especie de un recibo
o algo así a los clientes»*); el resumen final (*«parece que sí»*); y agregarle la línea de la modalidad al acta de
entrega del contrato (*«Sí, agregarla»*).
**Por qué:** la moto cambia de manos en siete momentos y solo la entrega del contrato deja un papel firmado. En el
retiro voluntario y en la mora la moto llega por lo menos 7 días antes de la liquidación: un papel firmado solo en la
liquidación dejaba esos días sin prueba, y muchas veces el cliente ya no está para firmar. Un papel no le quita a la
empresa toda la responsabilidad (eso lo decide la ley), pero prueba quién tenía la moto y desde cuándo.
**Qué se decidió:**
1. Un solo papel, «Acta de entrega y recibo de motocicleta», numerado, que arma el sistema; el cliente solo firma. Se
   firma cada vez que la moto vuelve a la empresa (recolección por mora, entrega voluntaria, liquidación con el
   contrato activo, devolución de una prestada) y cada vez que sale hacia el cliente (devolverle su moto después de una
   recolección, prestarle una de reemplazo). La entrega del contrato conserva su propia acta.
2. Dice: quién entrega y quién recibe, la moto, el contrato y la modalidad (arrendamiento con opción de adquisición);
   el estado (km, daños, llave, las 6 fotos y la lista de chequeo de la entrega, más placa, licencia de tránsito, SOAT,
   casco y lo que el cliente deje en la moto), comparado con la vez anterior; el tiempo que la tuvo el cliente; que en
   ese tiempo él responde por la moto (cláusulas tercera, décima y décima primera del contrato) y que las multas con
   fecha de ese tiempo son suyas aunque lleguen después; desde cuándo la cuida la empresa, o él si es una entrega; que
   no es un paz y salvo; dónde se hizo (la ubicación del aparato), la hora del sistema y un código de verificación.
3. Firma: el cliente, con el dedo en la pantalla y la huella de su registro; por la empresa, el nombre de quien
   registra y la hora. Si el cliente no firma, el papel dice por qué (se negó, la entregó otra persona, no había nadie)
   y queda firmado por la empresa, con las fotos.
4. El cliente recibe su copia por WhatsApp o en el tiquete impreso. El acta no se edita: si tiene un error se anula con
   motivo y se hace otra, y la anulada sigue a la vista.
5. Al acta de entrega del contrato se le agrega: «Se entrega en arrendamiento con opción de adquisición. Desde este
   momento y hasta que la devuelva, la moto queda bajo su tenencia y su responsabilidad». Solo para los contratos que
   se firmen de ahí en adelante: las actas ya firmadas no se tocan.
6. Quedó por fuera, como opcional: tomar la huella en vivo con el lector cuando el cambio se hace en la oficina.
**Dónde va a vivir (por construir):** una tabla nueva de actas (mig 216) · las seis ventanas donde la moto cambia de
manos · el armador del acta junto a los demás documentos en `src/hooks/useDocumentos.ts` · el tiquete en
`src/components/TicketTermico.tsx` · «Documentos del contrato».
**No toca:** las cifras, la cartera, el reparto, el cálculo de la liquidación ni ZALA.
**Falta:** que un abogado revise el texto antes de usarlo. El contrato firmado se llama «de arrendamiento» y no menciona
la opción de adquisición, y hay que confirmar si basta con la huella del registro.

### D-067 · 7-nov-2026 · Los grupos o portafolios se crean y se administran desde la app
**Decidió:** el dueño, el 7-nov, una pregunta a la vez. Lo pidió pensando en lo que viene: *«al de usadas le vamos a
cambiar el nombre y vamos a crear uno totalmente nuevo»*. Eligió que a un grupo se le pueda crear, cambiar el color y
apagar, y que nunca se borre; que lo haga solo el Administrador principal; que cada grupo lleve solo nombre corto y
color; que un grupo con motos no se pueda apagar; y que el nombre se corrija desde la pantalla solo mientras el grupo
esté vacío (*«Sí, así»*). USADAS se va a llamar CAPITAL MOTOS: cuando se le preguntó si el que cambiaba era RASTREADOR,
contestó *«solo el de usadas»*. Aprobó el plan completo el mismo día (*«Sí, apruebo»*).
**Por qué:** los grupos están escritos a mano en unos 20 archivos y en las reglas de la base. Para un socio nuevo había
que tocar código y escribir una migración, y una lista fija olvidada dejaba una pantalla sin el grupo nuevo, con sumas
que no dan el total. Cambiarle el nombre a USADAS a mano era cambiar el mismo texto en sus motos, su cuenta, las fotos
diarias de Cartera y el premio de referidos, con el riesgo de dejar uno a medias.
**Qué se decidió:**
1. La tabla de grupos es la única lista. El nombre corto es también lo que se guarda en cada moto, cuenta y perfil: no
   hay un código interno aparte. Las reglas de la base apuntan a esa tabla, así que no se puede guardar un grupo que no
   exista.
2. A un grupo se le puede crear, cambiar el color, apagar y encender. Nunca se borra. Lo hace solo el Administrador
   principal, y el candado está en la base, no solo en la pantalla.
3. Desde la pantalla, el nombre se corrige solo mientras el grupo esté vacío: sin motos, socio, cuentas, plata, fotos de
   Cartera ni premios. Un grupo con motos se renombra con una migración, como se hizo con CLUB a RASTREADOR en la 009.
   Lo que ya se imprimió queda con el nombre viejo.
4. Un grupo se apaga solo cuando no le quedan motos en la empresa (las vendidas no cuentan). Apagado no sale para
   escoger en una moto nueva, un cambio de grupo, un socio nuevo ni una cuenta nueva. Lo que ya tiene se sigue viendo.
5. El nombre lleva hasta 14 caracteres, en mayúsculas: letras, números y un espacio entre palabras. Se había dicho 12 y
   se subió para que quepa CAPITAL MOTOS, que tiene 13. Debajo de la placa cabe: las placas ya miden entre 66 y 87 px
   según sus letras y el nombre mide 80. La placa no se toca.
6. El color sale de una paleta de 8 (azul, verde, ámbar, naranja, violeta, aguamarina, magenta y gris; ni rojo ni el
   amarillo de la placa) y no se repite entre grupos prendidos. Para arrancar: RASTREADOR azul, COSTA verde, PRADERA
   ámbar y CAPITAL MOTOS naranja. Cada grupo tiene un solo color en todas las pantallas.
7. USADAS pasa a llamarse CAPITAL MOTOS con la migración 218: sus 14 motos, su cuenta, las fotos diarias de Cartera y el
   nombre en el premio de referidos ya entregado. La plata del premio no se toca. RASTREADOR no cambia.
8. La app deja de escoger un grupo sola (hoy pone RASTREADOR): en una moto nueva y en un socio nuevo hay que escogerlo,
   y en el Excel un grupo que no existe rechaza esa fila con el motivo.
9. Cada cambio queda en un historial: quién, cuándo, qué, antes y después.
**Dónde va a vivir (por construir):** las migraciones 217 (el módulo) y 218 (USADAS) · la función `manage-users` · una
sección Grupos en Configuración · los unos 20 archivos que hoy tienen la lista escrita a mano. La lista completa, el
orden y las 8 pruebas de terminado están en `docs/PENDIENTES.md`, bloque P3.
**No toca:** ninguna cifra de plata, lo que ve cada socio, las fechas de corte de la migración ni lo que ya se imprimió.
**Falta:** construirlo después del bloqueo del efectivo (D-065) y del acta (D-066), ya en el otro PC. Cambiar una moto de
grupo sigue sin dejar rastro y es un pendiente aparte.

### D-068 · 7-nov-2026 · El acta de entrega y recibo no lleva el nombre ni la cédula del arrendador
**Decidió:** el dueño, el 7-nov, al revisar la copia de revisión del acta: *«por lo que el que se les va a imprimir creo
que ellos no deberían tener esa información»*. Eligió «Amarrada al contrato».
**Por qué:** el cliente lee el acta en la pantalla antes de firmar. El acta no pierde fuerza: dice el número del
contrato, y el contrato dice quién es el arrendador, con su cédula. Y si algún contrato llega a tener otro arrendador
(por ejemplo con los grupos, D-067), la frase sigue siendo cierta sin tocarla.
**Qué se decidió:** el acta dice «CLUB MOTEROS CARTAGENA, en nombre del arrendador del contrato N.º …, recibe la
motocicleta…» (o «le entrega»). Con la moto prestada, que va aparte del contrato, dice solo «CLUB MOTEROS CARTAGENA».
Una prueba avisa si el nombre o la cédula vuelven a aparecer en el acta.
**No toca:** el contrato, el pagaré, el paz y salvo ni la autorización de datos, que lo siguen nombrando como hasta hoy.
**Falta:** que el abogado lo confirme cuando revise el texto del acta (D-066).

### D-069 · 7-nov-2026 · Acta de entrega y recibo: la ubicación no es obligatoria y la lista se contesta completa
**Decidió:** el dueño, el 7-nov, antes de dibujar la parte de la firma. Eligió «Se intenta y, si no sale, se guarda
igual» y «Tiene que contestar todos».
**Qué se decidió:**
1. Al guardar el acta se pide la ubicación del teléfono. Si no sale (el computador de la oficina muchas veces no
   puede), el acta se guarda igual y el papel dice «El teléfono no dio la ubicación». En la visita y en el guardado de
   la moto sigue siendo obligatoria, como hasta hoy.
2. Los 13 puntos de la lista de chequeo se contestan todos, con Sí o No: mientras falte alguno, el botón de guardar
   queda apagado y la ventana dice cuántos faltan.
**Por qué:** la moto no puede esperar a que salga la señal, y las fotos, la hora y la firma siguen probando el cambio
de manos. La lista completa no deja huecos en el papel.

### D-070 · 7-nov-2026 · Acta de entrega y recibo: cuando la moto sale, el papel no habla de lo que el cliente dejó
**Decidió:** el dueño, el 7-nov, al meter el acta en las ventanas donde la moto sale hacia el cliente. Eligió «Que no
salga».
**Qué se decidió:**
1. Cuando la moto SALE (se le devuelve su moto o se le presta otra), el papel no trae el renglón «Lo del cliente que
   quedó en la moto». Ese renglón sigue saliendo cuando la moto vuelve a la empresa.
2. La llave, cuando la moto sale, se dice así: «Se entrega con la llave»; y si el cliente se había ido con una copia la
   vez anterior, «Devolvió la llave que se había quedado» o «No devolvió la llave que se había quedado».
**Por qué:** cuando la moto sale no hay nada del cliente guardado en ella, y un renglón vacío confunde al que firma.
**No toca:** el acta cuando la moto vuelve (recolección, entrega voluntaria, liquidación, devolución de la prestada),
que sigue diciendo lo que el cliente dejó en la moto y si entregó su llave.

### D-071 · 7-nov-2026 · Acta en Motos → «Registrar recepción»: solo cuando la moto viene de un cliente
**Decidió:** el dueño, el 7-nov. Eligió «Acta si viene de un cliente».
**Qué se decidió:** en Motos → «Registrar recepción» el acta se hace cuando el motivo es «Entrega voluntaria»,
«Liquidación de contrato» u «Otro motivo» y la moto tiene un contrato Activo. Con «Nuevo registro» (la moto que entra
por primera vez a la empresa) nunca se hace.
**Por qué:** el acta prueba que la moto pasó de las manos del cliente a la empresa. Sin un contrato activo no hay
cliente que la entregue ni que firme.
**No toca:** la recepción, que se guarda igual que antes con cualquier motivo.
**Falta:** con «Otro motivo» la ventana no pregunta por la llave, así que el papel dice «No se preguntó». Lo mismo
pasa al devolver la moto prestada. Queda por preguntarle al dueño si se agrega esa pregunta.

### D-072 · 7-nov-2026 · Los botones de mensaje esperan con la pantalla tapada y no mandan dos veces
**Decidió:** el dueño, el 7-nov: *«que no permita que presionen el botón varias veces y que obligue sí o sí a
esperar»*. Aprobó el dibujo («Sí, hazlo»).
**Por qué:** con el canal oficial el mensaje sale por debajo y la pantalla no reacciona mientras tanto. El funcionario
vuelve a tocar el botón, y cada toque podía ser otro mensaje al cliente y otra gestión anotada.
**Qué se decidió:**
1. Mientras sale un mensaje, una ventana tapa toda la pantalla y dice «Enviando mensaje… a {el cliente}». No se puede
   tocar nada hasta que termine; después sale la tarjeta de siempre (verde, amarilla o roja).
2. El mismo mensaje pedido otra vez mientras va saliendo (el doble toque) sale una sola vez. Uno distinto sí sale: el
   recibo «a los dos números» sigue mandando a los dos.
3. Si el canal no contesta en 30 segundos, la ventana avisa y deja cerrarse a mano, para que la pantalla nunca quede
   trabada. El mensaje sigue su camino y el candado de ese mensaje no se suelta hasta que conteste.
4. El candado va dentro de la tubería única (`useEnvioMensaje`), no en cada botón: cubre los 8 botones sueltos sin
   tocar las pantallas. La tanda masiva queda como estaba, con su candado y su barra de avance.
**No toca:** por dónde sale el mensaje, qué plantilla usa, qué se anota en la gestión ni la tarjeta del resultado.

### D-065 · 6-nov-2026 (la foto, 10-nov) · El efectivo de la oficina exige la firma, la huella y la foto del cliente
*(Va después de la D-072 porque se anotó el 10-nov; el número se había guardado el 7-nov, ver la nota de la D-066.)*
**Decidió:** el dueño. El 5-nov pidió que no se pudiera registrar efectivo en la oficina a un cliente sin la firma y la
huella de la autorización de datos; el 6-nov aprobó el plan («Sí, que lo construya»); el 10-nov sumó la foto de perfil:
*«lo de la foto también, no importa que haya que estar autorizando»*.
**Qué se decidió:**
1. En las cuatro ventanas que reciben efectivo en la oficina (Cartera → Registrar pago, Cobro Diario → Cobrar,
   Inmovilizaciones → Cobrar para recuperar y → Cobrar alquiler), si al cliente le falta la firma, la huella o la foto,
   el botón de registrar se apaga y sale un recuadro para tomárselas ahí mismo. Se guardan igual que en Clientes →
   Editar (la misma carpeta y los mismos campos).
2. Si no se puede (el lector no lee, el computador no tiene cámara), solo el dueño autoriza a ese cliente ese día, con
   el motivo escrito. Queda guardado quién, cuándo y por qué, y nadie lo puede editar ni borrar. Los demás ven «llame
   al dueño» y un botón para revisar de nuevo. Al otro día se le vuelve a pedir.
3. No frena el cobro en campo (el cliente no está), las transferencias, el saldo a favor ni la semana adelantada.
4. El candado de verdad está en la base (mig 215, `trg_enforce_registro_firma_huella`); la pantalla solo evita llegar
   hasta él. Su espejo es `src/utils/firmaHuellaEfectivo.ts`: si se cambia uno, se cambia el otro.
5. «Cobrar alquiler» dejó de ser un `confirm()` y pasó a ser una ventana, porque el pago puede frenarse y antes el
   error de la base no se mostraba (se perdía sin aviso).
**Por qué:** la firma es la autorización expresa para guardar los datos (Ley 1581) y la huella es el dato biométrico que
esa firma autoriza. La foto la sumó el dueño sabiendo que el computador de la oficina no la toma con cámara (sí desde
un archivo) y que habrá que autorizar más seguido.
**Medido el 10-nov:** de 361 clientes con contrato vigente, a 118 les falta algo (a 59 solo la foto y a 52 las tres).
De los 127 que pagaron efectivo en la oficina en los últimos 30 días, a 29 les faltaba algo (a 6, la firma o la huella).
**No toca:** Clientes → Editar ni el registro de clientes, donde la foto sigue siendo opcional.
**Ojo:** Importación Excel → «Pagos históricos» (solo el dueño) mete efectivo de la oficina: con la 215 corrida, los
pagos de clientes a los que les falta algo se frenan. No se tocó.

### D-073 · 10-nov-2026 · ZALA deja de bajar las tablas cada minuto: su cuenta de cobros sale de la vitrina
**Decidió:** el dueño, el 10-nov, al ver que la organización de Supabase iba en 308 GB de salida de 250 (plazo 10-dic):
eligió «los 2 pasos, en ZALA».
**Qué se encontró (medido el 10-nov, leyendo el código de ZALA sin tocarlo):** un hilo de `servidor-zala.py` (`rueda()`)
rehacía cada 60 segundos, las 24 horas, la cuenta de cobros (`cobros.pendientes()`), que baja contratos, clientes, hasta
5.000 pagos, deudas y convenios por la API con la cuenta de análisis, sin comprimir: entre 9 y 10 GB al día, casi todo
el gasto de la base. Esa cuenta, además, no es la de la pantalla: hay 5.814 pagos confirmados y baja 5.000 (por `id`,
o sea, al azar); cuenta la mora desde el último abono; y el monto es `valor_semanal` entero, sin restar lo pagado.
**Qué se decidió:**
1. Ya (en ZALA): la cuenta se rehace cada 30 minutos y solo de 6 a. m. a 9 p. m., y la caché dura lo mismo, para que
   un mensaje no la vuelva a disparar.
2. Esta semana (en ZALA): la cuenta de cobros lee `zala.cliente` (`debe_hoy`, `dias_mora`, `estado_cartera`,
   `plantilla_hoy`…), que es el espejo de `loQueDebe()` con 0 diferencias, en vez de bajar las tablas y calcular por
   su lado. Es la REGLA DE LA VITRINA de CLAUDE.md, que ZALA no cumplía en esta parte.
**No toca:** MotoGestión ni la vitrina. Lo de la app (no volver a bajar todo al volver a la pantalla, caché de
comprobantes) va aparte, en P4.

### D-074 · 11-nov-2026 · CAPITAL MOTOS va en violeta, no en naranja
**Decidió:** el dueño, el 11-nov, al ver el dibujo de la sección Grupos de día y de noche: eligió «Violeta».
**Por qué:** en el dibujo, el ámbar de PRADERA y el naranja que la D-067 (punto 6) le había dado a CAPITAL MOTOS se
parecían mucho, sobre todo en las letras de las etiquetas, y los dos grupos salen uno al lado del otro en Caja y en
Reportes. Además, Caja Diaria y Cobro Diario ya pintaban a USADAS de violeta: es el color con el que la secretaria lo
reconoce.
**Qué cambia:** solo el punto 6 de la D-067 para ese grupo. RASTREADOR azul, COSTA verde y PRADERA ámbar no cambian. La
migración 218 le cambia el color junto con el nombre (USADAS naranja → CAPITAL MOTOS violeta), y el naranja queda libre
para un grupo nuevo.
**No toca:** el resto de la D-067 ni lo ya corrido en la 217.

### D-075 · 11-nov-2026 · Para cerrar el día, el supervisor reporta lo que no alcanzó y su jefe decide qué pasa con eso
**Decidió:** el dueño, el 11-nov, mientras se armaba la pizarra de los supervisores «tipo Trello»
(`docs/PIZARRA-SUPERVISORES.md`). Textual: «las actividades que no le alcancen a hacer en ese día deben ser reportadas
para poder cerrar el día y su jefe es quien les permite rodar o quitar las actividades que tienen pendiente para ese
día y aunque deberían cerrar a las 5 ellos se podrían extender un poco más».
**Qué queda decidido:**
1. Sin reportar lo pendiente, con su motivo, no se cierra el día.
2. Lo pendiente no lo decide el supervisor: su jefe le permite, papelito por papelito, pasarlo para mañana o quitarlo.
3. El cierre es a las 5 p. m., y el supervisor se puede extender un poco más.
**Cómo se escribe:** en pantalla, «rodar» se llamará «pasar para mañana», porque en la app «rodar» ya es correr cajas de
un contrato al final (mig 078, D-044).
**Falta decidir** (sección 11 del documento): quién es «el jefe» (el dueño, ADMIN o los dos); hasta qué hora se puede
extender y si necesita permiso; y qué hacen «quitar» y «pasar para mañana» en los papelitos que saca la app sola
(cobro, recolección, moto guardada), donde la deuda no desaparece aunque se quite de la pizarra.
**No toca:** nada construido. La pizarra es una propuesta y se aprueba por partes.

### D-076 · 11-nov-2026 · Cuándo se llama al cliente: el día de pago basta el mensaje; en gabela, llamada en la tarde; en mora, siempre
**Decidió:** el dueño, el 11-nov, en la pizarra de los supervisores (`docs/PIZARRA-SUPERVISORES.md`, decisión 1), después
de que se le explicó la Ley 2300 (al cliente con el que ya hubo contacto no se le vuelve a contactar ese día). Textual:
«que lo llame igual si el cliente quedó en algo en concreto a esa hora y que si ya no está en su día de pago ni en gabela
con mayor razón deben llamarlo nuevamente, así se puede pasar con un solo mensaje son los días en los que le toca pagar
que ya el mensaje es como tipo recordatorio pero los otros días son de cobro» y «el día de gabela un mensaje en la
mañana y una llamada en la tarde si aún no se registra pago (…) aún tienen ese día de gracia para colocarse al día; ya
después que salga en mora ya hay que hacerle gestión hasta que pague o se retenga».
**Qué queda:**
1. Día de pago: el mensaje es un recordatorio y basta. Se llama solo si el cliente quedó en algo concreto a una hora y
   a esa hora no pagó.
2. Gabela: mensaje en la mañana y llamada en la tarde si todavía no hay pago registrado.
3. Mora: gestión hasta que pague o se retenga la moto, con llamada aunque haya contestado el mensaje.
**Queda pendiente:** que un abogado diga si la Ley 2300 cubre el arriendo de motos (la revisión del 3-nov sigue a
medias); la hora de la tarde para la llamada de gabela; y que la «Promesa de pago» guarde la hora (hoy solo el día,
`fecha_compromiso`).
**No toca:** nada construido. Coincide con el protocolo de mora de `CLAUDE.md` (día de pago y gabela, mensaje; mora,
gestión exhaustiva) y le agrega la llamada de la tarde en gabela.

### D-077 · 11-nov-2026 · La moto pasa a Recolección con 2 días en mora (antes, más de 3), y desde el primer día lleva la marca «ya se puede recoger»
**Decidió:** el dueño, el 11-nov, en la pizarra de los supervisores (`docs/PIZARRA-SUPERVISORES.md`, decisión 2).
Textual: «desde el miércoles se pueden recoger y se puede colocar algún distintivo de alguna manera pero que salga
efectivamente para recoger el jueves». Con el ejemplo de un cliente que paga el lunes: martes gabela, miércoles 1 día
en mora (marca «ya se puede recoger»), **jueves 2 días en mora: entra a Recolección**. Y «Para todo»: cambian juntas la
pizarra, Cartera → Hoy y ZALA.
**Qué reemplaza:** el umbral de la decisión del 9-sep-2026 (mig 136): «más de 3 días con la cuota vencida». El resto
de esa regla sigue igual: cuentan los días en mora (`diasEnMora`, no los días desde el último pago), sin mínimo de plata
(2-oct), sin plazo extra vigente, y la moto guardada sin prestada no va (29-sep, D-030).
**Por qué se le explicó antes de decidir:** la lista de Recolección no da el permiso de recoger (desde el primer día de
mora ya se puede, según el protocolo); dice cuáles van primero. Al bajar el umbral la lista crece; cuánto, está sin
medir.
**Dónde vive hoy el «más de 3» (buscado el 11-nov; se cambia todo junto o nada):** `vaARecoleccion` en
`src/utils/cicloPago.ts:856`; `ReportesView.tsx:1397` (lo repite a mano, sin `vaARecoleccion`); `reportesCifras.ts:63`;
el texto de ayuda de `PortafoliosReportes.tsx:131`; el comentario de `CobrosView.tsx:1169`; los pendientes del servidor
(última versión en la 148; copiar de la base viva, no del archivo); `zala.cliente` y sus filas de `zala.diccionario`
(mig 182: `estado_cartera`, `_reglas/7_recoleccion`) y `plantilla_hoy` (mig 136); las pruebas de `cicloPago`; la prueba
espejo de ZALA; `CLAUDE.md` (panel Hoy) y `docs/DICCIONARIO-ESTADOS.md`.
**No toca todavía:** nada. Antes de construir: medir cuántas motos entrarían con 2 días contra las de hoy y mostrárselo
al dueño. Es lógica de cartera: no se publica lunes ni miércoles antes de las 6 p. m.

### D-078 · 11-nov-2026 · La pizarra no saca cobro el domingo; los festivos se trabajan como un día normal
**Decidió:** el dueño, el 11-nov, en la pizarra de los supervisores (`docs/PIZARRA-SUPERVISORES.md`, decisión 3): eligió
«Sin cobro solo el domingo» entre tres opciones (sin cobro domingo y festivo · solo el domingo · se trabaja igual).
**Qué queda:** el domingo la pizarra no saca papelitos de cobro ni pinta nada de naranja (su plan: el domingo no se
trabaja). El festivo es un día normal de pizarra.
**Lo que se le dijo antes de decidir:** según la revisión del 3-nov (a medias), la Ley 2300 no permite contactos de
cobro en domingo ni en festivo; muchos festivos caen en lunes, el día en que paga la mayoría (271 de 310), y en el mes
medido hubo 254 contactos en festivo (12-oct y 2-nov) y 7 en domingo. Lo de los festivos queda para el abogado, con
lo demás de la Ley 2300 (D-076).
**No toca:** el motor ni la cuenta de los días en mora: el domingo los días siguen contando como hoy.

### D-079 · 11-nov-2026 · En la pizarra no existe «cubrir a un compañero»: si alguien falta, se le reasignan las motos como hoy
**Decidió:** el dueño, el 11-nov, en la pizarra de los supervisores (`docs/PIZARRA-SUPERVISORES.md`, decisión 4): eligió
«Sin cubrir a nadie» entre tres opciones (contárselo al dueño de la moto · al que hizo el trabajo · no existe cubrir).
**Qué queda:** se descarta la mejora 6 de la sección 8 (pasarle la pizarra a otro por un día sin cambiar las motos). Si
un supervisor falta, se le reasignan las motos desde Motos, como hoy, y la nómina sigue su regla de siempre
(`motos_asignaciones`).
**No toca:** la nómina (la revisa otra sesión, abierta el 11-nov).

### D-080 · 11-nov-2026 · Lo pendiente del cierre del día lo decide ADMIN o el Administrador principal
**Decidió:** el dueño, el 11-nov, en la pizarra de los supervisores (`docs/PIZARRA-SUPERVISORES.md`, decisión 5): «ADMIN y
usted». Completa la D-075.
**Qué queda:** lo que el supervisor no alcanzó lo reciben ADMIN (el encargado de toda la operación) y el Administrador
principal, y cualquiera de los dos decide «Pasar para mañana» o «Quitar». Si el dueño no está, el cierre no se traba.
La regla va en la base (RLS y la función que decide), no solo en la pantalla: un SUBADMIN no puede decidir lo suyo.
**No toca:** nada construido.

### D-081 · 11-nov-2026 · El supervisor puede cerrar su día hasta las 7 p. m., sin pedir permiso
**Decidió:** el dueño, el 11-nov, en la pizarra de los supervisores (`docs/PIZARRA-SUPERVISORES.md`, decisión 6): «Hasta las
7, sin permiso». Completa la D-075 («deberían cerrar a las 5, ellos se podrían extender un poco más»).
**Qué queda:** el cierre es a las 5 p. m.; entre las 5 y las 7 el supervisor cierra sin pedir permiso, y la pizarra lo marca
«cerró tarde» para el marcador. Las 7 p. m. coinciden con el fin del horario de contacto de la Ley 2300 entre semana.
**Falta decidir:** qué pasa si a las 7 no ha cerrado (decisión 10 del documento).
**No toca:** nada construido.

### D-082 · 11-nov-2026 · «Quitar» y «Pasar para mañana» nunca tocan lo que debe el cliente
**Decidió:** el dueño, el 11-nov, en la pizarra de los supervisores (`docs/PIZARRA-SUPERVISORES.md`, decisión 7): «Sí,
así». Completa la D-075.
**Qué queda:**
1. En los papelitos que saca la app (cobro, recolección, moto guardada), la deuda no se toca desde la pizarra: la cuenta
   Cartera (`loQueDebe()`), y mañana el papelito vuelve a salir solo si el cliente sigue debiendo.
2. «Pasar para mañana»: hoy no le cuenta como incumplido al supervisor, y mañana el papelito sale de primero, marcado
   «pasado de ayer».
3. «Quitar»: hoy no le cuenta como incumplido, y mañana sale normal, en su orden.
4. En los encargos (`tareas`): «Pasar para mañana» le cambia la fecha (`fecha_limite`) y «Quitar» lo cancela
   (`estado='cancelada'`).
**No toca:** nada construido. La pizarra nunca escribe en pagos, deudas, convenios ni cajas.

### D-083 · 11-nov-2026 · La pizarra de los supervisores arranca un lunes
**Decidió:** el dueño, el 11-nov («eso lo empezaremos a regir a partir del siguiente lunes»; aclarado: «La pizarra arranca
un lunes»).
**Qué queda:** la pizarra (y sus reglas: cierre del día, D-075 y D-080 a D-082) empieza a regir el primer lunes después de
que esté lista y probada, para que la semana arranque completa con ella. No hay fecha fija: no es necesariamente el lunes
16-nov.
**Ojo al publicar:** el lunes es el día más pesado (271 de 310 pagan ese día) y nada de cartera se publica lunes antes de
las 6 p. m.; lo que toque cartera (como la D-077) se publica a más tardar el sábado anterior.

### D-084 · 11-nov-2026 · Nómina: cada renglón dice por qué, ninguna moto queda por fuera, una visita por entrega y siempre el orden en que pagó el cliente
**Decidió:** el dueño, al revisar la nómina de CARLOS ARIZA (atrasadas que el cliente «pagó a tiempo» y motos que «ni
siquiera aparecen», semanas del 12-oct al 2-nov): «Explicar cada renglón · Una visita por cliente · Orden del día en que
pagó» · «Sí, que salgan» · «eso cuenta como una sola visita siempre lo de repetir visitas» · «ya dejemoslo asi pero
corrijamos que no vuelva a pasar nunca mas» · «Sí, arranca».
**Qué encontró la revisión:**
- Las 62 atrasadas de Ariza estaban bien contadas: 23 eran la cuota del acuerdo que llegó tarde (semana y cuota son un
  solo pago, D-022) y 39 una semana vieja pagada cuando ya corría otra. Lo que faltaba era decir por qué.
- 23 motos (10 de Ariza) no salían en el papel: ni con renglón ni en «No se pagó». Era la moto recién entregada cuya
  visita la hizo otra persona.
- La visita repetida («Repetir») se pagaba otra vez: $280.000 de más del 24-ago al 25-oct (Lumar $240.000: DQL79I,
  NGY20I, NGY97I y NHT77I tres veces; Alvarez $40.000: IGJ88I). Siempre la misma persona, minutos después.
- El orden de pago de la D-059 solo se usaba si hubo saldo a favor. Sin él, la nómina tomaba el día de la última
  transferencia anotada aunque ese día el cliente no hubiera completado la semana (IEW51I: el 29-oct llevaba $50.000 de
  $202.000; la completó el 4-nov).
**Qué se decidió:**
1. Cada semana atrasada dice cuál era y por qué: «Semana del 19 al 25 de oct: la pagó el 1 de nov, cuando ya corría
   otra semana» o «…: la pagó el 20 de oct, pero la cuota del acuerdo llegó el 30 de oct». En pantalla, papel y descarga.
2. «No pagó su semana» dice cuánto abonó: «Abonó $200.000 de $202.000: le faltaron $2.000. Los completó el 2 de nov.»
   El «le faltaron» sale solo si la cuenta hacia atrás cuadra con lo que anotó el motor; si no, «Abonó $X esta semana».
3. Ninguna moto asignada queda por fuera: «Recién entregada el 29 de oct: su primer cobro es el lunes 2 de nov».
4. Una entrega paga UNA visita, en todas las semanas (también antes del 26-oct): la última hecha antes de la entrega.
   Lo ya pagado de más no se descuenta.
5. Desde la semana del 26-oct la nómina cuenta SIEMPRE la plata en el orden de los días en que pagó el cliente (la D-059
   lo hacía solo con saldo a favor). Las semanas de antes del 26-oct no cambian, salvo las visitas.
**Efecto (medido con el código nuevo contra el de hoy, 24-ago al 15-nov):** antes del 26-oct solo salen las 7 visitas
repetidas (−$280.000, ya pagadas por fuera). Desde el 26-oct: Ariza −$7.500 en la semana del 26-oct y +$3.750 en la del
2-nov (IEW51I pasa de «a tiempo» a «atrasada»); 5 renglones cambian de día sin cambiar plata (RML48H, DPU51I, IGJ74I,
RML55H, NGY94I). Nadie más se mueve. Ninguna semana estaba cerrada (`nomina_cierres` vacía).
**Dónde vive:** `nominaCobradores.ts` (`porQueAtrasada`, `abonoSinCompletar`, el reverso, las visitas y
`semanasEnOrdenDePago` con `cualquierDesorden`), `generarDesprendibleNomina.ts` y `ReportesView.tsx`. Sin migración. 29
pruebas nuevas. ZALA no lee la nómina (`docs/DICCIONARIO-ESTADOS.md` → C28).

### D-087 · 13-nov-2026 · Nómina: la plata del cliente cuenta desde el día en que la pagó, el acuerdo rodado entero ya no pide cuota y los textos dicen lo que pasó
**Decidió:** el dueño, al revisar las placas que marcó en la nómina de CARLOS ARIZA (semana del 2-nov), BRANDON ROJAS
(26-oct y 2-nov) y CARLOS ALVAREZ (2-nov): «Por el día que pagó (Recomendado)» · sobre el cliente cuyo día de pago no
es lunes: «el hecho de que paguen atrasado no quiere decir que esos son los dias en los que deban pagar y para eso estan
los supervisores» (no se cambia) · «arregla todo para que ya quede bien» y un PDF por supervisor.
**Qué encontró la revisión:** de 17 placas, 13 estaban bien según la regla. Lo que no:
- **«Rodar todo» (mig 201):** la nómina le seguía pidiendo la cuota a un acuerdo en estado `rodado` (RMM66H, y desde el
  6-nov RML44H y RML49H). El cliente solo paga su semana y la semana salía «falta la cuota del acuerdo».
- **Plata guardada (saldo a favor):** la semana que completa contaba el día en que la oficina la aplicó, no el día en que
  el cliente la pagó (IGC40I: $10.000 del 14-oct aplicados el 9-nov; IGC49I; RMZ69H de Lumar).
- **Pago anotado después de otros más nuevos:** el motor lo mandó a saldo a favor o a deudas y la semana contaba el día
  de los otros (RNN72H: transferencia del 27-oct anotada el 11-nov; XZI01H: la del 31-oct anotada el 6-nov, después de
  un pago del 5-nov, $149.000 a deudas; XZN81H: la del 27-oct anotada el 11-nov). Las tres tienen comprobante y
  referencia del banco única.
- **Textos del reverso:** RML41H decía «No pagó su semana» con la semana pagada por adelantado (el chequeo usaba el día
  de anotación, no el de los renglones); IEW87I no decía que su semana la cubrió un acuerdo; MLQ75H decía «le faltaron
  $2.000» sin la cuota del acuerdo que también le faltaba.
**Qué se decidió:**
1. Desde la semana del 26-oct, cada semana pagada cuenta con el día en que el cliente terminó de pagarla con SU plata.
   Lo que un pago anotado tarde dejó en saldo a favor cuenta desde el día de ese pago. Lo que mandó a deudas (sin
   multa ni lavada) cuenta solo hasta lo que metieron a semanas los pagos más nuevos anotados antes que él, y solo
   mientras alguno de esos pagos siga por delante. La fecha solo se adelanta, y solo si ese día la semana ya se
   cobraba. **El motor no se toca:** lo repartido queda como está.
2. Desde el día del «Rodar todo» (`rodados_por_deuda` con `todo = true` y no anulado) la nómina no pide la cuota de
   ese acuerdo.
3. Motivo nuevo del reverso, `acuerdo_cubrio`: «Su semana la cubrió un acuerdo: es papel, no plata», con el texto según
   cuánto le financió el acuerdo a esa semana (entera, una parte o sin partitura). «Adelantada» y «no le tocaba» usan
   el mismo día que los renglones. «No pagó» agrega «Del acuerdo le tocaban $X y no abonó nada / y abonó $Y: le
   faltaron $Z».
4. **No cambia:** la semana va de lunes a domingo; quien paga después del domingo sale atrasado aunque su día sea
   miércoles o viernes (IGJ76I). Semana y cuota siguen siendo un solo pago (D-022).
**Efecto (medido con el código nuevo contra el de hoy, semanas del 26-oct, 2-nov y 9-nov, y cuadrado con la pantalla
de Nómina):** nadie pierde. Brandon +$33.750 (XZN81H, IGC40I, IGC49I, RMM66H, RML44H, RML49H), Ariza +$7.500
(RNN72H), Alvarez +$3.750 (XZI01H), Lumar +$3.750 (RMZ69H). Por semana: 26-oct +$7.500 a cada uno de los cuatro;
2-nov Brandon +$18.750, Ariza +$3.750, Alvarez −$3.750 y Lumar −$3.750 (su renglón se corre a la semana anterior y
pasa de $3.750 a $7.500); 9-nov (va corriendo) Brandon +$7.500, Ariza −$3.750. DPU56I y RLZ81H cambian de día sin
cambiar plata. Ninguna semana estaba cerrada (`nomina_cierres` vacía).
**Dónde vive:** `nominaCobradores.ts` (`semanasConPlataDelCliente`, `cuotasQuePide` con `rodado_el`,
`faltaDelAcuerdo`, el motivo `acuerdo_cubrio`), `useRodadas.ts` (lee `rodados_por_deuda`) y `ReportesView.tsx`. Sin
migración. 19 pruebas nuevas y 1 cambiada a propósito (IEW66I: ahora dice que la cerró el acuerdo). ZALA no lee la nómina
(`docs/DICCIONARIO-ESTADOS.md` → C28). Explicado a cada supervisor en un PDF que no va al repo (lleva clientes).

### D-088 · 14-nov-2026 · Devolver la moto retenida con los papeles vencidos: solo el administrador principal, como excepción
**Decidió:** el dueño, para entregar la ZHO35G (VICTOR ALFONSO JIMENEZ) con el SOAT vencido el 27-sep y la
tecnomecánica el 16-may: «podríamos habilitar entregarla así como excepción» · «Permiso solo para mí (Recomendado)» ·
vio el dibujo y respondió «Sí, hazlo y publícalo (Recomendado)».
**Qué se decidió:**
1. La regla del 28-oct sigue igual: con el SOAT o la tecnomecánica vencidos, sin fecha o con la fecha mal escrita,
   la moto no sale.
2. **Única excepción:** al DEVOLVER una moto retenida (Inmovilizaciones › Entregar moto), el `ADMIN_PRINCIPAL` ve un
   recuadro rojo con lo vencido, escribe por qué (mínimo 10 letras) y marca «La entrego con los papeles vencidos bajo
   mi responsabilidad». Sin las dos cosas no guarda.
3. Queda rastro en dos lados: el historial del contrato (`contratos_auditoria`, campo «Entrega con papeles vencidos
   (excepción)», con la placa, lo vencido, quién y el motivo) y la nota de la entrega (`recepciones_vehiculo`). Si el
   historial no se puede escribir, la moto no se entrega.
4. **No cambia:** los demás roles siguen frenados igual; contrato nuevo (pasos 2 y 6), préstamo de reemplazo y cesión
   no tienen excepción; el aviso de SOAT vencido sigue saliendo; ni plata, ni base, ni ZALA.
**Dónde vive:** `papelesMoto.ts` (`puedeExceptuarPapeles`, `faltaParaExceptuar`, `MOTIVO_EXCEPCION_MINIMO`),
`ModalEntregaDevolucion.tsx` y el candado de antes de abrir la ventana en `InmovilizacionesView.tsx`. Sin migración: la
regla de papeles vive solo en la pantalla. 5 pruebas nuevas. Publicado el 14-nov (a0d07f9).

### D-089 · 14-nov-2026 · La excepción de los papeles vencidos se presta por persona (por ahora a CARLOS ALVAREZ)
**Decidió:** el dueño, con el cliente de la ZHO35G esperando: «debe hacerlo él mismo en persona, actívale a él también
la misma opción mía y ya después lo arreglamos». Antes había elegido la autorización a distancia (una por moto, solo
ese día, la puede usar cualquiera que entregue esa moto); eso queda para después y no se construyó.
**Qué se decidió:**
1. La excepción de la D-088 pasa a ser la acción `entregar_papeles_vencidos` («Entregar moto retenida con papeles
   vencidos (excepción)», en Inmovilizaciones › Usuarios). Ningún rol la trae; el ADMIN_PRINCIPAL la tiene siempre.
2. Se le prendió a CARLOS ALVAREZ (SUBADMIN) el 14-nov desde Usuarios, con la sesión del dueño.
3. Quien no puede escribir el historial del contrato (el subadmin no tiene `editar_contrato`) deja el rastro solo en la
   nota de la entrega, que se escribe antes de reactivar el contrato.
**Pendiente:** cambiarla por la autorización a distancia y quitarle el permiso a CARLOS (está en `docs/PENDIENTES.md`).
Publicado el 14-nov (51b74c0).

### D-090 · 17-nov-2026 · El estado de cuenta por WhatsApp tiene su propio mensaje: no es un cobro y ningún otro sale en su lugar
**Decidió:** el dueño, al ver que el botón «Enviar por WhatsApp» de la ficha (Cartera) fallaba siempre («falta la
plantilla», 121 de 121 desde septiembre): «eso no es un cobro, es un estado de cuenta y si se le envía es porque el
cliente contestó y lo pidió» · «los mensajes que son para una cosa no se deben mezclar o que se envíen otros que son
para otra cosa, eso nunca se podría». Descartó así mandar el aviso de mora o de recolección como respaldo. Eligió el
mensaje propio con botón («Sí, con botón») y aprobó el texto palabra por palabra.
**Qué se decidió:**
1. El estado de cuenta tiene su clave `estado_cuenta` y su plantilla `estado_cuenta_v1` (UTILITY, la registra ZALA en
   Meta). Texto aprobado: «📋 Hola, {nombre}. Bendiciones. / Le compartimos el estado de cuenta de su moto {placa} con
   corte al {fecha}: hoy le falta por pagar {valor}. / Si desea ver el detalle completo, toque el botón de abajo. /
   Quedamos atentos.» con el botón de respuesta rápida «Ver el detalle completo».
2. Si el cliente le escribió a la línea en las últimas 24 h, le llega el estado de cuenta completo (como se decidió el
   8-sep). Si no, el corto; al tocar el botón, ZALA le manda el completo.
3. `{valor}` es el «Debe hoy» de la ficha (`loQueDebe().totalFalta`): sale del mismo objeto que el texto completo, así
   que los dos no pueden decir cifras distintas. Al día dice $0.
4. Nunca sale otro mensaje en lugar del estado de cuenta. No cuenta como cobro (no lo frena «ya le llegó un cobro hoy»).
5. Mientras Meta no lo apruebe, `plantilla_meta` queda vacía: solo sale el completo si el cliente escribió, y si no, el
   funcionario lee qué hacer («Pídale que le escriba a la línea 301 905 8986 y vuelva a tocar el botón»).
**Lo que se midió antes de decidir:** los botones con plantilla llegan a ZALA 117 de 132 veces; los 15 restantes los
frenó ZALA a propósito. El botón del estado de cuenta se usaba también como ronda de cobro: Wilinton lo mandó a 26
clientes en 7 minutos el lunes 16-nov (6:44–6:51) y a 24 el lunes 9-nov; 62 de 149 envíos entre las 5 y las 8 a. m.
**Recomendado y sin decidir:** que el corto salga solo en el horario de la Ley 2300 (lunes a viernes 7 a. m.–7 p. m.,
sábados 8 a. m.–3 p. m., nunca domingos ni festivos); se le pide a ZALA.
**Dónde vive:** mig 223 (fila `estado_cuenta` en `mensajes_whatsapp` + `zala.diccionario`); `varsEstadoCuenta`,
`lineaLegible` y `motivoEstadoCuenta` en `utils/mensajeria.ts`; `enviarEstadoCuentaWhatsApp` en `CobrosView.tsx`;
el mensaje en `docs/PLANTILLAS-WHATSAPP.md` (§ 11). 6 pruebas nuevas. Publicado el 17-nov (d8d2e67).

### D-091 · 17-nov-2026 · Lo que pide una persona desde MotoGestión sale a cualquier hora (se deja como está)
**De dónde sale:** al medir los botones de «📋 Para hacer hoy» salió que 255 de 712 «Mensaje» (19-oct → 17-nov) se
pidieron fuera del horario de la Ley 2300 (224 entre las 5 y las 7 a. m.). Se le preguntó a ZALA qué hacía con ellos.
ZALA respondió el 17-nov en el contrato ZALA ↔ MotoGestión, que el dueño pegó en la conversación: «Fredy lo decidió
el 17-nov: se deja como está, sin cambios en su app ni en ZALA».
**Qué se decidió:**
1. Lo que pide una persona, de uno en uno, sale en ese momento, a cualquier hora (regla del dueño del 7-nov).
2. Lo masivo fuera de horario no sale (fallo con el motivo), y ZALA no guarda nada para mandarlo cuando abre el
   horario, porque un cobro dice «hoy».
3. El estado de cuenta (D-090) sigue la misma regla: el dueño no pidió limitarlo al horario. Queda cerrado lo que la
   D-090 dejó «recomendado y sin decidir».
**Lo que se midió:** de los 255, 246 quedaron `en_cola` y 9 `enviado`. Según ZALA, los `en_cola` son de antes del
7-nov y casi ninguno salió (de unos 340 desde el 19-oct, menos de 30). **Riesgo que queda a la vista:** la Ley 2300 pone
el horario a la gestión de cobro, no a la forma de mandarla; la revisión de la ley quedó a medias desde el 3-nov
(memoria `revision-ley-2300-cobro`).

### D-092 · 17-nov-2026 · «Mensaje» en la tarjeta Recolección manda el aviso de recolección, y se quita el botón de enviar a todos
**De dónde sale:** al medir «📋 Para hacer hoy» (19-oct → 17-nov) salió que el botón «Mensaje» elegía el aviso solo por
el estado: a los de la tarjeta Recolección (más de 3 días con la cuota vencida) les mandaba el de mora, 422 de 502 veces.
El de recolección no salía desde el 11-nov, cuando ZALA apagó su tanda automática (antes lo mandaba ella, ~1.300 veces).
ZALA confirmó el 17-nov que `aviso_recoleccion_v1` está aprobada por Meta desde septiembre. Y el botón «📨 Enviar
mensaje a los …» fallaba siempre (29 de 29 el 16-nov): el 11-nov el dueño había dicho «quitemos el boton de enviar
mensajes masivos, que lo hagan manualmente» y ZALA rechaza todo lo masivo. El dueño aprobó las dos cosas («Sí, las dos»).
**Qué se decidió:**
1. «Mensaje» manda el aviso de la tarjeta donde está el cliente: Recolección → `recoleccion`, Mora → `mora`, Gabela →
   `gabela`, Pagan hoy → `dia_pago`. Es el mismo mapa que `zala.cliente.plantilla_hoy`. Las tres últimas no cambian.
2. Se quita el botón de enviar a todos, su ventana y la casilla «Enviar mensajes masivos» de Usuarios. Los cobros van
   uno por uno.
3. Sigue el cupo de ZALA: un cobro al día por cliente. Si ya le llegó el de mora, el de recolección no sale (y al revés).
**Qué no se tocó:** Inmovilizaciones (ya mandaba el de recolección); Cobro Diario (manda el de mora: esa pantalla no sabe
quién está en Recolección y no se usó en 30 días, queda anotado); la vitrina (no hay estado ni cifra nueva).
**Dónde vive:** `baldeDeContrato` + `claveParaBalde` en `utils/mensajeria.ts` (con sus pruebas); `tareaMensaje` en
`CobrosView.tsx`. Se borró `components/ModalEnvioMasivo.tsx` y `resumirTanda`.

### D-093 · 18-nov-2026 · La «Evaluación» semanal de supervisores: la ven solo ADMIN_PRINCIPAL y ADMIN, y sus cifras no van a ZALA
**De dónde sale:** el dueño pidió llevar a la app el informe de supervisores que se hizo en PDF el 18-nov («quiero un
resumen de evaluacion que se pueda sacar semana a semana desde la app», «asi igual a ese y que podamos seguirlo
mejorando»). Va en Reportes → Equipo → «Evaluación», con la cuenta en la base leyendo `cartera_del_dia`.
**Qué se decidió:**
1. La ven solo ADMIN_PRINCIPAL y ADMIN («Solo tú y el admin»). La base también lo exige, no solo la pantalla: un
   supervisor que la pida directo a la base no recibe nada (regla de las dos capas, migración 026).
2. Sus cifras (el % de cada supervisor, las motos que no se recogieron, etc.) **no se anotan en el diccionario de
   ZALA**: son internas del equipo, no van a la vitrina `zala` y ZALA nunca habla de ellas. El dueño: «que tiene que
   ver zala con eso». Vale para toda cifra interna del equipo (supervisores, nómina): la REGLA DE LA VITRINA es para lo
   que se le dice a un cliente.

### D-094 · 19-nov-2026 · Dónde duerme la moto lo confirma quien hizo la visita, y de eso depende que le paguen la visita
**De dónde sale:** la hoja a mano que mandó el dueño el 19-nov: «Módulo de confirmar visitas (si no, no se paga)».
Hasta ahora la validación la hacía el supervisor que maneja la moto (mig 145, 5 por día), aunque la visita la hubiera
hecho otro, y la visita se pagaba igual en la semana de la entrega.
**Qué se decidió (pregunta por pregunta con el dueño):**
1. Confirmar es mirar en el GPS dónde durmió la moto y marcar ✓ (coincide con lo que dijo el cliente) o ✗. Con ✗,
   quien visitó va al sitio real y lo documenta (GPS, foto, encargado del sitio). Con eso **sí se gana** la visita.
2. La confirma **quien hizo la visita**, sin importar quién maneja la moto para el cobro. Cada uno ve solo las suyas,
   en un módulo aparte: SEGUIMIENTO → «📍 Confirmar ubicación». ADMIN_PRINCIPAL y ADMIN ven las de todos, para
   revisar que se hagan bien y que lo que anotan sea verdad.
3. La visita ($40.000) se paga **en la semana en que la confirma**, con la fecha real de la visita en el detalle.
   Mientras no la confirme, en la nómina le sale en gris cuántas le esperan y cuánto vale.
4. Rige para las motos **entregadas desde el jueves 19-nov-2026**. Las de antes siguen con el supervisor de la moto,
   5 por día, y se pagan como siempre («Nuevas al que visitó, viejas igual»).
5. Al supervisor de la moto, en las entregas nuevas, no le sale la tarea ni los botones: ve el dato del sitio cuando
   ya quedó confirmado («Sin tarea, con el dato»).
6. Cuando se haga la pizarra de tareas, la confirmación es un paso del papelito «Visita».
**Cómo quedó:** migración 225 (corrida el 19-nov; antes y después: 234 motos en la cola de los supervisores y 29
avisos, sin cambios, porque ese día todavía no se había entregado ninguna). La fecha de la confirmación
(`contratos.ubicacion_confirmada_en`) la escribe la base una sola vez y no se puede mover ni borrar a mano: si se
moviera de semana, la visita se pagaría dos veces. Es cifra interna del equipo: no va a ZALA (D-093).
**Queda abierto:** si el administrador descubre que lo confirmado no era verdad, qué pasa con el pago (hoy la visita
sigue pagada).

### D-095 · 24-nov-2026 · Johan pasa a un tipo de usuario nuevo, «auxiliar administrativo», que solo hace lo que le piden
**De dónde sale:** el dueño, el 23 y 24-nov. Johan será un asistente administrativo «con pocas secciones al inicio»,
con su propio usuario para que **todo lo que haga quede registrado**. Hoy es SUBADMIN con 0 motos, y las entregas se
hacen usando el usuario del supervisor.
**Qué se decidió (pregunta por pregunta con el dueño):**
1. **Rol nuevo, «auxiliar administrativo».** No es un SUBADMIN recortado: recortarle las pantallas no recorta la base,
   que le seguiría dejando leer las fichas completas de los clientes. Por eso mismo el VISITADOR nació aparte
   (migración 076).
2. **Lo que ve:**
   - Motos: todas, en lista con buscador, sin totales ni cantidades.
   - Contratos: placa, cliente, fecha de inicio y fecha de fin; sin plata y sin editar nada.
   - Taller: las motos en taller y por liquidación, solo ver.
   - Mis visitas: las que le asignen.
   - Inmovilizaciones: solo las motos que tengan un pedido para él.
   - Sus referidos se le siguen contando como siempre.
3. **Lo que hace, solo cuando se lo piden.** El supervisor de esa moto, el ADMIN o el ADMIN_PRINCIPAL le piden:
   - entregar la que sale del taller a su cliente, la retenida que ya pagó o la prestada de reemplazo;
   - o recibir una moto.
   Solo en esa moto se le prende la opción. La entrega a cliente nuevo la hace solo el admin.
4. **Lo que no hace:**
   - cobrar ni registrar pagos;
   - convenios ni rodar el tiempo (eso lo deja listo antes el supervisor);
   - recoger por mora ni liquidar;
   - aprobar visitas;
   - ver documentos de clientes;
   - tarjetas y llaves (por ahora).
5. **Su visita la confirma el supervisor de esa moto**, con su propio acceso. A Johan le sale «te falta confirmar la
   ABC12D · la tiene asignada BRANDON». La visita se le paga a Johan en la semana en que el supervisor confirme (su
   única excepción a la D-094).
6. **En cada movimiento quedan dos nombres:** quien lo pidió y quien lo hizo. Quien tiene la moto en la mano responde
   por ella.
7. **Quedan para después:**
   - el acta de entrega y recibo, que sale junto con el taller bien hecho;
   - la lista diaria de lo que hizo («no por ahora»).
**Cómo se construye:** en 3 fases (1: el rol y lo que ve; 2: la confirmación de sus visitas; 3: los pedidos de entrega
y recibo). En la base, el rol nuevo se cierra con políticas *restrictivas* en todo lo que no es suyo: lo que ya existe
para los demás roles no se toca. Es cifra y estado interno del equipo: no va a ZALA (D-093).

### D-095 (ajuste) · 24-nov-2026 · Cómo se confirma la visita del auxiliar
**De dónde sale:** el dueño, el 24-nov en la tarde, al ver el plan de la fase 2. Primero había dicho que Johan
viera «solo las suyas» en «📍 Confirmar ubicación»; lo corrigió: «no puede hacerlo él mismo, siempre debe tener la
ayuda de alguien que tenga acceso a verificar el GPS de esa moto». Y recordó la regla base: «siempre tener separado
todo y saber siempre de dónde vienen».
**Qué se decidió:**
1. **El auxiliar no marca ✓/✗.** La confirma el supervisor de esa moto; si la moto no tiene supervisor, el ADMIN o el
   ADMIN_PRINCIPAL. Lo hace cumplir la base (mig 226), no solo la pantalla.
2. **Al supervisor le salen en un recuadro aparte** de sus propias visitas («De JOHAN · te toca confirmarlas · se le
   pagan a él»), dentro del mismo módulo. No entran a su lista vieja de 5 por día.
3. **✓ → queda confirmada** y a Johan se le paga en esa semana. **✗ → se le devuelve a Johan**, que va al sitio real
   y lo documenta; ahí queda confirmada y se le paga. Al supervisor no se le abre la ventana del sitio.
4. **Johan ve a quién espera y desde cuándo**, y tiene «📲 Pedírsela a …», que abre SU WhatsApp con el mensaje
   escrito (es entre compañeros, no a clientes; no guarda nada). Su número rojo cuenta solo lo que él tiene que hacer
   (ir al sitio tras un ✗). El jefe ve cuántas de Johan tiene pendientes cada supervisor.
5. **«¿Seguro?» en cada botón** (✓, ✗, pedir, guardar el sitio).
6. **La nómina nombra a quien marcó** cuando no es quien hizo la visita («BRANDON confirmó dónde duerme la moto el
   …»; «BRANDON marcó que no duerme ahí y JOHAN documentó el sitio real el …»).
**Lo que se descartó:** guardar la «película» de cada paso en una tabla aparte (el dueño: no hace falta para esto).
Que «Actualizar lugar» borre el sitio anterior quedó anotado en PENDIENTES, aparte.

### D-096 · 24-nov-2026 · Los tres cobros pasan a tono formal, y día de pago y gabela ya no dicen la cifra
**De dónde sale:** pedido de ZALA del 24-nov, que viene de Fredy: que los cobros suenen más formales, y que el de día
de pago y el de gabela no digan cuánto debe el cliente. El de mora sí la sigue diciendo. ZALA registró tres plantillas
nuevas y Meta las aprobó el 24-nov a las 18:28 (UTILITY).
**Qué se decidió:**
1. `dia_pago` pasa a `cobro_dia_pago_v2` (variables: nombre · placa), `gabela` a `cobro_gabela_v2` (nombre · placa ·
   dia_pago) y `mora` a `cobro_mora_v3` (las mismas 6 de antes). El texto de cada una va palabra por palabra como lo
   mandó ZALA: es el que tiene Meta y el que sale dentro de la ventana de 24 h. Migración 228.
2. **Los botones no se tocan.** Cada botón toma de la fila de `mensajes_whatsapp` la lista de variables y manda solo
   esas; el valor que el Panel Hoy y Cobro Diario siguen calculando simplemente no se usa.
3. **Configuración deja de ofrecer `{valor}`** en día de pago y gabela. Si alguien lo metiera en el texto, dentro de
   las 24 h el cliente leería algo distinto de lo que aprobó Meta.
4. Con esto se dejan atrás tres detalles de la voz de septiembre (migs 135 y 139): el 🏍️ del día de pago, el cierre
   «Quedamos atentos» y la gabela que «ofrece» el día. Meta ya aprobó los textos así: retocarlos obliga a sacar otra
   versión y esperar otra aprobación.
**Cómo volver atrás:** las plantillas viejas (`cobro_dia_pago_v1`, `cobro_gabela_v1`, `cobro_mora_v2`) siguen
aprobadas y no se borran. El SQL para volver a ponerlas, con sus textos, está en la cabecera de la 228.
**Lo que no cambia:** el aviso de recolección (`aviso_recoleccion_v1`), la moto retenida, el estado de cuenta, el
cálculo de cuánto debe y la vitrina de ZALA. Las nuevas empiezan por `cobro_`, así que ZALA las sigue contando como
cobro (un contacto al día, el horario y el freno de ráfaga, igual que antes).

### D-097 · 1-dic-2026 · La pestaña de Deudas muestra todas las deudas con su historia, y el cambio a mano de una deuda siempre deja rastro
**De dónde sale:** pedido del dueño el 1-dic, a partir de SAMIR LLAMAS (IGJ83I): quitarle una lavada que nunca se hizo
y «mejorar al máximo la sección de deudas», porque cuando una deuda pasa a otro lado (al acuerdo, pagada, quitada) ya
no se ve su historial. Se midió la flota: la pestaña salía vacía en 105 contratos, y los 4 supervisores que pueden
editar deudas perdían la notica del cambio sin aviso (de 262 noticas de deudas, ninguna edición era de ellos).
**Qué se decidió** (cada punto, en la opción recomendada, de a una pregunta):
1. **Deudas ahora; lo demás aparte.** El rastro de las recogidas, las entregas y los acuerdos es otra tarea.
2. **Cartera y la Ficha del cliente usan la misma pieza** (`DeudasConHistoria`): arriba «Deudas por cobrar hoy» con
   su total; abajo, por grupos, las que están dentro del acuerdo, las rodadas, las pagadas y las quitadas. Al tocar
   una sale su historia: quién la anotó, los cambios a mano, si entró al acuerdo y cómo va.
3. **Solo lo seguro:** la historia no adivina con qué pago se pagó cada deuda (hoy la base no lo guarda).
4. **Las noticas, siempre y para todos:** quien puede editar deudas deja su notica a su nombre (el SUBADMIN, solo en
   sus contratos), la notica dice de cuál deuda es, y la lee quien puede ver esa deuda. Migración 231.
5. **La ventana de editar muestra y avisa:** «el cliente ya abonó $X», y antes de guardar avisa si el cambio borra
   abonos. Se puede guardar igual. Quitar una deuda con abonos también avisa.
6. **Quitar una deuda ya pagada** (que su plata vuelva a saldo a favor): aparte, después, junto con guardar con qué
   pago se pagó cada deuda.
**Cómo volver atrás:** la cabecera de la 231 tiene el SQL para quitar las dos reglas y la función; la columna
`deuda_id` puede quedarse. La pantalla vuelve con el commit anterior.
**Lo que no cambia:** el motor de reparto, `loQueDebe`, las cifras que se cobran, «Registrar deuda», Inmovilizaciones,
el número de la pestaña y la vitrina de ZALA (C29 del diccionario: ZALA no lo lee).

### D-098 · 3-dic-2026 · Para ingresar, el cliente debe tener 22 años o más: la fecha de nacimiento es obligatoria al registrar
**De dónde sale:** regla nueva del dueño el 3-dic, pedida desde la sesión principal: «uno de los requisitos es que
deben ser igual o mayores a 22 años». Ya estaba en PENDIENTES (lista del 19-nov) como «Fecha de nacimiento y edad de
cada cliente». Se midió el 3-dic: el dato no existía; 501 clientes (367 activos, 122 retirados, 1 egresado,
4 rechazados y 7 en camino sin moto: 4 aprobados, 2 pendientes de evaluación y 1 listo para visita).
**Qué se decidió** (de a una pregunta; en todas, la opción recomendada salvo la 6):
1. **Frena al registrar:** a un menor de 22 la app no lo guarda, para no gastar visita ni documentos. El aviso dice
   cuándo cumple 22.
2. **La fecha es obligatoria al registrar.** Sale de la cédula y se escribe a mano.
3. **Los de antes:** activos y retirados quedan «sin dato»; se llena al editar y no frena nada. A los que todavía no
   tienen moto se les pide antes del contrato (el asistente de contrato y la cesión no dejan seguir sin ella).
4. **Sin excepción** para nadie.
5. **Solo el cliente:** la acompañante no tiene mínimo ni se le pide la fecha.
6. **Los clientes ya no se importan por Excel** (dueño: «ya no habrá más migraciones, todos salen desde la app»). Se
   quitó el botón «Clientes» de Importación Excel, que los dejaba «Activo» sin papeles ni visita. Motos y pagos siguen.
7. **Error de dedo:** una fecha que dé más de 100 años o que sea futura no se guarda (propuesto en el plan, aprobado).
**Cómo se calcula:** la edad no se guarda; se calcula cada vez desde `clientes.fecha_nacimiento` (años cumplidos en
hora de Colombia; el nacido un 29 de febrero cumple el 1 de marzo en años no bisiestos). `src/utils/edad.ts` y las
funciones `edad_en_anios` / `problema_nacimiento` de la base son espejo: misma cuenta y mismos textos.
**Dos capas:** la pantalla avisa al escribir la fecha; la base (migración 233) no deja crear un cliente sin fecha o
menor de 22, ni hacerle contrato o cederle uno a un cliente «Aprobado» que no cumpla.
**ZALA no recibe la fecha:** es un dato personal que no usa para cobrar. Excepción consciente a la regla de la vitrina.
**Cómo volver atrás:** la cabecera de la 233 tiene el SQL para quitar los dos frenos; la columna y las funciones
pueden quedarse. La pantalla vuelve con el commit anterior.
**Lo que no cambia:** documentos, visita y aprobación; la acompañante; el guardián de clientes que ya existía; la
cartera, la plata y ZALA; la importación de motos y de pagos.

### D-095 (ajuste 2) · 3-dic-2026 · El auxiliar no tiene motos a cargo ni recibe tareas, y lo cuida la base
**De dónde sale:** la sesión del 2 y 3-dic para poner en marcha el usuario de Johan. Medido: Johan ya es AUXILIAR,
pero la lista del equipo (`nombres_subadmins`, que la 226 dejó con él adentro para asignarle visitas) también
alimentaba «Sub-admin a cargo» (Motos) y «Montar una tarea».
**Qué se decidió (pregunta por pregunta con el dueño):**
1. **La nómina le sigue pagando igual** la visita ($40.000) y el referido ($30.000), cada uno al entregarse la moto
   (2-dic: «Todo igual», ante el ejemplo de $70.000). Su frase «en la lista de nómina no es necesario que esté y en la
   de referidos sí» no cambia lo que se le paga.
2. **Sale de «Sub-admin a cargo» y de «Montar una tarea»** (3-dic, «Quitarlo de las dos»). Sigue en asignar visita,
   referido del equipo, el filtro «Cobrador» de Reportes y donde se muestre su nombre.
3. **Con candado en la base** (3-dic, «Sí, con el candado»): ponerle una moto a cargo o montarle una tarea rebota,
   venga de la pantalla o de donde sea (migración 234). Solo mira cuando ese campo cambia.
**Por qué:** una moto a cargo de alguien que no ve el contrato ni puede cobrar quedaría sin gestión, y la nómina le
contaría ese cobro a él. Una tarea que él no puede ver se perdería en silencio.
**Cómo volver atrás:** quitar los dos disparadores (SQL en la cabecera de la 234). Si en la fase 2 se le piden las
entregas con tareas, se quita solo el de tareas.
**Lo que no cambia:** su rol, sus visitas y su pago, los referidos, el VISITADOR (sigue en todas las listas) y ZALA
(es dato interno del equipo, D-093).

### D-099 · 4-dic-2026 · El administrador principal puede autorizar, cédula por cédula, que entre alguien de 18 a 21 años
**De dónde sale:** pedido del dueño desde la sesión principal, al día siguiente de la D-098: «aceptar a alguien por
excepción, alguien menor de 22». La persona todavía no estaba registrada: la app no la dejaba (medido el 4-dic: ningún
cliente registrado tiene menos de 22). Cambia el punto 4 de la D-098 («sin excepción para nadie»); el resto de la D-098
sigue igual.
**Qué se decidió** (de a una pregunta; en las dos, la opción recomendada):
1. **Un botón en la app, solo para el administrador principal** (no un arreglo por SQL de una sola vez), para este caso
   y los que vengan: «Autorizar menor de 22», en Clientes. Pide cédula, nombre y **motivo, que es obligatorio**.
2. **Piso de 18:** con la autorización entran los de 18 a 21; con 17 o menos no entra nadie, ni autorizado (un menor
   de edad no puede firmar el contrato ni el pagaré).
**Cómo funciona:** el administrador principal autoriza la cédula y la secretaria registra normal. Le sale un aviso
amarillo con quién autorizó, cuándo y el motivo. Después el contrato y la cesión también lo dejan pasar, con el mismo
aviso. El panel y la ficha del cliente lo muestran debajo de «Edad». Sin autorización, el aviso rojo de siempre dice
además que solo el administrador principal puede autorizarlo.
**Dos capas:** la pantalla avisa; la base (migración 236) guarda las autorizaciones en `excepciones_edad` (una por
cédula, solo números). Solo el ADMIN_PRINCIPAL la crea, y **quién y cuándo los pone la base**, no la pantalla. La leen
ADMIN_PRINCIPAL, ADMIN y SECRETARIA (los que registran y hacen contratos); el auxiliar queda fuera (226). Nadie de la
app la edita ni la borra: es el rastro. Los dos frenos de la 233 cambian una sola línea cada uno: preguntan si la
cédula está autorizada. `src/utils/edad.ts` (`problemaIngreso`) y `problema_ingreso()` de la base son espejo: misma
cuenta y mismos textos.
**ZALA no recibe la autorización**, igual que no recibe la fecha (D-098): no la usa para cobrar.
**Si se autoriza una cédula equivocada:** se quita por SQL, con el visto bueno del dueño (la app no tiene botón de
borrar a propósito).
**Cómo volver atrás:** volver a correr las secciones 3 y 4 de la 233 (los dos frenos sin autorización); la tabla puede
quedarse. La pantalla vuelve con el commit anterior.
**Lo que no cambia:** el mínimo de 22 para todo el que no tenga autorización; la acompañante; la excepción documental;
editar la fecha de un cliente de antes (sigue sin mínimo); los documentos, la visita y la aprobación; la plata y ZALA.

### D-100 · 4-dic-2026 · Johan anota en el taller los daños de la moto, cada uno con quién paga, y la marca «lista»
**De dónde sale:** el plan del taller de Johan (auxiliar administrativo, D-095), aprobado por el dueño el 26 y 27-nov
pregunta por pregunta y sin construir hasta hoy. El 4-dic el dueño preguntó si Johan «ya puede sacar las motos de
taller»: todavía no, solo veía la lista. Respondió «Sí, las dos» (los daños ahora; entregar y recibir motos después) y,
a quién anota, «Johan y los admin».
**Qué se decidió:**
1. **Cada daño dice quién paga:** el cliente (lo que él dañó) o la empresa (desgaste normal). Con valor, foto si se
   quiere, y una nota de «qué encontró». Anotan el auxiliar, ADMIN y ADMIN_PRINCIPAL; los demás que ven el taller
   la ven sin botones.
2. **Taller normal → «Lista para salir»:** los daños del cliente se vuelven **una sola** deuda «Daño al vehículo»,
   directa (sin aprobación), registrada por quien la marcó; lo de la empresa se suma al costo de la orden; la orden
   pasa a «Listo para salida».
3. **Orden de una liquidación → «Lista para liquidar»:** los daños del cliente se **agregan** a los daños de la
   liquidación (no borran lo que ya tuviera), solo si sigue «en taller»; no se crea deuda. Lo de la empresa, al costo.
4. **Después de «lista» no se cambia nada** desde la hoja; si hay un error, lo corrige la oficina.
**Los frenos (en la base, migración 230; la pantalla los explica antes con los mismos textos):** sin cliente no hay
daños del cliente; con la liquidación ya calculada tampoco; si la oficina ya cobró el arreglo con «Cobrarle a …»
tampoco; la orden se bloquea mientras se marca, así un doble clic da una sola deuda. Johan no lee ni escribe las
tablas: todo pasa por funciones que revisan el rol, y solo puede subir y abrir fotos en `taller/<orden>/danos/`.
**En la oficina:** la hoja sale dentro del detalle de la orden. «Cobrarle a …» se esconde si la hoja ya tiene daños
del cliente (para no cobrar dos veces), y «Finalizar» avisa si hay daños sin marcar «lista».
**ZALA:** no recibe nada nuevo; la deuda que nace es una `daño_vehiculo` como las de siempre.
**Riesgo que queda:** si alguien tiene abierta la liquidación en su pantalla mientras Johan marca «Lista para
liquidar», al guardar podría pisar los daños que llegaron. Los daños siguen en `taller_danos` como rastro.
**Cómo volver atrás:** está al principio de la migración 230 (quitar el permiso de las funciones que escriben y
volver a correr las secciones 7 y 9 de la 226). Lo anotado no se pierde.
**Lo que no cambia:** «Cobrarle a …» para las órdenes sin daños del cliente, «Finalizar» y el cobrar o rodar el
tiempo parado, la liquidación, el reparto de pagos, la nómina y las demás listas del auxiliar (motos y contratos
siguen solo para mirar).
**Queda para después (parte 2, se pregunta de a una):** que Johan entregue y reciba motos cuando un supervisor lo
pida.

### D-101 · 7-dic-2026 · Las deudas de adentro del acuerdo se descuentan con cada pago, y al firmar solo cuentan las de ese acuerdo
**De dónde sale:** el defecto que frenó cuatro acuerdos nuevos, los cuatro corregidos a mano: RAFAEL (RMM72H) 23-nov,
DAIRO (RMY46H) 26-nov, WILLINGTON (DQW26I) 4-dic y JORGE BELLO (RLT88H) 7-dic. También el pendiente «16 deudas dentro
del acuerdo con el acuerdo ya pagado» (10-nov). La sesión principal del 7-dic pidió el arreglo de fondo. Ese mismo día
se midió toda la flota y el dueño respondió «Sí, escríbela». Ejemplo: KEINER (RMY50H) pagó completo su acuerdo de
$472.000 (semana #49 $160.000 + deuda de migración $312.000) y la deuda seguía en $312.000.
**La causa (medida en la base viva el 7-dic):**
1. El descuento miraba el pago **antes** de que el motor lo repartiera. Los pagos pendientes llegan con el reparto en
   $0 y el motor lo escribe después. De 14 deudas de adentro que ya habían recibido plata del acuerdo, 13 estaban sin
   descontar.
2. Solo descontaba en el acuerdo **activo**: ni en el vencido, que se sigue cobrando (mig 157), ni en el que se acaba
   de cumplir.
3. Al firmar, el acuerdo nuevo sumaba **todas** las deudas «dentro de un acuerdo» del contrato, también las colgadas
   de un acuerdo viejo. Por eso la base no dejaba firmar («Este acuerdo envuelve X… pero se está firmando por Y»).
**Qué se decidió:**
1. **Cada pago descuenta las deudas de adentro al final**, cuando el motor ya lo repartió. Así se ve igual el efectivo,
   la transferencia confirmada, el saldo a favor, el rechazo y el borrado.
2. **También en el acuerdo vencido.** En el **cumplido**, la deuda **solo puede bajar**. La liquidación deja todos los
   acuerdos en «cumplido» y sus deudas en $0 aunque la plata del acuerdo no haya alcanzado; subirlas las revivía.
3. **Solo cuenta la plata de ese acuerdo:** la que entró desde que se firmó hasta que se firmó el siguiente.
4. **Al firmar, la lista y el freno cuentan solo las deudas de ese acuerdo.** Una deuda colgada de un acuerdo viejo se
   queda en el suyo: no se suma al nuevo ni lo frena.
**Dónde vive:** migración 237, que el dueño corrió el miércoles 9-dic a las 11:50 a. m. Ese día es de pago y la regla
pide después de las 6 p. m. Al reenviarle el bloque no se lo recordé (ver DERRAPES). Disparadores diferidos (`trg_convenio_amortiza_fin_iu` y
`_ud`), `amortizar_convenio` y una sola línea de `convenio_marca_contemplado`, parchada sobre la función viva.
**La prueba de adentro**, con clientes reales, se deshizo sola y no movió plata:
- **XZI10H:** transferencia de $3.000.000 con $622.000 para el acuerdo. Con lo de antes, su deuda de migración de
  $767.000 quedaba quieta; con lo nuevo quedó en $0.
- **YAL56H:** acuerdo de prueba. Con lo de antes rebotaba por su deuda colgada de $161.500; con lo nuevo firma y la
  deja en su acuerdo.
- **RLZ95H**, liquidado: queda igual.
- **RMZ46H**, cumplido con deuda colgada: baja a $0.
**ZALA:** no hay estado, valor ni cifra nueva. `deudas_dentro_del_convenio` sigue siendo la misma cifra y ahora trae el
valor correcto.
**Lo que no cambia:** cuánto se le cobra a nadie. Cartera, Cobro Diario, la liquidación, la entrega de la moto y el
«debe hoy» de ZALA solo cuentan las deudas `pendiente`. Tampoco cambian el motor del reparto ni la app (sin cambios de
código).
**Lo que se ve distinto:** las deudas «dentro del acuerdo» bajan a medida que el cliente paga.
**Cómo volver atrás:** está en el encabezado de la migración 237.
**Queda para después:**
- Corregir la flota con su nota. La 237 no toca lo que ya estaba atrasado: los acuerdos abiertos se ponen al día solos
  con su próximo pago al acuerdo; los cumplidos no, porque ya no reciben plata.
- Dos huecos del motor, para preguntarle al dueño de a uno:
  (a) cuando un contrato tiene dos acuerdos, el recuento de cuotas toma uno sin orden;
  (b) al rechazar o borrar un pago, la reversa puede subirle plata a una deuda de adentro o revivir una pagada.

### D-102 · 2-dic-2026 (anotada el 9-dic) · RAMON BARON (RLI25H): la fecha de entrega corregida, 4 semanas sin recargo, y «Rodar todo» también para quien no tiene acuerdo
**De dónde sale:** RAMON (RLI25H, RASTREADOR) estaba en pausa desde el 21-sep (D-007, «dejalos quietos»). El 2-dic el
dueño lo sacó de la pausa y se resolvió ese mismo día, en una copia aparte del proyecto. Ese día estas decisiones se
anotaron como «D-098» y «D-099», pero en un texto que nunca llegó a GitHub y se perdió al borrarse la copia. El 3 y
el 4-dic esos dos números se les dieron a la edad mínima. Por eso esta se escribe el 9-dic, con número nuevo, a partir
de la memoria del caso y de lo medido en la base.
**Qué se decidió:**
1. **Su fecha de entrega era el 12-jul-2025, no el 12-jul-2024** (dato del dueño; cuadra con su día de pago y con la
   RLI14H, del mismo lote). La migración de datos del 29-ago lo cargó con un año de más: le daba 112 semanas pagadas de
   104, la app lo tomó por terminado y desde el 5-sep no le pidió semana. Se corrigió por SQL y sus pagos se volvieron a
   repartir con el mismo reparto de la app.
2. **4 semanas de incapacidad sin recargo:** se ruedan al final del contrato.
3. **«Rodar todo» ROD-0012:** 15 semanas rodadas + 6 de recargo = 21 al final. Quedó al día; debe la llanta ($119.000).
4. **«Rodar todo» funciona también con el cliente que no tiene acuerdo** (migración 232). Antes frenaba con «El
   acuerdo cambió mientras se rodaba», porque la cuenta trae `"acuerdo": null` de JSON y la función preguntaba
   `is not null`, que a un null de JSON le contesta «sí». Arreglo de una línea: `jsonb_typeof(...) = 'object'`.
**Regla que queda:** en SQL, a un valor sacado de un JSON se le pregunta `jsonb_typeof`, nunca `is not null`.
**Dónde vive:** `motogestion/supabase/232_rodar_todo_sin_acuerdo.sql`. Se corrió el 2-dic a las 5:52 p. m.; su
archivo se perdió y se armó de nuevo el 9-dic a partir de la función viva de la base (comprobado idéntico, línea por
línea y con su huella). Los pasos 1 a 3 se hicieron por SQL y con la app ese mismo día.
**Lo que no cambia:** la cuenta del rodado, los permisos y los demás clientes. **CESAR ESCUDERO (ZHO34G) sigue en
pausa.**
**Queda abierto:** la cédula de RAMON (sigue «POR DEFINIR-RLI25H»); `calcular_rodado_por_deuda` deja rodar con
pagadas ≥ total (hoy solo pasaría con CESAR, 118 de 104); y al resolver el tiempo de la moto guardada, la ventana suma
sobre el contrato que tiene cargado la pantalla y no sobre el de la base (por eso hubo que completar a 4 semanas por SQL).
**Reemplaza a:** —

### D-103 · 24-nov-2026 (anotada el 9-dic) · Cerrar las funciones con llave maestra que no preguntaban quién las llama
**De dónde sale:** la auditoría de solo lectura que se hizo al preparar el rol AUXILIAR de Johan (D-095). Diez
funciones `security definer` (se saltan la RLS) no revisaban el rol; seis las podía ejecutar `anon`, o sea cualquiera
con la llave pública que va dentro de la app, sin usuario ni clave. Entre ellas, una que muestra placa, nombre y cifras
de casi toda la cartera, otra que gasta folios LIQ- (documento legal) y otra que anota migraciones. El `revoke … from
public` de migraciones viejas no cerraba `anon`, porque Supabase le da el permiso directo. No hubo rastro de uso. El
dueño aprobó escribirla («Sí, escríbela») y se corrió el 24-nov a las 3:26 p. m.
**Qué se decidió:**
1. Las 3 del editor SQL (`comparar_fotos`, `tomar_foto_plata`, `registrar_migracion`) quedan fuera de la app: solo
   las corre el editor de Supabase.
2. El folio y el rodado de una liquidación (`siguiente_numero_liquidacion`, `rodado_pendiente_liquidacion`) revisan
   adentro la misma puerta que deja crear una liquidación. A los demás la base les dice «no tiene permiso» y el folio no
   se gasta.
3. Nadie sin sesión ejecuta ninguna (`amortizar_convenio` y `nombres_subadmins` siguen igual con sesión).
De las diez, esas siete cambiaron. Las otras tres (`calcular_rodado_por_deuda`, `confirma_el_visitador`,
`motivo_moto_sin_liquidar`) no se tocaron: la primera ya revisa el permiso, y las otras dos las usan vistas que corren
con el permiso de quien mira; quitárselo rompería «Confirmar ubicación» y el 🔒 del paso 2 del contrato.
**Lo que no cambia:** quien hoy liquida no nota nada; las pantallas de «Confirmar ubicación» y del 🔒 del contrato
siguen igual; ningún dato se movió.
**Dónde vive:** `motogestion/supabase/227_cerrar_funciones_sin_rol.sql` (escrita en una copia aparte, que nunca la
subió a GitHub; se pasó el 9-dic). Medido ese día en la base: las siete están cerradas para `anon`, y las 3 del editor
también para la app.
**Reemplaza a:** —

### D-104 · 9-dic-2026 · La fecha de corte de la liquidación: el día en que la moto ENTRÓ, guardada y escrita en el papel
**De dónde sale:** la LIQ-0142 (LUIS BERMUDEZ, XZI13H) y la RLZ95H (JAIME). La pantalla
proponía como «¿qué día se guardó la moto?» la recepción MÁS RECIENTE, fuera lo que fuera. Medido el 9-dic, fallaba de
cuatro maneras: (1) la DEVOLUCIÓN de la moto al cliente contaba como «se guardó» (JAIME: guardada el 17-sep, devuelta el
2-oct → proponía el 2-oct, $1.521.000 de más a su favor); (2) si la moto entró dos veces seguidas (la entregó y después
se abrió la liquidación) ganaba la segunda (JORDAN: entregó el 22-sep, liquidación el 24 → $93.000 de menos); (3) los
movimientos de la moto PRESTADA enlazados al contrato contaban como de la suya; (4) el día salía en hora universal: lo
guardado después de las 7 p. m. quedaba con el día siguiente (28 recepciones así). Además la fecha no se guardaba: al
volver a abrir la liquidación se recalculaba y se ponía sola encima de lo corregido (la LIQ-0142 se dañó así 4 minutos
después de corregirla). El dueño aprobó las cuatro partes («Sí, las 4 partes»).
**Qué se decidió:**
1. La fecha propuesta es el día en que la moto ENTRÓ a la empresa: la primera entrada después de la última devolución
   al cliente, en hora de Colombia. Si lo último registrado es que se la devolvieron, el campo queda vacío, la pantalla
   dice cuándo se le devolvió y la persona escribe la fecha. Los movimientos de la moto prestada no cuentan.
2. La fecha con que se calcula se guarda en la liquidación (`liquidaciones.fecha_corte`). Al volver a abrirla se
   propone esa. Si la persona la cambia a mano, la pantalla no se la vuelve a cambiar.
3. El documento impreso dice la fecha («Se le cobró hasta el 22 de septiembre de 2026»). Las liquidaciones calculadas
   antes no la tienen y se imprimen igual que siempre.
4. Si el cliente pagó después de esa fecha, la pantalla y la pregunta de confirmar lo avisan («Después del 7 de
   noviembre el cliente pagó $240.000 en 1 pago»). No frena nada: avisa. No cuenta la base adelantada, el saldo a
   favor ni el alquiler de la moto prestada.
**Lo que no cambia:** ninguna cifra ni ninguna liquidación ya hecha; `fecha_corte` no se llena hacia atrás (la fecha
con que se calcularon no quedó en ningún lado). La llave de la moto en Inmovilizaciones sigue saliendo de la última
recepción. La proyección de liquidación e Inmovilizaciones (días de retenida) usan la misma fecha nueva; los 7 días de
Inmovilizaciones siguen siendo un aviso, no un candado.
**Lo que se ve distinto (medido el 9-dic, con los datos de ese día):** de 27 liquidaciones abiertas, la LIQ-0080
(IGC57I) propone el 22-ago en vez del 23 (hora de Colombia) y la LIQ-0034 (RMZ68H) queda vacía, porque lo último
registrado es la devolución del 9-oct. De 46 contratos retenidos, 5 cuentan un día menos de retenida (NGY99I, IGC57I,
IGC53I, IGC51I, XZZ69H). La LIQ-0170 (IGC59I) muestra el aviso: pagó $240.000 después del 7-nov.
**Dónde vive:** `motogestion/src/utils/recepcionDelContrato.ts` (`entradaVigente`, `diaDeLaRecepcion`) con sus pruebas;
`LiquidacionesView.tsx`, `useLiquidaciones.ts`, `generarDocumentoLiquidacion.ts`, `ModalProyeccionLiquidacion.tsx`,
`InmovilizacionesView.tsx`; `motogestion/supabase/238_fecha_corte_liquidacion.sql` (se corre ANTES de publicar el
código: sin la columna, «calcular» falla).
**Reemplaza a:** —

### D-105 · 9-dic-2026 · La plata que se manda «a la deuda» y no cabe queda como saldo a favor (candado en la base)
**De dónde sale:** el pendiente «"Aplicar saldo a favor" se traga la plata si la única deuda está dentro de un acuerdo»
(medido el 10-nov). Cuando un pago llega con su reparto ya hecho, el motor baja solo las deudas 'pendiente'; si la
deuda estaba dentro de un acuerdo, o la acababa de pagar otro pago, no bajaba nada y la plata desaparecía. A JAIDER
FERRER (YAC80H) se le perdieron $500 el 28-oct; la barrida del 10-nov encontró 5 contratos más. El botón se arregló el
14-nov (d6c57bb), pero la base seguía dejando pasar lo mismo por el otro camino: registrar un pago con reparto. El 9-dic
el dueño pidió hacerlo todo esa noche («¿por qué habría que dejar algo para mañana?») y eligió «Sí, lo que no quepa
queda a favor».
**Qué se decidió:** antes de guardar un pago que queda Confirmado con plata «a la deuda», la base mira cuánto deben de
verdad las deudas 'pendiente' del contrato (las mismas que baja el motor). Lo que no quepa no se pierde: pasa a saldo a
favor del cliente, a la vista. Ejemplo: mandan $40.000 a la deuda y solo debe $10.000 → la deuda baja $10.000 y quedan
$30.000 a favor. Se descartó rechazar el pago: podía trabar a la secretaria al confirmar una transferencia si la deuda
se pagó entre tanto.
**Lo que no cambia:** el motor (`aplicar_pago_confirmado`) no se reescribe: el candado corre antes que él, y el motor
respeta el reparto que trae el pago (medido en la base viva el 9-dic). No cambian el reparto que hace el motor solo, ni
cajas, ni acuerdos, ni los pagos de antes. La plata ya perdida (los 6 de la barrida) se devuelve aparte, caso por caso,
con decisión del dueño.
**Dónde vive:** `motogestion/supabase/239_lo_que_no_cabe_en_la_deuda_queda_a_favor.sql` (función
`deuda_explicita_cabe()`, disparador `trg_b_deuda_explicita_cabe`, que corre después de `trg_a_pagos_en_fila`).
**Reemplaza a:** —

### D-106 · 9-dic-2026 · Las deudas solo se crean: editarlas o borrarlas, solo el ADMIN_PRINCIPAL
**De dónde sale:** lo pidió el dueño el 9-dic («quitemos que puedan borrar o modificar deudas, que solo las puedan
crear»), mientras se medían las devoluciones de la barrida. Medido ese día: desde el 1-oct se borraron 42 deudas, 25 de
un mismo supervisor y 16 de ellas multas. Se borraba la multa para poder entregar la moto (la regla dice que la multa es
intocable) y se volvía a crear a mano minutos después, y lo que el cliente ya había abonado se perdía (DQF58I el 18-nov,
RMM66H el 30-oct y el 4-dic). Editar también borraba abonos: GABRIEL (IEW91I) perdió $40.500 al corregirle el valor del
daño. Tenían el permiso 7 personas, más los 2 ADMIN por su rol.
**Qué se decidió:** las deudas solo se crean. Editarlas o borrarlas, solo el ADMIN_PRINCIPAL: el dueño eligió «todos
menos yo» (se le preguntó si también se lo quitaba a él; desde octubre había editado 6). En la pantalla, el lápiz de la
pestaña «Deudas» (con su «Eliminar») solo le sale a él. En la base, las 4 reglas que dejaban editar o borrar (ADMIN,
SECRETARIA y quien tuviera el permiso) se cambian por 2 que solo dejan al ADMIN_PRINCIPAL, así que tampoco se puede
por fuera de la app. El permiso «Editar / eliminar deudas» pasa a llamarse «Registrar deudas» (misma llave,
`editar_deuda`), porque ese mismo permiso es el que muestra el botón «+ Registrar deuda»: lo conservan las mismas
personas.
**Lo que no cambia:** crear deudas, en todas las pantallas que lo hacen. Las funciones automáticas que bajan deudas
(motor de pagos, acuerdos, rodar por deuda, cerrar liquidación: 8 en total) corren con llave propia y pasan por encima
de estas reglas (medido el 9-dic), así que siguen bajando las deudas igual. Las correcciones con rastro desde el editor
SQL del dueño, también.
**Lo que se ve distinto:** a los supervisores, a la secretaria y a los ADMIN ya no les sale el lápiz en las deudas.
Quien quiera entregar una moto sin que el cliente haya pagado la multa ya no puede «borrarla y volverla a crear»: tiene
que cobrarla, como dice la regla, o pedírselo al dueño.
**Dónde vive:** `motogestion/supabase/240_deudas_solo_se_crean.sql` (trae su prueba: antes del cambio las 4 personas de
la prueba pueden editar; después solo el dueño); `motogestion/src/pages/CobrosView.tsx` (`puedeRegistrarDeuda`,
`puedeCorregirDeuda`); `motogestion/src/lib/acciones.ts` (etiqueta).
**Reemplaza a:** la regla de la mig 056/057 que dejaba editar y borrar deudas con el permiso `editar_deuda`.

### D-107 · 9-dic-2026 · La corrida de la noche: todo publicado antes de las 6, y qué se devolvió y qué no
**De dónde sale:** el dueño pidió el 9-dic «matar todos los pendientes» y, a las 5:40 p. m., «publiquemos todo de una
antes de las 6 y que ya todo quede listo para seguir en otro momento». Era miércoles, día de pago: la regla de
despliegue dice que lo que toca cartera no se corre antes de las 6. Lo decidió el dueño, que es quien puede hacer la
excepción; los bloques traían su propia guarda de hora y se quitó solo en las copias que se corrieron.
**Qué se decidió:**
1. Publicar y correr esa misma tarde: convenios (bloque de la flota y de los 9 acuerdos sin lista), migs 219, 220,
   221, 238, 239 y 240, JORGE y JESUS, devoluciones, y anular la LIQ-0034.
2. **Devoluciones a saldo a favor: solo GABRIEL (IEW91I) $40.500 y LUIS EDUARDO (DQF58I) $1.000.** Primero eligió «a los
   tres» (con JESUS y OMAR); al medir las recepciones se vio que JESUS (RMU62H, $30.000) y OMAR ($28.000) pagaron multas
   de recogidas reales, y cambió a solo GABRIEL y LUIS. Regla que queda: borrar una deuda YA PAGADA no cambia lo que el
   cliente debe; solo se devuelve si hoy se le vuelve a cobrar lo mismo.
3. **DURIS (RMZ48H) sí debía los $162.000 del alquiler** de la moto prestada RML47H (31-oct al 6-nov): no se devuelve
   nada; queda una nota en su ficha.
4. **LIQ-0034 (RMZ68H, JOSE LUIS LOPEZ PONCE) se anula**: se abrió el 2-sep y quedó olvidada; la moto volvió al mismo
   cliente en el mismo contrato y siguió pagando. Se anuló desde la app («Se inició por error»), con el motivo escrito.
5. JORGE (RLT88H) y JESUS (RMU62H): se corrige el tiempo rodado dos veces (4 → 2 y 6 → 3), sin plazo extra.
**Lo que no cambia:** ninguna migración movió plata (cada una lo midió con su foto). Lo que se le cobra a cada cliente
cambia solo en JORGE y JESUS (deben más, que es lo correcto) y en los que reciben saldo a favor (se muestra, no se
resta solo).
**Dónde vive:** `main` (2f780b9, 05c9fb5); las migraciones en `motogestion/supabase/`; los bloques de corrección, en el
rastro de cada contrato (`contratos_auditoria` y una nota en Gestiones a nombre de FREDY).
**Reemplaza a:** —

### D-108 · 11-dic-2026 · CESAR ESCUDERO (ZHO34G): 9 semanas rodadas, el saldo de apertura real, y vuelve a pagar su semana desde el lunes 14-dic
**De dónde sale:** CESAR (ZHO34G, RASTREADOR, supervisor CARLOS ALVAREZ) estaba en pausa desde el 21-sep (D-007,
«dejalos quietos»), igual que RAMON (D-102). El 11-dic el dueño lo sacó de la pausa: «sale como si ya hubiera
terminado». Medido ese día: la migración del 29-ago le contó como pagadas las 118 semanas desde la entrega
(25-may-2024), sin descontar las 9 de incapacidad, contra las 104 del contrato. Además le cargó $330.000 de saldo de
apertura. La app lo daba por terminado y no le pedía semana: sus 7 pagos del 4-sep al 10-dic ($1.400.000) pagaron los
$330.000 y el resto ($1.070.000) quedó como saldo a favor. La pantalla le decía a todos que debía $0.
**Datos del dueño:** entrega el 25-may-2024; contrato de 24 meses; 63 días (9 semanas) de incapacidad que se ruedan al
final; **con ese tiempo ya rodado, al 31-ago (día de la migración) debía $2.475.000**; de ahí en adelante, las cuentas
son las del sistema.
**Qué se decidió («que siga pagando sus 195 hasta que ya termine»):**
1. **9 semanas rodadas al final**: fin del contrato el 27-jul-2026; 104 de 104 pagadas (antes 118 de 104).
2. **El saldo de apertura queda en $2.475.000, partido en dos renglones:** el de la migración pasa de $330.000 a
   $1.400.000 y queda pagado con sus 7 pagos; el resto, **$1.075.000, es una deuda nueva creada el 11-dic**. Los
   $1.070.000 de saldo a favor pasan a la deuda (montos, fechas y folios de los pagos no cambian).
3. **Lo atrasado no se le cobra de golpe:** desde el lunes 14-dic paga su semana de $195.000 (las «semanas de más» de
   D-026) hasta quedar en $0: 5 semanas de $195.000 y una de $100.000, el 18-ene-2027 si paga cada lunes. Si un lunes
   no paga, el martes está en gabela y el miércoles en mora, como cualquiera.
**Por qué la deuda va en dos renglones:** las semanas de más se empiezan a contar desde que nace la deuda viva más
vieja. Con toda la deuda fechada el 29-ago, la app le contaba los 15 lunes que ya pasaron y lo mandaba a Recolección
con 53 días en mora. Con el resto naciendo el 11-dic, el conteo arranca el lunes 14-dic. La otra opción (cobrarle ya
los $1.075.000) se le mostró al dueño y eligió esta.
**Lo que no cambia:** el ahorro de apertura ($754.000), la cuota de $195.000, la moto, el supervisor, ningún otro
cliente, ningún código, ni la vitrina de ZALA.
**Dónde vive:** un bloque SQL que corrió el dueño en el editor de Supabase el 11-dic, con guardas antes y después.
Quedó en el rastro del contrato (`contratos_auditoria`, 13 notas «corrección D-108» a nombre de FREDY, 4 de ellas en
las deudas). Medido después: al día, debe hoy $0, próximo pago lun 14-dic $195.000, saldo a favor $0. Prueba espejo de
ZALA: 0 diferencias en 361 contratos.
**Queda abierto:** el libro de semanas de CESAR avisa que tiene 9 semanas rodadas sin fechas anotadas (la incapacidad
fue antes del sistema; no cambia ninguna cuenta). `calcular_rodado_por_deuda` deja rodar con pagadas ≥ total y ahora
CESAR cumple esa condición: no usar «Rodar» con él. La tecnomecánica de ZHO34G figura vencida desde el 16-may-2026.
**Reemplaza a:** D-007 solo para CESAR (sale de la pausa).

### D-109 · 11-dic-2026 · Evaluación de supervisores: las transferencias que la foto no vio van aparte, y cada placa dice cuántas semanas seguidas lleva sin recoger
**De dónde sale:** las dos mejoras que el dueño pidió en el informe del 1-dic (semana 23-29) y que la pantalla tenía
que traer. El 11-dic se le mostró el plan con un dibujo; preguntó «¿qué puedes mejorar?», no entendió la primera
explicación de las tres mejoras y, explicadas más simple, eligió «Sí, las dos».
**Qué se decidió:**
1. **Transferencias que entraron después de la foto del domingo**, aparte y en azul: debajo de «parcial», de «no
   pagaron» y de «no se recogieron» (cuántas motos y por cuánto), más una fila «si se cuentan esas transferencias»
   debajo del %, y cuántas de las no recogidas pagaban toda la deuda con esa transferencia. **El % oficial no cambia.**
   Cuentan las transferencias sin confirmar y las que se registraron o se confirmaron después de la foto; solo
   transferencias, no el efectivo de campo (el mismo criterio del informe del 1-dic).
2. **Semanas seguidas:** en la lista de no recogidas, cuántos domingos seguidos lleva cada placa ahí; dentro de cada
   supervisor van primero las que llevan más. Se cuenta desde la semana del 12-oct (la primera con foto del domingo
   anterior): «7+» quiere decir que viene de antes y no se puede medir más atrás.
3. La «mejora 3» (guardar la hora en que se confirma cada pago, para medir mejor las semanas viejas) **no se aprobó**.
**Lo que no cambia:** ninguna cifra que ya mostraba la evaluación (la migración trae una prueba que compara las 10
semanas antes y después y se frena si cambia algo); quién la ve (solo ADMIN_PRINCIPAL y ADMIN, D-093); ningún pago,
deuda ni contrato; ZALA no la recibe.
**Lo que se ve distinto:** filas azules en la tabla del computador, en las tarjetas del celular y en el informe
impreso. En la lista, la marca «también la semana pasada» se cambia por las semanas seguidas, más la transferencia que
entró después con «pagaba todo» cuando cubría la deuda. En el informe impreso, la columna «Semana anterior» pasa a
«Semanas seguidas» y se suma «Transferencia que entró después».
**Medido:** semana 23-29 contra el informe del 1-dic: mismas 92 placas, mismas semanas seguidas y misma deuda; solo
cambian 6 transferencias registradas después de sacar el informe ($384.000). En las 10 semanas, $80,8 millones en
transferencias entraron después de la foto del domingo, casi todas registradas el lunes: el % oficial se queda corto
cada semana, y la fila azul dice por cuánto.
**Dónde vive:** `motogestion/supabase/241_evaluacion_transferencias_y_semanas.sql` (copiada de la función viva y con
guarda de huella; corrida el 11-dic con el visto bueno del dueño); `motogestion/src/hooks/useEvaluacionSemanal.ts`;
`motogestion/src/components/reportes/EquipoEvaluacion.tsx`.
**Reemplaza a:** nada; se suma a D-093.

### D-110 · 12-dic-2026 · RAMON BARON (RLI25H) pasa a pagar los lunes: se cobran una vez los 2 días del medio ($39.000) y no se rueda nada
**De dónde sale:** pedido del dueño el 12-dic (sábado), en la sesión principal: «rodar o hacer un prorrateo para que
salga los lunes el contrato de la placa RLI25H». RAMON pagaba los sábados: su semana iba de sábado a viernes desde el
arranque de las cajas (sáb 5-sep-2026). Medido ese día: 63 de 119 semanas, al día, le tocaba la semana 64 ($195.000)
ese sábado; tarifas $26.000 L-S y $13.000 domingo, más $4.000 y $2.000 de ahorro.
**Por qué no se rodó:** rodar corre el cobro de a semanas completas (7 días), así que siempre vuelve a caer en
sábado; y de sábado a lunes son días sueltos («rodar 3 días de una semana descuadra muchas lógicas y cuentas», regla
del dueño del 30-jul). Lo que se necesitaba era cobrar esos días una sola vez.
**Qué se decidió (el dueño eligió la opción A de tres, con dibujo y números):**
1. **Día de pago Lunes y arranque de las cajas corrido 2 días** (sáb 5-sep → lun 7-sep-2026). El motor cuenta las
   cajas desde ese arranque, no desde el texto del día: por eso cambian los dos juntos.
2. **Una deuda de $39.000** (`tarifa_atrasada`): la tarifa del sábado 12 ($26.000) y del domingo 13 ($13.000), los 2
   días que quedan entre la semana 63 (hasta el viernes 11) y la 64 (desde el lunes 14). **Sin los $6.000 de ahorro**:
   metidos en una deuda irían a la empresa, no al ahorro del cliente.
3. **Fin del contrato corrido 2 días** (sáb 8-ene-2028 → lun 10-ene-2028). Siguen faltando 56 semanas; los 2 días de
   más son justo los que paga con los $39.000.
**Por qué deuda y no `prorrateo_total`:** probado sin guardar: con prorrateo, la app lo sacaba con 96 días en mora,
porque en un contrato viejo el prorrateo pendiente se cuenta en mora desde el arranque. Con la deuda queda al día.
**Las otras dos formas que se le mostraron:** B) correr el arranque al lunes anterior (31-ago): le cobraba dos veces
del lunes 7 al viernes 11 ($150.000) y lo dejaba ese mismo día en mora de 5 días; C) dejarlo en sábado.
**Excepción al candado del 29-ago** (`puedeMoverArranqueCajas`: el arranque de un contrato que ya viene cobrando no se
mueve): **solo para este contrato y por SQL.** El candado sigue igual para todos: «Editar contrato» no deja cambiarle
el día a nadie que ya viene cobrando, RAMON incluido.
**Lo que no cambia:** sus pagos y semanas pagadas (63 de 119), las tarifas y la cuota de $195.000, las 10 semanas
rodadas, la moto, el supervisor, ningún otro contrato, ningún código y la vitrina de ZALA (solo lee el contrato).
**Lo que se ve distinto:** ZALA dice «paga los lunes». En Cartera aparece la deuda de $39.000. El lunes 14-dic debe
$234.000 ($195.000 + $39.000) y desde el 21 paga $195.000 cada lunes. El estado de cuenta muestra sus semanas pasadas
con fecha de lunes. En la nómina de ALVAREZ (semana 7-13 dic, abierta) la semana 63, pagada el martes 8, pasa de
atrasada a tiempo: +$3.750 (calculado el 12-dic, sin volver a medir después del cambio).
**Dónde vive:** un bloque SQL que el dueño corrió en el editor de Supabase el 12-dic a las 3:34 p. m., con guardas
(si el contrato no estaba como se midió, no tocaba nada). Quedó en `contratos_auditoria`: 4 notas a nombre de FREDY
(se ven en «Editar contrato», no en el Historial de la ficha). Por eso, a pedido del dueño, el 14-dic se le sumó una
nota en `gestiones_cobro` (tipo `otro`, fecha 12-dic, a nombre de FREDY) que sí sale en la pestaña «🕘 Historial»
como «Gestión registrada», con el cambio explicado en palabras; es interna y no sale en el papel del cliente.
Se corrió una segunda vez y la guarda la frenó sin tocar nada: comprobado el 14-dic, hay **1** sola deuda del cambio
de día y 4 notas. Medido el 14-dic en la app: debe hoy $234.000 (cuota $195.000 + deuda $39.000), al día, «los lunes»
en ZALA, 64 semanas exigidas. Prueba espejo de ZALA: **0 diferencias en 363 contratos**.
**Reemplaza a:** nada; es una excepción a la regla del arranque (29-ago) solo para RLI25H.

### D-111 · 14-dic-2026 · Un préstamo de reemplazo ya no le frena el cobro al dueño de la moto; RLZ98H corregida y RML54H se corrige el día que firme el ruedo del tiempo guardado
**De dónde sale:** el dueño revisó la nómina de la semana del 30-nov al 6-dic (foto con 14 placas que «no aparecen en
la liquidación», 12-dic). Medidas una por una: 10 salían (9 de BRANDON, $75.000, y una de ARIZA), 3 estaban bien en
$0, y en la RML54H el cobro estaba frenado desde el 9-sep-2025.
**Qué se encontró (medido el 12 y el 14-dic):** la regla de la mig 129 (`contrato_activo_para_el_anterior`) frena el
contrato anterior cuando la moto se le entrega a otro cliente, pero también saltaba con un PRÉSTAMO: prestar cambia el
`moto_id` del contrato que la pide, y al dueño de la moto le ponía un freno con la fecha de entrega del que la pedía.
De 57 frenos, 55 son entregas reales (IGC58I parece raro y también es real). Dos eran préstamos:
- **RML54H** (prestada el 26-oct a un cliente con entrega del 9-sep-2025): semanas exigidas congeladas en 22. La app la
  mostraba al día, y sus pagos se fueron a deudas y a saldo a favor ($221.000). Sin el freno debe 15 semanas
  ($2.885.000 al 12-dic) y 102 días en mora. Además, el 9-nov se decidió «cobrar» el tiempo guardado (3-sep → 9-nov,
  67 días) con la nota «los días ya estaban exigidos por el libro de cajas»; pero el freno ya los había borrado, así que
  nunca se cobraron. Ese mismo día se firmó el ROD-0005 («Rodar todo»), que por el mismo freno dice «semanas que debe:
  $0». El cliente no firmó nada sobre el tiempo guardado.
- **RLZ98H** (contrato suspendido, LIQ-0039 sin calcular; prestada el 13-nov al contrato de la RML54H): 74 semanas
  exigidas con 80 pagadas, o sea «6 semanas de más» que la liquidación podía devolver. Al 5-sep, cuando se recogió,
  iba justo 80 de 80.
**Qué se decidió:**
1. **La regla no frena a nadie cuando el contrato que cambia de moto tiene un préstamo activo con esa moto** (la que
   pide prestada, o la suya cuando la devuelve). Las entregas de verdad siguen frenando igual.
2. **RLZ98H: se le quita el freno** (exigidas hoy 74 → 95). Su liquidación cuenta hasta el día en que se recogió.
3. **RML54H** (el dueño, 14-dic: «cobrarlas ahora para poder ponerle a firmar el ruedo del tiempo»): el día que el
   cliente venga a firmar se le quita el freno y la decisión «cobrar» del 9-nov, con copia completa en el historial (la
   base no deja decidir dos veces las mismas fechas, mig 203). La oficina le firma con «⏱️ Resolver tiempo guardado» el
   ruedo de las 9 semanas al final (firma + huella), y después se aplican los $221.000 a favor. Queda debiendo $909.000
   al 12-dic (+$195.000 por cada lunes sin pagar): la semana de antes de guardarla ($155.000) y las 5 desde que la
   recuperó. «Rodar por deuda» no sirve: es una vez por contrato y ya tiene el ROD-0005.
**Lo que no cambia:** ningún pago ni deuda, el ROD-0005, los 4 frenos vivos de entregas reales (DQL71I, IGC57I,
IGJ79I, IGJ80I), el motor de reparto, las pantallas.
**Lo que se ve distinto:** la RLZ98H sale en Cartera con 15 semanas y 97 días en mora (está suspendida: no va a
Recolección). Desde que se corra lo de la RML54H, esa moto pasa de «al día» a deber. La nómina no cambia lo pasado: la
plata de la RML54H se fue a deudas que eran reales; desde ahí, cada semana que complete le cuenta a su supervisor.
**Dónde vive:** `motogestion/supabase/242_prestamo_no_frena_el_cobro.sql` (copiada de la función viva con guarda y con
la prueba adentro: un préstamo no frena, una entrega sí). La corrió el dueño el lunes 14-dic a las 9:00 a. m. (día de
cobro; solo tocó un contrato suspendido). Nota en `contratos_auditoria` a nombre de FREDY. El SQL de la RML54H está en
`docs/informes-nomina/` (fuera de git, lleva el nombre del cliente). **En la base y en la 242 dice «D-110»**: ese
número lo usó al mismo tiempo la sesión de la RLI25H; la decisión es esta, la D-111. Medido después de correrla: 56
frenos, ningún préstamo ni nota de más (la prueba no dejó rastro), prueba espejo de ZALA en 0 diferencias en 363
contratos.
**Reemplaza a:** nada; corrige la regla de la mig 129.

### D-112 · 14-dic-2026 · Una marca «no coincide» puesta por error se corrige por SQL con rastro, y la visita se paga la semana de la corrección
**De dónde sale:** el dueño, 14-dic: «una visita que se confirmó mal, se le dio en no coincide cuando sí coincide». Es
la de la QBI80I (ERIKA), entregada el 21-nov.
**Qué se encontró (medido el 14-dic):** CARLOS ALVAREZ hizo la visita el 20-nov y el 25-nov marcó «✗ no coincide» en
«📍 Confirmar ubicación» (D-094). Como no documentó un sitio real, la visita quedó «por confirmar» y sus $40.000 nunca
se pagaron (no hay semanas cerradas en la app). Desde la app la marca ya no se puede cambiar:
`confirmar_ubicacion_visitador()` responde «Ya está confirmada». Desde el 19-nov se marcaron 36 entregas: 29 ✓ y 7 ✗.
Es el primer error que se reporta.
**Qué se decidió:**
1. **Se corrige solo esta marca, por SQL, y no se hace un botón.** Si vuelve a pasar, se piensa un «Corregir» solo
   para el ADMIN_PRINCIPAL que deje rastro.
2. El porqué (dueño): CARLOS revisó el GPS y la moto sí duerme en la casa que se declaró, pero oprimió el botón
   equivocado. Quién revisó y cuándo (CARLOS, 25-nov) quedan igual.
3. **La visita se paga en la semana de la corrección** (14 al 20-dic). La fecha de confirmación la puso el disparador
   de la mig 225 en el momento del SQL; no se saltó ningún candado.
4. La EYU83H (BRANDON, ✗ el 23-nov sin sitio real) se queda como está: el dueño dice que esa marca sí es verdad.
**Lo que no cambia:** la visita, la moto, la plata del contrato, ninguna otra marca y las reglas de la mig 225 (la fecha
de confirmación, una vez puesta, sigue sin poder moverse).
**Lo que se ve distinto:** en «📍 Confirmar ubicación» la QBI80I sale con ✓ y a CARLOS se le quita la tarea. Su nómina
del 14 al 20-dic pasa de $7.500 a $47.500 («confirmó dónde duerme la moto el 14 de dic»). En el historial de la
cliente, la revisión del 25-nov dice «coincide» y el 14-dic sale la nota de la corrección a nombre de FREDY.
**Dónde vive:** SQL pegado en el chat y no migración, porque toca un solo contrato. Lleva candados: que el contrato
esté como se midió, que el disparador de la 225 esté vivo, que solo cambien la marca y la fecha de confirmación, y que
la visita caiga en la semana del 14 al 20-dic. Lo corrió el dueño el lunes 14-dic a las 10:42 a. m., en horario de
cobro por decisión suya: el freno de horario lo había parado a las 10:36, y la corrección no toca plata de clientes.
Deja rastro en `contratos_auditoria` («Dónde duerme la moto (confirmación de la visita)») y una nota tipo `otro` en
`gestiones_cobro`. Comprobado en la app: el módulo, la nómina de la semana y el historial de la ficha.
**Reemplaza a:** nada.

### D-113 · 14-dic-2026 · Una liquidación cerrada SIN firma se puede reabrir para corregir la cuenta; la firmada no
**De dónde sale:** el dueño, 14-dic: «revisemos por qué a una liquidación no le sale el botón de devolverla cuando se
cerró sin firma; ya el cliente viene a hacer las cuentas y no deja devolverla». Era la LIQ-0178 de RICHARD TARRA
(NGY99I), cerrada sin firma el 12-dic para entregarle la moto a otro cliente ese mismo día.
**Qué se encontró (medido el 14-dic):** `cerrar_liquidacion()` da por pagadas las deudas, cumple los acuerdos, pone el
ahorro en cero, crea la deuda del faltante y cambia el contrato, el cliente y la lista negra, sin anotar cómo estaba
todo antes. Por eso ningún botón podía devolverla. 76 de 139 cerradas estaban sin firma (19 en los últimos 30 días):
la mig 222 no deja entregar la moto a otro con la liquidación abierta, y se cierran sin firma para no frenar la moto.
Antes se habían reabierto a mano la LIQ-0048 y la LIQ-0032 (mig 188).
**Qué se decidió:**
1. Regla del dueño: **«el que ya firmó ya firmó, solo se devuelven las que se cierran sin firma»**.
2. La LIQ-0178 se reabrió por SQL (lo corrió el dueño): volvió a «calculada» con su ahorro ($548.000) y sus deudas
   ($45.000) como antes del cierre. La moto, que ya era de otro cliente, no se tocó, y al contrato se le paró el cobro
   el 12-dic. Esa misma tarde ANGELA la corrigió y la cerró firmada (papel y pantalla) en $210.400 a favor.
3. La raíz (mig 243): al cerrar, la base guarda la foto de lo que el cierre va a cambiar (`antes_del_cierre`). Con esa
   foto, el botón «Reabrir para corregir la cuenta» (solo ADMIN_PRINCIPAL, con motivo) la devuelve a «calculada» y deja
   contrato, ahorro, deudas, acuerdos, cliente y lista negra como estaban; borra la deuda del faltante. No toca la moto,
   los pagos ni la orden de taller. Si la moto ya es de otro, al contrato le para el cobro el día de esa entrega.
4. No reabre, y dice por qué, si: está firmada; se cerró antes de la 243 (sin foto: se hace a mano, como la LIQ-0178);
   su saldo pasó a un contrato nuevo; el cliente tiene otro contrato; entraron pagos después del cierre; algo de lo que
   tocó el cierre cambió después; le abonaron a la deuda del faltante.
**Lo que no cambia:** el cierre (no se reescribió, solo se le agregó la foto), las firmadas, Anular, Cartera, el motor
y ZALA (no hay estado ni cifra nueva).
**Lo que se ve distinto:** solo para el ADMIN_PRINCIPAL. En una cerrada sin firma desde la 243, el bloque gris
«Reabrir para corregir la cuenta» (pide motivo y confirmación, como Anular). En las cerradas sin firma de antes, una
nota que dice que no tienen la foto y que se reabren a mano.
**Dónde vive:** mig 243 (`antes_del_cierre`, `trg_liquidacion_foto_antes_del_cierre`,
`liquidacion_lo_que_toca_el_cierre()`, `reabrir_liquidacion()`, con su prueba de ida y vuelta adentro);
`puedeReabrirse` y `reabrirLiquidacion` en `useLiquidaciones.ts`; el bloque en `LiquidacionesView.tsx`; 8 pruebas en
`src/utils/reabrirLiquidacion.test.ts`. El SQL de la LIQ-0178 está fuera del repo (Escritorio › 4 Cartera), porque
lleva el nombre del cliente. La 243 la corrió Claude a las 6:00 p. m., por pedido del dueño («hazlo tú mismo»): la
primera corrida, del dueño a las 5:50 p. m., se cayó al anotarse sin dejar nada (DERRAPES, 14-dic).
**Reemplaza a:** nada. No choca con lo de ELKIN («siempre contrato nuevo»): ese cliente quería seguir con la empresa.

### D-114 · 15-dic-2026 · El acta de entrega y recibo, terminada antes de publicarse: la lista en las dos pantallas y la llave siempre
**De dónde sale:** el dueño, 15-dic: «¿qué es lo del acta de entrega?» y después «¿qué podemos mejorar? hagámoslo».
Eligió las 6 mejoras propuestas («Las 6»). Para la lista no entendió la primera pregunta («como así, no entendí»); se le
explicó con la XYZ47H y un dibujo, pidió recomendación y contestó «sí, dale en ambos».
**Qué se decidió:**
1. Motos → Registrar recepción ya no guarda si una de las 6 fotos no subió: antes se la saltaba sin avisar. Las otras
   cinco ventanas del acta ya frenaban.
2. El kilometraje se escribe «14.775 km» y no «$ 14.775» (Recolección, Iniciar liquidación, Entregar la moto).
3. La llave se pregunta siempre que hay acta. Al recibir la moto prestada: «¿Devolvió la llave de la moto prestada?», y
   el papel dice «Devolvió / No devolvió la llave de la moto prestada». Esa respuesta va solo al acta: la recepción no
   la guarda, porque allá «no» quiere decir «se usó la copia» de la moto propia. En Motos, también con «Otro motivo»
   cuando la moto tiene contrato activo. Responde la pregunta abierta del 7-nov.
4. La lista de actas de cada contrato va en las dos pantallas: Contratos → «📎 Documentos del contrato» y la ficha del
   cliente → Documentos (un recuadro por contrato). Es un solo componente. Cada acta dice placa, número, qué pasó y
   cuándo y cómo terminó la firma (Firmó / Se negó / Otra persona / No había nadie / Anulada), con Ver y Descargar.
   Las anuladas siguen a la vista con su motivo. Si un acta quedó sin PDF, «Generar el PDF» lo arma. Lo que cada quien
   ve lo pone la base (mig 216): el SUBADMIN, solo las de sus motos.
5. La frase de D-066 punto 5 entra en el acta de entrega del contrato, junto al párrafo de la firma: «Se entrega en
   arrendamiento con opción de adquisición. Desde este momento y hasta que la devuelva, la moto queda bajo su tenencia y
   su responsabilidad.» Solo en los contratos que se firmen de ahí en adelante; las 10 condiciones no cambian.
6. Muestras con datos inventados de las 8 clases de acta más la del contrato, para que el abogado lea el texto antes
   del primer uso, con 4 preguntas: la opción de adquisición que el contrato no menciona, la huella del registro, el
   acta sin firma y el apartado de responsabilidad.
**Lo que no cambia:** los candados de la base (mig 216), el texto del acta (versión 1), la copia del cliente, el cierre
del préstamo y el cobro del alquiler de la prestada, las 10 condiciones del acta del contrato y las actas de contratos ya
firmados.
**Lo que se ve distinto (cuando se publique):** la pregunta de la llave en «Devolver la moto prestada» y en Motos con
«Otro motivo»; «km» en tres campos; el aviso «No se pudieron subir N foto(s)» en Motos; la sección «Actas de entrega y
recibo» en las dos pantallas; la frase nueva en el acta de entrega de los contratos nuevos.
**Quedó por fuera:** «anular y hacer otra» (la base ya deja anular, pero no hay botón), el acta al entrar y salir del
taller (parte 2 del taller de Johan) y el manual de uso.
**Dónde vive:** rama `trabajo/acta-entrega-recibo` (46992b6, en GitHub), ya junta con `main`. `ActasDelContrato.tsx`;
`armarYSubirPdfActa()` en `useActaVehiculo.ts` (sacada del hook sin cambios); `etiquetaFirmaActa()` y
`textoLlave(…, motivo)` en `actaVehiculo.ts`, con sus pruebas; `MoneyInput` con `unidad="km"`. Las muestras están
fuera del repo: Escritorio › Club Moteros - Documentos › 3 Formatos para clientes › 2026-12-15 Muestras de las actas
para el abogado.
**Falta:** que el dueño diga si se publica ya o después de que el abogado lea las muestras.
**Publicada el 15-dic, en la tarde:** el dueño eligió «Publicar ya», antes de que la lea el abogado. Si el abogado pide
cambios, el texto nuevo vale para las actas que se firmen de ahí en adelante: las ya firmadas no se editan.

### D-115 · 17-dic-2026 · El acta: al entregar la moto firma el cliente o su acompañante; al recogerla no es obligatorio, y con «No había nadie» bastan 5 fotos y se dice dónde estaba
**De dónde sale:** el dueño, 16-dic: «que solo sea obligatoria la firma al momento de entregarla pero al momento de
retenerla que no sea obligatorio», porque a veces la traen otras personas o la dejan abandonada. Sobre quién firma al
entregar: «o el conductor o el acompañante». Para la 6.ª foto eligió «la opción a» (con «No había nadie» bastan 5).
El 17-dic aprobó el plan con las 6 mejoras («b si con todas») y pidió el ejemplo en gris en la línea nueva.
**Qué se decidió:**
1. **Al entregar** (la moto sale: devolverle su moto o prestarle una) solo hay dos opciones: «El cliente firma» o
   «Firma la acompañante, NOMBRE». La segunda sale solo si el cliente tiene acompañante registrada (nombre de 3 letras
   o más). Se quitan «se negó», «otra persona» y «no había nadie». Sin una de las dos firmas, la moto no se entrega.
2. **Al recibir** quedan las 4 opciones de antes (firma / se negó / otra persona / no había nadie).
3. Cuando firma la acompañante, el acta dice que la recibe ella «en nombre de» el cliente; lleva su nombre y cédula, y
   la huella que ella dejó al registrarse (`clientes.acompanante_huella_url`). La copia de WhatsApp dice a quién se le
   entregó.
4. **«No había nadie»:** la foto «Persona + moto» no hace falta (bastan 5) y es obligatorio escribir «¿Dónde
   encontraron la moto?», con el ejemplo en gris «Parqueada frente a la tienda de la calle 30, sin nadie, con la llave
   puesta». Vale en las 4 ventanas que reciben la moto (Recolección, Iniciar liquidación, Devolver la prestada y Motos →
   Registrar recepción).
5. La base lo cuida (mig 245): `persona` admite `acompanante`; firma el cliente o la acompañante, nadie más; la
   acompañante solo aparece firmando y con nombre; y un candado al guardar rechaza la entrega sin firma con la frase
   «Una moto no se entrega sin la firma del cliente o de su acompañante». La prueba va adentro (7 casos) y se deshace.
6. Lo de «dónde estaba» lo exige solo la app, no la base: así quien tenga la app vieja abierta no queda trabado.
**Orden:** primero se corre la 245 y después se publica la app (con la app nueva y la base vieja, la firma de la
acompañante fallaría al guardar).
**Lo medido antes (17-dic):** 4 actas en total, una de entrega y firmada; ninguna entrega sin firma. De 318 clientes
activos, 280 tienen acompañante (192 con huella); los 38 que no, solo ven «El cliente firma».
**Lo que no cambia:** las actas ya guardadas, el recibo (sus 4 opciones), las 6 fotos de las ventanas de entrega, las
funciones de la 216 (`acta_vehiculo_nace`, `_no_se_cambia`, `_no_se_borra`) y los permisos.
**Lo que se ve distinto:** al entregar salen 1 o 2 opciones en vez de 4; al cambiar de opción se borra la firma ya
dibujada (también al recibir: si pasa de «firma» a «se negó» y vuelve, hay que firmar otra vez); con «No había nadie»
sale la línea de «dónde» y la etiqueta dice «5 fotos»; el texto del acta va en la versión 2.
**Falta:** que el abogado lea el párrafo de la acompañante y el de «dónde la encontraron» (son nuevos; las muestras
del 15-dic no los tienen). El instructivo del equipo ya dice la regla nueva (páginas 3, 4 y 6).
**Dónde vive:** `opcionesDeFirma()`, `faltaParaGuardar()`, `textoActa()` y `filaNuevaActa()` en
`src/utils/actaVehiculo.ts`; `fotosQueFaltan()` en `FotosAngulos.tsx`; `SeccionActa.tsx`; `useActaVehiculo.ts`;
`245_acta_firma_al_entregar.sql`.
**Corrida y publicada el 17-dic:** el dueño corrió la 245 a las 11:16 a. m. (la pantalla de Supabase mostró después un
error del traductor de Chrome, pero la migración quedó anotada y su prueba de adentro pasó); la app se publicó
enseguida. Un minuto antes, WILINTON MORA (SUBADMIN) hizo el acta N.º 5 con la app de antes: vuelta de una moto
prestada con «No había nadie», con PDF y ubicación. Es la primera acta de un SUBADMIN.

### D-116 · 17-dic-2026 · La nómina: cerrar una semana no vuelve a pagar lo ya cerrado, la ZIB64G se le cuenta a CARLOS ALVAREZ, y se cierra y se paga con el papel firmado
**De dónde sale:** la revisión de la nómina que pidió el dueño el 16-dic («verificar que las nóminas de todos estén
bien… un punto en particular de la nómina del sr Carlos»). El 17-dic: «debemos ya cerrar esta semana así sea de manera
manual sin las firmas, aunque ellos firman un documento real, y con esa evidencia y la cifra que marca la app quedan
para futuros análisis, comparaciones y ajustes». Aprobó el plan («Sí, el plan») y pidió hacerlo después del acta
(«Sí, después del acta»).
**Lo que se encontró (medido el 17-dic con la flota entera):**
1. **Cerrar una semana pagaba dos veces.** Desde D-057, lo que se confirma DESPUÉS de cerrar la semana en que pagó el
   cliente pasa a la semana de la confirmación. Pero la cuenta no miraba la HORA del cierre: también movía lo
   confirmado ANTES de cerrar, que el cierre ya había congelado. Si se cerraba hoy la semana del 7 al 13-dic, la del 14
   al 20 repetía 41 pagos: $277.500 (ARIZA $146.250 · BRANDON $56.250 · ALVAREZ $30.000 · ALFONSO $30.000 · LUMAR
   $15.000). Cerrando cada miércoles desde el 26-oct habrían sido $1.155.000. Nunca pasó: no hay ninguna semana cerrada.
   El libro de asignaciones (D-061) no lo tapa: decide QUIÉN cobra, no CUÁNDO.
2. **La ZIB64G no le sumaba a nadie.** Es un contrato con 111 semanas de antes de la app y 28 corridas: la cuenta
   descartaba la semana antes de sumarle las corridas, y cada pago salía como «no pagó». A CARLOS ALVAREZ le faltaban
   $48.750 del 2-nov al 13-dic y $45.000 de antes del 26-oct. Es el único contrato de la flota que cambia.
**Qué se decidió:**
1. Un pago queda en la semana en que pagó el cliente si la semana llenada entró ANTES de la hora del cierre de ese
   supervisor; solo lo que entra DESPUÉS pasa a la semana de la confirmación (`cierreEn` · `cierreEnSegun()`).
2. Las semanas corridas se suman antes de descartar las semanas de antes de la app.
3. **Cerrar y pagar «en papel»:** en las dos ventanas (cerrar la semana y el pago del 15 y el 30) se elige «¿Dónde
   firmó? En la pantalla / En el papel». En papel no hay firma en pantalla: la foto del papel es obligatoria y, al
   cerrar, se anota «¿Cuánto dice el papel?» (ya viene puesta la cifra de la app). Las dos cifras quedan guardadas, y
   si no coinciden la semana lo dice («Papel firmado: $ X · la app: $ Y · diferencia de $ Z»).
4. La base lo cuida (mig 246): un cierre en papel sin foto o sin cifra no entra; un pago sin firma ni foto no entra;
   `registrar_pago_nomina` acepta la foto en lugar de la firma. La 246 solo cambia la función si es la misma que dejó
   la 208 (huella), y trae su prueba adentro (4 casos) que se deshace sola.
**Orden:** primero se corre la 246 y después se publica la app (sin la 246, «En el papel» fallaría al guardar; la
firma en pantalla funciona igual con o sin ella).
**Lo medido antes (17-dic):** `nomina_cierres` y `nomina_pagos` vacías. Semana del 7 al 13-dic en pantalla:
$2.736.250 antes y $2.743.750 después (los $7.500 de la ZIB64G).
**Lo que no cambia:** el valor de cada renglón, el libro de asignaciones, la evaluación de supervisores, Cartera, el
motor de pagos, ZALA, los cierres y pagos ya guardados (no hay), quién puede cerrar o pagar, y que no se editan ni se
borran.
**Lo que se ve distinto:** CARLOS ALVAREZ gana la ZIB64G en sus semanas; las ventanas de cerrar y de pagar tienen el
«¿Dónde firmó?»; la semana cerrada en papel dice «firmada en papel».
**Sin arreglar, para decidir:** (a) el aviso amarillo «la diferencia va en la próxima» es falso: no la suma en
ninguna; (b) las semanas viejas se recalculan con el estado de HOY (la cuota del convenio solo si hoy está
Suspendido, la visita y el referido se pierden si el contrato se canceló, la moto de hoy); (c) la retención se traga
los cobros de esa moto en esa semana aunque los haya hecho otro supervisor (sin medir); (d) `cajas_llenadas.fecha` se
guarda con la fecha de Londres (UTC). Y los $45.000 de CARLOS de antes del 26-oct.
**Dónde vive:** `ubicar` en `nominaSemanaDetallada` (`src/utils/nominaCobradores.ts`), `cierreEnSegun()` en
`src/utils/corteNomina.ts`, `ReportesView.tsx`, `ModalCerrarNomina.tsx`, `ModalPagoNomina.tsx`, `DondeFirmo.tsx`,
`useNominaCierres.ts`, `useNominaPagos.ts`, `useCajasLlenadas.ts`; `246_nomina_firmada_en_papel.sql`.
**Corrida y publicada el 17-dic:** la primera corrida de la 246 la frenó su propia guarda sin tocar nada: la función
de pago viva era la de la 208 sin una línea de comentario (se agregó al archivo después de correrla; hace lo
mismo). Con la huella de la viva, el dueño la corrió antes del mediodía (las 6 comprobaciones bien, la prueba de
adentro pasó) y la app se publicó a las 11:48 (3b23c0f); a las 11:51 producción ya servía «¿Dónde firmó?».

### D-117 · 21-dic-2026 · La nómina: las semanas del 30-nov y del 7-dic se cierran y se pagan sin la firma de los supervisores, por única vez
**De dónde sale:** el pedido del dueño del 21-dic, «hacer o cerrar la semana de nómina» (tablero, punto «18-dic:
RETOMAR AQUÍ»). Las dos semanas ya se habían pagado en efectivo el viernes 18-dic con el Excel, sin cerrarlas en la
app. El dueño: «y si lo cerramos esta vez sin firma ni foto, solo para ya dejar cerrado y seguir bien de aquí en
adelante»; «se les pago a todos menos a alfonso»; «la excepción solo sera por esta vez». Y para hacerlo: «Hacelo vos».
**Qué se decidió:**
1. Las 2 semanas de los 6 supervisores se cierran «en el papel» (12 cierres) y se registra el pago a 5 (todos menos
   ALFONSO ALARCON RAMIREZ, a quien no se le ha pagado: se le paga con su firma de recibido).
2. Como no hay papel firmado por los supervisores, la foto de cada cierre y de cada pago es una **constancia del pago
   del 18-dic**, hecha el 21-dic, que lo dice en rojo: sin firma de los supervisores, por única vez y por decisión del
   dueño. Está en `Escritorio › Club Moteros - Documentos › 1 Nómina › 2026-12-21 Cierre de las semanas del 30-nov y
   7-dic`.
3. En «¿Cuánto dice el papel?» va lo que se pagó con el Excel del 18-dic. Así quedan guardadas las dos cifras.
4. **Desde la semana del 14-dic se cierra y se paga con firma** (en pantalla, o el papel firmado con su foto).
**Las cifras (la app congeló las del 21-dic; entre paréntesis, el Excel del 18-dic):**
- 30-nov: ARIZA $843.750 ($847.500) · ALVAREZ $573.750 · WILINTON $480.000 ($487.500) · BRANDON $413.750 ·
  LUMAR $266.250 · ALFONSO $11.250. Total $2.588.750.
- 7-dic: ALVAREZ $647.500 · ARIZA $636.250 ($625.000) · WILINTON $480.000 ($487.500) · LUMAR $442.500 ·
  BRANDON $301.250 · ALFONSO $255.000. Total $2.762.500.
- Pagos registrados: ARIZA $1.480.000 · ALVAREZ $1.221.250 · WILINTON $960.000 · BRANDON $715.000 · LUMAR $708.750:
  **$5.085.000** en la app. Lo entregado el 18-dic fue **$5.100.000**: los $15.000 de WILINTON (abajo).
**Por qué la app y el papel no dicen lo mismo (medido el 21-dic):**
- WILINTON −$15.000: la IEW48I se liquidó el 19-dic y el contrato quedó Cancelado. La nómina descarta todas las
  semanas de un contrato cancelado, también las viejas sin cerrar (`nominaCobradores.ts`, el `continue` de
  `c.estado === "Cancelado"`), y borró su prorrateo del 30-nov y su semana del 9-dic. Eran trabajo real y estaban
  bien pagados.
- ARIZA −$3.750: la IEW60I firmó un acuerdo nuevo el 19-dic y su semana del 23 al 29-nov pasó a contar «a tiempo» en
  la semana del 23-nov. Lo pagado estaba bien.
- ARIZA +$11.250: la IGC34I ($3.750) y la RLT68H ($7.500) pagaron el 13-dic y la oficina las anotó el 19-dic. **Se le
  deben y van a mano el 30-dic.** El 18-dic se le dieron $7.500 a mano por la IGC57I.
**Medido después (21-dic, 11:30 a. m.):** 12 cierres sin repetir, todos «en papel» con la constancia y sin firma; 5
pagos con fecha 21-dic, cada uno igual a la suma de sus cierres; ningún cierre pagado dos veces; sin pagar solo las
2 de ALFONSO ($266.250). La semana del 14 al 20-dic quedó igual que antes de cerrar (los mismos 309 renglones, ninguno
nuevo ni perdido) y no se movió el total de ninguna de las 6 semanas que muestra la app.
**Lo que no cambia:** la app, la base, las reglas de la nómina (D-116) y las semanas del 26-oct al 23-nov, que
siguen sin cerrar.
**Para el 30-dic:** ALFONSO, $266.250 de estas dos semanas, más su semana del 14-dic, con firma. ARIZA, $11.250 a mano.
El efectivo de la IGC55I ($22.000, ARIZA), si se confirma después del cierre, entra en la semana abierta.
**Sin arreglar, para decidir (código, sin plan):** (a) un contrato que se cancela borra sus semanas viejas sin cerrar
de la nómina; (b) un acuerdo nuevo cambia cómo cuentan semanas viejas. Las dos mueven cifras ya pagadas en papel.
**Dónde quedó:** `nomina_cierres` y `nomina_pagos` (observación de cada uno); la constancia, en el Escritorio.

### D-118 · 21-dic-2026 · Cartera: el ADMIN_PRINCIPAL y el ADMIN filtran TODA la Cartera por supervisor
**De dónde sale:** el pedido del dueño «filtrar la cartera por supervisor» (19-dic; ya estaba en PENDIENTES desde el
13-nov como «Filtro por supervisor y por grupo en Cartera»). Hasta hoy existía a medias: solo se ponía desde Reportes
(«Abrir en Cartera» de un cobrador) y solo cambiaba la lista «Todos».
**Qué se decidió (pregunta por pregunta, 21-dic):**
1. **Quién lo ve:** «solo en el usuario principal y el del administrador» (ADMIN_PRINCIPAL y ADMIN).
2. **Qué filtra:** toda la Cartera: los 4 números de arriba, los contadores, «Todos», «Para hacer hoy», «Por
   confirmar» e «Historial». Es ver la Cartera como la ve ese supervisor.
3. **«Sin supervisor»:** sí, al final de la lista (ese día, 11 contratos: 3 activos y el resto retenidos).
4. **Cuánto dura:** mientras se está en Cartera; al salir a otra pantalla y volver, arranca en «Todos». Con la franja
   «👤 Viendo la cartera de NOMBRE · N contratos ✕» siempre visible, para que nadie lea «En mora 12» como si fuera toda
   la empresa (la mejora la propuso Claude y el dueño la eligió).
5. **Decididas por Claude dentro del plan aprobado:** (a) quien llega filtrado desde Reportes sin ser ADMIN (ANGELA)
   ve la franja y la puede quitar, pero no tiene la lista para elegir; (b) en «Para hacer hoy», las visitas pendientes
   son las asignadas a ese supervisor («Sin supervisor»: las que no tienen a nadie); (c) «Historial» y «Por confirmar»
   toman el supervisor de HOY de la moto del contrato: no es la nómina, que usa el libro de asignaciones.
**Cómo funciona:** el supervisor de un contrato es el de su moto (`motos.subadmin_id`), el mismo ancla de `useScope()`
para el SUBADMIN (`src/utils/supervisorCartera.ts`, con su prueba). Lo que se muestra sale de `resumenVista`;
`resumenContratos` sigue completo para el detalle, el «+» (registrar pago) y el cobro en campo, que buscan en toda la
cartera aunque el filtro esté puesto. El filtro de grupo sigue como estaba (solo la lista) y se combina con este.
**Qué se tocó de lo que ya había:** el chip «NOMBRE · quitar» que salía al venir de Reportes se cambió por la franja,
y ese filtro ahora cambia toda la Cartera, no solo la lista. El rótulo de arriba de Cartera ya no dice el nombre del
cobrador (lo dice la franja; si no, al cambiarlo dirían dos nombres distintos). **No se tocó:** las cuentas de plata
(`loQueDebe`, `cicloPago`, el motor), la base (sin migración), ZALA (no hay estado ni cifra nueva), el SUBADMIN y la
SECRETARIA (no ven la barra) ni el filtro de grupo.
**Medido en la app (21-dic, sesión del dueño, 375 px):** pasando por los 6 supervisores y «Sin supervisor», la suma
de cada cifra da exacto la de «Todos»: contratos 371, Para hacer hoy 307, Por confirmar 5, Pagan hoy 292, Gabela 2,
Mora 77, Retenidos 41, Convenio 124, Empalme 102 e Historial 8.439 pagos. La franja cabe en 375 px sin correr la
página (con el nombre más largo se recorta el nombre y la cuenta se ve). El «+» encuentra la IGC36I (de LUMAR) con
el filtro en BRANDON. De día y de noche. tsc, 1.457 pruebas (7 nuevas) y build en verde.
**Queda abierto:** que el filtro de GRUPO también cambie los números y «Para hacer hoy» (propuesto como mejora aparte
el 21-dic; el dueño eligió no meterlo).

### D-121 · 23-dic-2026 · La nómina: las 5 semanas viejas (26-oct al 23-nov) también se cierran sin firma
*(D-119 y D-120 están en sus ramas, sin publicar.)*
**De dónde sale:** al cerrar las del 30-nov y 7-dic (D-117) quedaban abiertas las 5 anteriores, ya pagadas en papel. El
18-dic el dueño había dicho dejarlas sin cerrar; el 21-dic lo cambió: eligió cerrarlas «sin firma, con una constancia».
Es la **segunda excepción**; desde la semana del 14-dic se cierra y se paga con firma.
**Qué se decidió:**
1. Cerrarlas «en papel» con la constancia de foto. En «¿Cuánto dice el papel?» va la misma cifra de la app, dicho en la
   observación: no hay papel completo de esas semanas.
2. Anotar un pago por supervisor con la nota de que **no se entregó plata**. Sin eso, el 30-dic la app los ofrecía otra vez.
3. Las cifras se movieron dos veces entre que se aprobaron y se cerraron. El 23-dic el dueño eligió cerrar «con lo que
   diga la app», parando si a un supervisor le cambiaba más de $20.000. Lo más que cambió fue $3.750.
**Las cifras (26-oct · 2-nov · 9-nov · 16-nov · 23-nov):**
- ARIZA 698.750 · 680.000 · 563.750 · 733.750 · 1.003.750 = $3.680.000
- ALVAREZ 563.750 · 606.250 · 463.750 · 622.500 · 726.250 = $2.982.500
- BRANDON 756.250 · 512.500 · 497.500 · 378.750 · 315.000 = $2.460.000
- LUMAR 457.500 · 395.000 · 320.000 · 262.500 · 536.250 = $1.971.250
- WILINTON (desde el 2-nov) 302.500 · 401.250 · 380.000 · 437.500 = $1.521.250
- JOHAN (solo 26-oct) 70.000. **Total: 25 cierres y 6 pagos por $12.685.000.**
**Por qué se movían:** la nómina cuenta las semanas viejas con la moto que el contrato tiene HOY, no con la que tenía ese
día. El 21-dic volvieron dos prestadas: la IGC58I (tenía la DQG97I) le devolvió $7.500 por semana a WILINTON, y la RLT86H
(tenía la RML43H) le quitó $3.750 a él y le sumó $3.750 a ARIZA. La del 2-nov de ARIZA ya estaba cerrada: quedó con $7.500
de más, escrito en su pago.
**Medido después (23-dic, 1:15 p. m.):** 37 cierres y 11 pagos en total; ninguno repetido, ningún cierre pagado dos veces;
sin pagar solo los 2 de ALFONSO ($266.250). Las semanas del 14 y del 21-dic quedaron iguales (339 y 115 renglones).
**Diferencias conocidas con el papel:** ARIZA −$70.000 (IEW48I) y ALVAREZ −$70.000 (QCG99I), visita y referido borrados al
liquidarse el cliente; LUMAR, en PRADERA del 9 al 29-nov, $696.250 en la app y $692.500 en el papel.
**Queda abierto:** (a) la semana del 30-nov ya pagada le dio a ARIZA $7.500 de la DQG97I (pago del 1-dic) que eran de
WILINTON (IGC58I). ✅ **El dueño decidió el 23-dic dejarlo así** («No, dejalo así»): no se le descuenta a ARIZA ni se le
da a WILINTON. (b) Tercer defecto que mueve semanas viejas, junto a los dos de
D-117: los préstamos. Sin plan.
**Lo que no cambia:** el código, la base y las reglas de la nómina.

### D-119 · 21-dic-2026 · Devolver la prestada no deja la moto propia «con el cliente» si sigue en el taller
*(Se escribió el 21-dic en su rama; se publicó el 23-dic por pedido del dueño («publicalo»), después de la D-121.)*
**De dónde sale:** el dueño pidió revisar las cuentas de la IGC58I y vio que la moto «sale como entregada o en la
calle» estando en la empresa. A las 4:05 p. m. el supervisor recibió la prestada DQG97I (acta N.º 29, con firma y
fotos) y «Devolver» marcó la IGC58I «Asignada», aunque su orden de taller «Daño en el motor» (7-dic) seguía en
«Pendiente». Medido ese día: pasó en 8 de los 30 préstamos que ha habido. Pedido del dueño: «debemos dejar arreglado que
no pase más». Eligió el arreglo A («Sí, hágalo así»).
**Qué se decidió:** «Devolver» sigue recibiendo la prestada el día que el cliente la trae, para que el alquiler deje de
correr. La moto propia queda «con el cliente» solo si ya está lista:
- si tiene una orden de taller que no está «Finalizado», queda «en taller» (`Mantenimiento`). Cuando el taller aprieta
  «Finalizar», pasa sola a «Asignada», porque el contrato activo ya apunta a ella. Eso ya lo hacía `finalizarProceso`;
- si está en Fiscalía, Tránsito o Garantía, se queda así. `prestarReemplazo` ya respetaba esos estados.
La ventana lo avisa en amarillo antes de confirmar («La IGC58I todavía está en el taller (orden…, desde el…)… se queda
sin moto hasta que el taller le dé salida») y ya no dice «recupera su moto» cuando no es cierto.
**Descartado:** no dejar devolver hasta que el taller suelte la moto, porque el alquiler seguiría corriendo con la
prestada ya en la empresa. También un candado en la base: el 21-dic había 2 órdenes olvidadas (RLZ91H desde el 25-sep,
IEW98I anotada dos veces) y ese candado frenaría entregas reales.
**Cómo funciona:** `estadoPropiaAlDevolver()` y `ordenTallerAbierta()` en `src/utils/prestamoReemplazo.ts`, con su
prueba. Las usan `devolverReemplazo` (`usePrestamos.ts`), que lee el taller y la moto ANTES de escribir nada y, si no
puede leerlos, no adivina: corta y la ventana ofrece reintentar, y `ModalDevolverReemplazo`.
**Qué se tocó de lo que ya había:** solo el estado en que queda la moto propia al devolver, y dos frases de la ventana.
**No se tocó:** el alquiler (`cuentaAlquiler`, la deuda que se crea), el cambio de placa del contrato, «Finalizar» del
taller, el rodar ni nada de plata. No hay migración. ZALA no cambia: «Mantenimiento» ya existía y dice «en taller».
**Medido (21-dic, sesión del dueño, 375 px, préstamo fingido SOLO en la pantalla sobre la IGC58I real, sin confirmar):**
sale el aviso amarillo con «Daño en el motor, desde el 7/12/2026», la frase «recupera su IGC58I» desaparece y no se
sale de la ventana. Después se quitó el truco y se midió que la base no cambió. Los 4 préstamos activos de ese día
tienen su moto propia con la orden abierta. tsc, 1.462 pruebas (7 nuevas) y build en verde.
**La IGC58I de ese día:** el dueño dijo que ya está lista y se la entregan. No hace falta SQL: el taller aprieta
«Finalizar» en la orden y queda con el cliente.
**Queda abierto (mejoras aparte, sin aprobar):** el mismo chequeo en «✓ Entregar moto» de las retenidas (trampa de la
XZO72H); el P0 de esa misma ventana (no pregunta el día real de la devolución y cobra mínimo 1 día); y el botón sigue
diciendo «✓ Devolver (salió de taller)».

### D-122 · 23 y 29-dic-2026 · La nómina: la retención paga UNA semana, la prestada va a la moto propia y nada se paga dos veces
*(D-120 está en su rama, sin publicar.)*
**De dónde sale:** el 23-dic el dueño preguntó cómo cuenta la nómina los ruedos, los ajustes y la retención de una moto
que se entrega la misma semana sin el pago completo. El análisis encontró 7 huecos. Su lógica de la retención: «se paga
10.000 por la gestión y se paga los 7.500 la semana como si el cliente la hubiera pagado […] no se le pagan dos veces si
ya se le pagó con la retención». Revisó las reglas una por una y aprobó el plan («Sí, hazlo»).
**Qué se decidió (rige desde la semana del 14-dic; las nóminas cerradas no se tocan):**
1. La retención vale $10.000 por retener + $7.500 por **la semana más vieja** que el cliente debía en ese instante. Esa
   semana sale en $0 cuando el cliente la pague, con la nota «ya se pagó con la retención del …».
2. Lo demás que pague el cliente se le paga aparte al supervisor cuando lo complete (a tiempo $7.500, atrasada $3.750).
   Se quita la regla vieja de que la retención se tragaba todo lo que el cliente pagaba esa semana.
3. Retenerla otra vez por la misma semana: $10.000.
4. (29-dic) «Si ya le pagaron la semana esa, solo 10; y si no, completo»: si el cliente no debía ninguna semana, o si
   esa semana ya se le pagó al supervisor en una nómina cerrada, la retención vale $10.000.
5. (29-dic, «En $0») Una retención de antes del 14-dic, ya pagada a $17.500, también cubre su semana (si el cliente no
   debía ninguna, la que seguía): esos $7.500 no se pagan dos veces.
6. «Rodar todo» no cambia: rodar no es pagar. Las semanas que esperaban la cuota no se pagan; las del final, cuando el
   cliente las pague.
7. Moto prestada: la semana del contrato es del supervisor de la **moto propia** del cliente, con su placa, igual que la
   plata (`motoDelPortafolio`, regla del 30-jul). La prestada sale en el reverso de quien la tiene: «Está prestada al
   cliente de la X: lo que él paga se le cuenta a esa placa».
8. Candado: una semana que salió con plata en una nómina cerrada no se vuelve a pagar. Sale en $0 con «ya se le pagó en
   la nómina de la semana del …».
9. Desde la semana del 14-dic, por elección del dueño (se recomendaba la del 21-dic).
**Cómo funciona:** `nominaSemanaDetallada()` en `src/utils/nominaCobradores.ts` (`DESDE_D122`, `VENTANA_NOMINA_DIAS` =
84 días y el tipo nuevo `ya_pagada`). Cada renglón guarda ahora su contrato y su semana (`contratoId`, `caja`); los
cierres de antes del 14-dic no los traen y no frenan nada. Reportes lee los préstamos y los renglones de los cierres
desde el 14-dic (`useRenglonesCerrados`, unos 70 KB por semana) y no deja cerrar mientras no estén. Para saber qué
debía el cliente al retenerlo, la semana que llenó un acuerdo cuenta como al día desde el día del acuerdo (DPU60I:
retenida el 27-dic, acuerdo del 28: la debía). Una retención de más de 84 días antes de la semana vale $17.500 y no
cubre nada, como antes.
**Qué se tocó de lo que ya había:** cuánto vale la retención y la regla de que se tragaba la semana (solo desde el
14-dic); a quién va la semana de un cliente con moto prestada; el total de retenciones del desprendible (ahora suma lo
que vale cada una, no N × $17.500); los textos de «cómo se paga» del desprendible y de Reportes → Equipo.
**No se tocó:** el cobro al cliente, Cartera, el reparto de los pagos, la Caja, ZALA, la base (no hay migración) ni las
nóminas cerradas.
**Puede verse distinto:** renglones grises en $0, «Semana ya pagada», con su nota; retenciones de $10.000 con su nota;
la semana de un cliente con moto prestada en la hoja de otro supervisor.
**Medido (29-dic, sesión del dueño, el cálculo viejo contra el nuevo con los mismos datos):** semana del 14 al 20-dic
$3.146.250 → $3.123.750 (ALVAREZ −11.250, LUMAR −11.250, ARIZA +3.750, WILINTON +3.750; «sin supervisor» −7.500 por la
RLZ98H, prestada al cliente de la DQL78I, que es de ARIZA). Semana del 21 al 27-dic $2.890.000 → $2.886.250 (ALVAREZ
+3.750, WILINTON −7.500). Ninguna retención de $10.000 en las dos. Cada diferencia se revisó placa por placa. tsc,
1.494 pruebas (32 nuevas en `nominaD122.test.ts`, 5 escritas antes del cambio) y build en verde.
**Queda abierto:** la «retención en campo» con multa y firma del cliente, para que nadie ponga multas sin hacer la
gestión (para otra sesión); «Inmovilizar» no pregunta si la moto la trajo el cliente (DPU60I).

### D-123 · 30-dic-2026 · Bono de fin de año de los supervisores: por moto, según el % de semanas pagadas cada mes
*(Pago de una sola vez, aparte de la nómina. No hay código ni migración: se midió con la sesión del dueño, solo lectura.
D-120 sigue en su rama, sin publicar.)*
**Pedido del dueño:** «sacar un cálculo según la gestión de los supervisores a lo largo del tiempo»; «es un bono de fin
de año que se les va a dar». Cerró cada punto de la regla uno por uno y eligió «a) Como la nómina».
**Qué se decidió:**
1. Se paga **por moto**, según el cumplimiento del mes: menos de 60 % → $0 · 60 % a menos de 80 % → $3.000 · 80 % a
   menos de 90 % → $4.000 · 90 % a 100 % → $5.000. El % del mes se lee con un decimal (punto 7).
2. Cada semana (lunes a domingo) se miran las motos que tenían que pagar su semana y cuántas la pagaron completa y a
   tiempo. El mes es el promedio simple de sus semanas (el % y el número de motos); la semana va al mes donde cae su
   jueves. Pago del mes = motos promedio × valor por moto. Cada mes se paga aparte y el bono es la suma.
3. «Pagó su semana» se cuenta **igual que en la nómina**: la semana y la cuota del acuerdo van juntas, cuenta el día en
   que el cliente pagó aunque la oficina lo registre después, y la semana que se cubrió con un acuerdo (sin plata) no
   cuenta como pagada.
4. No entran en la cuenta (ni suman ni restan): motos retenidas o guardadas, semanas rodadas al final, contratos
   diarios, semanas en que no le tocaba pagar, motos que cambiaron de supervisor esa semana y motos sin supervisor
   seguro.
5. Empieza el 24-ago: antes del 22-ago el sistema no anotaba qué semana pagaba cada cliente. La semana del 24 al 30-ago
   es una cuenta aparte y se muestra junto a septiembre.
6. Al supervisor que entró el 30-nov no se le cuenta su primera semana: solo 2 motos tenían que pagar.
7. Un mes de un supervisor dio 59,9999 %. Con un decimal se lee 60,0 %, y el dueño decidió pagarlo («Sí, pagarle
   $111.750»). Desde ahí el % del mes se lee con un decimal; ningún otro mes cambió de escalón.
**Resultado (medido el 30-dic a las 7:10 p. m., semanas hasta el 27-dic):** total **$2.864.967** entre los 6
supervisores; 4.297 semanas de moto revisadas y 3.074 pagadas. El detalle por supervisor, mes por mes y placa por
placa, está en el PDF que se le entregó al dueño (no se versiona).
**Cómo se calculó:** con `nominaSemanaDetallada()` de `src/utils/nominaCobradores.ts`, corrida en el navegador semana
por semana con los mismos datos de la nómina. Los datos quedaron en un archivo con huella SHA-256, y el programa que
hace el PDF comprueba la huella y los totales antes de imprimir.
**Qué se tocó de lo que ya había:** nada. No cambia la nómina, ni el cobro, ni la base.
**Queda abierto:** nada. Es un pago de una sola vez; si se vuelve a dar, se mide otra vez con la misma regla.

## D-124 · 31-dic-2026 · La recolección se guarda toda o no se guarda nada (caso DQL71I)
*(Migración 248 y la ventana de recolección, en la rama `claude/bold-villani-aeac73`. D-120 sigue en su rama, sin
publicar.)*
**El caso:** el 31-dic a las 09:48 CARLOS ARIZA recolectó la DQL71I. La ventana guardaba por pasos sueltos (recepción →
gestión → suspender el contrato → multa → lavada) y algo se cortó después de la gestión: quedaron la recepción y la
gestión, pero el contrato siguió Activo y la moto Asignada, sin multa, lavada ni acta. Lo intentó tres veces (09:48,
09:52 y 09:58): el candado de la recepción (mig 204, 30 minutos) frenó las dos últimas, porque cada intento empezaba
otra vez desde la recepción. Medido: de 234 recepciones por retención o liquidación desde el 1-oct, es la única que
quedó así, y en la nómina de ARIZA la retención cuenta una sola vez ($17.500).
**Pedido del dueño:** «no veo corrección para que no vuelva a pasar». Eligió: «Solo la recolección — arreglo la ventana
que falló y anoto las otras 4 en el tablero para después». La DQL71I se completa por SQL (lo corre el dueño).
**Qué se decidió:**
1. La recolección por mora es **una sola operación de la base** (`registrar_recoleccion`, mig 248): los mismos pasos,
   en el mismo orden y con los mismos valores ($30.000 de multa, $15.000 de lavada), pero si uno falla no queda nada.
2. El número de la recepción lo pone la ventana al abrirse. Si se corta la señal después de guardar y se vuelve a
   tocar el botón, la base contesta «ya estaba» y no repite nada. Las fotos ya subidas no se vuelven a subir.
3. Recolecta quien podía hacerlo hasta hoy: con el permiso «recolectar_moto» y siendo ADMIN, ADMIN_PRINCIPAL o
   SECRETARIA, o SUBADMIN con la moto a su cargo. Solo contratos Activos y con esa moto, como las dos entradas de la app.
4. El acta sigue aparte y después, como antes: si falla, se reintenta solo el acta.
**Qué se tocó de lo que ya había:** `ModalRecoleccion.tsx` (los 5 pasos sueltos pasan a ser una llamada; el acta,
igual), `useUbicaciones.ts` (una función nueva al lado de `registrarRecepcion`, que no se tocó) e `inmovilizacion.ts`
(el texto que ve el funcionario si no se guarda, con su prueba).
**Qué NO se tocó:** las otras ventanas que reciben motos (Motos › recepción, entregar/devolver, prestar, liquidar:
quedan en el tablero), los candados de la 204, los valores de la multa y la lavada, la nómina y el acta.
**Qué puede verse distinto:** si algo falla, el funcionario lee «No se guardó nada: …» con el motivo, o «Se cortó la
señal… Toca el botón otra vez» cuando no se sabe si alcanzó a guardarse. Un contrato sin moto ya no se puede recolectar
(medido el 31-dic: ninguno de los 334 contratos Activos está sin moto).
**Queda abierto:** las otras 4 ventanas (tablero, SIGUIENTE 8) y el acta que le falta a la DQL71I.

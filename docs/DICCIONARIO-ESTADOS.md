# Diccionario de estados de MotoGestión

**Estado del documento: BORRADOR (4-sep-2026), pendiente de corrección del dueño.**

## Para qué sirve

Este documento es el catálogo de **todo lo que puede estar en algún estado** dentro de
MotoGestión: clientes, contratos, motos, pagos, deudas, convenios, y las cuentas que el sistema
calcula. Tiene dos usos:

1. Es la fuente de la tabla `zala.diccionario`, que ZALA lee **antes** de responder cualquier
   cosa. Regla: **si no está aquí, no existe para ZALA.**
2. Es el documento de estados que nunca se escribió. Sirve para capacitar a una persona nueva
   igual que para el bot.

Cómo leerlo:

- **Valor en el sistema** = exactamente lo que está guardado en la base de datos (respetar
  mayúsculas y tildes; el sistema los compara letra por letra).
- **En palabras del negocio** = cómo lo dice la operación. Lo que está entre corchetes
  `[dueño]` es un borrador que el dueño debe confirmar o corregir.
- `[verificar]` = algo que hay que comprobar en el código o en la base antes de darlo por
  cierto.
- **ZALA** = si ZALA necesita este dato para conversar con un cliente (sí / no / solo interno).

Inventario levantado el 4-sep-2026 a partir de las migraciones `supabase/000` a `124` y de los
tipos de `src/hooks/*.ts` y `src/utils/*.ts`.

---

## Parte 1 — Estados que viven en una tabla

### 1. Cliente — `clientes.estado`

La vida de un cliente, desde que llega hasta que se va. Es el **embudo de ingreso** más el
cierre; la mora del día a día **no** vive aquí (ver Parte 2).

| Valor en el sistema | En palabras del negocio | Quién lo pone | Quién lo quita | ZALA |
|---|---|---|---|---|
| `En proceso` | Se registró, le faltan papeles | El registro del cliente | Cuando completa los documentos | no |
| `Listo para visita` | Papeles completos, falta la visita a la casa | Documentos completos (cliente y acompañante) | Cuando se registra la visita | no |
| `Pendiente evaluación` | Ya se hizo la visita, falta que el admin decida | El registro de la visita (trigger 042, automático) | Aprobar o rechazar | no |
| `Aprobado` | Puede firmar contrato | El admin, tras la visita | Al activar el contrato | no |
| `Rechazado` | No se le entrega moto | El admin, con motivo | No sale de ahí (salvo decisión manual) | no |
| `Activo` | Tiene moto y se le cobra | Paso 6 del wizard (entrega) | La liquidación | sí |
| `Retirado` | Se fue: liquidado por retiro o incumplimiento, o devolvió la base antes de tener moto, o cedió su contrato | `cerrar_liquidacion`, devolución de base, cesión | Un contrato nuevo | sí |
| `Egresado` | Terminó de pagar y se llevó la moto | `cerrar_liquidacion` con motivo `cumplimiento` | — | sí |
| `Lista negra` | Quedó debiendo al liquidar; no se le vuelve a dar moto | Liquidación con saldo negativo | Decisión del admin principal (reversible) | sí |
| `En seguimiento` | **Pendiente de definir** (decisión del dueño 4-sep: se conservan para no perderlos). Hoy **ningún código lo escribe** `[verificado 4-sep]` | nadie | — | no, hasta que se defina |
| `En riesgo` | **Pendiente de definir.** Ídem: existe, nadie lo pone | nadie | — | no, hasta que se defina |
| `En mora` | **Pendiente de definir.** Ídem. **La mora real se calcula, no se guarda aquí** (Parte 2, C1). ZALA no debe leer la mora de este campo | nadie | — | no, hasta que se defina |
| `Inmovilización documentación incompleta` | **Pendiente de definir.** Ídem `[verificar si el cálculo del embudo lo produce]` | — | — | no, hasta que se defina |

Datos que acompañan al estado y que ZALA sí necesita:

| Campo | Qué es | ZALA |
|---|---|---|
| `lista_negra` (sí/no) + `lista_negra_reversible` | Marca aparte del estado; puede estar en lista negra y el estado decir otra cosa | sí |
| `ruta_contrato` = `diario` / `tiempo_definido` | Con qué tipo de contrato entró | interno |
| `ingreso_inicial` | Lo que pagó de base al registrarse | interno |
| `whatsapp`, `telefono`, `mismo_whatsapp` | Por dónde se le escribe | sí |
| `referido_por_*`, `referidos_confirmados` | Sistema de referidos (premios en 2 / 5 / 10 / 17) | no |

### 2. Contrato — `contratos.estado`

| Valor en el sistema | En palabras del negocio | Quién lo pone | Quién lo quita | ZALA |
|---|---|---|---|---|
| `En proceso` | Wizard sin terminar; la moto NO se ha entregado. Se puede **borrar por completo** | Paso 1 del wizard | Paso 6 (pasa a Activo) o eliminar | no |
| `Activo` | La moto está con el cliente y se cobra | Paso 6 del wizard; reactivar | Suspender o liquidar | sí |
| `Suspendido` | La moto **no está con el cliente** pero el contrato sigue vivo. `motivo_suspension` dice por qué: `mora` (se recogió) o `temporal` (él la entregó por incapacidad u otro motivo) | Recolección; entrega voluntaria | Devolverle la moto (vuelve a Activo) o liquidar | sí |
| `Finalizado` | Cerrado por liquidación `[verificar en cerrar_liquidacion qué motivo da Finalizado y cuál Cancelado]` | `cerrar_liquidacion` | — | sí |
| `Cancelado` | Cerrado por liquidación (retiro / incumplimiento) `[verificar]`. Los `En proceso` **no** pasan a Cancelado: se borran | `cerrar_liquidacion` | Reactivar (botón, solo admin) | sí |

Datos del contrato que definen cómo se cobra:

| Campo | Qué es | ZALA |
|---|---|---|
| `forma_pago` = `Diario` / `Semanal` / `Quincenal` / `Mensual` | Cada cuánto paga. **Los Diario están fuera del motor de cajas** | sí |
| `dia_pago` (`Lunes` / `Miércoles`) o `dias_pago_mes` (ej. `{15,30}`) | Qué día le toca | sí |
| `valor_semanal` | Valor de la semana BASE (para quincenal/mensual el total se calcula, no se guarda) | sí |
| `tarifa_diaria`, `tarifa_domingo`, `ahorro_diario`, `ahorro_domingo` | Cómo se arma el día (L-S y domingo valen distinto; nunca total/7) | interno |
| `motor_v2` (sí/no) | Si el contrato va por el libro de cajas. Hoy: todos los de tiempo definido | interno |
| `total_cajas`, `cajas_pagadas`, `caja_actual_pagado`, `cajas_previas`, `cajas_exoneradas` | El libro de cajas: cuántas debe llenar en total, cuántas llenó, cuánto lleva de la actual, cuántas se le rodaron | sí (como "va X de N") |
| `prorrateo_total`, `prorrateo_pagado`, `fecha_inicio_cajas` | La caja 0 (los días sueltos hasta el primer día de pago) | interno |
| `es_migrado`, `empalme_cerrado` | Vino del sistema viejo; si el empalme no está cerrado, sus cifras de apertura aún se revisan | interno |
| `ahorro_acumulado`, `ahorro_apertura` | Lo que ha ahorrado (nuevo + el que traía) | `[dueño]` |
| `saldo_favor_apertura` | Saldo a favor que traía | sí |
| `fecha_entrega`, `fecha_fin_contrato` | Cuándo recibió la moto; fin **informativo** (el contrato termina por cajas llenas, no por fecha) | sí |
| `meses` | Plazo total pactado | sí |
| `base_completada` (solo Diario) | Llegó a los $510.000 de ahorro; toca graduarlo | interno |

### 3. Moto — `motos.estado`

| Valor en el sistema | En palabras del negocio | Quién lo pone | Quién lo quita | ZALA |
|---|---|---|---|---|
| `Disponible` | Sin cliente, lista para entregar | Registro; liberar; liquidar | Wizard paso 2 | no |
| `Reservada` | El wizard la apartó, aún no se entrega | Wizard paso 2 | Paso 6 o cancelar | no |
| `Asignada` | Con el cliente, produciendo | Wizard paso 6; reactivar; liberar con contrato activo | Todo lo demás | sí |
| `Mantenimiento` | En taller. Puede tener contrato Activo ("varada") o no | Ingreso a taller | Salida de taller (vuelve al estado anterior) | sí |
| `Recuperada` | **Retenida** (palabra principal de la operación, confirmada 4-sep; también se dice "guardada" e "inmovilizada": ZALA entiende las tres y dice *retenida*). Se recogió por mora o el cliente la entregó; el contrato queda Suspendido | Recolección; recepción | Devolverla; liquidar; reasignar | sí |
| `Fiscalia` | Retenida por la Fiscalía | Registrar retención (con `retencion_fecha`, `retencion_numero_caso`) | Liberar retención | sí |
| `Transito` | En los patios de tránsito | Ídem | Ídem | sí |
| `Garantia` | En garantía del concesionario | Ídem | Ídem | sí |
| `En traspaso` | Terminó de pagar; los papeles están pasando al cliente | `cerrar_liquidacion` por cumplimiento | Traspaso completado | sí |

Ojo con la moto:

| Campo | Qué es | Problema conocido |
|---|---|---|
| `ubicacion_fisica` = `con_cliente` / `bodega` / `oficina` / `taller` / `patios_transito` / `fiscalia` / `otro` | Dónde está físicamente | **Se puede desalinear del estado** (caso IEW64I: `Asignada` + `bodega`). ZALA no debe usarlo para decidir si la moto está con el cliente |
| `retencion_fecha`, `retencion_numero_caso`, `retencion_detalle` | La retención legal abierta | **Se borran al liberar**: una retención pasada no deja rastro aquí |
| `subadmin_id` | El encargado de la moto (quién la cobra) | Sin encargado = nadie la persigue |
| `grupo` = uno de la tabla `grupos` (mig 217, D-067; hoy `COSTA` / `PRADERA` / `RASTREADOR` / `USADAS`, y `OTRO` apagado) | De qué socio es la plata. Es una llave: no se puede guardar un grupo que no esté en la lista | Un grupo apagado no recibe motos nuevas, pero lo que ya tenía se sigue viendo |
| `condicion_ingreso` = `nueva` / `usada` | — | — |
| `fecha_seguro`, `fecha_tecnomecanica` | Vencimientos de papeles | — |

### 4. Pago — `pagos`

| Campo | Valor en el sistema | En palabras del negocio | ZALA |
|---|---|---|---|
| `estado` | `Confirmado` | Cuenta. Es plata que entró | sí |
| | `Pendiente` | Esperando confirmación: transferencia sin verificar, o efectivo de campo que el cobrador aún no entregó | sí ("recibimos tu comprobante, está en verificación") |
| | `Rechazado` | No vale. No se cuenta | sí |
| `metodo` | `Efectivo` / `Transferencia` | (`Nequi` existe en la base vieja, no se usa) | sí |
| `tipo_registro` | `normal` | Pagado en la oficina | interno |
| | `campo` | Cobrado en la calle por un cobrador; doble control con `entregado_caja` | interno |
| | `transferencia` | Con foto de comprobante y `referencia` (una referencia = un valor exacto) | interno |
| | `adelanto_base` | **Interno**: la semana adelantada de la base. Se ve en el historial pero **no es plata del día** | no |
| | `alquiler_reemplazo` | Alquiler de la moto prestada ($27.000/día). Entra a caja pero **no toca las cajas del contrato** | sí |
| | `saldo_favor` | **Interno**: aplicación de un saldo a favor. No es plata nueva | no |
| `fecha` / `fecha_registro` | Cuándo PAGÓ / cuándo se DIGITÓ | El motor reparte por `created_at` | sí / interno |
| `aplicado_*` (`tarifa`, `ahorro`, `deuda`, `convenio`, `saldo_favor`, `multa`, `lavada`) | A qué se fue cada peso del pago | Informativo; lo escribe el motor | interno |
| `comprobante_url`, `referencia`, `ubicacion` (GPS del cobro en campo) | Pruebas | interno |

Plata que llegó sin saber de quién es (`ingresos_no_identificados`, mig 064): `pendiente` (no se
sabe de quién) / `asignado` (ya se casó con un pago). `[verificar nombre exacto de la tabla]`

### 5. Deuda — `deudas`

| Campo | Valor en el sistema | En palabras del negocio | ZALA |
|---|---|---|---|
| `estado` | `pendiente` | Se cobra hoy, aparte de la cuota | sí |
| | `en_convenio` | Entró a un convenio: **se cobra por la cuota del convenio, no aparte**. `convenio_id` dice a cuál (mig 124) | sí, pero como parte del convenio |
| | `pagada` | Saldada | no |
| `concepto` | `multa_recoleccion` | $20.000 por recogerla. **Se cobra de primera** | sí |
| | `lavada` | $15.000. **Se cobra de segunda**, tras la multa | sí |
| | `tarifa_atrasada` | Semanas viejas registradas como deuda (contratos sin motor o casos manuales) | sí |
| | `migracion` | Deuda de apertura del arqueo del sistema viejo | sí |
| | `daño_vehiculo`, `prestamo_repuesto`, `prestamo_eventualidad`, `fotomulta`, `otro` | Lo que dice el nombre | sí |
| `monto` / `monto_pendiente` | Lo original / lo que falta | sí (solo el pendiente) |

### 6. Convenio — `convenios`

| Campo | Valor en el sistema | En palabras del negocio | ZALA |
|---|---|---|---|
| `estado` | `activo` | Corre: cada período se le suma la cuota del convenio encima de la cuota normal | sí |
| | `cumplido` | **No es confiable como "terminado": vuelve a `activo` con cada pago** `[verificado en el trigger]` | interno |
| | `incumplido` | Se le vencieron cuotas sin pagar. El tercero obliga a liquidar | sí |
| | `renovado` | Se reemplazó por otro | no |
| | `rodado` | **Rodar todo** (D-050/D-052, mig 201): lo que le faltaba al acuerdo entero se pasó a semanas al final del contrato. Ya no se cobra; nadie lo vuelve a prender (el disparador de `cumplido`→`activo` no lo mira). Sus deudas quedan `rodada` | solo si pregunta (`zala.rodado.todo`) |
| `cuota_por_periodo` | Lo que paga de convenio cada período. **Se arrastra**: si abonó $40.000 de $100.000, la semana siguiente debe $160.000 | sí |
| `deuda_total` | El total pactado. Nunca se le exige más que esto | sí |
| `cubre_periodo_hasta` | Hasta esa fecha las semanas están **financiadas dentro del convenio**: no se cobra cuota normal aparte | sí |
| `created_at` | Desde cuándo corre. **No corre durante el prorrateo** | interno |
| `periodos_exonerados` | Cuotas del convenio que se le rodaron | interno |
| `deudas_incluidas` (mig 128) | Las deudas que el funcionario marcó con casilla al firmar. `null` = todas las pendientes de ese momento (acuerdos anteriores al 7-sep). Una deuda sin casilla se quedó por fuera y se cobra aparte | interno |
| `partitura` (mig 116) | La lista en pesos de qué financia el acuerdo: semanas, deudas y el sobrante pactado. Desde la mig 128 la base se niega a firmar un acuerdo por menos de lo que envuelve. En el acuerdo de la base, el sobrante se llama «Lo que faltó del ahorro de la base inicial» (mig 221); en los demás acuerdos sigue diciendo «Monto pactado sin deuda registrada (ver motivo del acuerdo)» | interno |
| Regla | Máximo 3 por contrato. Siempre encima del pago normal, nunca lo reemplaza. **El total no se escribe a mano: se suma de lo que entra** | sí |

### 7. Gestión de cobro — `gestiones_cobro.tipo`

Lo que un cobrador hizo con un cliente. **El botón es el registro.**

| Valor en el sistema | En palabras del negocio | ZALA |
|---|---|---|
| `mensaje_recordatorio` | Se le mandó el mensaje del día de pago / gabela / mora | interno |
| `whatsapp`, `llamada` | Lo que dice | interno |
| `sirena` | Se le sonó la alarma (moto detenida) | interno |
| `visita` | Se fue hasta donde está | interno |
| `plazo_extra` | Se le dio plazo. Trae `plazo_extra_dias`, `plazo_extra_motivo`, `plazo_extra_fecha_limite`. **Mientras está vigente, sale de Recolección**. Solo lo da MotoGestión, nunca ZALA | sí (informar el plazo) `[dueño]` |
| `recoleccion` | Se recogió la moto | interno |
| `cobro_campo` | Se le cobró en la calle | interno |
| `otro` | — | — |
| `fecha_compromiso` (en cualquier gestión) | Prometió pagar el día X | sí `[dueño]` |

### 7b. Estado real de un mensaje — `gestiones_cobro.mensaje_estado` (mig 133)

Desde la tubería única de envío (8-sep-2026) toda gestión que es un mensaje guarda qué plantilla
se usó (`plantilla_usada`, congelada aunque la clave cambie de versión) y qué pasó con él de verdad.
Antes el sistema anotaba "mensaje enviado" al abrir WhatsApp, sin saber si la persona presionó enviar.

| Valor | En palabras del negocio | De dónde sale |
|---|---|---|
| `abierto_whatsapp` | Se abrió WhatsApp en el equipo con el texto listo; **el envío no está confirmado** | Respaldo mientras ZALA no está conectada |
| `en_cola` | ZALA lo recibió y lo va a mandar (esperando horario legal o aprobación) | ZALA |
| `enviado` | Salió por el canal oficial | ZALA (acuse de Meta) |
| `entregado` | Llegó al teléfono del cliente | ZALA (acuse de Meta) |
| `leido` | El cliente lo abrió | ZALA (acuse de Meta) |
| `fallo` | No salió: número sin WhatsApp, fuera de ventana sin plantilla, rechazado. El porqué va en `mensaje_motivo` | ZALA |
| *(sin fila)* | El mensaje no salió y **no se anotó gestión**: sin número válido, sin permiso, plantilla desactivada. Se le avisa al funcionario en el momento | MotoGestión |

`mensaje_estado` NULL = una gestión que no es mensaje (llamada, sirena, plazo…) o anterior a la
migración. ZALA: no lee esta tabla (los estados salen de ella misma).

### 8. Visita domiciliaria — `visitas`

| Campo | Valor | Significado |
|---|---|---|
| `estado` | `Pendiente` / `Completada` / `Realizada` | `[verificar: Completada y Realizada parecen lo mismo]` |
| `resultado` | `Aprobado` / `Rechazado` / `Repetir` / vacío | Lo que dijo el admin |
| `asignada_a` | A qué visitador / subadmin le tocó | — |
| `ubicacion_moto_resultado` (mig 060) | `coincide` / `no_coincide` | Si la moto se guarda donde dijo |
| `contratos.ubicacion_confirmada_en` (mig 225, D-094) | fecha y hora, o vacío | Cuándo quedó confirmado dónde duerme la moto, en las entregas desde el 19-nov-2026: al marcar ✓, o al documentar el sitio real después de un ✗. La confirma quien hizo la visita, y de esta fecha sale la semana en que se le paga. La escribe la base una sola vez |

ZALA: no.

### 9. Taller — `taller.estado_tecnico`

`Pendiente` → `En diagnóstico` → `En reparación` → `Listo para salida` → `Finalizado`.
Al finalizar, si hay contrato activo y pasaron días, el admin decide **cobrar o rodar** ese tiempo.
ZALA: solo "está en taller".

**Hoja de daños de la orden** (mig 230, D-100) — la llenan el auxiliar, ADMIN y ADMIN_PRINCIPAL:

| Campo | Valor en el sistema | En palabras del negocio | ZALA |
|---|---|---|---|
| `taller_danos.paga` | `cliente` | Ese daño lo paga el cliente: al marcar la orden «lista», se le cobra | no (le llega como deuda `daño_vehiculo`) |
| | `empresa` | Ese daño lo paga la empresa: se suma al costo del taller, no se le cobra a nadie | no |
| `taller_danos.quitado_en` | fecha o vacío | Con fecha = el daño se quitó antes de marcar «lista» (queda de rastro, no cuenta) | no |
| `taller.danos_lista` | vacío | La hoja todavía se puede cambiar | no |
| | `salir` | «Lista para salir»: los daños del cliente quedaron como **una** deuda `daño_vehiculo` (`taller.deuda_id`), lo de la empresa sumado a `taller.costo`, y la orden en `Listo para salida`. Ya no se cambia | no |
| | `liquidar` | «Lista para liquidar»: los daños del cliente pasaron a los daños de su liquidación (`detalle_danos`, `costo_danos`); no se crea deuda. Ya no se cambia | no |

### 10. Liquidación — `liquidaciones`

| Campo | Valor | Significado |
|---|---|---|
| `motivo` | `cumplimiento` | Terminó de pagar: cliente `Egresado`, moto `En traspaso` |
| | `retiro_voluntario` | Se va antes de terminar |
| | `incumplimiento` | Se le quita por no pagar |
| `estado` | `iniciada` → `en_taller` → `calculada` → `documento_generado` → `firmada` → `cerrada` | Las 6 etapas. Solo `cerrada` mueve el contrato, la moto y el cliente |
| `saldo_final` | Si es negativo → lista negra | — |
| `fecha_corte` | Una fecha, o vacío | Hasta qué día se le cobró: la fecha con que se calculó (D-104, mig 238). Se propone el día en que la moto **entró** a la empresa (`entradaVigente`), no el de la última recepción; vacío = calculada antes del 9-dic-2026. Sale impresa en el documento. **ZALA no lo dice** (no está en la vitrina) |

ZALA: solo "está en proceso de liquidación".

### 11. Recepción de la moto — `recepciones_vehiculo`

| Campo | Valor | Significado |
|---|---|---|
| `motivo` | `retencion_mora` / `entrega_voluntaria` / `liquidacion` / `nuevo_registro` / `otro` | Por qué llegó la moto a la empresa. Con `prestamo_entrega` / `prestamo_devolucion` son movimientos de la moto PRESTADA, no de la suya |
| `ubicacion_destino` | `con_cliente` / `bodega` / `oficina` / `taller` … | Dónde quedó. **`con_cliente` = se le devolvió al cliente**: cierra la estadía; la fecha de corte de la liquidación se cuenta desde la primera entrada después de la última devolución (D-104) |
| `condicion_general` | `buena` / `regular` / `mala` | Cómo llegó |
| `lavado` | sí / no / vacío (no se preguntó) | Si se mandó a lavar → deuda `lavada` |
| `llave_entregada` | sí / no / vacío | **`no` = el cliente se quedó con una llave**: pedírsela al devolver, cobrársela si liquida |

### 11 b. Acta de entrega y recibo — `actas_vehiculo` (D-066, mig 216)

Una por cada vez que la moto cambia de manos fuera del asistente del contrato. Cuelga de su recepción
(`recepcion_id`). No se cambia ni se borra: solo se le pone el PDF una vez y se anula con motivo.

| Campo | Valor | Significado |
|---|---|---|
| `sentido` | `recibe` / `entrega` | `recibe` = la moto vuelve a la empresa · `entrega` = sale hacia el cliente |
| `motivo` | vuelve: `retencion_mora` / `entrega_voluntaria` / `liquidacion` / `prestamo_devolucion` · sale: `devolucion_cliente` / `prestamo_entrega` · `otro` | Por qué cambió de manos. `devolucion_cliente` = se le devolvió su moto después de una recolección (su recepción dice `otro`) |
| `persona` | `cliente` / `acompanante` / `otra` / `nadie` | Quién estuvo en el cambio de manos. `acompanante` (D-115, mig 245) = la acompañante registrada del cliente firmó en su nombre: su nombre queda en `persona_nombre` y su cédula en `detalle.acompanante`. Con `otra` o `nadie` firma solo la empresa, con las fotos. **Cuando la moto sale (`entrega`) solo vale `cliente` o `acompanante`, y firmando**: la base no guarda una entrega sin firma |
| `firmo` | sí / no | `no` con `persona = cliente` = **se negó a firmar** (solo al recibir). `acompanante` siempre firmó |
| `detalle.dondeEstaba` | texto / vacío | Con `persona = nadie`: dónde encontraron la moto (D-115; la app lo exige desde la versión 2 del texto). Ese día bastan 5 fotos: la de «Persona + moto» no hace falta. Vacío en las de antes |
| `tenencia_desde` → `tenencia_hasta` | fecha y hora | El tiempo en que el cliente respondía por la moto. La hora del cambio de manos la pone la base, no el celular |
| `anulada_at` | vacío / fecha | Anulada = tenía un error: sigue a la vista y se hizo otra. Solo ADMIN o ADMIN_PRINCIPAL, con motivo |
| `codigo` | `XXXX-XXXX` | Código de verificación: sale de los datos del acta y va impreso en el papel y en el tiquete |
| `detalle.estado.llave` | sí / no / vacío | Cuando la moto **vuelve**: sí = el cliente entregó su llave · no = se usó la copia de la empresa · vacío = no se preguntó. Cuando **sale** (D-070): vacío = se entrega con la llave · sí / no = devolvió o no la copia que se había quedado la vez anterior. Al recibir la **prestada** (`prestamo_devolucion`, D-114): sí / no = devolvió o no la llave de la moto prestada. Desde D-114 se pregunta siempre que hay acta: «vacío» solo queda en las de antes |

Las seis ventanas que hacen el acta: la recolección por mora (`retencion_mora`), devolverle su moto
(`devolucion_cliente`), prestar una moto (`prestamo_entrega`), recibir la prestada (`prestamo_devolucion`), iniciar
una liquidación con la moto todavía en la calle (`liquidacion`) y Motos → «Registrar recepción» cuando la moto tiene
un contrato Activo (`entrega_voluntaria`, `liquidacion` u `otro`; con «Nuevo registro» nunca, D-071).

ZALA: no lo sabe (ninguna vista de `zala` muestra actas).

### 12. Préstamos

| Tabla | Estado | Significado |
|---|---|---|
| `prestamos_reemplazo` | `activo` / `cerrado` | Se le prestó otra moto mientras la suya está guardada. Se cobra **aparte** a $27.000/día; su contrato sigue contando normal |
| `prestamos_doc` (`tipo` = `llave` / `tarjeta`) | `prestado` / `devuelto` | Se le prestó una llave o la tarjeta de propiedad para un trámite |

### 13. Otros

| Tabla | Valores | Significado |
|---|---|---|
| `acuerdos_tiempo_rodado.decision` | `cobrar_ahora` / `rodar_al_final` | Qué se decidió con el tiempo que la moto estuvo fuera de servicio. Rodar = solo períodos completos |
| `abonos_base.tipo` | `abono` / `devolucion` / `retencion` | Movimientos de la base inicial antes del contrato |
| `cesiones_contrato` | cedente → cesionario, `fecha` | Un cliente le pasó su contrato a otro. El cedente queda `Retirado` |
| `cajas_llenadas.fuente` | `pago` / `convenio` | Por cuál camino se llenó cada caja |
| `nomina_cierres` | una fila por semana y cobrador, congelada | No es de ZALA |
| `profiles.role` | `ADMIN_PRINCIPAL` / `ADMIN` / `SUBADMIN` / `SECRETARIA` / `MECANICO` / `SOCIO` / `VISITADOR` / `ANALISTA` | Quién es quién |

---

## Parte 2 — Estados que se CALCULAN (no viven en ninguna tabla)

Esta es la parte que ZALA **no puede ver hoy** con ninguna llave, porque solo existe en el código
de la pantalla (`src/utils/cicloPago.ts` y compañía). Es la razón de la vitrina.

| # | Nombre | Valores | De dónde sale | Lo que ZALA hace hoy en su lugar |
|---|---|---|---|---|
| C1 | **Estado de cartera** | `al-dia` / `gabela` / `mora` | `calcularEstadoCartera`: día de pago, gabela de 1 día, cuota del convenio, período cubierto, caja exigida sin llenar (motor v2). Los Diario tienen su propia regla | Cuenta días desde el último pago |
| C2 | **Días en mora** | número | `diasEnMora`: desde el día que le tocaba pagar su ciclo y no lo completó (la caja MÁS VIEJA sin llenar, menos la gabela). **Un abono parcial NO la reinicia**. **Con acuerdo** (D-030, 2-oct-2026): semana y cuota del acuerdo son un solo pago, el conjunto (`diasDelConjunto`); se suma todo lo que le falta y se cuenta desde lo más viejo que le falta a ese conjunto | Ídem · `zala.dias_conjunto` (mig 182) |
| C2b | **Días desde su último pago** | número | `diasSinPago`: desde el último abono confirmado, sea del monto que sea (en migrados, desde el corte de su grupo). **Cualquier abono la reinicia** | Ídem |
| C3 | **Cuánto debe hoy** | `cuota {toca, pagado, falta}` + `acuerdo {toca, pagado, falta, cuotaDelPeriodo}` + `deudas {toca, pagado, falta}` + `totalFalta` + `saldoAFavor` | `loQueDebe()` — la única función. **El saldo a favor se muestra, nunca se resta** | Suma tablas a mano (Kevin, Andry) |
| C4 | **Cuota del convenio de este período** | monto o 0 | `cuotaConvenioDelPeriodo`: 0 durante el prorrateo, 0 si el período está cubierto | No lo sabe |
| C5 | **Balde del día** | `Recolección` / `Mora` / `Gabela` / `Pagan hoy` / `Al día` | Panel Hoy: Recolección = más de 3 días **con la cuota vencida** (C2, no C2b), **sin plazo extra vigente** y **con su moto en la calle o en una prestada**: la moto guardada en la empresa (taller, garantía, fiscalía, tránsito) no se recoge. **Sin mínimo de plata** (D-030): $2.000 con más de 3 días también va. Una sola regla: `vaARecoleccion` | `zala.cliente.balde_hoy` · `zala.se_puede_recolectar` (mig 182) |
| C6 | **Plazo extra vigente** | sí / no + fecha límite | Última gestión `plazo_extra` con `fecha_limite >= hoy` | No lo sabe |
| C7 | **Paso del protocolo** | mensaje → llamada → sirena / apagado → recolección | Qué gestiones se hicieron hoy | No lo sabe |
| C8 | **Empalme pendiente** | sí / no | `es_migrado` y no `empalme_cerrado` | No lo sabe |
| C9 | **Falta convenio** | sí / no | Migrado confirmado + deuda + sin convenio | No lo sabe |
| C10 | **Tiempo guardado sin resolver** | N días + tramos | `tiempoGuardado.ts`: recepciones + préstamos + retención abierta, menos lo ya resuelto en `acuerdos_tiempo_rodado` | No lo sabe |
| C11 | **Por qué está retenida** | por mora / temporal (él la entregó) / varada en taller / en préstamo | Inmovilizaciones: `motivo_suspension` + estado de la moto + préstamos | No lo sabe |
| C12 | **Se quedó con una llave** | sí / no | Última recepción con `llave_entregada = false` | No lo sabe |
| C13 | **Papeles por vencer** | días (negativo = vencido) | `fecha_seguro`, `fecha_tecnomecanica` contra hoy | — |
| C14 | **Va X de N cajas** | números | `cajas_pagadas` / `total_cajas` (+ prorrateo) | — |
| C15 | **Base inicial** | requerida / pagada / falta | `$308.000 + valor del período` contra `ingreso_inicial` + abonos. **`ahorro_apertura` = lo que puso de su base al entrar + lo que ha pagado de su acuerdo de base** (mig 177, disparador `trg_sumar_pago_de_base`; desde la mig 178 todo lo abonado es base, hasta la parte de base del acuerdo). D-023: se le devuelve si se va antes, paga la moto si termina | — |
| C16 | **Las 19 alertas** | `mora_critica`, `gabela`, `base_completada`, `soat_vence`, `tecno_vence`, `plazo_extra_vence`, `transferencia_pendiente`, `contrato_sin_activar`, `moto_retenida`, `traspaso_proximo`, `convenio_incumplido_3`, `convenio_por_vencer`, `moto_taller_demorada`, `validar_ubicacion_moto`, `promesa_pago_vence`, `prestamo_doc_vence`, `dinero_sin_identificar`, `cesion_pendiente` | `useAlertas`, al vuelo, **sin dueño ni estado** (el motor de pendientes está en diseño) | — |
| C17 | **Encargado** | nombre | `motos.subadmin_id` → `profiles.nombre` | — |
| C18 | **Semanas de más** (D-026, 25-sep-2026) | `semana k de N` · debe para terminar | `semanaDeCierre()` en `cicloPago.ts` ↔ `zala.semana_de_cierre()` (mig 175). Solo cuando **ya pagó todas sus semanas y todavía debe** (deudas + acuerdo). Sigue pagando su **semana normal**, que va entera a lo que debe, hasta quedar en $0. La semana de más *m* vence cuando le tocaría la semana (total + rodadas + *m*) del calendario; si la deuda apareció después de terminar limpio, arrancan desde esa deuda. Se cobran **igual que cualquier semana**: C1, C2 y C5 salen de su semana de más más vieja sin cubrir. En pantalla y en `debe_hoy` el número es **esa semana** (opción A del dueño); lo que debe en total va aparte (`debe_para_terminar`) y **no se suma dos veces**. CESAR y RAMON (más semanas previas que su total) quedan fuera a propósito | `zala.cliente.en_semanas_de_mas` · `semana_de_mas` · `semanas_de_mas` · `debe_para_terminar` |
| C19 | **Cómo cuenta Reportes a cada contrato** (D-033 y D-034, 2-oct-2026) | `al día` / `gabela` / `en mora` / `con la moto en el taller` / `retenida por no pagar` / `en liquidación` / `cerrado con pagos` | Filas de `baseGestion` en `ReportesView.tsx`. **No es un estado nuevo de cartera**: agrupa los que ya existen para los directivos. *Retenida* = contrato detenido (suspendido) cuya moto no tiene otro cliente, esté donde esté. *Con la moto en el taller* = contrato activo con la moto en taller, garantía, fiscalía o tránsito: debe su semana (Cartera se la cobra, C1), pero en Reportes va aparte y no cuenta en el % del cobrador. *En liquidación* = detenido y la moto ya la tiene otro cliente | ZALA no lo usa: habla con el cliente con C1, C2 y C5 |
| C20 | **Dónde está cada moto** (D-033 y D-034) | `trabajando` / `con la moto en el taller` / `retenida por no pagar` / `en taller, sin cliente` / `disponible` | `dondeEstaCadaMoto()` en `src/utils/reportesFlota.ts`. Cuenta MOTOS: cada una en un solo lugar, suman el total. Resumen, Por grupo y Flota usan la misma | ZALA no lo usa |
| C21 | **Cumplimiento del período** (D-029 y D-032) | % · vencía · se pagó · pasó a acuerdo · faltó · atrasos recuperados | `cumplimientoDelPeriodo()` en `src/utils/reportesCifras.ts`. Solo cuenta lo pagado con plata; la semana que pasó a un acuerdo firmado en el período va aparte. Lo recuperado de atrasos nunca pasa de la plata que entró a semanas en el período | ZALA no lo usa |
| C25 | **Estado del rodado por deuda** (`rodados_por_deuda.estado`, D-044 · mig 191 y 198) | `vigente` / `saldado` / `cobrado_en_liquidacion` / `anulado` | Nace `vigente` en `aplicar_rodado_por_deuda()`. **Desde la mig 198 cambia solo:** pasa a `saldado` cuando el cliente paga todas sus semanas (`cajas_pagadas ≥ total_cajas`, disparador en `contratos`) y vuelve a `vigente` si le falta una (pago rechazado o borrado); pasa a `cobrado_en_liquidacion` al cerrarse la liquidación (disparador en `liquidaciones`) y vuelve a `vigente`/`saldado` si la liquidación sale de `cerrada`. Cada cambio deja rastro en `contratos_auditoria` («Estado del rodado ROD-xxxx»). En Reportes › Cartera: «· deuda rodada al final (ROD-xxxx)» y la línea «Con la deuda rodada al final del contrato» (solo los `vigente`) | ZALA lo lee en `zala.rodado` (diccionario de la mig 191: «vigente = falta pagarlo al final · saldado = ya lo pagó · cobrado_en_liquidacion = se fue y se le cobró») |
| C24 | **En mora: Parcial o No pagó** (9-oct-2026, Reportes → Resumen, Excel por cobrador y por grupo, PDF del informe) | `Parcial` / `No pagó` | `pagoParte()` / `noPagoNada()` en `src/pages/ReportesView.tsx`. Parte a los que están **en mora HOY** (C2, la cuenta de Cartera) según el período escogido: `Parcial` = entró plata suya en el período (pagos confirmados de caja; el saldo a favor aplicado no cuenta) · `No pagó` = no entró nada. **No cambia quién está en mora ni sus días**: solo dice si dio algo. Al cierre de un período pasado, la misma regla con el estado de ese día. Como estaba antes del 29-sep (pedido del dueño) | ZALA no lo usa |
| C23 | **De dónde vino un referido** (9-oct-2026, pantalla de Referidos → «Referidos por fecha» y «Los trajo el equipo») | `cliente` / `equipo` | `filasReferidos()` en `src/utils/referidosPorFecha.ts`. `equipo` = el cliente tiene a alguien del equipo en `clientes.referido_por_funcionario` (mig 153): se le paga en la nómina, como las visitas, y **no cuenta para premios** (decisión del dueño, 9-oct). `cliente` = tiene la cédula de quien lo refirió y nadie del equipo: es el programa de premios. Se cuenta por el día en que **recibió la moto** (primera entrega de un contrato que salió de "En proceso") o por el día en que **se registró** (`clientes.created_at`, hora de Colombia) | ZALA no lo usa |
| C22 | **El libro de semanas** (9-oct-2026, ficha del cliente → Pagos, en lista o calendario) | `pagada` / `a medias` / `sin pagar` / `próxima` / `falta` · y aparte `rodada` (moto guardada o rodado por deuda), `sin fecha`, `días iniciales`, `antes de la app` | `construirLibro()` en `src/utils/libroSemanas.ts`. **No es una cuenta nueva**: cuántas pagadas = `cajas_pagadas`; a medias = `caja_actual_pagado`; las que debe y la próxima con **la misma fecha de Cartera** (`desgloseExigible`). **Días en mora: un solo número, arriba, el de C2** (`moraDelLibro()` llama `diasEnMora` con los mismos argumentos de Cartera; con acuerdo cuenta semana + cuota juntas, D-030) y dice de dónde sale; cada semana dice solo la fecha en que venció (10-oct: antes cada semana decía sus días y no coincidían — uno de más siempre, y muy distinto con acuerdo; medido: 168 de 168 iguales). La fila rodada de moto guardada dice las **fechas reales** (`acuerdos_tiempo_rodado`) y aparte las semanas del calendario que no se cobran; si hoy cae en ese tiempo, ninguna semana dice «esta» y la fila dice «hoy». Las pagadas van en su semana real del calendario, saltando las rodadas (`acuerdos_tiempo_rodado`); si no se sabe dónde cayeron todas las rodadas, salen sin rango. Con qué pago se llenó cada una: `rastroDeCubrimiento`; si no cierra (migrados), lo dice y no inventa. Prueba espejo: `scripts/libro-semanas-espejo.browser.js` (9-oct: 345 contratos, 0 diferencias) | **ZALA no lo lee** (es la pantalla de la oficina). Lo mismo, sumado, ya lo tiene en `zala.cliente`: `cuota_falta`, `dias_mora`, `proximo_pago_fecha` |
| C26 | **Guardadas por supervisor** (3-nov-2026, Reportes → Flota → Guardadas, D-063) | por supervisor: `Por no pagar` / `Taller con cliente` / `Taller sin cliente` · `más de 30 días` · `con liquidación abierta` | `guardadasPorSupervisor()` en `src/utils/reportesFlota.ts`, sobre la misma lista de Guardadas (C20 + la última recepción). **No es una cuenta nueva**: reparte esas motos según el supervisor que tiene cada una hoy (`motos.subadmin_id`, no el libro de asignaciones de la nómina); las que no tienen supervisor van en su propia fila. Días: solo las motos con fecha de entrada (no se inventa, D-033/034). Más de 30 días = 31 o más, el mismo corte del tramo de la lista. **Con liquidación abierta** = el contrato tiene una liquidación ni cerrada ni anulada: la misma cuenta que Inmovilizaciones llama «En liquidación». **No es** la fila «En liquidación» de C19 (detenido y la moto ya con otro cliente): por eso no comparte nombre | ZALA no lo usa |
| C27 | **El próximo pago** (7-nov-2026, mig 219; visto en la DPU45I) | fecha · monto = su semana + lo que ese día le toca del acuerdo · próxima cuota del acuerdo: fecha, o «Ya vencieron todas» | **Fecha:** `fechaProximoPago()` en `cicloPago.ts` — la próxima caja; si el acuerdo cubre semanas hasta una fecha que no ha pasado, esa fecha; y si la fecha quedó atrás (contrato suspendido, con la cuenta parada), el próximo día de pago. **Monto:** `desgloseExigible().proximoMonto` + `cuotaAcuerdoEnFecha()`: lo que para esa fecha se le habrá exigido del acuerdo, menos lo que ya tiene cubierto (lo abonado, o lo exigido hasta hoy si debe algo, porque eso va en el cobro de hoy). **No es la cuota pactada a secas:** es $0 si ya se le exigió todo el acuerdo o si ese día el acuerdo no cobra (su primera cuota guardada es más adelante, D-056), y en la última cuota es lo que queda. **Próxima cuota:** `proximaCuotaConvenio()`, vacía cuando lo exigido ya llega al total pactado. En semanas de más manda su semana de más (C18). **No cambia lo que se cobra** (C3) | Lo lee de `zala.cliente`: `proximo_pago_fecha`, `proximo_pago_monto` (ya trae lo del acuerdo) y `acuerdo_proxima_fecha` (vacía = no le quedan cuotas); por acuerdo, `zala.convenios.proxima_cuota_fecha` |
| C28 | **Por qué de cada renglón de la nómina** (11-nov-2026, D-084; Reportes → Nómina, desprendible y descarga) | atrasada: «Semana del X al Y: la pagó el Z, cuando ya corría otra semana» / «…pero la cuota del acuerdo llegó el W» · no pagó: «Abonó $X de $Y: le faltaron $Z» (con «Los completó el …» si ya la completó) o solo «Abonó $X esta semana» · recién entregada: «Recién entregada el X: su primer cobro es el …» | `porQueAtrasada()` y `abonoSinCompletar()` en `src/utils/nominaCobradores.ts`; el renglón lo lleva en `porque` y el reverso en `detalle`. **No es una cifra nueva:** explica la que ya había. «Le faltaron» = lo que valía su semana menos lo que llevaba al cerrar la semana, contado hacia atrás desde los contadores de hoy; solo se dice si cuadra con lo que anotó el motor (`cajas_llenadas`). **No es** «lo que debe hoy» (C3). **Desde el 13-nov (D-087):** (1) la plata del cliente cuenta **el día en que la pagó** (`pagos.fecha`), no el día en que se anotó ni el día en que el motor la repartió: solo puede **adelantar** la fecha, y solo si ese día la semana ya se cobraba; lo que se guardó en saldo a favor por un pago anotado tarde cuenta desde ese día, y lo que fue a deudas (sin multa ni lavada) solo hasta lo que metieron los pagos anotados tarde. Aplica desde el 26-oct (`INICIO_CORTES_NOMINA`). La regla de la semana no cambia: pagar tarde no corre el día de pago. (2) Motivo nuevo `acuerdo_cubrio` («Su semana la cubrió un acuerdo: es papel, no plata»), con tres textos: «Su semana la cubrió entera el acuerdo del X…» · «El acuerdo del X le cubrió los $N que le faltaban…» (sale de la partitura) · «Su semana la cerró el acuerdo del X…» (acuerdos viejos sin partitura); no da pago, pero tampoco es «No pagó su semana». (3) Si abonó a la semana y la cuota del acuerdo tampoco estaba: «Del acuerdo le tocaban $X y abonó $Y: le faltaron $Z» (`faltaDelAcuerdo()`, nunca más que `deuda_total`). (4) «Esta semana ya la tenía pagada: la pagó por adelantado el X» y «Quincenal/Mensual: esta semana no le tocaba pagar» dicen el día. (5) Con «Rodar todo» (`rodados_por_deuda.todo`, no anulado) las cuotas del acuerdo dejan de pedirse desde ese día | ZALA no lo usa |
| C29 | **La pestaña Deudas con su historia** (1-dic-2026, Cartera → Deudas y Ficha del cliente → Deudas) | Grupos: `por cobrar` (`pendiente`) · `dentro del acuerdo` (`en_convenio`) · `pasadas al final` (`rodada`) · `pagadas` (`pagada`) · `quitadas` (no es un estado: es el renglón «Deuda ELIMINADA» de `contratos_auditoria`, mig 189). Arriba, una sola cifra: «Deudas por cobrar hoy» | `agruparDeudas()` e `historiaDeDeuda()` en `src/utils/historiaDeudas.ts`; la pieza es `DeudasConHistoria.tsx`. **No es una cifra nueva:** «por cobrar hoy» es la suma de `monto_pendiente` de las `pendiente`, la misma que la pestaña mostraba antes y la misma de `loQueDebe().deudas`. Las del acuerdo **no** dicen un monto como deuda: dicen «Va X de N cuotas» y «Entró por $X» (lo que ENTRÓ, no lo que debe — caso LIBINTO). **Solo lo seguro** (decisión del dueño): la base no guarda con qué pago se pagó cada deuda ni cuándo quedó pagada, y la historia no lo adivina. «Ya abonó» = `monto − monto_pendiente`; al editar, si el cambio baja lo abonado avisa antes de guardar (caso JAIRO RLI14H). Las noticas de cambios dicen de cuál deuda son desde la mig 231 (`contratos_auditoria.deuda_id`); las de antes salen aparte | **ZALA no lo lee** (es la pantalla de la oficina). Lo que se cobra ya lo tiene en `zala.deudas` |
| C30 | **La retención y la semana ya pagada de la nómina** (23 y 29-dic-2026, D-122; Reportes → Nómina, desprendible y descarga) | `ya_pagada` ($0, en gris): «La semana del X al Y: ya se pagó con la retención del Z» / «…: ya se le pagó en la nómina de la semana del …» · retención de $17.500: «$10.000 por retener + $7.500 por la semana del X al Y, la más vieja que debía» · retención de $10.000: «…: la semana del X al Y ya se había pagado con la retención del Z» / «…ya se le pagó en la nómina de la semana del …» / «el cliente no debía ninguna semana» · «Retuvieron la moto prestada X» · reverso de la prestada: «Está prestada al cliente de la X: lo que él paga se le cuenta a esa placa» | `nominaSemanaDetallada()` en `src/utils/nominaCobradores.ts`, desde la semana del 14-dic (`DESDE_D122`). La semana que cubre una retención es la más vieja que el cliente **no tenía completa para la nómina** en ese instante (sin pagar o sin la cuota de su acuerdo); la que llenó un acuerdo cuenta como al día desde el día del acuerdo. «No debía ninguna» = todas pagas, o la siguiente todavía no se le exigía ese día. **No es una cifra del cliente:** es lo que se le paga al supervisor; **no es** «lo que debe hoy» (C3) ni los días en mora | ZALA no lo usa |

### 🔴 Las DOS cuentas de días — nunca se confunden (regla del dueño, 9-sep-2026)

| | **Días en mora** (C2) | **Días desde su último pago** (C2b) |
|---|---|---|
| Desde cuándo cuenta | Desde el día que le tocaba pagar su ciclo y **no lo pagó o no lo completó** | Desde el último día que **abonó algo**, del monto que sea |
| ¿Un abono parcial la reinicia? | **No.** Sigue corriendo hasta que complete la cuota | **Sí.** Vuelve a cero con cualquier abono |
| En el código | `diasEnMora()` · `zala.cliente.dias_mora` · `vencida_texto` | `diasSinPago` · `zala.cliente.dias_sin_pago` · `dias_texto` |
| En pantalla dice | "6d en mora" · "En mora hace 6 días (desde el día que le tocaba pagar)" | "Último pago hace 13 días" |
| Para qué se usa | **Manda:** decide recolección, ordena la lista de Cartera y el panel Hoy, y marca el paso del protocolo | Informativa: se le nombra al cliente en el mensaje porque él la reconoce |

Ejemplo que las separa: quien debe 3 semanas y abonó $50.000 ayer lleva **1 día** desde su último
pago y **16 días** en mora. Por eso la lista se ordena por la segunda y no por la primera, y por eso
el mensaje de mora lleva las dos, cada una con su palabra.

**La regla que manda sobre todo esto:** el número que se cobra siempre resta lo ya pagado; si ya
pagó, dice $0. "Le falta por pagar", "total del acuerdo" y "deuda registrada" son tres cosas
distintas y no comparten etiqueta.

---

## Parte 3 — Preguntas para el dueño

Cada respuesta cambia una fila de arriba. Se responden de a una.

1. ~~Vocabulario de la moto recogida.~~ **Respondido 4-sep:** la palabra es **retenida**;
   "guardada" e "inmovilizada" también se usan y se aceptan como sinónimos. En la base sigue
   diciendo `Recuperada`; la vitrina traduce.
2. ~~Los cuatro estados del cliente que nadie escribe.~~ **Respondido 4-sep:** se dejan en el
   diccionario para que no se pierdan y **se definen después**. Mientras tanto, ZALA no los usa.
3. **Deuda en convenio.** Cuando un cliente pregunta cuánto debe, ¿ZALA dice solo la cuota del
   convenio, o también "y tienes $X pendientes dentro del convenio"?
4. **Encargado.** ¿ZALA puede decir "tu cobrador es Brandon"?
5. **Saldo a favor.** ¿ZALA lo menciona ("tienes $30.000 a favor") o solo lo ve la oficina?
6. **Plazo extra y promesa de pago.** ZALA nunca los da. Pero si ya existen, ¿los informa
   ("tienes plazo hasta el viernes")?
7. **`Finalizado` vs `Cancelado`** en el contrato: confirmar qué motivo de liquidación da cada
   uno `[verificar en cerrar_liquidacion]`.

---

## Parte 5 — La vitrina (esquema `zala`, migraciones 126 · 131 · 132 · 134)

Lo único que ZALA puede ver. Cinco vistas y una tabla, todas de solo lectura, con el resultado
ya cocinado y en palabras del negocio. El catálogo columna por columna vive en la tabla
`zala.diccionario` (es la fuente; este documento la resume):

| Vista | Una fila por | Lo que trae |
|---|---|---|
| `zala.cliente` | contrato vivo (Activo o Suspendido) | **`debe_hoy`** (la cifra, ya resta lo pagado) y su desglose `cuota_falta` + `acuerdo_falta` + `deudas_falta`; `debe_hoy_detalle` en palabras; `estado_cartera` (al-dia / gabela / mora) y `estado_texto`; `dias_mora`; `balde_hoy`; `plazo_extra_vigente`; `proximo_pago_fecha/monto` (el monto trae su semana + lo que ese día le toca del acuerdo, mig 219: ver C27); `ultimo_pago_*`; `pagos_por_confirmar`; `saldo_a_favor` (se muestra, nunca se resta); su moto (`placa`, `su_moto_estado`, `placa_que_usa`, `en_prestamo`); `encargado`, **`encargado_id`** y **`encargado_whatsapp`** (mig 132: el reparto de ZALA va por id, y el número sale del usuario en MotoGestión); `convenio_abonado` cuenta **solo los pagos desde la firma del acuerdo vigente** (mig 132); `va_cajas` de `total_cajas`. **Para la tanda (mig 134):** `zala_puede_escribir` + `no_escribir_porque` (la decisión la toma MotoGestión: lista negra o número inválido = no; retenida = sí), `cobro_automatico` (Activo ∧ cifra verificada ∧ sin plazo ni promesa pendientes), `plantilla_hoy` (la clave del mensaje de hoy), `debe_hoy_texto` (`$202.000`). Los Diario traen `debe_hoy` en null: su cuenta se consulta en la oficina |
| `zala.moto` | moto | `estado` en palabras, `cliente`, `encargado`, `prestamo`, `retencion_fecha`, `en_taller_desde`, SOAT y tecnomecánica con días |
| `zala.pagos` | pago de los últimos 120 días | fecha de pago, valor, método, `referencia`, `estado_texto` (confirmado / en verificación / rechazado), `es_plata_real`, `registrado_por` (mig 134) |
| `zala.plantillas` (mig 134) | mensaje | `clave` → `plantilla_meta` vigente en Meta, `variables` en orden para `{{1}}…{{n}}`, `texto` con comodines (para la ventana de 24 h), `activa`. El código nunca nombra una plantilla: la base traduce. **`estado_cuenta`** (mig 223, D-090) no sale de `plantilla_hoy`: lo manda solo el botón de la ficha cuando el cliente pide su estado de cuenta; no es cobro; variables nombre · placa · fecha · valor (= «Debe hoy») y botón «Ver el detalle completo» |
| `zala.convenios` | acuerdo vigente o incumplido | cuota, total pactado, abonado (solo pagos desde la firma de ESE acuerdo — mig 132), `exigido_a_hoy`, `falta_a_hoy`, próxima cuota, semanas cubiertas, deudas que entraron |
| `zala.deudas` | deuda pendiente o en convenio | `que_es` en palabras, `falta`, `estado_texto` |
| `zala.cuentas_pago` (mig 200) | grupo con cuentas encendidas | `cuentas_texto` (el mismo {cuentas} que arma la app con `textoCuentas()`: un renglón, «A y B»), `cuentas` (banco, tipo, número, titular) y `numeros` (solo dígitos). **Solo las cuentas encendidas** en Configuración → Cuentas bancarias: apagar una la saca al instante. Los `numeros` son de la empresa: la protección de ZALA contra celulares en las variables debe dejarlos pasar (un Nequi es un celular; desde el 15-sep fallaba todo mensaje de cuentas con un solo Nequi). Grupo sin cuentas = no sale (hoy USADAS) |
| `zala.portafolios` (mig 217) | grupo | `grupo` (el nombre, el mismo de `zala.cliente.grupo` y `zala.cuentas_pago.grupo`) y `activo` (false = apagado: no recibe motos nuevas). La lista la maneja el dueño desde Configuración → Grupos: un grupo nuevo sale acá solo, sin tocar ZALA |
| `zala.diccionario` | columna | `significado`, `valores`, **`zala_lo_dice`** (sí / no / solo si pregunta / por confirmar), `confirmado_por_dueno` |

**Cómo se calcula:** las funciones `zala.*` son el espejo SQL de `cicloPago.ts` (`loQueDebe`,
`faltaDelAcuerdo`, `cuotaConvenioDelPeriodo`, `periodosConvenioExigidos`, `desgloseExigible`,
`diasEnMoraV2`, `calcularEstadoCartera`) y del balde del panel Hoy. La exigencia de cajas no se
duplica: se reusa `public.cajas_exigidas`, la del motor. La prueba espejo
(`motogestion/scripts/vitrina-espejo.browser.js`) compara pantalla y base contrato por contrato.

**Lo abonado a un acuerdo se cuenta desde su firma** (mig 132, 8-sep-2026): solo pagos con
`created_at >= convenio.created_at`, el mismo corte del motor (mig 119) y de la nómina. Antes
Cartera y la vitrina sumaban todos los pagos del contrato — iguales entre sí, distintas del motor,
y la prueba espejo no podía verlo. Se destapó con el primer contrato con dos acuerdos (BRADER
GUZMAN, YAL65H): el segundo nacía con los $148.000 del primero acreditados. Hay prueba en
`loQueDebe.test.ts`.

**Quién entra:** el rol `zala_lector` (USAGE en `zala`, SELECT en sus vistas, nada más). Nace sin
contraseña; la pone el dueño a mano. Desde la app, `public.zala_vitrina('cliente')` devuelve la
vista como JSON solo a ADMIN / ADMIN_PRINCIPAL / ANALISTA (para la prueba y los informes).

**Pendiente de la palabra del dueño** (marcado `por confirmar` en el diccionario): si ZALA
menciona el saldo a favor, el nombre del encargado, el plazo extra y la promesa de pago.
Recomendación cargada: saldo a favor y encargado sí (informativo); plazo y promesa solo si ya
existen y nunca como oferta.

## Parte 4 — Regla de ahora en adelante

Toda función nueva que cree un estado, un valor posible o una cifra que se muestre, entrega
**tres cosas** en la misma migración o commit:

1. Su fila en este documento y en `zala.diccionario`.
2. Su columna (o valor) en la vista de `zala` que corresponda.
3. Su caso en la prueba espejo (`loQueDebe()` de la pantalla contra `zala.cliente` de la base).

Sin las tres, la tarea no se cierra.

## Parte 6 — Respuestas al contrato de ZALA (8-sep-2026)

El proyecto ZALA mandó su `CONTRATO-CON-MOTOGESTION.md` con una lista de pedidos (§5) y 12
preguntas (§5.6). Esto es lo que se respondió y dónde vive cada cosa. **Regla: ZALA no lee
`public`; todo lo que necesita está en `zala.*`.**

### Los pedidos del §5

| Pedido | Respuesta |
|---|---|
| 5.1 `encargado_id` | ✅ `zala.cliente.encargado_id` y `encargado_whatsapp` (mig 132). El encargado es el SUBADMIN de la moto **original** (si anda en una prestada, el de la suya). Nunca visitador ni admin. El número sale de `profiles.whatsapp` (Usuarios → editar); reemplaza el `equipo.json` |
| 5.2 `proximo_pago_fecha` siempre | ✅ Ya viene para todo contrato con motor; **no depende de `dia_pago`** (sale del calendario de cajas). Los únicos vacíos son Diario y sin motor — a esos no se les manda cobro automático (`cobro_automatico = false`) |
| 5.3 ¿a quién no se le escribe? | ✅ `zala_puede_escribir` + `no_escribir_porque` (mig 134). `contratos.en_lista_negra` **no existe**: la lista negra vive en `clientes.lista_negra` y ya está resuelta en la columna |
| 5.4 pagos con referencia y quién registró | ✅ `zala.pagos`: `referencia`, `valor` (no `monto`), `fecha_pago`, `placa`, `contrato_id`, `registrado_por` (mig 134) |
| 5.5 GPS / llaves / visitas de cobranza / apagado | **GPS y apagado remoto: no existen en MotoGestión** (ni un campo; pedido del dueño del 2-sep, sin construir). **Llaves: sí existe** desde el 3-sep (`recepciones_vehiculo.llave_entregada`: si el cliente no entregó la llave y hubo que ir con la copia). **"Visitar para cobrar" no existe como paso**: aquí se visita para retener; lo que hay es `gestiones_cobro` (mensaje · llamada · sirena · plazo · recolección) — ese ES el cuaderno de gestión. Reparto acordado: estado del activo en MotoGestión; conversación y acuses en ZALA |
| 6.1 aprobación de envíos | Decisión del dueño: al principio solo ADMIN_PRINCIPAL; después por persona. Se resuelve con el sistema de permisos existente (`enviar_mensaje`; `enviar_masivo` se quitó el 17-nov con el botón, D-092), sin cola nueva. Todo envío guarda quién pidió, quién aprobó y el acuse (`gestiones_cobro.mensaje_*`, mig 133) |
| 7 tecnología | React 19 + TypeScript + Vite, base en Supabase, **desplegada en Vercel** (no corre en un PC). Está en git: `GPSsatelital/gps-satelital`. La llamada a ZALA sale de la Edge Function `enviar-mensaje` — la llave nunca está en el navegador |

### Las 12 preguntas del §5.6

| # | Pregunta | Respuesta corta | Dónde vive |
|---|---|---|---|
| 1 | `contratos.estado = Suspendido` (58) | La moto está guardada en la empresa. Tres causas: recogida por mora, entregada temporalmente por el cliente (incapacidad, viaje), o varada en taller. `motivo_suspension` lo dice. Vuelve a Activo al entregársela | `zala.cliente.moto_retenida`, `motivo_suspension`, `su_moto_estado` |
| 2 | Finalizado vs Cancelado | **Finalizado** = terminó bien (liquidación por cumplimiento o retiro voluntario). **Cancelado** = se activó y se cerró mal (liquidación por incumplimiento). Un contrato "En proceso" que se cancela **se borra**, no queda | No están en `zala.cliente` (solo vivos). Parte 1 §3 |
| 3 | `motos.estado = Recuperada` (36) | La moto volvió a poder de la empresa después de estar con un cliente — por recolección o porque la entregó. No distingue la causa; la causa está en el contrato (`motivo_suspension`) | `zala.moto.estado` en palabras |
| 4 | Recorrido de `clientes.estado` | En proceso → Listo para visita → Pendiente evaluación → Aprobado → Activo → (En mora / En riesgo) → Retirado / Egresado / Rechazado / Lista negra. Registran secretaria o admin; visita el visitador o subadmin asignado; aprueba el admin; el wizard de contrato lo pone Activo | Parte 1 §1 |
| 5 | Las cajas | Una caja = un período de arriendo ($202.000 la semana: $176.000 empresa + $26.000 ahorro). El contrato se termina al llenar `total_cajas`, **por pagos, no por tiempo**. `cajas_pagadas` = llenas; `cajas_previas` = las que traía del sistema viejo; `cajas_exoneradas` = períodos **rodados** (la moto estuvo guardada por causa ajena al cliente): no se perdonan, se corren al final | `va_cajas` de `total_cajas`, `cajas_exigidas` |
| 6 | El ahorro | Es del cliente: $26.000 de cada semana pagada (más `ahorro_apertura` si venía del sistema viejo). Se le devuelve al liquidar o se le abona al graduarse a otra moto. **No es cuota ni descuento** | No está en `zala.cliente` a propósito: no se le dice por WhatsApp |
| 7 | Prorrateo | Los días entre la entrega de la moto y su primer día de pago. Se cobra el primer día de pago, día por día (domingo aparte). Solo aplica a contratos nuevos del wizard | `prorrateo_pendiente` |
| 8 | `empalme_cerrado` (12 de 211) | El visto bueno **del cliente** sobre su saldo migrado: checklist + firma + huella, con él presente. **No es señal de cuentas cuadradas** — la señal es `debe_hoy is not null` (espejo: 322 contratos, 0 diferencias). ZALA puede ignorar esta columna | — |
| 9 | Motivos de deudas | 12 conceptos, cada uno con **destino** (a qué bolsillo vuelve la plata): socio · socio de la prestada · reembolso a la empresa · ingreso de la empresa | `zala.deudas.que_es`, `destino`; catálogo `zala.conceptos_deuda` |
| 10 | Los portafolios | Los de `zala.portafolios` (mig 217): hoy COSTA, PRADERA, RASTREADOR (del fundador), USADAS (del club). El dueño crea grupos nuevos desde la app. Cada uno es una inversión independiente con recaudo y reportes aparte. **Cuentas bancarias sí son por grupo** (las de pago salen del grupo de la moto del cliente, nunca de otro). **El encargado NO es por grupo: es por moto** (`subadmin_id`) | `zala.cliente.grupo`, `encargado` |
| 11 | `ubicacion_fisica` (283 en bodega) | Campo informativo de Motos que **no se actualiza de forma confiable**. Para saber dónde está una moto usar `zala.moto.estado`, `zala.cliente.moto_retenida` y `en_taller_desde` | `zala.moto` |
| 12 | Liquidaciones "en taller" (21) | Etapa 2 de las 6 de una liquidación (Iniciada → **En taller** → Calculada → Documento → Firmada → Cerrada): la moto se revisa para valorar daños antes de cerrar la cuenta. Es interno; ZALA no interviene | — |

### Lo que sigue pendiente de la palabra del dueño
Los 4 `por confirmar` del diccionario: si ZALA menciona el saldo a favor, el nombre del encargado,
el plazo extra y la promesa de pago. Y los textos finales de las 10 plantillas, con la voz real
(ver `docs/PLANTILLAS-WHATSAPP.md`).

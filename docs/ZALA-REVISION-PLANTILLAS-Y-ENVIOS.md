# ZALA — estar en la misma página: plantillas y envíos (24-nov-2026)

Pedido de MotoGestión a ZALA. Para quien maneja ZALA.

Hoy cuadramos las **cifras** con la prueba espejo (`loQueDebe()` contra `zala.cliente`, contrato
por contrato). Faltan otras dos cosas que pueden quedar distintas sin que nadie se entere:

1. **Las plantillas:** el texto que tiene MotoGestión y el que aprobó Meta.
2. **Los envíos:** lo que MotoGestión anotó que salió y lo que ZALA mandó de verdad.

## Lo que ya hizo MotoGestión

El 24-nov a las 19:09 corrió la migración 228 con las tres plantillas que pidieron:

| `clave` | `plantilla_meta` | `variables`, en orden |
|---|---|---|
| `dia_pago` | `cobro_dia_pago_v2` | nombre · placa |
| `gabela` | `cobro_gabela_v2` | nombre · placa · dia_pago |
| `mora` | `cobro_mora_v3` | nombre · placa · dias · vencida · valor · dia_pago |

El texto de las tres quedó **idéntico** al que mandaron. La migración lo comprobó con la huella
(md5). Todavía no ha salido ningún envío con ellas.

## Pedido 1 · Para cerrar hoy: la huella de las tres en Meta

Meta guarda el cuerpo con números (`{{1}}`, `{{2}}`…) y nosotros con nombres (`{nombre}`,
`{placa}`…). Para comparar se pasa el nuestro a la forma de Meta y se saca la huella. Las nuestras
salen así:

| Plantilla | Letras | Huella (md5) en forma de Meta |
|---|---|---|
| `cobro_dia_pago_v2` | 365 | `9463248e37c7ec82fa73a4801d513d63` |
| `cobro_gabela_v2` | 480 | `48fcfe58634fb7d355bb4c8cb7ac8e3a` |
| `cobro_mora_v3` | 638 | `5522236f7adc9a2084146e90b81d2171` |

**Les pedimos:** la huella md5 del **cuerpo** (body) de cada una, tal como quedó aprobada en Meta.
- Si las tres coinciden, estamos iguales palabra por palabra.
- Si alguna no coincide, mándennos el cuerpo de Meta de esa, para ver la diferencia.

Las letras ya coinciden con las que mostraron al registrarlas (365, 480 y 638). Pero contar letras
no basta: una coma cambiada por un punto da el mismo número.

## Pedido 2 · Fijo: revisar las plantillas antes de cada tanda

Ustedes son los únicos que ven las dos cosas a la vez: leen `zala.plantillas` con `zala_lector` y
leen Meta. Por eso la revisión va de su lado. **Por cada fila de `zala.plantillas` que tenga
`plantilla_meta`:**

1. Que la plantilla exista en Meta, esté **APPROVED** y sea **UTILITY**.
2. Que el número de comodines del cuerpo de Meta sea igual a la cantidad de `variables`. Esto ya lo
   hacen hoy al enviar (el 400 «tiene N comodines y llegaron M variables»).
3. **Lo nuevo:** que la huella del cuerpo de Meta sea igual a la huella de nuestro `texto` en forma
   de Meta.

**Cómo se saca nuestra huella**, para que los dos lados calculen lo mismo:
- Se toma `texto` de `zala.plantillas`.
- Cada `{variable}` se cambia por `{{n}}`, donde n es su posición en `variables`, empezando en 1.
- Se saca el md5 de los bytes en UTF-8. Los saltos de línea van como `\n`, sin espacios agregados
  ni al inicio ni al final.
- Se compara solo con el **cuerpo** de Meta; encabezado, pie y botones van aparte.

Con `zala_lector` lo pueden sacar así:

```sql
with recursive r(clave, plantilla_meta, variables, i, t) as (
  select clave, plantilla_meta, variables, 1, texto
    from zala.plantillas
   where plantilla_meta is not null
  union all
  select clave, plantilla_meta, variables, i + 1,
         replace(t, '{' || variables[i] || '}', '{{' || i || '}}')
    from r
   where i <= cardinality(variables)
)
select clave, plantilla_meta, length(t) as letras, md5(t) as huella_forma_meta
  from r
 where i = cardinality(variables) + 1
 order by clave;
```

**Qué pasa si algo no cuadra:**
- Ese mensaje **no sale**: ni en la tanda ni desde un botón.
- A un envío desde un botón respondan **200 con `ok:false`, `estado: "fallo"` y el motivo en
  palabras** («la plantilla `cobro_gabela_v2` de Meta no coincide con la de MotoGestión»), igual
  que cuando Meta rechaza un mensaje. Así MotoGestión lo muestra en rojo y deja en el historial del
  cliente que ese mensaje **no salió** y por qué. Un 400 lo tomamos como petición mal armada: el
  funcionario lo ve, pero no queda anotado.
- Ustedes le avisan a Fredy qué plantilla es y qué parte cambió.

**Cuándo:** antes de cada tanda, y cada vez que cambie `texto_editado_el` en `zala.plantillas`.
Así, si alguien edita un texto en Configuración, se nota ese mismo día y no cuando le llegue al
cliente.

## Pedido 3 · El primer día de envíos reales: cuadrar lo que salió

El 25-nov es el primer cobro con las plantillas nuevas. Al final del día comparamos los dos
registros.

**Lo que anota MotoGestión:** por cada mensaje que sale desde un botón queda una fila en
`gestiones_cobro`. Lleva:
- `plantilla_usada`;
- `mensaje_id`, el que ustedes devuelven: el `id` de Meta, o el de la tarea (`t-…`) si quedó
  esperando aprobación;
- `mensaje_estado`, lo que contestaron **en ese momento** (`en_cola`, `enviado`, `fallo`…). No lo
  volvemos a consultar después; por eso el estado final se lo pedimos a ustedes;
- `mensaje_motivo` y la hora (`created_at`).

**Les pedimos, del 25-nov (hora de Bogotá):**
- Por cada mensaje: `id`, plantilla, estado final (enviado, entregado, leído o fallido), motivo si
  falló, hora, y si lo pidió **MotoGestión** (por `/api/enviar`) o lo mandó **ZALA sola**, leyendo
  `zala.cliente`.
- Un resumen: cuántos por plantilla y por estado.

**Cómo lo cruzamos:**
- **Los que pidió MotoGestión** se cruzan uno por uno por `mensaje_id`. Un id que está en un lado
  y no en el otro es un mensaje que uno de los dos sistemas no vio.
- **Los que mande ZALA sola** no quedan en nuestro historial, porque ustedes solo leen. Esos los
  comparamos por cantidad contra lo que esperaba la vitrina: los de `zala.cliente` con
  `cobro_automatico` y su `plantilla_hoy` de ese día.

Si el primer día cuadra, lo repetimos una vez por semana mientras las plantillas sean nuevas.

## Lo que hay que tener en cuenta

- **De nuestro lado no cambia nada:** `zala.plantillas` y `gestiones_cobro` ya tienen todo lo
  necesario.
- **Las plantillas viejas** (`cobro_dia_pago_v1`, `cobro_gabela_v1`, `cobro_mora_v2`) siguen
  aprobadas. No las borren todavía: si algo sale mal, MotoGestión vuelve a ellas con el SQL que
  trae la migración 228.
- **`aviso_recoleccion_v1` y las demás** entran en la misma revisión del pedido 2. Las que todavía
  no tienen `plantilla_meta` (por ejemplo `estado_cuenta`) no se revisan contra Meta: solo salen
  como texto dentro de las 24 horas.

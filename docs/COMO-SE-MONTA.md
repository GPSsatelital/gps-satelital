# Cómo está montado MotoGestión y cómo se vuelve a montar

> **Para qué es esta hoja:** si mañana se daña el computador, se borra el proyecto en Supabase o
> hay que entregarle el sistema a otro técnico, acá están las piezas, dónde vive cada una y en qué
> orden se reponen. Nació el 17-nov-2026 con el primer respaldo completo en el disco P:.
>
> **Regla:** acá van **nombres** de llaves, nunca su valor. El repositorio es público.

---

## 1. Las piezas

```
                 ┌──────────────────────────┐
  el código ───► │  GitHub                  │  GPSsatelital/gps-satelital (rama main)
                 └────────────┬─────────────┘
                              │ cada push a main publica solo
                 ┌────────────▼─────────────┐
  la app ──────► │  Vercel                  │  la página que usa el equipo
                 └────────────┬─────────────┘
                              │ lee y escribe con la sesión de cada usuario
                 ┌────────────▼─────────────┐
                 │  Supabase                │  proyecto jvfkprkjysjffhzjitgl
                 │   · la base (Postgres)   │  clientes, contratos, pagos… + reglas (RLS) y funciones
                 │   · los usuarios (Auth)  │  quién entra y con qué clave
                 │   · los archivos         │  carpetas `documentos` y `comprobantes`
                 │   · 3 funciones          │  avisar · enviar-mensaje · manage-users
                 │   · 3 tareas que corren  │  avisos de la mañana y de la tarde, foto de cartera
                 │     solas (pg_cron)      │  de cada noche
                 └────────────┬─────────────┘
                              │ solo lee el esquema `zala`, con el usuario `zala_lector`
                 ┌────────────▼─────────────┐
                 │  ZALA (proyecto aparte)  │  WhatsApp oficial; recibe los pedidos de
                 └──────────────────────────┘  `enviar-mensaje`
```

## 2. Dónde vive cada cosa dentro del repositorio

| Qué | Dónde |
|---|---|
| La app (pantallas, cálculos) | `motogestion/src/` |
| La estructura de la base, paso a paso | `motogestion/supabase/NNN_nombre.sql` — se corren **en orden de número** |
| Las 3 funciones de Supabase | `motogestion/supabase/functions/<nombre>/index.ts` |
| Pruebas de la plata | `motogestion/src/**/*.test.ts` (`npm test`) |
| Pruebas espejo contra la base real | `motogestion/scripts/*-espejo.browser.js` (se pegan en la consola con la sesión abierta) |
| Arranque y cierre de cada sesión de trabajo | `motogestion/scripts/arranque.mjs` · `cierre.mjs` |
| Reglas del negocio | `CLAUDE.md` |
| Decisiones, pendientes, historial | `docs/DECISIONES.md` · `docs/PENDIENTES.md` · `docs/HISTORIAL.md` |

## 3. Llaves y ajustes (solo los nombres)

**La app** — en `motogestion/.env` para trabajar en el PC, y en *Vercel → Settings → Environment
Variables* para la versión publicada:

| Nombre | Qué es | De dónde se saca |
|---|---|---|
| `VITE_SUPABASE_URL` | la dirección del proyecto de Supabase | Supabase → Project Settings → API |
| `VITE_SUPABASE_ANON_KEY` | la llave pública (va en la página; no es secreta) | mismo lugar |
| `VITE_ZALA_ENVIO` | `on` = los mensajes salen por ZALA; cualquier otra cosa = se abre WhatsApp en el equipo | se decide |

**Las funciones de Supabase** — en *Supabase → Edge Functions → Secrets*:

| Función | Llaves que usa |
|---|---|
| `avisar` | `CRON_LLAVE`, `VAPID_PRIVADA` (+ las que Supabase pone solo) |
| `enviar-mensaje` | `ZALA_URL`, `ZALA_LLAVE` (+ las que Supabase pone solo) |
| `manage-users` | solo las que Supabase pone solo (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) |

**Dentro de la base:**
- Las tareas programadas `avisos-manana` y `avisos-tarde` (migración 147) llevan la `CRON_LLAVE`
  escrita adentro: en el archivo dice `PEGA_AQUI_LA_LLAVE` y la real se pega al correrla.
- La tarea `cartera-cada-noche` (migración 190) no lleva llave: llama a `public.anotar_cartera_del_dia()`.
- El usuario `zala_lector` tiene su propia contraseña; la conoce ZALA.

> 🔴 **Lo que NO está en ningún respaldo y hay que guardar aparte, en un lugar seguro** (un gestor
> de contraseñas o un sobre sellado): la contraseña de la base, la `SUPABASE_SERVICE_ROLE_KEY`,
> `CRON_LLAVE`, `VAPID_PRIVADA`, `ZALA_LLAVE`, la contraseña de `zala_lector`, y las cuentas de
> GitHub, Vercel, Supabase y Meta. Sin ellas, con el respaldo se recupera la información pero no se
> puede volver a encender todo.

## 4. Montar el proyecto en un PC nuevo, para trabajar

1. Instalar **Node** (la versión LTS vigente), **git** y **Claude**.
2. Cuenta de Windows **USER**, y el proyecto en `C:\Users\USER\Documents\GitHub\gps-satelital`
   (la memoria de Claude usa esa ruta tal cual).
3. Clonar de GitHub, o copiar la carpeta `1-proyecto\gps-satelital` del respaldo, que trae además
   lo que todavía no se ha subido.
4. En `motogestion/`: `npm install`, crear `.env` con las variables del punto 3, y probar con
   `npm test` y `npm run build`.
5. La memoria de Claude: copiar la carpeta `5-memoria-claude` del respaldo a su lugar (lo explica
   el `LEEME.md` del disco).

## 5. Si se pierde la base — en este orden

**Primero, siempre:** *Supabase → Database → Backups → Restore*. Supabase guarda una copia de cada
una de las últimas noches y la devuelve completa: datos, reglas, funciones, usuarios y sus claves.
Ese botón resuelve casi todo. Las copias de Supabase **no se pueden bajar** (son una foto del disco
del servidor); por eso existe el respaldo propio.

**Solo si se perdió el proyecto entero de Supabase** (cuenta o proyecto borrado) se usa el respaldo
propio. Es trabajo de un técnico y toma días, no horas:

1. Proyecto nuevo en Supabase.
2. La estructura: correr las migraciones de `motogestion/supabase/` en orden. **Ojo:** varias son
   arreglos de datos de clientes puntuales (por ejemplo `181_roger_base_real.sql`); en una base
   vacía no tienen a quién arreglar y hay que revisarlas una por una antes de correrlas.
3. Los usuarios: crearlos otra vez en *Authentication*. `profiles.id` tiene que ser el mismo `id`
   del usuario; las claves no se recuperan, cada persona pone una nueva.
4. Los datos: cargar el archivo `motogestion-base-tablas-AAAA-MM-DD.json` del respaldo, tabla por
   tabla, respetando el orden de dependencias (primero `profiles`, `grupos`, `motos` y `clientes`;
   después `contratos`; después todo lo que cuelga de un contrato).
5. Los archivos: subir las carpetas `documentos/` y `comprobantes/` del respaldo a los buckets del
   mismo nombre, **con las mismas rutas**: la base guarda la ruta de cada archivo.
6. Las funciones: `supabase functions deploy avisar`, `… enviar-mensaje`, `… manage-users`, y sus
   llaves con `supabase secrets set`.
7. Las tareas programadas: correr otra vez las migraciones 147 (con la `CRON_LLAVE` real) y 190.
8. Cambiar `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en Vercel y volver a publicar.
9. Avisarle al proyecto ZALA: dirección nueva y contraseña nueva de `zala_lector`.

## 6. Cómo se saca un respaldo completo (el método del 17-nov-2026)

| Parte | Cómo |
|---|---|
| El proyecto | `robocopy` de la carpeta entera **sin** `node_modules` (se baja otra vez con `npm install`), más el único archivo que git guarda adentro de `node_modules` (`node_modules/.vite/vitest/<…>/results.json`); si falta, `git status` de la copia muestra un archivo de más. |
| La base | Con la sesión del ADMIN_PRINCIPAL abierta en la app: cada tabla de `public` por la API, de a 1.000 filas, ordenada por `id`, o por todas sus columnas si no tiene `id`. Se compara con el conteo exacto de cada tabla y se guarda en un solo JSON, más una hoja CSV por tabla para abrir en Excel. La lista de tablas sale de los `create table` de las migraciones: la API no deja listarlas con la llave pública. |
| Los archivos | Con la misma sesión: la lista completa sale de `storage/v1/object/list-v2/<bucket>` (`with_delimiter: false`; el listado carpeta por carpeta es cientos de veces más lento), y se guardan con el permiso de carpeta de Chrome (*File System Access*). El dueño escoge la carpeta y le da permiso; si se corta, se vuelve a correr y salta lo que ya está con el mismo tamaño. |
| La memoria de Claude | Las anotaciones se copian en cualquier momento; las bases `.claude-mem` y `.mempalace` solo con Claude cerrado. |
| La prueba | Cada archivo copiado se compara con el original y queda anotado en `COMPROBACION.txt`. |

Bajar los archivos gasta descarga de Supabase. Antes de bajarlos, mirar cuánto queda del cupo del mes.

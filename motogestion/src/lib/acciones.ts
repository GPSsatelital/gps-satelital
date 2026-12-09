import type { Role } from "../contexts/AuthContext";
import { minimoRodado, pesos } from "../utils/rodadoPorDeuda";

// Catálogo curado de ACCIONES sensibles controlables por usuario (Opción A).
// A diferencia de los MÓDULOS (qué pantallas ve, en modulos.ts), esto controla
// QUÉ puede hacer dentro de ellas. Cada acción tiene 3 estados por usuario:
// "permitir" | "bloquear" | (ausente = usar el default del rol).
//
// Principio "el rol es el techo": el default por rol define lo normal; el override
// por persona recorta (o, donde la BD lo permita, amplía). ADMIN_PRINCIPAL puede
// todo siempre (bypass en puede()).
//
// dbEnforced = además del frontend, se refuerza en la base de datos (migración 048),
// porque son acciones de dinero: esconder el botón no basta, la BD debe rechazarlas.

export type EstadoAccion = "permitir" | "bloquear";
export type AccionesUsuario = Record<string, EstadoAccion>;

// `modulo` = ViewKey del módulo al que pertenece la acción (para anidarla bajo su
// módulo en la UI de permisos). Los que caen en un módulo "siempre visible"
// (configuracion) se muestran en un grupo aparte al final.
export type AccionDef = { key: string; label: string; modulo: string; dbEnforced?: boolean };

export const ACCIONES: AccionDef[] = [
  // Cartera & Cobros
  { key: "registrar_efectivo",     label: "Registrar pago en efectivo",         modulo: "cobros", dbEnforced: true },
  { key: "confirmar_transferencia", label: "Confirmar / rechazar transferencia", modulo: "cobros", dbEnforced: true },
  { key: "eliminar_pago",          label: "Eliminar / anular un pago",          modulo: "cobros", dbEnforced: true },
  { key: "aplicar_saldo_favor",    label: "Aplicar saldo a favor",              modulo: "cobros" },
  // La llave se quedó con su nombre viejo para no tocar a quienes ya la tienen: desde el 9-dic (D-106)
  // solo deja REGISTRAR deudas. Editarlas o borrarlas es solo del ADMIN_PRINCIPAL (mig 240).
  { key: "editar_deuda",           label: "Registrar deudas",                   modulo: "cobros" },
  { key: "crear_convenio",         label: "Crear convenio",                     modulo: "cobros" },
  // Mensajes por el canal oficial (ZALA → Meta). Decisión del dueño (8-sep-2026): al principio
  // solo ADMIN_PRINCIPAL (le da el bypass) — ningún rol los trae por defecto; se reparten por
  // persona desde Usuarios cuando el canal esté probado. Mientras ZALA no esté conectada, los
  // botones siguen abriendo WhatsApp como siempre y este permiso no se consulta. Como ningún rol
  // lo tiene por defecto, `_acciones_default()` en SQL (mig 110) no necesita espejo.
  { key: "enviar_mensaje",         label: "Enviar mensajes por el canal oficial (ZALA)", modulo: "cobros" },
  // Tareas asignadas (mig 140). Techo en ADMIN y ADMIN_PRINCIPAL — decisión del dueño (10-sep):
  // "por ahora solo yo y Sergio, pero más adelante hay que contemplar que también lo haga la
  // secretaria". Por eso es una ACCIÓN y no un rol quemado: dárselo a Ángela será marcarle esta
  // casilla en Usuarios, sin tocar código ni volver a desplegar.
  { key: "asignar_tarea",          label: "Montarle una tarea a alguien",       modulo: "cobros", dbEnforced: true },
  // Caja
  { key: "cerrar_caja",            label: "Cerrar caja diaria",                 modulo: "caja" },
  // Contratos
  { key: "crear_contrato",         label: "Crear contrato (wizard)",            modulo: "contratos" },
  { key: "editar_contrato",        label: "Editar contrato",                    modulo: "contratos" },
  { key: "iniciar_liquidacion",    label: "Iniciar liquidación",                modulo: "contratos" },
  // Pasa el contrato completo (ahorros, semanas pagadas y deudas) a otra persona. Fuera de
  // SECRETARIA y SUBADMIN a propósito: la cesión termina cambiando dos `clientes.estado`, y el
  // trigger de la mig 019 solo se lo permite a ADMIN para arriba — dárselo a otro rol dejaría
  // cesiones a medias (contrato ya cambiado, estados fallando).
  { key: "ceder_contrato",         label: "Ceder contrato a otro cliente",      modulo: "contratos", dbEnforced: true },
  // RODAR EL TIEMPO (15-sep-2026). Correr al final las semanas que la moto estuvo guardada, en vez
  // de cobrarlas. Alarga el contrato: la empresa deja de cobrar esas semanas ahora.
  // Hasta hoy había DOS reglas distintas para lo mismo: Taller/Motos/Contratos lo dejaban solo a
  // ADMIN, mientras Inmovilizaciones y Cartera lo dejaban a quien operara el flujo. Se unifica en
  // esta acción: un solo interruptor para las 6 puertas.
  // El default respeta la decisión del dueño del 24-ago ("el subadmin también tiene permiso, es
  // parte de su trabajo; lo sagrado es el rastro"): nadie pierde lo que ya hacía. La acción existe
  // para QUITÁRSELA a alguien puntual desde Usuarios, no para repartirla.
  { key: "rodar_tiempo",           label: "Rodar el tiempo de un contrato",     modulo: "contratos" },
  // RODAR POR DEUDA (D-044, mig 191). A unos pocos clientes que deben más del mínimo (D-064: $500.000 hasta el
  // 30-nov-2026, después $700.000) se les pasa el
  // tiempo que deben al final del contrato, con recargo. Decisión del dueño (6-oct): "solo yo, o
  // Sergio ya después de la capacitación" → ningún rol lo trae; ADMIN_PRINCIPAL lo tiene por el
  // bypass y a Sergio se le prende desde Usuarios. La base lo exige en las dos funciones (puede_accion).
  { key: "rodar_por_deuda",        label: `Rodar por deuda (más de ${pesos(minimoRodado())})`, modulo: "contratos", dbEnforced: true },
  // Inmovilizaciones
  // D-088 (14-nov-2026): devolver la moto retenida con el SOAT o la tecnomecánica vencidos, como
  // excepción, con motivo y casilla. Ningún rol lo trae: el ADMIN_PRINCIPAL lo tiene por el bypass y a
  // otra persona se le prende desde Usuarios (el dueño se lo dio a CARLOS ALVAREZ el mismo día). La
  // regla de papeles vive solo en la pantalla, por eso no hay espejo en `_acciones_default()`.
  { key: "entregar_papeles_vencidos", label: "Entregar moto retenida con papeles vencidos (excepción)", modulo: "inmovilizaciones" },
  // Motos
  { key: "recolectar_moto",        label: "Recolectar / retener moto",          modulo: "motos" },
  { key: "cambiar_grupo_moto",     label: "Cambiar el grupo de una moto",       modulo: "motos" },
  // Clientes
  { key: "editar_cliente",         label: "Editar datos de clientes",           modulo: "clientes" },
  { key: "aprobar_visita",         label: "Aprobar / rechazar visita o cliente", modulo: "clientes" },
  { key: "lista_negra",            label: "Poner / quitar lista negra",         modulo: "clientes" },
  // Plata que SALE de la caja: el cliente se retira antes de recibir moto y se le devuelve su
  // base completa. Más delicado que registrar un ingreso — por eso acción propia y no colgada de
  // "editar_cliente". Default SECRETARIA + ADMIN (los mismos que reciben la base).
  // Desde la mig 172 la base lo revisa en devolver_base(): espejo en _acciones_default().
  { key: "devolver_base",          label: "Devolver la base inicial",           modulo: "clientes", dbEnforced: true },
  // Pasar a saldo a favor lo que el cliente dio POR ENCIMA de la base exigida (mig 156). Es la
  // ÚNICA plata de la base que se puede mover: los $308.000 y el ahorro no se tocan. Default
  // SECRETARIA + ADMIN: la misma gente que recibe la base y que hoy aplica el saldo a favor.
  { key: "mover_excedente_base",   label: "Pasar el excedente de la base a saldo a favor", modulo: "cobros" },
  // Referidos — otra plata que SALE (el premio, o el dinero que se paga en vez del premio).
  // Mismo criterio que devolver_base: acción propia y no colgada de "editar_cliente", con default
  // SECRETARIA + ADMIN porque la secretaria es quien maneja el efectivo de la oficina.
  { key: "entregar_premio",        label: "Entregar premio de referidos",       modulo: "referidos", dbEnforced: true },
  // Configuración (módulo siempre visible)
  { key: "editar_configuracion",   label: "Editar configuración / mensajes",    modulo: "configuracion" },
  // Salida de datos. Va en "reportes" pero controla TODOS los botones de descarga del sistema
  // (informes, historial de pagos, listado de motos). Un archivo descargado se sale del control
  // de la app: queda en el celular, se reenvía por WhatsApp y sobrevive a que la persona se vaya
  // de la empresa — por eso es más delicado que verlo en pantalla. Default ADMIN+AP, 27-jul-2026.
  { key: "exportar_datos",         label: "Descargar datos (Excel / CSV)",      modulo: "reportes" },
];

export const ACCION_KEYS = ACCIONES.map(a => a.key);

// Default por rol (el "techo" de cada rol). El admin puede recortar/ampliar por persona.
// ADMIN_PRINCIPAL no se lista porque el bypass de puede() le da todo.
// Alineado con las reglas del negocio (CLAUDE.md): ADMIN no registra efectivo ni
// elimina pagos; SECRETARIA registra/confirma dinero; SUBADMIN gestiona sus motos.
// Defaults = comportamiento ACTUAL del código (Opción 1 elegida por el usuario:
// preservar acceso, el admin recorta por persona desde la UI). Auditado contra el
// código real, no contra la regla escrita (que en algunos casos es más estricta):
//   registrar_efectivo/aplicar_saldo_favor = puedePagoNormal (SECRETARIA + ADMIN)
//   confirmar_transferencia/cerrar_caja     = esSecretaria (SECRETARIA)  [ADMIN NO]
//   eliminar_pago                           = solo ADMIN_PRINCIPAL (bypass)
//   crear/editar_contrato, editar_deuda     = puedeCrear (ADMIN)
//   aprobar_visita/lista_negra/cambiar_grupo/config = esAdmin (ADMIN)
//   recolectar_moto/iniciar_liquidacion     = ADMIN + SUBADMIN
//   crear_convenio                          = staff de cobro (SECRETARIA + ADMIN)
export const DEFAULT_ACCIONES: Record<Role, string[]> = {
  ADMIN_PRINCIPAL: ACCION_KEYS,
  ADMIN: [
    // 15-sep-2026: la pantalla y la base decían cosas distintas — `_acciones_default()` en SQL SÍ
    // se lo daba a ADMIN (y el trigger de la mig 067 lo habría dejado pasar), pero acá estaba
    // ausente, así que el botón no salía. Decisión del dueño: Sergio sí puede. Se repone acá;
    // la base ya lo tenía, por eso no hubo migración.
    "registrar_efectivo", "aplicar_saldo_favor",
    "crear_contrato", "editar_contrato", "editar_deuda", "crear_convenio",
    "recolectar_moto", "cambiar_grupo_moto", "iniciar_liquidacion", "ceder_contrato",
    "editar_cliente", "aprobar_visita", "lista_negra", "editar_configuracion",
    "exportar_datos", "devolver_base", "entregar_premio", "rodar_tiempo",
    "mover_excedente_base",
    // Decisión del dueño (10-sep): "por ahora solo yo y Sergio". Espejo en `_acciones_default()`
    // de la mig 140: si se toca acá, tocar allá.
    "asignar_tarea",
  ],
  SECRETARIA: [
    "registrar_efectivo", "confirmar_transferencia", "cerrar_caja",
    "aplicar_saldo_favor", "crear_convenio", "editar_cliente", "devolver_base",
    "entregar_premio", "mover_excedente_base",
    // Decisión del dueño (22-ago): ANGELA hace liquidaciones completas — es la de la plata en
    // oficina. Espejo en _acciones_default() de la mig 110: si se toca acá, tocar allá.
    "iniciar_liquidacion",
    // Ya lo hacía: en Cartera, el tiempo guardado se resuelve ANTES de crear el convenio.
    "rodar_tiempo",
  ],
  // El subadmin ya rodaba en Inmovilizaciones (entregar una retenida y devolver un préstamo):
  // decisión del dueño del 24-ago, confirmada el 15-sep.
  SUBADMIN: ["recolectar_moto", "iniciar_liquidacion", "rodar_tiempo"],
  // El visitador no aprueba, no cobra y no liquida: solo registra la visita que le asignaron.
  VISITADOR: [],
  // D-095: lo que haga se le habilita moto por moto cuando un supervisor lo pida, nunca una acción general.
  AUXILIAR: [],
  MECANICO: [],
  SOCIO: [],
};

// Lógica central de "¿puede esta persona hacer esta acción?" — la MISMA que replica
// la función SQL puede_accion() de la migración 048, para que frontend y BD coincidan.
export function calcularPuede(role: Role, acciones: AccionesUsuario | null | undefined, accion: string): boolean {
  if (role === "ADMIN_PRINCIPAL") return true;
  // Antes de los ajustes por persona, como en puede_accion() de la mig 226: uno viejo no le sirve.
  if (role === "AUXILIAR") return false;
  const ov = acciones?.[accion];
  if (ov === "permitir") return true;
  if (ov === "bloquear") return false;
  return (DEFAULT_ACCIONES[role] ?? []).includes(accion);
}

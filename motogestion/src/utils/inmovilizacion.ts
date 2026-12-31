// ¿Se le puede inmovilizar la moto a este contrato?
//
// POR QUÉ EXISTE ESTE ARCHIVO Y NO ESTÁ DENTRO DE cicloPago.ts:
// El candado antes era `calcularEstadoCartera(...) === "mora"`, y esa función a propósito NO
// conoce las deudas — solo mira si la caja del período está llena. Resultado: un cliente podía
// deber plata registrada y salir verde, con el botón de inmovilizar apagado. Meterle las deudas
// a `calcularEstadoCartera` habría movido de golpe los KPIs, los chips de Cartera, el Panel Hoy,
// la campana de alertas, los informes y las 27 pruebas de cicloPago. Por eso la regla de
// inmovilizar vive APARTE y compone las dos cosas: el estado del ciclo + la deuda registrada.
//
// LA REGLA (decisión del dueño, 28-jul-2026): se puede inmovilizar si está en MORA, en GABELA,
// o si debe CUALQUIER cosa. Sus palabras: "de aquí en adelante nadie tendría por qué tener deudas".
//
// Por qué gabela también: el motor de cajas necesita 2 días desde que exige la caja para llamarlo
// mora (0 días = al día, 1 = gabela, 2+ = mora). Con solo "mora", una flota recién migrada es
// inmovilizable en la calle pero imposible de registrar en la app durante sus primeros dos días —
// que fue exactamente lo que pasó con COSTA el 28-jul (~180 contratos).

import type { EstadoCartera } from "./cicloPago";

/**
 * Lo que se le cobra al cliente cuando hay que ir a buscar la moto (recolección o retención).
 * Es el costo del movimiento de personal, y se cobra CADA VEZ que se recoge — no una sola vez.
 *
 * Vive acá, en un solo lugar, porque antes estaba escrito a mano en dos inserciones y en tres
 * textos de pantalla: cambiar el valor obligaba a acordarse de los cinco, y el día que a alguien
 * se le escapara uno, la pantalla diría un precio y la deuda tendría otro.
 *
 * Subió de $20.000 a $30.000 el 5-ago-2026 (decisión del dueño). Las multas ya creadas conservan
 * el valor que tenían: esto solo aplica a las nuevas.
 */
export const MULTA_RECOLECCION = 30000;

/**
 * Lavada del vehículo al recibirlo (pedido del dueño, 2-sep-2026): en el formulario de novedad
 * se marca "hay que mandarla a lavar" y nace sola una deuda por este valor, con el concepto
 * `lavada` que ya existía (mig 095). El motor la cobra justo detrás de la multa —y, con la moto
 * retenida, las dos ANTES que la semana— y anota cuánto fue a lavada en `pagos.aplicado_lavada`
 * para que la caja la muestre aparte (mig 123; espejo en utils/repartoPago.ts).
 */
export const VALOR_LAVADA = 15000;

/**
 * Qué decirle al funcionario cuando la recolección no se guardó (mig 248, D-124). Desde la 248 la
 * base la guarda TODA o no guarda nada; lo único que la pantalla no puede saber es si la señal se
 * cortó DESPUÉS de guardarse. Por eso, ante la duda, se le pide tocar el botón otra vez: la ventana
 * manda el mismo número de recepción y la base contesta «ya estaba», sin repetir nada.
 * Caso que lo originó: DQL71I, 31-dic — la ventana vieja guardaba por pasos y quedó a medias.
 */
export function mensajeFallaRecoleccion(error: { message?: string | null; code?: string | null }): string {
  const m = (error.message ?? "").trim();
  const code = error.code ?? "";
  if (code === "PGRST202") {
    return "Falta actualizar la base de datos (migración 248). No se guardó nada: avisa a la oficina.";
  }
  if (code === "PGRST301" || /jwt expired/i.test(m)) {
    return "Tu sesión se venció. No se guardó nada: vuelve a entrar a la app y repite la recolección.";
  }
  // Contestó la base (código de Postgres de 5 caracteres): no guardó nada y dice por qué.
  if (/^[0-9A-Z]{5}$/.test(code) && m && m.length <= 300 && !m.startsWith("<")) {
    return `No se guardó nada: ${m}`;
  }
  // Sin señal, respuesta cortada o la página de error de un servidor de en medio: no se sabe.
  return "Se cortó la señal y no se sabe si alcanzó a guardarse. Toca el botón otra vez: si ya había quedado guardada, no se repite nada.";
}

export type RazonInmovilizar = "mora" | "gabela" | "deuda";

/** Rótulo corto para mostrar POR QUÉ se habilitó (queda en pantalla y en la gestión). */
export const RAZON_INMOVILIZAR_LABEL: Record<RazonInmovilizar, string> = {
  mora: "en mora",
  gabela: "en gabela (día de gracia vencido)",
  deuda: "con deuda pendiente",
};

/**
 * Devuelve la razón por la que se puede inmovilizar, o `null` si no se puede.
 *
 * Se devuelve la RAZÓN y no un booleano para que la pantalla pueda decir la causa real. Antes el
 * mensaje era siempre "El contrato no está en mora" por descarte, aunque el motivo fuera otro.
 *
 * `deudaPendiente` debe venir contando SOLO las deudas en estado `pendiente`. Las `en_convenio`
 * quedan fuera a propósito: quien financió su deuda en un convenio vigente y lo está cumpliendo no
 * debe quedar habilitado por esa misma deuda — se le cobra por la cuota del convenio, no
 * quitándole la moto. (Mismo criterio que ya usan Cartera e Inmovilizaciones para "cuánto debe".)
 */
export function razonParaInmovilizar(
  estadoCartera: EstadoCartera,
  deudaPendiente: number,
): RazonInmovilizar | null {
  if (estadoCartera === "mora") return "mora";
  if (estadoCartera === "gabela") return "gabela";
  if (deudaPendiente > 0) return "deuda";
  return null;
}

/** Frase para el usuario cuando NO se puede. Explica qué falta, no solo que está bloqueado. */
export function motivoNoInmovilizable(estadoCartera: EstadoCartera, deudaPendiente: number): string {
  if (razonParaInmovilizar(estadoCartera, deudaPendiente)) return "";
  return deudaPendiente > 0
    ? "El cliente está al día y su deuda ya está financiada en un convenio vigente."
    : "El cliente está al día con su cuota y no tiene deudas pendientes.";
}

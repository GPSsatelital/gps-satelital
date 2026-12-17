// ACTA DE ENTREGA Y RECIBO DE LA MOTO — D-066 (7-nov-2026), tabla `actas_vehiculo` (mig 216).
//
// Pedido del dueño: «que quede el tiempo, las condiciones y todo claro para que si hay algún
// inconveniente legal se pueda demostrar quién fue responsable del vehículo y en qué tiempo».
//
// Aquí viven las cuentas y el texto, sin pantalla ni base, para que las pruebas los cuiden:
//   · desde cuándo tenía la moto el cliente (la última vez que salió hacia él),
//   · cómo estaba la moto la vez anterior (para comparar),
//   · cuántos días y cuántos km,
//   · el texto que se firma (versión 1: falta la revisión del abogado),
//   · la copia corta que se le manda al cliente.
// El número, el código y la hora del cambio de manos los pone la BASE al guardar (mig 216), no esto.
//
// La regla para saber cuándo salió y cuándo volvió es la misma de `tiempoGuardado.ts`: una recepción
// con destino `con_cliente` es una salida hacia el cliente; cualquier otro destino es la moto entrando
// a la empresa.

import type { CondicionVehiculo } from "../hooks/useUbicaciones";

export type SentidoActa = "recibe" | "entrega";
export type MotivoActa =
  | "retencion_mora"
  | "entrega_voluntaria"
  | "liquidacion"
  | "prestamo_devolucion"
  | "devolucion_cliente"
  | "prestamo_entrega"
  | "otro";
/** `acompanante` = la acompañante registrada del cliente, que firma en su nombre (D-115, mig 245). */
export type PersonaActa = "cliente" | "acompanante" | "otra" | "nadie";
/** Cómo terminó la firma. Es lo que el funcionario elige en la ventana. */
export type FormaFirma = "firma" | "acompanante" | "se_nego" | "otra" | "nadie";
/** `null` = no se revisó. */
export type RespuestaLista = "si" | "no" | null;

/**
 * Sube cuando cambie el texto que se firma (por ejemplo, después de la revisión del abogado).
 * 2 (17-dic, D-115): la acompañante puede firmar al entregar, y con «No había nadie» se dice dónde estaba la moto.
 */
export const VERSION_TEXTO_ACTA = 2;
// Sin el nombre ni la cédula del arrendador, a propósito (decisión del dueño, 7-nov, D-068): el acta se amarra al
// contrato, que es el que dice quién es el arrendador. Así el cliente no ve esos datos al firmar, y la frase sigue
// siendo cierta si algún contrato llega a tener otro arrendador.
export const EMPRESA_ACTA = "CLUB MOTEROS CARTAGENA";
export const MODALIDAD_ACTA = "arrendamiento con opción de adquisición";

export const MOTIVO_ACTA_LABEL: Record<MotivoActa, string> = {
  retencion_mora: "Recolección por mora",
  entrega_voluntaria: "Entrega voluntaria del cliente",
  liquidacion: "Entrega para la liquidación del contrato",
  prestamo_devolucion: "Devolución de la moto prestada",
  devolucion_cliente: "Devolución de su moto al cliente",
  prestamo_entrega: "Préstamo de una moto de reemplazo",
  otro: "Otro motivo",
};

export function esPrestamo(motivo: MotivoActa): boolean {
  return motivo === "prestamo_entrega" || motivo === "prestamo_devolucion";
}

/**
 * La lista de chequeo. Los 9 primeros son los del asistente del contrato (`CHECKLIST` de
 * `WizardContrato.tsx`), con las mismas palabras: la prueba lo vigila. Los 4 últimos son lo que el
 * contrato dice que va con la moto y que nadie revisaba al recibirla (cláusula cuarta) más el casco.
 */
export const LISTA_ACTA = [
  { clave: "luces_delanteras", label: "Luces delanteras funcionando" },
  { clave: "luces_traseras", label: "Luces traseras funcionando" },
  { clave: "frenos", label: "Frenos funcionando correctamente" },
  { clave: "espejos", label: "Espejos completos" },
  { clave: "llantas", label: "Llantas en buen estado" },
  { clave: "combustible", label: "Tanque con combustible" },
  { clave: "sirena", label: "Prueba de sirena activada" },
  { clave: "apagado_remoto", label: "Prueba de apagado remoto" },
  { clave: "sin_danos", label: "Sin daños visibles" },
  { clave: "placa", label: "Placa en la moto" },
  { clave: "licencia_transito", label: "Licencia de tránsito (tarjeta de propiedad)" },
  { clave: "soat", label: "SOAT" },
  { clave: "casco", label: "Casco" },
] as const;

export type ClaveLista = (typeof LISTA_ACTA)[number]["clave"];
export type ListaActa = Partial<Record<ClaveLista, RespuestaLista>>;

// ── Fechas y horas de Colombia ─────────────────────────────────────────────────────────────────
// Se calculan a mano (UTC−5, Colombia no cambia de hora) para que el papel diga lo mismo en
// cualquier aparato y las pruebas no dependan de la zona del computador.

const OFFSET_COLOMBIA_MS = -5 * 3600 * 1000;
const DIAS_SEMANA = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

/** Una fecha que puede ser solo el día (`YYYY-MM-DD`, como `contratos.fecha_entrega`) o un instante. */
export type MomentoActa = { fecha: string; soloFecha: boolean };

/** La hora como la manda la base («…25.166984+00:00») se recorta a milésimas: así la leen igual todos los navegadores. */
function parseInstante(s: string): number {
  return Date.parse(s.replace(/(\.\d{3})\d+/, "$1"));
}

function instanteDe(m: MomentoActa): number {
  return m.soloFecha ? Date.parse(m.fecha.slice(0, 10) + "T00:00:00-05:00") : parseInstante(m.fecha);
}

/** El día de Colombia (`YYYY-MM-DD`) en que cae un instante. */
export function diaColombia(instante: string): string {
  return new Date(parseInstante(instante) + OFFSET_COLOMBIA_MS).toISOString().slice(0, 10);
}

function relojColombia(m: MomentoActa): Date {
  // Corrida 5 horas: sus getUTC* dan la fecha y la hora de Colombia.
  return new Date(instanteDe(m) + OFFSET_COLOMBIA_MS);
}

/** "sábado 7 de noviembre de 2026, a las 12:06 p. m." · solo el día: "jueves 2 de julio de 2026". */
export function fechaLargaActa(m: MomentoActa): string {
  const d = relojColombia(m);
  const dia = `${DIAS_SEMANA[d.getUTCDay()]} ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;
  return m.soloFecha ? dia : `${dia}, a las ${horaActa(m.fecha)}`;
}

/** "12:06 p. m." en Colombia. */
export function horaActa(instante: string): string {
  const d = relojColombia({ fecha: instante, soloFecha: false });
  const h = d.getUTCHours();
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(d.getUTCMinutes()).padStart(2, "0")} ${h < 12 ? "a. m." : "p. m."}`;
}

/** "7/11/2026" en Colombia. */
export function fechaCortaActa(m: MomentoActa): string {
  const d = relojColombia(m);
  return `${d.getUTCDate()}/${d.getUTCMonth() + 1}/${d.getUTCFullYear()}`;
}

/** Los días de calendario de Colombia entre el «desde» y el «hasta» (el mismo día = 0). */
export function diasDeTenencia(desde: MomentoActa, hasta: string): number {
  const a = desde.soloFecha ? desde.fecha.slice(0, 10) : diaColombia(desde.fecha);
  const b = diaColombia(hasta);
  return Math.max(0, Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000));
}

/** "menos de un día" · "1 día" · "34 días". */
export function textoDias(n: number): string {
  if (n <= 0) return "menos de un día";
  return n === 1 ? "1 día" : `${n} días`;
}

/** "12.430" — sin depender del idioma del aparato. */
export function miles(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** "0045": el número del acta como va en el papel. */
export function numeroActaTexto(numero: number): string {
  return String(numero).padStart(4, "0");
}

// ── La vez anterior: cuándo salió hacia el cliente (o cuándo entró a la empresa) ─────────────────

export type RecepcionParaActa = {
  id: string;
  moto_id: string | null;
  ubicacion_destino: string;
  created_at: string;
  kilometros: number | null;
  condicion_general?: CondicionVehiculo | null;
  descripcion_danos?: string | null;
};

export type ActaPrevia = {
  id: string;
  recepcion_id: string | null;
  moto_id: string;
  sentido: SentidoActa;
  created_at: string;
  tenencia_desde: string | null;
  km: number | null;
  anulada_at: string | null;
  detalle?: {
    estado?: { condicion?: CondicionVehiculo | null; danos?: string | null } | null;
    lista?: ListaActa | null;
  } | null;
};

/** Cómo estaba la moto la última vez que cambió de manos, para ponerlo al lado de cómo está hoy. */
export type VezAnterior = MomentoActa & {
  fuente: "contrato" | "recepcion" | "acta";
  km: number | null;
  condicion: CondicionVehiculo | null;
  danos: string | null;
  lista: ListaActa | null;
};

type EntradaVezAnterior = {
  motoId: string;
  /** El contrato del cliente. Solo cuenta su entrega si es de ESTA moto; en un préstamo no se pasa (`contratoDeLaVezAnterior`). */
  contrato: { moto_id: string | null; fecha_entrega: string | null } | null;
  /** `motos.kilometraje_inicial`: los km con que se entregó en el asistente del contrato. */
  kmEntregaContrato: number | null;
  recepciones: RecepcionParaActa[];
  actas: ActaPrevia[];
  /** La recepción que esta acta documenta, si ya existe: no cuenta como «la vez anterior». */
  recepcionActualId?: string | null;
};

/**
 * El contrato que cuenta para «la vez anterior». En un préstamo no cuenta: mientras dura, el contrato
 * apunta a la placa PRESTADA (el préstamo le cambia la placa), pero su fecha de entrega es la de la
 * moto propia del cliente. Si contara, el acta de la devolución diría que tuvo la prestada desde ese día.
 */
export function contratoDeLaVezAnterior<T>(motivo: MotivoActa, contrato: T | null): T | null {
  return esPrestamo(motivo) ? null : contrato;
}

function masReciente(cands: VezAnterior[]): VezAnterior | null {
  let mejor: VezAnterior | null = null;
  for (const c of cands) if (!mejor || instanteDe(c) > instanteDe(mejor)) mejor = c;
  return mejor;
}

/** Las actas vigentes de la moto en un sentido, con lo que se anotó en cada una. */
function desdeActas(p: EntradaVezAnterior, sentido: SentidoActa): VezAnterior[] {
  return p.actas
    .filter(a => a.moto_id === p.motoId && a.sentido === sentido && !a.anulada_at)
    .map(a => ({
      fecha: sentido === "entrega" ? a.tenencia_desde ?? a.created_at : a.created_at,
      soloFecha: false,
      fuente: "acta" as const,
      km: a.km,
      condicion: a.detalle?.estado?.condicion ?? null,
      danos: a.detalle?.estado?.danos ?? null,
      lista: a.detalle?.lista ?? null,
    }));
}

function desdeRecepciones(p: EntradaVezAnterior, haciaElCliente: boolean): VezAnterior[] {
  // Si la recepción ya tiene su acta, la cuenta el acta, que trae la lista de chequeo.
  const conActa = new Set(p.actas.filter(a => !a.anulada_at && a.recepcion_id).map(a => a.recepcion_id));
  return p.recepciones
    .filter(r => r.moto_id === p.motoId && r.id !== p.recepcionActualId && !conActa.has(r.id))
    .filter(r => (r.ubicacion_destino === "con_cliente") === haciaElCliente)
    .map(r => ({
      fecha: r.created_at,
      soloFecha: false,
      fuente: "recepcion" as const,
      km: r.kilometros ?? null,
      condicion: r.condicion_general ?? null,
      danos: r.descripcion_danos ?? null,
      lista: null,
    }));
}

/**
 * Para un RECIBO: la última vez que la moto salió hacia el cliente (la entrega del contrato, una
 * devolución o un préstamo). Es el «desde» del acta.
 *
 * Si después de esa salida la moto aparece recibida en la empresa y no hay otra salida registrada, el
 * sistema no puede asegurar desde cuándo la tenía: devuelve `salida: null` con el aviso, y el acta lo
 * dice así en vez de afirmar una fecha que no se puede sostener.
 */
export function ultimaSalidaHaciaElCliente(p: EntradaVezAnterior): { salida: VezAnterior | null; aviso: string | null } {
  const cands: VezAnterior[] = [];
  if (p.contrato && p.contrato.moto_id === p.motoId && p.contrato.fecha_entrega) {
    cands.push({
      fecha: p.contrato.fecha_entrega.slice(0, 10), soloFecha: true, fuente: "contrato",
      km: p.kmEntregaContrato ?? null, condicion: null, danos: null, lista: null,
    });
  }
  cands.push(...desdeRecepciones(p, true), ...desdeActas(p, "entrega"));
  const salida = masReciente(cands);
  if (!salida) {
    return { salida: null, aviso: "El sistema no tiene registro de cuándo salió la moto hacia el cliente." };
  }

  const ultimoDiaSalida = salida.soloFecha ? salida.fecha : null;
  const volvioDespues = p.recepciones
    .filter(r => r.moto_id === p.motoId && r.id !== p.recepcionActualId && r.ubicacion_destino !== "con_cliente")
    // Contra una salida de solo día, lo de ese mismo día se toma como anterior a la entrega.
    .filter(r => ultimoDiaSalida ? diaColombia(r.created_at) > ultimoDiaSalida : parseInstante(r.created_at) > instanteDe(salida))
    .sort((a, b) => parseInstante(a.created_at) - parseInstante(b.created_at))
    .pop();
  if (volvioDespues) {
    return {
      salida: null,
      aviso: `La moto aparece recibida en la empresa el ${fechaCortaActa({ fecha: volvioDespues.created_at, soloFecha: false })} `
        + "y no hay registro de que haya vuelto a salir hacia el cliente. Por eso el acta no dice desde cuándo la tenía.",
    };
  }
  return { salida, aviso: null };
}

/** Para una ENTREGA: la última vez que la moto entró a la empresa (cómo llegó). */
export function ultimaEntradaALaEmpresa(p: EntradaVezAnterior): VezAnterior | null {
  return masReciente([...desdeRecepciones(p, false), ...desdeActas(p, "recibe")]);
}

/** Los km que rodó entre la vez anterior y hoy. Si salen negativos, es un error al escribirlos. */
export function kmRodados(kmAhora: number | null | undefined, kmAntes: number | null | undefined): { km: number | null; aviso: string | null } {
  if (kmAhora == null || kmAntes == null) return { km: null, aviso: null };
  if (kmAhora < kmAntes) {
    return {
      km: null,
      aviso: `Los km de ahora (${miles(kmAhora)}) son menos que los de la vez anterior (${miles(kmAntes)}). Revise el número antes de guardar.`,
    };
  }
  return { km: kmAhora - kmAntes, aviso: null };
}

// ── La lista de chequeo ───────────────────────────────────────────────────────────────────────

export function textoRespuesta(r: RespuestaLista | undefined): string {
  return r === "si" ? "Sí" : r === "no" ? "No" : "Sin revisar";
}

export function resumenLista(lista: ListaActa): { si: number; no: number; sinRevisar: number } {
  let si = 0, no = 0;
  for (const it of LISTA_ACTA) {
    if (lista[it.clave] === "si") si++;
    else if (lista[it.clave] === "no") no++;
  }
  return { si, no, sinRevisar: LISTA_ACTA.length - si - no };
}

/** Cada punto con lo de la vez anterior al lado. `cambio` = pasó de «Sí» a «No» o al revés. */
export function comparacionLista(antes: ListaActa | null, ahora: ListaActa): {
  clave: ClaveLista; label: string; antes: RespuestaLista | undefined; ahora: RespuestaLista | undefined; cambio: boolean;
}[] {
  return LISTA_ACTA.map(it => {
    const a = antes ? antes[it.clave] : undefined;
    const h = ahora[it.clave];
    return { clave: it.clave, label: it.label, antes: a, ahora: h, cambio: !!a && !!h && a !== h };
  });
}

// ── Quién estuvo y si firmó ───────────────────────────────────────────────────────────────────

export function personaDeFirma(forma: FormaFirma): { persona: PersonaActa; firmo: boolean } {
  switch (forma) {
    case "firma": return { persona: "cliente", firmo: true };
    case "acompanante": return { persona: "acompanante", firmo: true };
    case "se_nego": return { persona: "cliente", firmo: false };
    case "otra": return { persona: "otra", firmo: false };
    case "nadie": return { persona: "nadie", firmo: false };
  }
}

/** Cómo terminó la firma, para la lista de actas de un contrato. Una anulada lo dice antes que nada. */
export function etiquetaFirmaActa(f: Pick<FilaActa, "firmo" | "persona" | "anulada_at">): { texto: string; tono: "ok" | "warn" | "bad" | "neutro" } {
  if (f.anulada_at) return { texto: "Anulada", tono: "bad" };
  if (f.firmo) return f.persona === "acompanante" ? { texto: "Firmó la acompañante", tono: "ok" } : { texto: "Firmó", tono: "ok" };
  if (f.persona === "cliente") return { texto: "Se negó", tono: "warn" };
  if (f.persona === "otra") return { texto: "Otra persona", tono: "neutro" };
  return { texto: "No había nadie", tono: "neutro" };
}

/**
 * Las opciones que ve el funcionario (D-115, 17-dic). Al ENTREGAR la moto firma el cliente o su
 * acompañante registrada, y nadie más: sin una de esas firmas la moto no sale (la base tampoco lo deja,
 * mig 245). Si el cliente no tiene acompañante registrada, solo queda él. Al RECIBIRLA sigue como antes:
 * a veces la trae otra persona y a veces no hay nadie (la moto abandonada).
 */
export function opcionesDeFirma(sentido: SentidoActa, acompanante?: string | null): { forma: FormaFirma; label: string }[] {
  if (sentido === "entrega") {
    const opciones: { forma: FormaFirma; label: string }[] = [{ forma: "firma", label: "El cliente firma" }];
    const nombre = (acompanante ?? "").trim();
    if (nombre.length >= 3) opciones.push({ forma: "acompanante", label: `Firma la acompañante, ${nombre.toUpperCase()}` });
    return opciones;
  }
  return [
    { forma: "firma", label: "El cliente firma" },
    { forma: "se_nego", label: "El cliente se negó a firmar" },
    { forma: "otra", label: "La entregó otra persona" },
    { forma: "nadie", label: "No había nadie" },
  ];
}

/** Lo que le falta al acta para poder guardarse, en palabras; `null` = lista. Espejo de los candados de las migs 216 y 245. */
export function faltaParaGuardar(d: {
  sentido: SentidoActa;
  forma: FormaFirma | null;
  firma: string | null;
  personaNombre: string | null;
  /** Con «No había nadie»: dónde encontraron la moto (D-115). */
  dondeEstaba?: string | null;
}): string | null {
  if (!d.forma) return "Diga quién estuvo en la entrega y si firmó.";
  if (d.sentido === "entrega" && d.forma !== "firma" && d.forma !== "acompanante") {
    return "Al entregar la moto firma el cliente o su acompañante.";
  }
  if (d.forma === "firma" && !d.firma) return "Falta la firma del cliente.";
  if (d.forma === "acompanante" && !d.firma) return "Falta la firma de la acompañante.";
  if (d.forma === "otra" && (d.personaNombre ?? "").trim().length < 3) {
    return d.sentido === "recibe" ? "Escriba el nombre de quien entregó la moto." : "Escriba el nombre de quien recibe la moto.";
  }
  if (d.forma === "nadie" && (d.dondeEstaba ?? "").trim().length < 5) return "Escriba dónde encontraron la moto.";
  return null;
}

// ── El texto que se firma (versión 1) ─────────────────────────────────────────────────────────

export type DatosTextoActa = {
  sentido: SentidoActa;
  motivo: MotivoActa;
  /** Nombre del arrendatario, tal como está registrado. */
  cliente: string;
  placa: string;
  /** El número del contrato, el mismo de su título. El acta se amarra a él en vez de nombrar al arrendador. */
  folioContrato?: string | null;
  persona: PersonaActa;
  firmo: boolean;
  /** El nombre de la otra persona, o el de la acompañante cuando firma ella. */
  personaNombre?: string | null;
  /** Si quien firma tiene la huella del registro (la que va impresa junto a su firma). */
  tieneHuella?: boolean;
  /** Con «No había nadie»: dónde encontraron la moto (D-115). */
  dondeEstaba?: string | null;
  funcionario: string;
  /** El instante que puso la base al guardar. `null` = borrador (todavía no se ha guardado). */
  hora: string | null;
  /** Solo en un recibo: desde cuándo la tenía. `null` = el sistema no lo sabe. */
  desde?: MomentoActa | null;
  /** Solo en un préstamo: `prestamos_reemplazo.tarifa_dia`. */
  valorDiaPrestamo?: number | null;
};

export type TextoActa = {
  titulo: string;
  subtitulo: string;
  queSeHace: string;
  quienEstuvo: string;
  tenencia: string;
  responsabilidad: string[];
  custodia: string | null;
  noEsPazYSalvo: string;
  firmaCliente: string;
  firmaEmpresa: string;
};

const FRASE_MULTAS =
  "Las multas, comparendos y fotomultas con fecha dentro de ese tiempo son responsabilidad del arrendatario, aunque lleguen después de hoy.";

/** Cierra la frase sin repetir el punto de «p. m.»: en español el punto de la abreviatura hace de punto final. */
export function punto(frase: string): string {
  return frase.endsWith(".") ? frase : `${frase}.`;
}

export function textoActa(d: DatosTextoActa): TextoActa {
  const cliente = d.cliente.toUpperCase();
  const otra = (d.personaNombre ?? "").trim().toUpperCase();
  const hora = d.hora ? fechaLargaActa({ fecha: d.hora, soloFecha: false }) : null;
  // «hasta el …» · «Desde el …»: en el borrador todavía no hay hora, la pone la base al guardar.
  const cuando = hora ? `el ${hora}` : "el momento en que se guarde esta acta";
  const prestamo = esPrestamo(d.motivo);
  const recibe = d.sentido === "recibe";
  const valorDia = d.valorDiaPrestamo ? `, a $ ${miles(d.valorDiaPrestamo)} al día` : ", por día";
  // La moto prestada va aparte del contrato: con ella la empresa no habla en nombre del arrendador del contrato.
  const empresa = !prestamo && d.folioContrato
    ? `${EMPRESA_ACTA}, en nombre del arrendador del contrato N.º ${d.folioContrato},`
    : EMPRESA_ACTA;

  const queSeHace = recibe
    ? prestamo
      ? `${empresa} recibe la motocicleta de placa ${d.placa}, que ${cliente} tenía como moto prestada de reemplazo, aparte de su contrato.`
      : `${empresa} recibe la motocicleta de placa ${d.placa}, que ${cliente} tenía en ${MODALIDAD_ACTA}.`
    : prestamo
      ? `${empresa} le presta a ${cliente} la motocicleta de placa ${d.placa} como moto de reemplazo mientras su moto está guardada. Se cobra aparte${valorDia}, y no hace parte de su contrato ni de su opción de adquisición.`
      : `${empresa} le entrega a ${cliente} la motocicleta de placa ${d.placa}, en ${MODALIDAD_ACTA}.`;

  const acompanante = otra || "la acompañante";
  const donde = (d.dondeEstaba ?? "").trim();
  const quienEstuvo = d.persona === "cliente"
    ? `${recibe ? "La entregó" : "La recibe"} ${cliente}, el arrendatario.`
    : d.persona === "acompanante"
      ? `${recibe ? "La entregó" : "La recibe"} ${acompanante}, la acompañante registrada del arrendatario, en nombre de ${cliente}.`
      : d.persona === "otra"
        ? `${recibe ? "La entregó" : "La recibe"} ${otra || "otra persona"}, no el arrendatario.`
        : donde
          ? `Al recibirla no había nadie con la moto. Dónde la encontraron: ${punto(donde)}`
          : "Al recibirla no había nadie con la moto.";

  let tenencia: string;
  if (recibe) {
    if (d.desde) {
      const durante = d.hora ? ` durante ${textoDias(diasDeTenencia(d.desde, d.hora))}:` : "";
      tenencia = punto(`${cliente} tuvo la moto bajo su tenencia${durante} desde el ${fechaLargaActa(d.desde)} hasta ${cuando}`);
    } else {
      tenencia = `El sistema no tiene registro de desde cuándo ${cliente} tenía la moto. `
        + punto(`Su tenencia terminó ${hora ? `el ${hora}` : "en el momento en que se guarde esta acta"}`);
    }
  } else {
    tenencia = `Desde ${cuando}, y hasta que la devuelva a la empresa, la moto queda bajo la tenencia y la responsabilidad de ${cliente}.`;
  }

  const responsabilidad = prestamo
    ? [
        recibe
          ? "Durante ese tiempo el arrendatario respondió por la moto prestada igual que por la suya: las infracciones de tránsito, el hurto y los daños no cubiertos por el seguro son de su cargo."
          : "Mientras tenga la moto prestada, el arrendatario responde por ella igual que por la suya: las infracciones de tránsito, el hurto y los daños no cubiertos por el seguro son de su cargo.",
        FRASE_MULTAS,
      ]
    : [
        recibe
          ? "Durante ese tiempo el arrendatario respondió por la moto, como lo dice su contrato: las infracciones de tránsito (cláusula tercera, parágrafo segundo, y cláusula décima primera), el hurto y los daños no cubiertos por el seguro (cláusula décima) son de su cargo."
          : "Mientras tenga la moto, el arrendatario responde por ella como lo dice su contrato: las infracciones de tránsito (cláusula tercera, parágrafo segundo, y cláusula décima primera), el hurto y los daños no cubiertos por el seguro (cláusula décima) son de su cargo.",
        FRASE_MULTAS,
      ];

  const custodia = recibe ? `Desde ${cuando}, la moto queda a cargo de ${EMPRESA_ACTA}.` : null;

  const noEsPazYSalvo = prestamo
    ? "Esta acta deja constancia del cambio de manos de la moto. No es un paz y salvo: lo que el arrendatario deba por su contrato o por el alquiler de la moto prestada sigue vigente."
    : "Esta acta deja constancia del cambio de manos de la moto. No es un paz y salvo: lo que el arrendatario deba por su contrato sigue vigente.";

  let firmaCliente: string;
  if (d.persona === "cliente" && d.firmo) {
    firmaCliente = d.tieneHuella
      ? `Firma ${cliente} en la pantalla. La huella es la que dejó al registrarse en la empresa.`
      : `Firma ${cliente} en la pantalla. No tiene huella registrada.`;
  } else if (d.persona === "cliente") {
    firmaCliente = `${cliente} estaba presente y se negó a firmar. Firma solo la empresa, con las fotos.`;
  } else if (d.persona === "acompanante") {
    firmaCliente = d.tieneHuella
      ? `Firma ${acompanante} en la pantalla, como acompañante y en nombre de ${cliente}. La huella es la que ella dejó al registrarse en la empresa.`
      : `Firma ${acompanante} en la pantalla, como acompañante y en nombre de ${cliente}. No tiene huella registrada.`;
  } else if (d.persona === "otra") {
    firmaCliente = `No firma el arrendatario porque la moto ${recibe ? "la entregó" : "la recibió"} otra persona. Firma solo la empresa, con las fotos.`;
  } else {
    firmaCliente = "No firma el arrendatario porque al recibir la moto no había nadie. Firma solo la empresa, con las fotos.";
  }

  return {
    titulo: "ACTA DE ENTREGA Y RECIBO DE MOTOCICLETA",
    subtitulo: recibe ? "Recibo: la moto vuelve a la empresa" : "Entrega: la moto sale hacia el cliente",
    queSeHace: `${queSeHace} Motivo: ${MOTIVO_ACTA_LABEL[d.motivo].toLowerCase()}.`,
    quienEstuvo,
    tenencia,
    responsabilidad,
    custodia,
    noEsPazYSalvo,
    firmaCliente,
    firmaEmpresa: punto(`Por la empresa: ${d.funcionario.toUpperCase()}, ${hora ?? "a la hora en que se guarde esta acta"}`),
  };
}

// ── La copia corta para el cliente (WhatsApp) ────────────────────────────────────────────────

export function textoCopiaWhatsApp(d: {
  saludo: string;
  numero: number;
  codigo: string;
  placa: string;
  sentido: SentidoActa;
  hora: string;
  km: number | null;
  /** Cuando firmó la acompañante: su nombre, para que el cliente sepa en qué manos quedó la moto (D-115). */
  acompanante?: string | null;
}): string {
  const momento = `el ${fechaCortaActa({ fecha: d.hora, soloFecha: false })} a las ${horaActa(d.hora)}`;
  const km = d.km != null ? `, con ${miles(d.km)} km` : "";
  const acomp = (d.acompanante ?? "").trim().toUpperCase();
  const manos = acomp ? (d.sentido === "recibe" ? ` de manos de ${acomp}, su acompañante,` : ` a ${acomp}, su acompañante,`) : "";
  const queda = d.sentido === "recibe"
    ? "Desde ese momento la moto queda a cargo de la empresa."
    : "Desde ese momento la moto queda bajo su responsabilidad hasta que la devuelva.";
  return [
    `Hola, ${d.saludo}. Club Moteros Cartagena le envía la copia de su acta N.º ${numeroActaTexto(d.numero)}, de la moto ${d.placa}.`,
    `${punto(`${d.sentido === "recibe" ? "Recibimos la moto" : "Le entregamos la moto"}${manos} ${momento}${km}`)} ${queda}`,
    `Código de verificación: ${d.codigo}. Guarde este mensaje.`,
  ].join("\n");
}

// ── Lo que se guarda en la base y lo que dice el papel ─────────────────────────────────────────

/**
 * `actas_vehiculo.detalle`: la foto de lo que se firmó. La base no deja cambiarlo después (mig 216),
 * y el PDF sale solo de aquí y de las columnas de la fila, así que se puede volver a armar igual.
 */
export type DetalleActa = {
  /** `VERSION_TEXTO_ACTA` con que se armó el texto. */
  version: number;
  cliente: { nombre: string; cedula: string | null; telefono: string | null };
  moto: { placa: string; marca: string | null; modelo: string | null; color: string | null; grupo: string | null };
  /** El número del contrato como lo muestran sus documentos. */
  contrato: { folio: string } | null;
  funcionario: string;
  estado: {
    condicion: CondicionVehiculo | null;
    danos: string | null;
    /**
     * En un recibo: `true` = el cliente entregó su llave · `false` = se usó la copia de la empresa · `null` = no se preguntó.
     * En una entrega: `true`/`false` = si devolvió la llave que se había quedado · `null` = se entrega con la llave (D-070).
     * Al recibir la PRESTADA: `true`/`false` = si devolvió la llave de la prestada (15-dic).
     */
    llave: boolean | null;
    observaciones: string | null;
  };
  lista: ListaActa;
  /** Lo del cliente que quedó en la moto. `null` = nada. */
  pertenencias: string | null;
  fotos: { label: string; url: string }[];
  /** En un recibo, la salida hacia el cliente (su fecha es el «desde»); en una entrega, cómo entró a la empresa. */
  antes: VezAnterior | null;
  /** Por qué el acta no dice desde cuándo la tenía, cuando no lo dice. */
  avisoDesde: string | null;
  /** Solo en un préstamo: `prestamos_reemplazo.tarifa_dia`. */
  valorDiaPrestamo: number | null;
  /** Cuando firmó la acompañante: su nombre y su cédula como estaban registrados ese día (D-115). */
  acompanante?: { nombre: string; cedula: string | null } | null;
  /** Con «No había nadie»: dónde encontraron la moto (D-115). */
  dondeEstaba?: string | null;
};

/** `actas_vehiculo.ubicacion`, con los mismos nombres que dice la columna en la base (mig 216). */
export type UbicacionActa = { lat: number; lng: number; precision_m: number | null };

/** La fila de `actas_vehiculo` que necesita el papel. Sin `numero` todavía no se ha guardado. */
export type FilaActa = {
  numero: number | null;
  codigo: string | null;
  created_at: string | null;
  sentido: SentidoActa;
  motivo: MotivoActa;
  persona: PersonaActa;
  persona_nombre: string | null;
  firmo: boolean;
  firma_url: string | null;
  huella_url: string | null;
  km: number | null;
  km_anterior: number | null;
  tenencia_desde: string | null;
  tenencia_hasta: string | null;
  ubicacion: UbicacionActa | null;
  anulada_at: string | null;
  motivo_anulacion: string | null;
  detalle: DetalleActa;
};

/** El instante que se guarda en `tenencia_desde`. Un día sin hora se guarda a las 12:00 a. m. de Colombia. */
export function instanteParaGuardar(m: MomentoActa): string {
  return m.soloFecha ? `${m.fecha.slice(0, 10)}T00:00:00-05:00` : m.fecha;
}

export const FUENTE_VEZ_ANTERIOR: Record<VezAnterior["fuente"], string> = {
  contrato: "la entrega del contrato",
  recepcion: "el registro anterior de la moto",
  acta: "el acta anterior",
};

export const CONDICION_LABEL: Record<CondicionVehiculo, string> = { buena: "Buena", regular: "Regular", mala: "Mala" };

/** La llave como la dice el papel. En una entrega se habla de la llave que el cliente se había quedado (D-070).
 *  Al recibir la PRESTADA la llave es de la empresa: se pregunta si la devolvió (15-dic). */
export function textoLlave(llave: boolean | null | undefined, sentido: SentidoActa = "recibe", motivo?: MotivoActa): string {
  if (sentido === "recibe" && motivo === "prestamo_devolucion") {
    return llave === true ? "Devolvió la llave de la moto prestada"
      : llave === false ? "No devolvió la llave de la moto prestada"
      : "No se preguntó";
  }
  if (sentido === "entrega") {
    return llave === true ? "Devolvió la llave que se había quedado"
      : llave === false ? "No devolvió la llave que se había quedado"
      : "Se entrega con la llave";
  }
  return llave === true ? "El cliente entregó su llave" : llave === false ? "Se usó la copia de la empresa" : "No se preguntó";
}

/** Todo lo que dice el papel, sacado de la fila: el texto, el «desde», los días, los km y la comparación. */
export function papelDelActa(f: FilaActa) {
  const d = f.detalle;
  const recibe = f.sentido === "recibe";
  // El «desde» de un recibo es la columna que validó la base; si la vez anterior era un día sin hora, se lee como día.
  const desde: MomentoActa | null = recibe && f.tenencia_desde
    ? d.antes?.soloFecha
      ? { fecha: diaColombia(f.tenencia_desde), soloFecha: true }
      : { fecha: f.tenencia_desde, soloFecha: false }
    : null;
  const hora = f.created_at;
  return {
    borrador: f.numero == null,
    desde,
    dias: recibe && desde && hora ? diasDeTenencia(desde, hora) : null,
    rodados: kmRodados(f.km, f.km_anterior),
    comparacion: comparacionLista(d.antes?.lista ?? null, d.lista),
    texto: textoActa({
      sentido: f.sentido, motivo: f.motivo, cliente: d.cliente.nombre, placa: d.moto.placa, folioContrato: d.contrato?.folio ?? null,
      persona: f.persona, firmo: f.firmo, personaNombre: f.persona_nombre, tieneHuella: !!f.huella_url,
      dondeEstaba: d.dondeEstaba ?? null,
      funcionario: d.funcionario, hora, desde, valorDiaPrestamo: d.valorDiaPrestamo,
    }),
  };
}

// ── La ventana: qué le falta al acta y la fila que se guarda ───────────────────────────────────

/** «¿Dejó algo suyo en la moto?». `null` = todavía no se contestó. */
export type RespuestaPertenencias = "no" | "si" | null;

/** Lo que el funcionario llena en la ventana antes de guardar. */
export type BorradorActa = {
  lista: ListaActa;
  pertenencias: RespuestaPertenencias;
  pertenenciasTexto: string;
  forma: FormaFirma | null;
  /** La firma como dataURL, recién hecha en la pantalla (la del cliente o la de la acompañante). */
  firma: string | null;
  personaNombre: string;
  /** Con «No había nadie»: dónde encontraron la moto. */
  dondeEstaba: string;
};

export const BORRADOR_ACTA_VACIO: BorradorActa = {
  lista: {}, pertenencias: null, pertenenciasTexto: "", forma: null, firma: null, personaNombre: "", dondeEstaba: "",
};

/** «¿Dejó algo suyo?» se pregunta solo cuando la moto vuelve: el papel lo pone en «Lo del cliente que quedó en la moto». */
export function preguntaPertenencias(sentido: SentidoActa): boolean {
  return sentido === "recibe";
}

/**
 * Lo primero que le falta al acta para poder guardarse, en el mismo orden en que se ve en la ventana.
 * `null` = está completa. La lista se contesta entera (D-069), y «¿Dejó algo suyo?» también: si quedara
 * en blanco, el papel diría «Nada» sin que nadie lo haya dicho.
 */
export function faltaEnActa(sentido: SentidoActa, b: BorradorActa): string | null {
  const { sinRevisar } = resumenLista(b.lista);
  if (sinRevisar > 0) {
    return sinRevisar === 1 ? "Falta 1 punto de la lista por contestar." : `Faltan ${sinRevisar} puntos de la lista por contestar.`;
  }
  if (preguntaPertenencias(sentido)) {
    if (!b.pertenencias) return "Diga si el cliente dejó algo suyo en la moto.";
    if (b.pertenencias === "si" && b.pertenenciasTexto.trim().length < 3) return "Escriba qué dejó el cliente en la moto.";
  }
  return faltaParaGuardar({ sentido, forma: b.forma, firma: b.firma, personaNombre: b.personaNombre, dondeEstaba: b.dondeEstaba });
}

/** Lo que la ventana ya sabe cuando se va a guardar el acta. */
export type DatosNuevaActa = {
  /** El id lo pone la app, para que la firma y el PDF vayan a la carpeta del acta y un reintento no cree otra. */
  id: string;
  sentido: SentidoActa;
  motivo: MotivoActa;
  recepcionId: string;
  motoId: string;
  contratoId: string | null;
  clienteId: string | null;
  borrador: BorradorActa;
  /** La firma ya subida al bucket. */
  firmaUrl: string | null;
  /** `clientes.autorizacion_datos_huella_url`: la huella que dejó al registrarse. */
  huellaRegistroUrl: string | null;
  /** La acompañante registrada del cliente (`clientes.acompanante_*`). `null` = no tiene. */
  acompanante?: { nombre: string; cedula: string | null; huellaUrl: string | null } | null;
  km: number | null;
  /** Lo de `ultimaSalidaHaciaElCliente` (recibo) o `ultimaEntradaALaEmpresa` (entrega). */
  antes: VezAnterior | null;
  avisoDesde: string | null;
  ubicacion: UbicacionActa | null;
  cliente: DetalleActa["cliente"];
  moto: DetalleActa["moto"];
  folioContrato: string | null;
  funcionario: string;
  estado: DetalleActa["estado"];
  fotos: DetalleActa["fotos"];
  valorDiaPrestamo?: number | null;
};

/**
 * La fila que se inserta en `actas_vehiculo`, con los mismos candados de las migs 216 y 245: firma el
 * cliente o su acompañante (y al entregar, siempre uno de los dos), la huella va solo si firmó y es la de
 * quien firmó, «otra persona» y la acompañante llevan su nombre, y en un recibo el «desde» es la última
 * salida hacia el cliente (en una entrega lo pone la base). El número, el código y la hora no van: los pone
 * la base.
 */
export function filaNuevaActa(d: DatosNuevaActa) {
  if (!d.borrador.forma) throw new Error("El acta no dice quién estuvo.");
  const { persona, firmo } = personaDeFirma(d.borrador.forma);
  const acomp = persona === "acompanante" ? d.acompanante ?? null : null;
  if (persona === "acompanante" && (!acomp || acomp.nombre.trim().length < 3)) {
    throw new Error("El cliente no tiene acompañante registrada.");
  }
  if (firmo && !d.firmaUrl) throw new Error(acomp ? "Falta subir la firma de la acompañante." : "Falta subir la firma del cliente.");
  const recibe = d.sentido === "recibe";
  const donde = persona === "nadie" ? d.borrador.dondeEstaba.trim() : "";
  const detalle: DetalleActa = {
    version: VERSION_TEXTO_ACTA,
    cliente: d.cliente,
    moto: d.moto,
    contrato: d.folioContrato ? { folio: d.folioContrato } : null,
    funcionario: d.funcionario,
    estado: d.estado,
    lista: d.borrador.lista,
    pertenencias: preguntaPertenencias(d.sentido) && d.borrador.pertenencias === "si" ? d.borrador.pertenenciasTexto.trim() : null,
    fotos: d.fotos,
    antes: d.antes,
    avisoDesde: d.avisoDesde,
    valorDiaPrestamo: d.valorDiaPrestamo ?? null,
    ...(acomp ? { acompanante: { nombre: acomp.nombre.trim(), cedula: acomp.cedula?.trim() || null } } : {}),
    ...(donde ? { dondeEstaba: donde } : {}),
  };
  return {
    id: d.id,
    sentido: d.sentido,
    motivo: d.motivo,
    recepcion_id: d.recepcionId,
    moto_id: d.motoId,
    contrato_id: d.contratoId,
    cliente_id: d.clienteId,
    persona,
    persona_nombre: persona === "otra" ? d.borrador.personaNombre.trim() : acomp ? acomp.nombre.trim() : null,
    firmo,
    firma_url: firmo ? d.firmaUrl : null,
    huella_url: !firmo ? null : acomp ? acomp.huellaUrl : d.huellaRegistroUrl,
    km: d.km != null ? Math.round(d.km) : null,
    km_anterior: d.antes?.km != null ? Math.round(d.antes.km) : null,
    tenencia_desde: recibe && d.antes ? instanteParaGuardar(d.antes) : null,
    ubicacion: d.ubicacion,
    detalle,
  };
}

/**
 * El id del acta, que lo pone la app (ver `DatosNuevaActa.id`). `crypto.randomUUID` no existe cuando
 * la app se abre sin https (el celular por la red de la oficina); `getRandomValues` sí.
 */
export function idNuevoActa(): string {
  const c = globalThis.crypto as Crypto | undefined;
  if (c?.randomUUID) return c.randomUUID();
  const b = new Uint8Array(16);
  if (c?.getRandomValues) c.getRandomValues(b);
  else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, x => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** El tiquete de 80 mm del acta: sin plata, con lo que el cliente necesita para reconocer su copia. */
export function tiqueteDelActa(f: FilaActa) {
  if (f.numero == null || !f.codigo || !f.created_at) throw new Error("El tiquete solo sale de un acta guardada.");
  const p = papelDelActa(f);
  const d = f.detalle;
  const lineas: { label: string; valor: string }[] = [
    { label: "Acta", valor: `N.º ${numeroActaTexto(f.numero)}` },
    { label: "Fecha", valor: fechaCortaActa({ fecha: f.created_at, soloFecha: false }) },
    { label: "Hora", valor: horaActa(f.created_at) },
    { label: "Cliente", valor: d.cliente.nombre.toUpperCase() },
  ];
  if (f.persona === "acompanante" && f.persona_nombre) {
    lineas.push({ label: f.sentido === "recibe" ? "La entregó" : "La recibió", valor: `${f.persona_nombre.toUpperCase()} (acompañante)` });
  }
  if (d.contrato) lineas.push({ label: "Contrato", valor: d.contrato.folio });
  if (f.km != null) lineas.push({ label: "Kilómetros", valor: miles(f.km) });
  if (p.dias != null && p.desde) {
    lineas.push({ label: "Tuvo la moto", valor: textoDias(p.dias) }, { label: "Desde", valor: fechaCortaActa(p.desde) });
  }
  lineas.push({ label: f.sentido === "recibe" ? "Recibió" : "Entregó", valor: d.funcionario.toUpperCase() });
  return {
    grupo: d.moto.grupo,
    titulo: "ACTA DE ENTREGA Y RECIBO",
    subtitulo: p.texto.subtitulo,
    placa: d.moto.placa,
    lineas,
    codigo: f.codigo,
    pie: "No es un paz y salvo. Copia del cliente.",
  };
}

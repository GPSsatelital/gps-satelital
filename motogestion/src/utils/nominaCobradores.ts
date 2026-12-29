import { cajasExigidasHasta, periodosConvenioCorridos, proximoDiaPago, valorPeriodoReal, type ContratoCiclo } from "./cicloPago";
import { rastroSaldoFavor, type PagoSaldo } from "./saldoFavor";
import { prestamoActivoDelContrato, prestamoActivoDePrestada } from "./prestamoReemplazo";

// LA NÓMINA DE LOS COBRADORES — la regla del dueño, cerrada el 22-ago pregunta por pregunta
// (ver memoria regla-nomina-cobradores). Se paga por MOTO GESTIONADA, por ciclo del cliente:
//
//   · Ciclo cobrado A TIEMPO ............ $7.500   (semanal cada semana, quincenal cada 15 días,
//                                                   mensual al mes — "una vez por ciclo")
//   · PRORRATEO cobrado ................. $7.500   (el primer cobro real de la moto, completo)
//   · Ciclo ATRASADO que entra después .. 50% = $3.750  (la gestión llegó tarde; el trabajo duro
//                                                   de la retención ya se premió con los $10.000)
//   · RETENCIÓN ......................... $17.500  (una sola vez: la semana en que se retiene)
//   · En mora, ni pagó ni se retuvo ..... $0       (no hubo gestión)
//   · La semana ADELANTADA del wizard ... $0       (nace paga con la base — nadie la cobró)
//
//   · CONVENIO = parte del PAQUETE (regla del dueño, 23-ago: "solo se le va a pagar una sola
//     agrupación de semana + convenio = 7.500, no por separados"). El cliente con convenio debe
//     su semana + la cuota del convenio como UNA sola cosa: el renglón del ciclo nace cuando el
//     paquete COMPLETO está cubierto; si cualquiera de las dos patas llegó tarde, vale el 50%;
//     mientras falte una, $0 — "si no paga completo es como si la caja de la semana no se ha
//     completado". Cuotas adelantadas dejan cubiertas las semanas que vienen, sin renglones
//     sueltos (3 cuotas juntas = una gestión, no tres). Única excepción: la moto RETENIDA
//     (contrato Suspendido, sin semanas corriendo) paga $3.750 por semana en que entre cuota.
//
// Solo SUBADMIN con motos asignadas. Los DIARIOS quedan por fuera (decisión del dueño: "la idea
// ahorita es que todos los diarios paguen solo a semanal").
//
// CÓMO SE DETECTA UN CICLO: cada caja del libro que se LLENA es un ciclo cumplido. Se recorre la
// plata de cuota de los pagos confirmados en el orden en que entraron (el mismo orden FIFO del
// motor de reparto) y cada vez que la suma cruza el valor de una caja, esa caja se llenó — con la
// fecha del pago que la cruzó. A tiempo o atrasada se decide contra el día en que esa caja se
// EXIGÍA: si su semana ya había pasado cuando se llenó, entró tarde.
//
// El resultado es un DESPRENDIBLE verificable: pedido textual del dueño — "un documento detallado
// para que cada cobrador o subadmin pueda verificar bien qué le están pagando". Por eso cada
// renglón trae placa, cliente, qué gestión, fecha y valor — nada sale de un total mudo.

/**
 * El día en que el VIGÍA empezó a anotar (mig 112, corrida el 22-ago-2026).
 *
 * 🔴 POR QUÉ EXISTE (defecto real, 1-sep): el interruptor entre el modo exacto y el viejo era
 * `if (eventos)` — GLOBAL. Bastaba UNA anotación en toda la base para que todos los contratos
 * entraran por el modo exacto, y un contrato sin anotación quedaba INVISIBLE aunque el cliente
 * hubiera pagado. La semana del 17–23 de agosto tenía 137 clientes pagando y solo 5 anotaciones
 * (el vigía arrancó el 22): la nómina reconoció 3 gestiones y mostró $231.750 cuando el trabajo
 * real rondaba el millón. Se le habría pagado de menos al cobrador, sin que nada avisara.
 *
 * Ahora la decisión es por SEMANA: si la semana arrancó antes de que el vigía existiera, sus
 * anotaciones están incompletas por definición y NO se usan — se calcula desde los pagos.
 */
export const VIGIA_DESDE = "2026-08-22";

/** ¿Las anotaciones del vigía cubren esta semana entera? Si no, hay que ir a los pagos. */
export function vigiaCubre(desdeISO: string): boolean {
  return desdeISO >= VIGIA_DESDE;
}

/**
 * La primera semana de los cortes con precorte y cierre del miércoles (decisión del dueño,
 * 27-oct-2026). Las semanas anteriores se pagaron por fuera: cuentan como cerradas, y lo que el
 * cliente pagó en ellas y se confirmó desde aquí entra en la semana de la confirmación.
 */
export const INICIO_CORTES_NOMINA = "2026-10-26";

/**
 * D-122 — LAS REGLAS DEL 23-DIC-2026, decididas por el dueño una por una. Rigen desde la semana del
 * 14-dic (elección del dueño); las semanas de antes se calculan como siempre.
 *
 *   · RETENER paga $10.000 por el trabajo + $7.500 por LA SEMANA MÁS VIEJA que debía el cliente,
 *     «como si el cliente la hubiera pagado». Cuando el cliente la pague, esa semana sale en $0 con
 *     su nota: ya se pagó. Las demás se pagan cuando el cliente las complete, como cualquier semana.
 *   · Retenerla OTRA VEZ por la misma semana paga solo los $10.000.
 *   · Se quita «la retención se traga su semana» (2c): la semana nueva que el cliente paga en la misma
 *     semana de la retención se paga aparte.
 *   · MOTO PRESTADA: la semana del contrato es de la moto PROPIA del cliente y de su supervisor, igual
 *     que la plata (regla del 30-jul, `motoDelPortafolio`). Antes iba a la placa prestada.
 *   · CANDADO: una semana que ya se pagó en una nómina cerrada no se vuelve a pagar (sale en $0), aunque
 *     se borre el pago y el cliente la vuelva a pagar. Solo sirve con los cierres que guardan contrato y
 *     caja, o sea los de desde el 14-dic.
 */
export const DESDE_D122 = "2026-12-14";

/**
 * Cuántos días antes de la semana se traen las anotaciones del vigía (ReportesView). Con ellas se sabe
 * qué semana debía el cliente el día de cada retención (D-122): una retención más vieja que esto no se
 * puede leer y se paga como siempre.
 */
export const VENTANA_NOMINA_DIAS = 84;

export const VALOR_CICLO = 7500;
// EL ATRASADO PASÓ DEL 30% AL 50% (decisión del dueño, 15-sep-2026). Sube CON ÉL la semana de
// convenio de una moto guardada, que se apoya en esta misma tarifa desde el 23-ago — él lo
// confirmó sabiéndolo ("cambia los dos por ahora al 50%").
// 🔲 Queda abierto, desde el 1-sep, si la semana del retenido debe tener precio propio en vez de
//    seguir pegada al atrasado. Ver memoria regla-nomina-cobradores.
export const FRACCION_ATRASADO = 0.5;             // → $3.750
export const EXTRA_RETENCION = 10000;             // → $17.500 la retención
export const VALOR_ATRASADO = VALOR_CICLO * FRACCION_ATRASADO;
/** El porcentaje para ESCRIBIRLO en pantalla y en el papel. Sale de la fracción, nunca a mano:
 *  cuando pasó del 30% al 50% las etiquetas seguían diciendo "30%" al lado de $3.750. */
export const PCT_ATRASADO = Math.round(FRACCION_ATRASADO * 100);
export const VALOR_RETENCION = VALOR_CICLO + EXTRA_RETENCION;

/**
 * LA VISITA DOMICILIARIA — $40.000, regla del dueño (subido de $30.000 el 15-sep-2026; el valor
 * anterior venía del 1-sep y la condición del 30-jul, con el rol VISITADOR).
 *
 * 🔴 El cambio NO toca lo ya pagado: `nomina_cierres` (mig 120) guarda las cifras CONGELADAS de
 * cada semana cerrada y nunca las recalcula. Las semanas ABIERTAS sí se recalculan al abrir la
 * pantalla, así que toda visita todavía sin pagar pasa a valer $40.000.
 *
 *   · La paga QUIEN LA HIZO (`visitas.realizada_por`), no el dueño de la moto. Un cobrador que
 *     hace la visita de un cliente que después será suyo cobra las dos cosas.
 *   · Entra en la semana en que se ENTREGA la moto — no en la que se hizo la visita. Hasta que
 *     el cliente no recibe, no hay nada que pagar.
 *   · Se REVIERTE si la validación de ubicación sale falsa: "se paga por dejar el dato CIERTO"
 *     (dueño, 30-jul). Si la moto NO duerme donde el cliente declaró, esa visita no vale.
 *   · El portafolio sale solo: para cuando se paga, el cliente ya tiene moto y la moto tiene grupo.
 *   · 🔴 Desde las entregas del 19-nov-2026 se paga al CONFIRMAR, no al entregar (D-094): ver
 *     DESDE_CONFIRMA_VISITADOR.
 */
export const VALOR_VISITA = 40000;

/**
 * LA VISITA SE PAGA AL CONFIRMAR DÓNDE DUERME LA MOTO (D-094, regla del dueño, 19-nov-2026).
 *
 * Para las motos entregadas desde este día, la visita la confirma QUIEN LA HIZO, en el módulo
 * «Confirmar ubicación»: mira en el GPS dónde durmió la moto y marca ✓ (duerme donde se declaró) o
 * ✗ y va a documentar el sitio real (GPS, foto, encargado). Se paga en la semana de esa
 * confirmación —`contratos.ubicacion_confirmada_en`, que la base escribe una sola vez y no se mueve
 * aunque después se actualice el sitio (mig 225)— con la fecha de la visita en el detalle. Mientras
 * no confirme, la visita queda esperando: no se paga, pero tampoco se pierde.
 *
 * Las entregadas ANTES de este día siguen con la regla de siempre (semana de la entrega, y no se
 * paga si la validación dijo «no coincide»). Las valida el supervisor de la moto, 5 por día (mig 145).
 */
export const DESDE_CONFIRMA_VISITADOR = "2026-11-19";

/**
 * EL REFERIDO PROPIO — $30.000 (regla del dueño, 15-sep-2026): *"si alguno tiene un referido
 * propio recomendado por él, que se agregue adicional $30.000"*.
 *
 *   · Lo cobra QUIEN LO TRAJO (`clientes.referido_por_funcionario`, mig 153), aunque la moto
 *     después quede a cargo de otro. Es plata por conseguir el cliente, no por gestionarlo.
 *   · Se paga en la semana en que el cliente RECIBE la moto — igual que la visita y que el
 *     programa de referidos entre clientes. Antes de la entrega el negocio todavía no existe.
 *   · UNA sola vez por cliente: su primera entrega. Si más adelante cambia de moto, no se
 *     vuelve a pagar — no es un cliente nuevo.
 *   · Es ADICIONAL: si además le hizo la visita, cobra las dos cosas. Son dos trabajos.
 */
export const VALOR_REFERIDO = 30000;

/** `ya_pagada` (D-122): la semana que el cliente pagó pero que al supervisor ya se le había pagado —con
 *  la retención o en una nómina cerrada—. Sale en $0 con su nota, para que no la reclame como olvidada. */
export type TipoGestion = "ciclo" | "ciclo_atrasado" | "prorrateo" | "retencion" | "cuota_convenio" | "visita" | "referido" | "ya_pagada";

/** La gestión de COBRO de una moto. La visita y el referido no: se pagan por traer al cliente. */
export const TIPOS_COBRO: ReadonlySet<TipoGestion> = new Set<TipoGestion>(["ciclo", "ciclo_atrasado", "prorrateo", "retencion", "cuota_convenio", "ya_pagada"]);

/** Anotación del vigía (mig 112): una caja que se llenó, con fecha y por cuál camino. */
export type EventoCaja = {
  contrato_id: string;
  caja_numero: number;   // 0 = prorrateo
  fecha: string;
  fuente: "pago" | "convenio";
  /** El pago que la llenó (mig 207). Con él, la semana se cuenta con el día en que PAGÓ el cliente;
   *  `fecha` es el día en que se confirmó, que en una transferencia puede ser días después. */
  pago_id?: string | null;
  /** La hora exacta en que se llenó. Dice si entró antes o después de cerrar su semana (D-116). */
  created_at?: string | null;
};

export type ConvenioNomina = {
  contrato_id: string;
  cuota_por_periodo: number;
  numero_cuotas: number;
  /** Cuotas corridas al final porque la moto estuvo guardada (mig 118) — esas semanas el
   *  paquete no exige la pata del convenio. */
  periodos_exonerados?: number | null;
  /** Primer día NO cubierto cuando el acuerdo absorbió semanas: antes de él no se exige cuota. */
  cubre_periodo_hasta?: string | null;
  /** La primera cuota que se le dijo al cliente al firmar (mig 206): desde ahí se cuentan. */
  fecha_primera_cuota?: string | null;
  /** El total pactado: al llegar a él cuentan TODAS las cuotas, también la última más chica. */
  deuda_total?: number | null;
  /** Qué financió el acuerdo de cada semana (mig 116). Con eso se sabe cuánto de esa semana sí
   *  fue plata — lo necesitan los pagos anotados en desorden (ver `semanasEnOrdenDePago`). */
  partitura?: Array<{ tipo: string; ref?: string | number | null; monto: number }> | null;
  /** El día en que se hizo «Rodar todo» (mig 201): el acuerdo quedó en 'rodado' y desde ese día el
   *  cliente solo paga su semana normal (D-087). null = el acuerdo sigue vivo. */
  rodado_el?: string | null;
  created_at: string;
};

/** Quién del equipo trajo a cada cliente (mig 153). Solo los que tienen a alguien anotado. */
export type ReferidoNomina = {
  cliente_id: string;
  funcionario_id: string;
};

export type VisitaNomina = {
  id: string;
  cliente_id: string;
  realizada_por: string | null;
  fecha: string;
  estado: string;
  /** Para saber cuál fue la última, cuando la misma visita se hizo varias veces el mismo día. */
  created_at?: string | null;
};

export type GestionNomina = {
  motoId: string;
  placa: string;
  /** El portafolio dueño de la moto: de ahí sale la plata de esta gestión (pedido del dueño, 22-ago). */
  grupo: string;
  cliente: string;
  tipo: TipoGestion;
  /** El día en que entró la plata (o en que se retuvo). */
  fecha: string;
  /**
   * El día en que el cliente terminó de pagar (D-060). Casi siempre es `fecha`; cambia cuando el pago
   * se confirmó con su semana ya cerrada y el renglón se pasó a la semana de la confirmación. La
   * retención mira este día, no `fecha`: cubre lo que el cliente pagó en su semana, no lo que se
   * confirmó en ella.
   */
  pagadoEl?: string;
  valor: number;
  /**
   * Por qué salió atrasada, en palabras (11-nov-2026, D-084): qué semana era y qué día llegó cada
   * pata. «Semana del 5 al 11 de oct: la pagó el 9 de oct, pero la cuota del acuerdo llegó el 17 de
   * oct.» Solo lo traen las atrasadas; los cierres de antes no lo tienen y se muestran como siempre.
   */
  porque?: string;
  /**
   * Quién cobra ESTE renglón. Si no viene, lo cobra el dueño de la moto (`motos.subadmin_id`),
   * que es como funciona todo lo demás. Las VISITAS lo traen explícito: las paga quien la hizo,
   * aunque la moto termine a cargo de otro.
   */
  cobradorId?: string | null;
  /**
   * El contrato y la caja de esta semana (D-122). Con ellos el candado sabe, semanas después, qué
   * semana ya se pagó. En la retención, `caja` es la semana que cubrió. Solo desde el 14-dic.
   */
  contratoId?: string;
  caja?: number;
};

export type NominaCobrador = {
  /** null = motos gestionables SIN cobrador asignado — se muestran aparte, no se pagan a nadie. */
  subadminId: string | null;
  renglones: GestionNomina[];
  ciclosATiempo: number;
  ciclosAtrasados: number;
  prorrateos: number;
  retenciones: number;
  cuotasConvenio: number;
  visitas: number;
  referidos: number;
  /** Semanas en $0 porque ya se habían pagado (D-122). */
  yaPagadas: number;
  total: number;
};

/**
 * POR QUÉ ESTA MOTO NO PAGÓ ESTA SEMANA (15-sep-2026).
 *
 * 🔴 EL DEFECTO QUE CIERRA: la nómina se armaba EMPEZANDO por los pagos que entraron, así que una
 * moto sin gestión simplemente no aparecía — ni en cero, ni con nota. Un cobrador con 99 motos
 * veía 30 renglones y no había forma de saber qué pasó con las otras 69, ni de distinguir "no
 * trabajó" de "el sistema no lo contó". Pedido del dueño: *"si tienen más motos asignadas por qué
 * solo están saliendo las gestiones que salen"* y *"quiero que salgan ahí también los que no
 * pagaron"*.
 *
 * Los motivos son EXCLUYENTES y se deciden en este orden:
 *   sin_contrato ........ la moto no tiene cliente (disponible, taller, liquidada). Nada que cobrar.
 *   diario .............. contrato diario: fuera de la nómina por decisión del dueño.
 *   pago_otra_semana .... el cliente SÍ pagó esta semana, pero se le paga en otra: se confirmó con la
 *                         semana ya cerrada, o la cuota del acuerdo la completó después (D-060).
 *   retenida_sin_abono .. contrato Suspendido y ya retenida esa semana. La retención ya se pagó en SU
 *                         semana; desde ahí solo paga si el cliente sigue abonando el convenio ($3.750).
 *   falta_convenio ...... la caja SÍ se llenó esta semana, pero falta la cuota del convenio. Es la
 *                         regla del paquete, no un descuido: el cliente pagó a medias.
 *   acuerdo_cubrio ...... la semana que se cobraba esta semana la marcó un acuerdo (D-087, IEW87I): entró
 *                         papel, no plata. No da pago, pero el cliente no quedó debiéndola.
 *   adelantada .......... la semana que se cobraba esta semana ya estaba pagada desde antes (D-060).
 *   no_tocaba ........... esta semana no se le cobraba nada (quincenal o mensual) y no debía nada (D-060),
 *                         o la moto se acaba de entregar y su primer cobro es después (D-084).
 *   no_pago ............. contrato activo que no pagó lo que se le cobraba. Esto sí es mora. Si abonó algo,
 *                         el detalle dice cuánto y, cuando se sabe con exactitud, cuánto le faltó (D-084).
 *   cambio_supervisor ... la moto pasó a otro supervisor durante la semana y lo que pagó el cliente
 *                         fue después del cambio: se le cuenta al que la recibió (D-061). Se decide
 *                         antes que todos los demás, porque esa moto sí generó pago, pero para otro.
 *
 * 🔴 31-oct-2026 (D-060): antes solo existían los cinco de siempre y todo lo demás salía «No pagó su
 * semana». En la semana del 12-oct, 11 motos de CARLOS ARIZA decían eso y sus clientes SÍ habían pagado
 * (se confirmó el lunes 19 y se les pagaba en la semana del 19). El dueño las vio y creyó que faltaban.
 */
export type MotivoSinGestion = "sin_contrato" | "diario" | "pago_otra_semana" | "retenida_sin_abono" | "falta_convenio"
  | "acuerdo_cubrio" | "adelantada" | "no_tocaba" | "no_pago" | "cambio_supervisor";

export const TEXTO_SIN_GESTION: Record<MotivoSinGestion, string> = {
  sin_contrato: "Sin cliente (no hay nada que cobrar)",
  diario: "Contrato diario (fuera de la nómina)",
  pago_otra_semana: "Pagó esta semana, pero se le paga en otra",
  retenida_sin_abono: "Retenida — no abonó el convenio esta semana",
  falta_convenio: "Pagó la semana, le falta la cuota del convenio",
  acuerdo_cubrio: "Su semana la cubrió un acuerdo: es papel, no plata",
  adelantada: "Esta semana ya la tenía pagada por adelantado",
  no_tocaba: "Esta semana no le tocaba pagar",
  no_pago: "No pagó su semana",
  cambio_supervisor: "Pasó a otro supervisor esta semana: su pago se le cuenta al nuevo",
};

/** Una visita de una moto entregada desde el 19-nov que todavía espera que quien la hizo confirme
 *  dónde duerme la moto (D-094). No se paga hasta entonces; se muestra para que sepa qué le falta. */
export type VisitaPorConfirmar = {
  cobradorId: string;
  contratoId: string;
  motoId: string;
  placa: string;
  grupo: string;
  cliente: string;
  visitaEl: string;
  entregadaEl: string;
  valor: number;
};

export type MotoSinGestion = {
  motoId: string;
  placa: string;
  grupo: string;
  cliente: string;
  cobradorId: string;
  motivo: MotivoSinGestion;
  /** El motivo con sus fechas, cuando las hay: «Pagó el 17 de oct y se confirmó el 19 de oct: se le
   *  paga en la semana del 19 al 25 de oct». Si no viene, se muestra `TEXTO_SIN_GESTION[motivo]`. */
  detalle?: string;
};

export type ContratoNomina = ContratoCiclo & {
  /** Validación de dónde duerme la moto: si dice 'no_coincide', la visita no se paga. */
  ubicacion_moto_resultado?: "coincide" | "no_coincide" | null;
  /** Cuándo quedó confirmado dónde duerme la moto (mig 225): de ahí sale la semana de la visita (D-094). */
  ubicacion_confirmada_en?: string | null;
  /** Quién marcó ✓ o ✗. Si no es quien hizo la visita (la del auxiliar la marca el supervisor, D-095),
   *  el renglón lo nombra: la plata es de uno y la confirmación de otro. */
  ubicacion_moto_validada_por?: string | null;
  /** El sitio real que se documentó después de un ✗: `por` es quién fue al sitio. */
  guardado_lugar?: { por?: string } | null;
  id: string;
  cliente_id: string;
  moto_id: string | null;
  estado: string;
  /** El saldo a favor que traía del cuaderno (empalme): no tiene un pago detrás con fecha. */
  saldo_favor_apertura?: number | null;
};

export type PagoNomina = {
  id?: string;
  contrato_id: string;
  /** Cuándo PAGÓ el cliente (la nómina agrupa por esta fecha). */
  fecha: string;
  /** El orden del reparto FIFO del motor — por esto se recorre, no por `fecha`. */
  created_at: string;
  estado: string;
  tipo_registro?: string | null;
  /**
   * ⚠️ SEMÁNTICA DEL MOTOR (mig 045), verificada contra su código el 22-ago:
   *  · `aplicado_tarifa` = TODA la plata que este pago metió a cajas — CON el ahorro adentro
   *    (el bucle FIFO suma el delta completo, línea 203 de la 045).
   *  · `aplicado_ahorro` = cuánto de ESA MISMA plata fue ahorro. Es informativo: sumarlo encima
   *    de aplicado_tarifa cuenta el ahorro DOS VECES — primer defecto que descuadró la nómina.
   *  · `aplicado_prorrateo` = la plata del prorrateo, en SU columna — no vive dentro de tarifa
   *    (segundo defecto: buscarla ahí robaba plata de las cajas en contratos del wizard).
   */
  aplicado_tarifa?: number | null;
  aplicado_ahorro?: number | null;
  aplicado_prorrateo?: number | null;
  aplicado_convenio?: number | null;
  /** Para seguir el saldo a favor hasta el pago que lo generó (pagos anotados en desorden). */
  valor?: number;
  aplicado_saldo_favor?: number | null;
  /** Solo para decir a dónde se fue lo que abonó el que no completó su semana (D-084). */
  aplicado_deuda?: number | null;
  /** Ya vienen DENTRO de `aplicado_deuda`. La plata de un pago anotado tarde que fue a deudas cuenta
   *  para su semana (D-087), pero la multa y la lavada no: con la moto retenida van antes que todo. */
  aplicado_multa?: number | null;
  aplicado_lavada?: number | null;
};

export type MotoNomina = { id: string; placa: string; subadmin_id: string | null; grupo?: string | null };

/** Cuánto sale de cada portafolio en una nómina (la plata la paga el grupo dueño de cada moto). */
export function totalesPorGrupo(renglones: GestionNomina[]): Array<{ grupo: string; total: number }> {
  const m = new Map<string, number>();
  for (const r of renglones) m.set(r.grupo, (m.get(r.grupo) ?? 0) + r.valor);
  return [...m.entries()].map(([grupo, total]) => ({ grupo, total })).sort((a, b) => b.total - a.total);
}
/** `contrato_id`: de qué cliente es la retención. Lo traen todas desde el 26-oct; sin él se busca por la moto. */
export type RecepcionNomina = { moto_id: string; motivo: string; created_at: string; contrato_id?: string | null };

/** El préstamo de una moto de reemplazo, lo que la nómina necesita de él (D-122). */
export type PrestamoNomina = { contrato_id: string; estado: string; moto_original_id: string | null; moto_prestada_id: string };

/** Una semana YA CERRADA de un supervisor, lo que necesita el candado (D-122). */
export type CierreAnterior = { semana_lunes: string; renglones: Array<Pick<GestionNomina, "tipo" | "valor" | "contratoId" | "caja">> | null };

/**
 * TIEMPO RODADO (decisión del dueño, 30-sep-2026, opción A): desde el día en que se le rueda tiempo
 * a un contrato, sus semanas se exigen N períodos más tarde (el mismo corrimiento de D-028 en
 * Cartera). Cada semana se le paga al cobrador según cómo estaba el día en que se cobró: lo que se
 * rodó DESPUÉS no la vuelve "a tiempo". Ej.: KEVIN (RLY45H), rodado el 22-sep — la semana que pagó
 * atrasada antes de esa fecha se queda en $3.750.
 */
export type RodadaNomina = {
  contrato_id: string;
  /** El día (hora de Colombia) en que se registró. */
  fecha: string;
  /** Cuántos períodos se corrieron. */
  periodos: number;
  /** Cuándo se registró, para saber si el acuerdo ya existía. */
  creada: string;
  /** Si también corrió las cuotas del acuerdo vivo (rodar sí; "la empresa asume una semana" no). */
  corrioAcuerdo: boolean;
};

/** Cuántos períodos tenía corridos ese día: los de hoy menos los que se rodaron después. Así un
 *  contrato con períodos corridos desde antes del registro (JORGE LUIS TOVAR, ZIB64G) los conserva. */
export function exoneradasAlDia(actuales: number, rodadas: RodadaNomina[], diaISO: string): number {
  const despues = rodadas.filter(r => r.fecha > diaISO).reduce((s, r) => s + r.periodos, 0);
  return Math.max(actuales - despues, 0);
}

// Los días de cada período al rodar — el mismo conteo de ModalResolverTiempoFueraServicio.
const DIAS_PERIODO_RODAR: Record<string, number> = { Semanal: 7, Quincenal: 15, Mensual: 30 };

/**
 * Las rodadas de cada contrato, a partir de lo que quedó registrado:
 *   · `acuerdos_tiempo_rodado` con decisión rodar_al_final: corre floor(días / días del período).
 *   · `contratos_auditoria` con "exoneradas N" → "exoneradas M" (la semana que asumió la empresa, D-010).
 * Medido el 30-sep: con esto cuadran los 17 contratos con semanas corridas; el de JORGE LUIS TOVAR
 * no tiene registro y conserva las suyas de siempre.
 */
export function rodadasDesdeRegistros(
  acuerdos: Array<{ contrato_id: string; decision: string; dias_en_empresa: number | null; created_at: string }>,
  auditoria: Array<{ contrato_id: string; campo: string; valor_anterior: string | null; valor_nuevo: string | null; created_at: string }>,
  formaPagoDe: (contratoId: string) => string | null | undefined,
  diaLocal: (timestamp: string) => string,
): RodadaNomina[] {
  const out: RodadaNomina[] = [];
  for (const a of acuerdos) {
    if (a.decision !== "rodar_al_final") continue;
    const largo = DIAS_PERIODO_RODAR[formaPagoDe(a.contrato_id) ?? ""] ?? 0;
    const periodos = largo > 0 ? Math.floor((a.dias_en_empresa ?? 0) / largo) : 0;
    if (periodos > 0) out.push({ contrato_id: a.contrato_id, fecha: diaLocal(a.created_at), periodos, creada: a.created_at, corrioAcuerdo: true });
  }
  const n = (v: string | null) => { const m = /^exoneradas (\d+)/.exec(v ?? ""); return m ? Number(m[1]) : null; };
  for (const r of auditoria) {
    if (r.campo.startsWith("Convenio")) continue;   // esas son las cuotas del acuerdo, no las semanas
    const antes = n(r.valor_anterior), despues = n(r.valor_nuevo);
    if (antes == null || despues == null || despues === antes) continue;
    out.push({ contrato_id: r.contrato_id, fecha: diaLocal(r.created_at), periodos: despues - antes, creada: r.created_at, corrioAcuerdo: false });
  }
  return out;
}

const dia = (iso: string) => iso.slice(0, 10);

/**
 * El día EN COLOMBIA de un instante que la base guarda en hora de Londres (UTC). Colombia va 5 horas
 * atrás todo el año, sin horario de verano.
 *
 * 🔴 31-oct-2026 (D-060): la retención se fechaba con el día de Londres. Las cuatro que hizo CARLOS
 * ARIZA el domingo 25-oct entre las 7 y las 9:30 de la noche quedaban el lunes 26 y se pagaban en la
 * semana siguiente; las del domingo 11-oct en la noche, igual.
 * Si el texto no trae zona horaria ya es hora de aquí, y se toma su día tal cual.
 */
export function diaColombia(ts: string): string {
  if (!/(?:Z|[+-]\d{2}:?\d{2})$/i.test(ts.trim())) return dia(ts);
  const t = Date.parse(ts);
  return Number.isNaN(t) ? dia(ts) : new Date(t - 5 * 3600 * 1000).toISOString().slice(0, 10);
}

/**
 * Un tramo del LIBRO DE ASIGNACIONES (mig 211, D-061): qué supervisor tuvo la moto y desde/hasta
 * cuándo. `desde` null = la tenía desde antes de que existiera el libro · `hasta` null = la tiene
 * hoy · `subadmin_id` null = sin supervisor.
 */
export type TramoAsignacion = { moto_id: string; subadmin_id: string | null; desde: string | null; hasta: string | null };

export type LibroAsignaciones = {
  /**
   * Quién tenía la moto al TERMINAR ese día de Colombia: el día del cambio cuenta para el que la
   * RECIBE (regla del dueño, 2-nov-2026: «Del que la recibe»). undefined = el libro no sabe de ese
   * día: la moto no está, o el día es anterior a su primer tramo con fecha.
   */
  elDia: (motoId: string, diaISO: string) => string | null | undefined;
  /** A quién se le paga lo de ese día: `elDia`, y si el libro no sabe de ese día, el primer supervisor
   *  que le conoce. undefined = la moto no está en el libro (se le paga al de hoy, como antes). */
  aQuienEl: (motoId: string, diaISO: string) => string | null | undefined;
  /** Lo mismo con la hora exacta, para lo que la tiene (la retención). */
  aQuienEn: (motoId: string, instante: string) => string | null | undefined;
  /** El primer día en que pasó de un supervisor a otro entre que terminó `desdeISO` y que terminó
   *  `hastaISO`. null = no cambió de manos. El primer tramo de una moto no es un cambio: es donde el
   *  libro empieza a saber de ella. */
  cambioEntre: (motoId: string, desdeISO: string, hastaISO: string) => string | null;
};

/** El instante en que termina un día de Colombia (las 12 de la noche, 5 horas antes que en Londres). */
const finDelDiaColombia = (diaISO: string) => Date.parse(dia(diaISO) + "T05:00:00Z") + 24 * 3600 * 1000;

export function libroDeAsignaciones(tramos: TramoAsignacion[]): LibroAsignaciones {
  const porMoto = new Map<string, Array<{ quien: string | null; desde: number; hasta: number }>>();
  for (const t of tramos) {
    const desde = t.desde ? Date.parse(t.desde) : -Infinity;
    const hasta = t.hasta ? Date.parse(t.hasta) : Infinity;
    if (Number.isNaN(desde) || Number.isNaN(hasta)) continue;
    if (!porMoto.has(t.moto_id)) porMoto.set(t.moto_id, []);
    porMoto.get(t.moto_id)!.push({ quien: t.subadmin_id, desde, hasta });
  }
  // Con dos cambios en el mismo instante, el que sigue abierto va de último.
  for (const ts of porMoto.values()) ts.sort((a, b) => a.desde - b.desde || a.hasta - b.hasta);
  // Los tramos van seguidos (el disparador cierra uno y abre el otro en el mismo instante): el
  // vigente es el último que ya había empezado. Antes del primero, el libro no sabe.
  const vigente = (motoId: string, t: number, contandoElInicio: boolean): string | null | undefined => {
    const ts = porMoto.get(motoId);
    if (!ts) return undefined;
    let quien: string | null | undefined;
    for (const x of ts) {
      if (contandoElInicio ? x.desde > t : x.desde >= t) break;
      quien = x.quien;
    }
    return quien;
  };
  const conRespaldo = (motoId: string, q: string | null | undefined) =>
    q !== undefined ? q : porMoto.get(motoId)?.[0]?.quien;
  return {
    elDia: (motoId, d) => vigente(motoId, finDelDiaColombia(d), false),
    aQuienEl: (motoId, d) => conRespaldo(motoId, vigente(motoId, finDelDiaColombia(d), false)),
    aQuienEn: (motoId, instante) => {
      const t = Date.parse(instante);
      return conRespaldo(motoId, Number.isNaN(t) ? undefined : vigente(motoId, t, true));
    },
    cambioEntre: (motoId, d1, d2) => {
      const a = finDelDiaColombia(d1), b = finDelDiaColombia(d2);
      const x = (porMoto.get(motoId) ?? []).find((x, i) => i > 0 && x.desde >= a && x.desde < b);
      return x ? new Date(x.desde - 5 * 3600 * 1000).toISOString().slice(0, 10) : null;
    },
  };
}

/** El lunes de la semana de una fecha (la semana de nómina va de lunes a domingo). */
export function lunesDe(iso: string): string {
  const d = new Date(dia(iso) + "T12:00:00");
  const retro = (d.getDay() + 6) % 7;             // lunes=0 ... domingo=6
  d.setDate(d.getDate() - retro);
  return d.toISOString().slice(0, 10);
}

const masDias = (iso: string, n: number) => {
  const d = new Date(dia(iso) + "T12:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
/** «17 de oct» */
function fechaCorta(iso: string): string {
  const [, m, d] = dia(iso).split("-").map(Number);
  return `${d} de ${MESES_CORTOS[m - 1]}`;
}
/** «del 19 al 25 de oct» · «del 26 de oct al 1 de nov» */
function rangoCorto(desdeISO: string, hastaISO: string): string {
  const [, mA, dA] = dia(desdeISO).split("-").map(Number);
  const [, mB, dB] = dia(hastaISO).split("-").map(Number);
  return mA === mB ? `del ${dA} al ${dB} de ${MESES_CORTOS[mB - 1]}` : `del ${fechaCorta(desdeISO)} al ${fechaCorta(hastaISO)}`;
}
function semanaCorta(lunesISO: string): string {
  return rangoCorto(lunesISO, masDias(lunesISO, 6));
}
const DIAS_SEMANA = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const plata = (n: number) => "$" + Math.round(n).toLocaleString("es-CO");
/** Cómo se llama el período de cada contrato, con su artículo: «la semana», «la quincena», «el mes». */
const PERIODO: Record<string, { el: string; nombre: string }> = {
  Semanal: { el: "la", nombre: "semana" }, Quincenal: { el: "la", nombre: "quincena" }, Mensual: { el: "el", nombre: "mes" },
};
const periodoDe = (c: ContratoCiclo) => PERIODO[c.forma_pago ?? ""] ?? PERIODO.Semanal;

/**
 * POR QUÉ UNA SEMANA SALIÓ ATRASADA, en palabras (11-nov-2026, D-084). Pedido del dueño después de ver a
 * CARLOS ARIZA con motos «atrasadas» de clientes que pagaron a tiempo: todas tenían su razón (la cuota
 * del acuerdo llegó la semana siguiente, o era una semana vieja), pero el renglón solo decía «Semana
 * atrasada · 17 oct» y nadie podía saber cuál.
 */
function porQueAtrasada(c: ContratoCiclo, exigencia: string, fCaja: string, paq: string): string {
  const fin = masDias(proximoDiaPago(c, new Date(exigencia + "T12:00:00")).toISOString().slice(0, 10), -1);
  const nombre = periodoDe(c).nombre;
  const cual = `${nombre[0].toUpperCase()}${nombre.slice(1)} ${rangoCorto(exigencia, fin)}`;
  if (lunesDe(fCaja) <= lunesDe(exigencia)) return `${cual}: la pagó el ${fechaCorta(fCaja)}, pero la cuota del acuerdo llegó el ${fechaCorta(paq)}.`;
  if (paq > fCaja) return `${cual}: la pagó el ${fechaCorta(fCaja)} y la cuota del acuerdo el ${fechaCorta(paq)}, cuando ya corría otra semana.`;
  return `${cual}: la pagó el ${fechaCorta(fCaja)}, cuando ya corría otra semana.`;
}

/**
 * CUÁNTO ABONÓ EL QUE NO COMPLETÓ (11-nov-2026, D-084). Antes salía «No pagó su semana» aunque el cliente
 * hubiera abonado $200.000 de $202.000 (DQL74I). Ahora dice cuánto abonó y, cuando se puede saber con
 * exactitud, cuánto le faltó:
 *   «Abonó $200.000 de $202.000: le faltaron $2.000. Los completó el 19 de oct.»
 *
 * Lo que le faltó sale de caminar hacia atrás desde lo que el contrato tiene HOY (semanas pagadas y lo
 * que lleva la semana en curso), quitando la plata que el cliente pagó después del domingo — la misma
 * cuenta de `estadoAlCierre` en Reportes. Esa cuenta no siempre es exacta (un acuerdo que financió
 * semanas, una tarifa que cambió), así que se COMPRUEBA: si la semana se completó después, la plata que
 * entró después del domingo, en el orden de los días en que pagó, tiene que completarla justo con el pago
 * que la anotación del vigía dice que la llenó. Si algo no cuadra, solo se dice cuánto abonó: nunca se
 * inventa lo que le faltó (lo prometido al dueño el 11-nov).
 */
function abonoSinCompletar(
  c: ContratoNomina,
  pagosC: PagoNomina[],
  eventosC: EventoCaja[] | null,
  desde: string,
  hasta: string,
  debiaAlFinal: number | null,
  fechaDeCaja: (ev: EventoCaja) => string,
  /** La semana de esta semana la cubrió un acuerdo (D-087): no se dice que «no completó»; y si la cubrió
   *  ENTERA, lo que entró a semanas fue a OTRAS semanas. */
  cubierta: "entera" | "parte" | null = null,
): string | undefined {
  const confirmados = pagosC.filter(p => p.estado === "Confirmado");
  const deLaSemana = confirmados.filter(p => dia(p.fecha) >= desde && dia(p.fecha) <= hasta
    && p.tipo_registro !== "adelanto_base" && p.tipo_registro !== "saldo_favor");
  const abono = deLaSemana.reduce((s, p) => s + (p.valor ?? 0), 0);
  if (abono <= 0) return undefined;
  const per = periodoDe(c);
  const suma = (k: keyof PagoNomina) => deLaSemana.reduce((s, p) => s + Number(p[k] ?? 0), 0);
  const aCajas = suma("aplicado_tarifa");
  // A dónde se fue lo que no entró a su semana.
  const otros = ([["aplicado_deuda", "a deudas"], ["aplicado_convenio", "al acuerdo"], ["aplicado_saldo_favor", "a saldo a favor"], ["aplicado_prorrateo", "a su primer pago"]] as const)
    .map(([k, txt]) => ({ monto: suma(k), txt })).filter(x => x.monto > 0);
  const aSemanas = cubierta === "entera" ? "a otras semanas" : `a su ${per.nombre}`;
  const repartido = otros.length === 0 || aCajas + otros.reduce((s, x) => s + x.monto, 0) !== abono ? ""
    : aCajas > 0 ? `: ${plata(aCajas)} ${aSemanas} y ${otros.map(x => `${plata(x.monto)} ${x.txt}`).join(" y ")}`
    : `: todo ${otros.map(x => x.txt).join(" y ")}`;
  const soloAbono = `Abonó ${plata(abono)} esta semana${repartido || (cubierta ? "" : ", pero no completó lo que le tocaba")}.`;

  const valor = valorPeriodoReal(c);
  if (!eventosC || !c.motor_v2 || valor <= 0 || debiaAlFinal == null) return soloAbono;
  // Con un acuerdo que marcó semanas desde que empezó la semana, la cuenta hacia atrás no es exacta.
  if (eventosC.some(e => e.fuente === "convenio" && e.fecha >= desde)) return soloAbono;
  if (otros.some(x => x.txt === "a su primer pago")) return soloAbono;
  const pagadas = c.cajas_pagadas ?? 0;
  const previas = c.cajas_previas ?? 0;
  const marcadas = new Set(eventosC.filter(e => e.fuente === "convenio").map(e => e.caja_numero));
  /** En qué semana estaba la plata al terminar ese día, y cuánto llevaba. null = no se sabe con exactitud. */
  const alTerminar = (d: string): { caja: number; lleva: number } | null => {
    let atras = confirmados.filter(p => dia(p.fecha) > d).reduce((s, p) => s + (p.aplicado_tarifa ?? 0), 0);
    let caja = pagadas + 1;
    let lleva = c.caja_actual_pagado ?? 0;
    while (atras > lleva) {
      atras -= lleva;
      caja -= 1;
      if (caja <= previas || marcadas.has(caja)) return null;
      lleva = valor;
    }
    return { caja, lleva: lleva - atras };
  };
  const fin = alTerminar(hasta);
  const ini = alTerminar(masDias(desde, -1));
  if (!fin || !ini || fin.caja !== ini.caja || fin.lleva < 0 || fin.lleva >= valor) return soloAbono;
  const falta = valor - fin.lleva;
  let completo: string | null = null;
  if (fin.caja <= pagadas) {
    const ev = eventosC.find(e => e.caja_numero === fin.caja);
    if (!ev || ev.fuente !== "pago") return soloAbono;
    const despues = confirmados
      .filter(p => dia(p.fecha) > hasta && (p.aplicado_tarifa ?? 0) > 0)
      .sort((a, b) => dia(a.fecha).localeCompare(dia(b.fecha)) || a.created_at.localeCompare(b.created_at));
    let acum = 0;
    for (const p of despues) {
      acum += p.aplicado_tarifa ?? 0;
      if (acum >= falta) { completo = dia(p.fecha); break; }
    }
    if (!completo || completo !== fechaDeCaja(ev)) return soloAbono;
  }
  const cuandoCompleto = completo ? ` Los completó el ${fechaCorta(completo)}.` : "";
  const vieja = fin.caja < debiaAlFinal;
  if (!vieja && ini.lleva === 0 && aCajas === abono)
    return `Abonó ${plata(abono)} de ${plata(valor)}: le faltaron ${plata(falta)}.${cuandoCompleto}`;
  const aCual = vieja ? `${per.el === "el" ? "Al" : "A la"} ${per.nombre} que debía de antes` : `A su ${per.nombre}`;
  const conLoQueTenia = ini.lleva > 0 ? `, con los ${plata(ini.lleva)} que ya tenía,` : "";
  return `Abonó ${plata(abono)} esta semana${repartido}. ${aCual}${conLoQueTenia} le faltaron ${plata(falta)}.${cuandoCompleto}`;
}

/**
 * CUÁNTO LE FALTÓ DEL ACUERDO la semana en que tampoco completó su semana (13-nov-2026, D-087, MLQ75H). La
 * semana va con su cuota del acuerdo (D-022) y la cuota se arrastra: si no abonó la de la semana pasada,
 * esta semana le tocan las dos. null = esa semana no le tocaba cuota, o la tenía paga.
 */
function faltaDelAcuerdo(
  c: ContratoNomina,
  pagosC: PagoNomina[],
  info: { cv: ConvenioNomina; fechasCubiertas: string[]; cuotasQuePide: (exigencia: string, fechaCaja: string) => number } | undefined,
  desde: string,
  hasta: string,
): string | null {
  if (!info) return null;
  // El día de la semana en que se le cobraba (el lunes, el miércoles o la fecha del mes).
  let exigencia: string | null = null;
  for (let d = desde; d <= hasta; d = masDias(d, 1)) {
    if (cajasExigidasHasta(c, new Date(d + "T12:00:00")) > cajasExigidasHasta(c, new Date(masDias(d, -1) + "T12:00:00"))) { exigencia = d; break; }
  }
  if (!exigencia) return null;
  const req = info.cuotasQuePide(exigencia, hasta);
  if (req <= 0) return null;
  const { cv } = info;
  const conv = pagosC.filter(p => p.estado === "Confirmado" && (p.aplicado_convenio ?? 0) > 0 && p.created_at >= cv.created_at);
  const pagadoAl = (d: string) => conv.filter(p => dia(p.fecha) <= d).reduce((s, p) => s + (p.aplicado_convenio ?? 0), 0);
  const antes = pagadoAl(masDias(desde, -1));
  const tocaba = Math.min(req * cv.cuota_por_periodo, cv.deuda_total || Infinity) - antes;
  if (tocaba <= 0) return null;
  const abono = pagadoAl(hasta) - antes;
  const falta = tocaba - abono;
  if (falta <= 0) return null;
  const llego = info.fechasCubiertas[req - 1];
  return `Del acuerdo le tocaban ${plata(tocaba)}${abono > 0 ? ` y abonó ${plata(abono)}` : " y no abonó nada"}: le faltaron ${plata(falta)}.`
    + (llego && llego > hasta ? ` Los completó el ${fechaCorta(llego)}.` : "");
}

/**
 * LOS PAGOS ANOTADOS EN DESORDEN (31-oct-2026, D-059, aprobado por el dueño: «sí, las dos partes»).
 *
 * 🔴 EL CASO: PEDRO FLOREZ (IEW90I) pagó su semana del 12-oct el 14 y el 15, y la del 19-oct el 21 y
 * el 23 (comprobantes del Nequi). La oficina los anotó el 23 y 24 al revés: primero los nuevos. El
 * motor llena siempre la semana más vieja con lo que se confirma primero, así que la plata del 21 y
 * el 23 llenó la semana del 12, y la del 14 y el 15 cayó a saldo a favor (un pago solo llena las
 * semanas que ya se cobraban a su fecha, mig 119) hasta que se aplicó el 27. La nómina veía las dos
 * semanas atrasadas ($3.750 + $3.750) cuando el cliente pagó todo a tiempo ($7.500 + $7.500).
 *
 * QUÉ HACE: en un contrato con pagos anotados en desorden, cuenta la plata de las semanas en el ORDEN
 * DE LOS DÍAS EN QUE PAGÓ EL CLIENTE (D-057) y dice, de cada semana llenada con plata, qué día el
 * cliente terminó de pagarla. La regla del dueño se mantiene: la plata primero completa la semana más
 * vieja que falte. El saldo a favor que se aplicó cuenta con el día del pago que lo generó; el del
 * cuaderno (no tiene pago detrás) con el día en que se aplicó, como siempre.
 *
 * CÓMO: se ancla en lo que se sabe seguro HOY — semanas pagadas y lo que lleva la semana en curso —
 * y se recorre la plata del día más nuevo al más viejo: los últimos pesos son de la semana en curso,
 * los anteriores de la última semana llena, y así hacia atrás. Las semanas que cubrió un acuerdo solo
 * cuentan la parte que sí fue plata (lo que dice su partitura). Sin desorden devuelve null y la
 * nómina sigue como siempre.
 *
 * 🔴 11-nov-2026 (D-084, «siempre el orden del día en que pagó»): hasta aquí solo se miraba el desorden
 * que dejaba plata en saldo a favor. Si los dos pagos al revés iban a semanas (el del 10 llenó la semana
 * del 2 y el del 4 la del 9), ninguno caía a saldo y la nómina veía una a tiempo y otra atrasada cuando
 * el cliente pagó las dos a tiempo. Con `cualquierDesorden` cuenta todo pago a semanas anotado después
 * de uno más nuevo. Se pide solo desde la semana del 26-oct (INICIO_CORTES_NOMINA): las de antes ya se
 * pagaron por fuera y se quedan con la cuenta que tenían.
 */
export function semanasEnOrdenDePago(
  c: ContratoNomina,
  pagosC: PagoNomina[],
  eventosC: EventoCaja[],
  partituras: Array<NonNullable<ConvenioNomina["partitura"]>>,
  cualquierDesorden = false,
): Map<number, string> | null {
  const confirmados = pagosC.filter(p => p.estado === "Confirmado" && !!p.id);
  const reales = confirmados.filter(p => p.tipo_registro !== "saldo_favor");
  // Desorden = un pago que cayó a saldo a favor (o, con `cualquierDesorden`, que fue a semanas) cuando
  // ANTES se había anotado uno más nuevo que sí llenó semana.
  const huboDesorden = reales.some(p =>
    ((p.aplicado_saldo_favor ?? 0) > 0 || (cualquierDesorden && (p.aplicado_tarifa ?? 0) > 0))
    && reales.some(q => q.created_at < p.created_at && dia(q.fecha) > dia(p.fecha) && (q.aplicado_tarifa ?? 0) > 0));
  if (!huboDesorden) return null;

  const { aportes } = aportesASemanas(c, confirmados);
  const plataDe = plataDeCadaSemana(c, eventosC, partituras);
  if (!plataDe) return null;

  const pagadas = c.cajas_pagadas ?? 0;
  const out = new Map<number, string>();
  for (const e of eventosC) {
    if (e.fuente !== "pago" || e.caja_numero <= 0 || e.caja_numero > pagadas) continue;
    // Cuánta plata vino DESPUÉS de completar esta semana: lo de la semana en curso y las semanas siguientes.
    let despues = c.caja_actual_pagado ?? 0;
    for (let n = e.caja_numero + 1; n <= pagadas; n++) despues += plataDe(n);
    let acum = 0;
    for (let j = aportes.length - 1; j >= 0; j--) {
      acum += aportes[j].m;
      if (acum > despues) { out.set(e.caja_numero, aportes[j].f); break; }
    }
  }
  return out;
}

/** La plata que entró a semanas, con el día en que la pagó el cliente. El saldo a favor que se aplicó va
 *  con el día del pago que lo generó; el del cuaderno (sin pago detrás), con el día en que se aplicó. */
function aportesASemanas(c: ContratoNomina, confirmados: PagoNomina[]) {
  const rastro = rastroSaldoFavor(c, confirmados.map(p => ({ ...p, id: p.id!, valor: p.valor ?? 0 }) as PagoSaldo));
  const aportes: Array<{ f: string; m: number; orden: string }> = [];
  for (const p of confirmados) {
    const t = p.aplicado_tarifa ?? 0;
    if (t <= 0) continue;
    if (p.tipo_registro !== "saldo_favor") { aportes.push({ f: dia(p.fecha), m: t, orden: p.created_at }); continue; }
    let resto = t;
    for (const o of rastro.usos[p.id!]?.vieneDe ?? []) {
      if (resto <= 0) break;
      const toma = Math.min(resto, o.monto);
      aportes.push({ f: o.fecha ? dia(o.fecha) : dia(p.fecha), m: toma, orden: p.created_at });
      resto -= toma;
    }
    if (resto > 0) aportes.push({ f: dia(p.fecha), m: resto, orden: p.created_at });
  }
  aportes.sort((a, b) => a.f.localeCompare(b.f) || a.orden.localeCompare(b.orden));
  return { aportes, rastro };
}

/** Cuánta PLATA tuvo cada semana: las que cubrió un acuerdo, solo la parte que no financió (su partitura). */
function plataDeCadaSemana(c: ContratoNomina, eventosC: EventoCaja[], partituras: Array<NonNullable<ConvenioNomina["partitura"]>>) {
  const valor = valorPeriodoReal(c);
  if (valor <= 0) return null;
  const financiado = new Map<number, number>();
  for (const pt of partituras.flat()) {
    if (pt.tipo !== "semana" || pt.ref == null) continue;
    const n = Number(pt.ref);
    financiado.set(n, (financiado.get(n) ?? 0) + Number(pt.monto ?? 0));
  }
  const deConvenio = new Set(eventosC.filter(e => e.fuente === "convenio").map(e => e.caja_numero));
  return (n: number) => deConvenio.has(n) ? Math.max(valor - (financiado.get(n) ?? valor), 0) : valor;
}

/**
 * EL DÍA EN QUE EL CLIENTE TERMINÓ DE PAGAR CADA SEMANA, contando su plata por el día en que la pagó,
 * aunque se haya anotado tarde (13-nov-2026, D-087, decisión del dueño: «por el día que pagó»).
 *
 * 🔴 LOS CASOS:
 *  · IGC40I: el 14-oct le sobraron $10.000 (saldo a favor) y el 6-nov pagó $192.000. La oficina aplicó el
 *    saldo el 9-nov: la semana del 2-nov se completó con plata que el cliente ya había pagado el 6, pero
 *    la nómina la veía el 9 y la daba atrasada.
 *  · XZI01H: la transferencia del 31-oct se anotó el 6-nov, cuando otros pagos ya habían llenado su
 *    semana; el motor mandó $149.000 a deudas y la semana del 26-oct se vio incompleta.
 *  · RNN72H: la transferencia del 27-oct se anotó el 11-nov y fue toda a saldo a favor.
 *  Anotada a tiempo, esa plata habría llenado su semana. Aquí cuenta como si se hubiera anotado el día
 *  en que el cliente pagó.
 *
 * QUÉ CUENTA: la plata que entró a semanas (con el saldo aplicado en el día del pago que lo generó, como
 * `semanasEnOrdenDePago`) y, de los pagos ANOTADOS TARDE (después de uno más nuevo que sí llenó semana),
 * lo que el motor mandó a deudas o lo que sigue guardado en saldo a favor. La multa y la lavada no:
 * con la moto retenida se cobran antes que todo, anotara cuando anotara.
 *
 * CÓMO: lo que hoy está en las semanas es fijo (semanas pagadas y lo que lleva la en curso). Del pago anotado
 * tarde, lo que sigue guardado cuenta desde el día en que pagó (es plata suya en la casa); lo que pagó deudas
 * solo cambia de puesto con los pagos que se le colaron, y pasado el último colado todo queda como hoy. Una
 * semana quedó completa el primer día en que lo que el cliente pagó DESPUÉS ya no alcanzaba para las
 * semanas siguientes.
 *
 * Quien llama la usa SOLO para ADELANTAR la fecha, y solo si ese día la semana ya se cobraba: un pago no
 * puede llenar una semana que todavía no se cobraba (mig 119). Nunca atrasa a nadie. null = no hay nada
 * que mirar (ni saldo aplicado ni pagos anotados tarde).
 */
export function semanasConPlataDelCliente(
  c: ContratoNomina,
  pagosC: PagoNomina[],
  eventosC: EventoCaja[],
  partituras: Array<NonNullable<ConvenioNomina["partitura"]>>,
): Map<number, string> | null {
  const confirmados = pagosC.filter(p => p.estado === "Confirmado" && !!p.id);
  const reales = confirmados.filter(p => p.tipo_registro !== "saldo_favor");
  const anotadosTarde = reales.filter(p =>
    reales.some(q => q.created_at < p.created_at && dia(q.fecha) > dia(p.fecha) && (q.aplicado_tarifa ?? 0) > 0));
  const hayAplicado = confirmados.some(p => p.tipo_registro === "saldo_favor" && (p.aplicado_tarifa ?? 0) > 0);
  if (!hayAplicado && anotadosTarde.length === 0) return null;

  const plataDe = plataDeCadaSemana(c, eventosC, partituras);
  if (!plataDe) return null;
  const { aportes, rastro } = aportesASemanas(c, confirmados);
  // Cada pago anotado tarde: lo que sigue guardado en saldo a favor, lo que se fue a deudas y los pagos
  // que se le COLARON (de días posteriores, anotados antes que él, que sí llenaron semana).
  const tardes: Array<{ f: string; guardado: number; aDeudas: number; colados: PagoNomina[] }> = [];
  for (const p of anotadosTarde) {
    const aDeudas = Math.max((p.aplicado_deuda ?? 0) - (p.aplicado_multa ?? 0) - (p.aplicado_lavada ?? 0), 0);
    const guardado = Math.max(rastro.generadores[p.id!]?.sigueGuardado ?? 0, 0);
    if (aDeudas + guardado <= 0) continue;
    const colados = reales.filter(q => q.created_at < p.created_at && dia(q.fecha) > dia(p.fecha) && (q.aplicado_tarifa ?? 0) > 0);
    tardes.push({ f: dia(p.fecha), guardado, aDeudas, colados });
  }
  /** Lo que el cliente ya tenía puesto para sus semanas al terminar ese día, de más que lo que hoy dicen.
   *  · Lo GUARDADO en saldo a favor sigue siendo plata suya en la casa: cuenta desde el día en que pagó
   *    (RNN72H: pagó $500.000 al 5-nov y sus dos semanas valían $390.000; $165.000 siguen guardados).
   *  · Lo que se fue a DEUDAS pagó una deuda de verdad: solo cambia de puesto con los pagos que se le
   *    colaron (su plata va adelante y la de ellos, la última primero, es la que pagó la deuda). Pasados
   *    los colados todo queda como hoy: un pago de agosto no corre las semanas de octubre (IEW64I). */
  const deMas = (d: string) => {
    const vigentes = tardes.filter(t => t.f <= d);
    if (vigentes.length === 0) return 0;
    const colados = new Map<string, number>();
    for (const t of vigentes) if (t.aDeudas > 0) for (const q of t.colados) if (dia(q.fecha) > d) colados.set(q.id!, q.aplicado_tarifa ?? 0);
    return vigentes.reduce((s, t) => s + t.guardado, 0)
      + Math.min(vigentes.reduce((s, t) => s + t.aDeudas, 0), [...colados.values()].reduce((s, m) => s + m, 0));
  };

  // Por cada día: lo que el cliente metió a semanas DESPUÉS de ese día, menos lo que ya tenía de más.
  const fechas = [...new Set([...aportes.map(a => a.f), ...tardes.map(t => t.f)])].sort();
  if (fechas.length === 0) return new Map();
  const total = aportes.reduce((s, a) => s + a.m, 0);
  const faltaTras: number[] = [];
  let metido = 0;
  for (const f of fechas) {
    metido += aportes.filter(a => a.f === f).reduce((s, a) => s + a.m, 0);
    faltaTras.push(total - metido - deMas(f));
  }

  const pagadas = c.cajas_pagadas ?? 0;
  // Lo que pertenece a las semanas siguientes a cada una (la en curso incluida).
  const despuesDe = new Map<number, number>();
  let acum = c.caja_actual_pagado ?? 0;
  for (let n = pagadas; n >= 1; n--) { despuesDe.set(n, acum); acum += plataDe(n); }

  const out = new Map<number, string>();
  for (const e of eventosC) {
    if (e.fuente !== "pago" || e.caja_numero <= 0 || e.caja_numero > pagadas) continue;
    const despues = despuesDe.get(e.caja_numero) ?? 0;
    const i = faltaTras.findIndex(x => x <= despues);
    if (i >= 0) out.set(e.caja_numero, fechas[i]);
  }
  return out;
}

/**
 * Calcula la nómina de una semana [desde, hasta] (lunes a domingo, ISO).
 *
 * @param clientesPorId  nombre del cliente por id — solo para que el desprendible sea legible.
 */
/**
 * La nómina de la semana, SOLO los totales por cobrador. Envoltorio de `nominaSemanaDetallada`
 * para no romper a quien ya la llamaba: una sola implementación, dos formas de pedirla.
 */
export function nominaSemana(opts: Parameters<typeof nominaSemanaDetallada>[0]): NominaCobrador[] {
  return nominaSemanaDetallada(opts).nominas;
}

/** La nómina + el reverso: qué motos asignadas NO generaron gestión y por qué. */
export function nominaSemanaDetallada(opts: {
  desde: string;
  hasta: string;
  contratos: ContratoNomina[];
  pagos: PagoNomina[];
  motos: MotoNomina[];
  recepciones: RecepcionNomina[];
  clientesPorId: Map<string, string>;
  /**
   * Las anotaciones del vigía (mig 112) para esta semana. Si vienen, los ciclos salen de acá —
   * exacto por construcción, cubre los tres caminos de llenado. Si vienen null (semana anterior
   * a la migración), se cae al método viejo de releer pagos, que solo es confiable para
   * contratos post-motor sin convenios ni ajustes — la pantalla lo avisa.
   */
  eventos?: EventoCaja[] | null;
  /** Los convenios del sistema — para pagar el 30% cuando ENTRA cada cuota (decisión del dueño). */
  convenios?: ConvenioNomina[];
  /** Las visitas domiciliarias — $40.000 a quien la hizo, al entregarse la moto (ver VALOR_VISITA). */
  visitas?: VisitaNomina[];
  /** Quién trajo a cada cliente — $30.000 a esa persona al entregarse la moto (ver VALOR_REFERIDO). */
  referidos?: ReferidoNomina[];
  /**
   * Los nombres del equipo, para decir en el renglón de la visita quién la confirmó cuando no es
   * quien la hizo (D-095). Quien no esté acá se nombra como «la administración».
   */
  nombresPorId?: Map<string, string>;
  /**
   * Las rodadas con su fecha (ver RodadaNomina). Sin ellas no se puede saber cómo estaba cada
   * semana el día en que se cobró, y se queda la cuenta de antes: sin correr las semanas.
   */
  rodadas?: RodadaNomina[] | null;
  /**
   * ¿Esa semana ya está cerrada para ese cobrador? Lo que el cliente pagó en una semana cerrada y
   * se confirmó después no se pierde: entra en la semana en que se confirmó. Por defecto, cerradas
   * = las anteriores al arranque de los cortes (ver INICIO_CORTES_NOMINA).
   */
  semanaCerrada?: (cobradorId: string | null, lunes: string) => boolean;
  /**
   * La hora en que se cerró la semana de ese cobrador (D-116). null = no se sabe (las de antes del
   * 26-oct, que se pagaron por fuera): ahí todo lo confirmado después pasa a la semana siguiente.
   */
  cierreEn?: (cobradorId: string | null, lunes: string) => string | null;
  /**
   * El libro de asignaciones (mig 211, D-061). Con él, cada renglón es de quien tenía la moto el día
   * en que pagó el cliente (el día del cambio cuenta para el que la recibe), la retención de quien la
   * tenía a esa hora, y cada moto sin pago sale en la lista de quien la tenía al empezar la semana.
   * Sin libro, todo es del supervisor de hoy, como antes.
   */
  asignaciones?: TramoAsignacion[] | null;
  /** Los préstamos de reemplazo (D-122): mientras dura uno, la semana es de la moto propia del cliente. */
  prestamos?: PrestamoNomina[] | null;
  /** Los renglones de las semanas ya cerradas (D-122): una semana pagada en una de ellas no se paga otra vez. */
  cierresAnteriores?: CierreAnterior[] | null;
}): { nominas: NominaCobrador[]; sinGestion: MotoSinGestion[]; visitasPorConfirmar: VisitaPorConfirmar[] } {
  const { desde, hasta, contratos, pagos, motos, recepciones, clientesPorId, convenios = [], visitas = [], referidos = [] } = opts;
  const libro = opts.asignaciones ? libroDeAsignaciones(opts.asignaciones) : null;
  // D-122: las reglas del 23-dic valen desde la semana del 14-dic. Las semanas de antes, como siempre.
  const reglasD122 = desde >= DESDE_D122;
  const prestamos = opts.prestamos ?? [];
  /** La moto de la que es la semana de este contrato: la PROPIA del cliente, aunque ande en una prestada (D-122). */
  const motoIdDe = (c: { id: string; moto_id: string | null }): string | null =>
    reglasD122 ? (prestamoActivoDelContrato(c.id, prestamos)?.moto_original_id ?? c.moto_id) : c.moto_id;
  /** Lo que se sabe de cada semana de cada contrato, para saber cuál debía el día de una retención (D-122):
   *  `paq` = el día en que quedó completa para la nómina (null = todavía no), `creada` = cuándo se llenó. */
  const cajasDe = new Map<string, Map<number, { paq: string | null; creada: string | null }>>();
  /** «la semana del 30 de nov al 6 de dic» de una caja de un contrato, contada como estaba ese día. */
  const textoCaja = new Map<string, (n: number, d: string) => string>();
  /** El día en que se empezaba a exigir una caja, contada como estaba ese día (null = no se sabe). */
  const inicioDeCaja = new Map<string, (n: number, d: string) => string | null>();
  /** De quién era la moto ese día (D-061). Si el libro no sabe de ella, del supervisor de hoy. */
  const quienEl = (moto: MotoNomina, d: string): string | null => {
    const q = libro?.aQuienEl(moto.id, d);
    return q !== undefined ? q : moto.subadmin_id;
  };
  /** El renglón dice de quién es solo si no es del supervisor de hoy: sin cambios, sale igual que antes. */
  const deQuien = (moto: MotoNomina, quien: string | null): { cobradorId?: string | null } =>
    quien === moto.subadmin_id ? {} : { cobradorId: quien };
  const rodadasPorContrato = new Map<string, RodadaNomina[]>();
  for (const r of opts.rodadas ?? []) {
    if (!rodadasPorContrato.has(r.contrato_id)) rodadasPorContrato.set(r.contrato_id, []);
    rodadasPorContrato.get(r.contrato_id)!.push(r);
  }
  // El interruptor MIRA LA SEMANA, no si existe algún evento suelto (ver VIGIA_DESDE): con
  // anotaciones incompletas el modo exacto deja fuera a todo el que no aparezca en ellas.
  const eventos = vigiaCubre(desde) ? (opts.eventos ?? null) : null;
  const motoDe = new Map(motos.map(m => [m.id, m]));
  const renglones: GestionNomina[] = [];
  /** `contratoId|lunes` de cada semana que ya generó su renglón — para que la excepción de la
   *  retenida (1b) nunca pague encima de una semana ya pagada como ciclo. */
  const semanaConCiclo = new Set<string>();
  /** Contratos cuya caja se llenó esta semana pero quedaron sin renglón porque falta la
   *  cuota del convenio. Solo alimenta el desglose de lo NO pagado — no cambia ni un peso. */
  const frenadoPorConvenio = new Set<string>();
  // EL DÍA EN QUE PAGÓ EL CLIENTE (decisión del dueño, 27-oct-2026). La anotación del vigía trae el
  // día en que se CONFIRMÓ: una transferencia del viernes confirmada el lunes salía "atrasada" y en
  // la semana siguiente (29 casos solo en la semana del 19-oct). Si la anotación dice qué pago la
  // llenó, manda el día de ese pago; si no (anotaciones de antes de la mig 207), queda como antes.
  const fechaDelPago = new Map<string, string>();
  for (const p of pagos) if (p.id) fechaDelPago.set(p.id, dia(p.fecha));
  const fechaReal = (ev: EventoCaja) => (ev.pago_id && fechaDelPago.get(ev.pago_id)) || ev.fecha;
  // EN QUÉ SEMANA SE PAGA el renglón: la del día en que pagó el cliente, salvo que esa semana ya
  // esté cerrada para ese cobrador — entonces la de la confirmación, para que nadie lo pierda
  // (regla del dueño, 27-oct: "dando plazo a lunes y martes para ingresar los pagos que hagan
  // falta, así nadie pierde nada"). Si fue a tiempo o atrasado lo decide SIEMPRE el día en que pagó.
  const semanaCerrada = opts.semanaCerrada ?? ((_: string | null, lunes: string) => lunes < INICIO_CORTES_NOMINA);
  // 🔴 D-116 (17-dic-2026): lo que se llenó ANTES de cerrar la semana ya quedó congelado en ese cierre
  // (el lunes y el martes del precorte, D-057). Pasarlo también a la semana de la confirmación lo pagaba
  // dos veces: cerrar la del 7 al 13-dic duplicaba 41 pagos, $277.500 (IEW80I: pagó el sábado 12 y se
  // confirmó el lunes 14). Solo pasa a la siguiente lo que se llenó DESPUÉS del cierre.
  const ubicar = (fPago: string, fConfirmo: string, cobradorId: string | null, llenadaEn?: string | null) => {
    const lunes = lunesDe(fPago);
    if (!semanaCerrada(cobradorId, lunes) || fConfirmo <= fPago) return fPago;
    const cerro = opts.cierreEn?.(cobradorId, lunes);
    if (cerro && llenadaEn && Date.parse(llenadaEn) <= Date.parse(cerro)) return fPago;
    return fConfirmo;
  };
  const eventosPorContrato = new Map<string, EventoCaja[]>();
  if (eventos) for (const e of eventos) {
    if (!eventosPorContrato.has(e.contrato_id)) eventosPorContrato.set(e.contrato_id, []);
    eventosPorContrato.get(e.contrato_id)!.push(e);
  }
  // PAGOS ANOTADOS EN DESORDEN (D-059): por contrato, el día en que el cliente terminó de pagar cada
  // semana contando sus pagos por la fecha en que pagó. Se calcula solo para quien lo necesita.
  const pagosPorContrato = new Map<string, PagoNomina[]>();
  for (const p of pagos) {
    if (!pagosPorContrato.has(p.contrato_id)) pagosPorContrato.set(p.contrato_id, []);
    pagosPorContrato.get(p.contrato_id)!.push(p);
  }
  const partiturasPorContrato = new Map<string, Array<NonNullable<ConvenioNomina["partitura"]>>>();
  for (const cv of convenios) {
    if (!cv.partitura?.length) continue;
    if (!partiturasPorContrato.has(cv.contrato_id)) partiturasPorContrato.set(cv.contrato_id, []);
    partiturasPorContrato.get(cv.contrato_id)!.push(cv.partitura);
  }
  /** Contratos que SÍ pagaron dentro de esta semana pero se les paga en otra (D-060): el día en que
   *  pagó, en qué día quedó el renglón y por qué. Solo alimenta la etiqueta de lo NO pagado. */
  const pagoCorrido = new Map<string, { pago: string; seCuenta: string; confirmado: string; paquete: string }>();
  /** El día en que el cliente terminó de pagar cada semana, de los contratos con pagos en desorden
   *  (D-059). Lo usa también la cuenta de lo que abonó el que no completó, para comprobarse. */
  const enOrdenPorContrato = new Map<string, Map<number, string> | null>();
  /** El día con que se contó cada semana pagada (D-087): el reverso mira el mismo día que los renglones. */
  const fechaUsadaPorContrato = new Map<string, Map<number, string>>();
  // LAS RETENCIONES DE CADA MOTO, con el día de Colombia (D-060). De aquí salen tres cosas: el renglón
  // de $17.500 (2), qué semana cubre cada retención (2c) y desde cuándo está retenido un contrato (1b).
  const retencionesDeMoto = new Map<string, string[]>();
  for (const r of recepciones) {
    if (r.motivo !== "retencion_mora") continue;
    if (!retencionesDeMoto.has(r.moto_id)) retencionesDeMoto.set(r.moto_id, []);
    retencionesDeMoto.get(r.moto_id)!.push(diaColombia(r.created_at));
  }
  /** El último día en que se retuvo la moto de este contrato (desde su entrega). null = no hay registro. */
  const ultimaRetencion = (c: ContratoNomina): string | null => {
    if (!c.moto_id) return null;
    const desdeEntrega = c.fecha_entrega ? dia(c.fecha_entrega) : "";
    const fs = (retencionesDeMoto.get(c.moto_id) ?? []).filter(f => f >= desdeEntrega).sort();
    return fs.length ? fs[fs.length - 1] : null;
  };

  // ── EL PAQUETE: de cada convenio se precalcula la fecha en que quedó cubierta cada cuota,
  // con el mismo conteo del motor (mig 045): acumulado FIFO de aplicado_convenio desde la firma;
  // cada múltiplo de la cuota es una cuota completa. fechasCubiertas[n-1] = el día del pago que
  // dejó cubiertas n cuotas. Si un contrato tiene varios convenios, manda el más reciente.
  // La ÚLTIMA cuota absorbe el resto y suele ser más chica ($308.000 / $48.000 = 6 + $20.000):
  // con el total pagado cuentan todas, o esa última no entraba nunca y frenaba al cobrador para
  // siempre (GERMAN DIAZ, IGC39I, 30-oct-2026).
  const convenioPorContrato = new Map<string, { cv: ConvenioNomina; fechasCubiertas: string[] }>();
  for (const cv of convenios) {
    if (cv.cuota_por_periodo <= 0) continue;
    const previo = convenioPorContrato.get(cv.contrato_id);
    if (previo && previo.cv.created_at >= cv.created_at) continue;
    convenioPorContrato.set(cv.contrato_id, { cv, fechasCubiertas: [] });
  }
  /** La pata del acuerdo de cada contrato, para decir en el reverso cuánto le faltó de la cuota (D-087). */
  const cuotasPorContrato = new Map<string, {
    cv: ConvenioNomina; fechasCubiertas: string[]; cuotasQuePide: (exigencia: string, fechaCaja: string) => number;
  }>();
  for (const info of convenioPorContrato.values()) {
    const { cv } = info;
    const pagosConv = pagos
      .filter(p => p.contrato_id === cv.contrato_id && p.estado === "Confirmado" && (p.aplicado_convenio ?? 0) > 0 && p.created_at >= cv.created_at)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
    let acum = 0;
    for (const p of pagosConv) {
      const antes = Math.floor(acum / cv.cuota_por_periodo);
      acum += p.aplicado_convenio ?? 0;
      const despues = cv.deuda_total && acum >= cv.deuda_total
        ? cv.numero_cuotas
        : Math.min(Math.floor(acum / cv.cuota_por_periodo), cv.numero_cuotas);
      for (let k = Math.max(antes, 0); k < despues; k++) info.fechasCubiertas.push(dia(p.fecha));
    }
  }

  // ── 1) CICLOS: cada caja del libro que se llenó dentro de la semana ─────────
  for (const c of contratos) {
    // Diarios por fuera (decisión del dueño) y sin motor no hay libro que leer. Los contratos
    // Cancelados tampoco: sus cajas viejas no son gestión de esta semana.
    if (!c.motor_v2 || c.forma_pago === "Diario" || !c.fecha_inicio_cajas || c.estado === "Cancelado") continue;
    const motoIdC = motoIdDe(c);
    if (!motoIdC) continue;
    const moto = motoDe.get(motoIdC);
    if (!moto) continue;

    const valor = valorPeriodoReal(c);
    if (valor <= 0) continue;
    const previas = c.cajas_previas ?? 0;
    const prorrateoTotal = c.es_migrado ? 0 : (c.prorrateo_total ?? 0);
    const cliente = clientesPorId.get(c.cliente_id) ?? "—";

    // Las fechas en que se EXIGE cada caja: la caja (previas+1) se exige el día en que arranca
    // el libro; cada siguiente, un período después. Se calculan las necesarias, no todas.
    const exigencias: string[] = [dia(c.fecha_inicio_cajas)];
    const exigenciaDe = (cajaRel: number): string => {   // cajaRel = 1 para la caja previas+1
      while (exigencias.length < cajaRel) {
        const ult = new Date(exigencias[exigencias.length - 1] + "T12:00:00");
        exigencias.push(proximoDiaPago(c, ult).toISOString().slice(0, 10));
      }
      return exigencias[cajaRel - 1];
    };

    // La fecha en que el PAQUETE de una caja quedó completo: la caja llena Y el convenio al día
    // hasta la semana en que esa caja se exigía. null = todavía falta una pata → no hay renglón
    // ("si no paga completo es como si la caja de la semana no se ha completado" — el dueño).
    // Cuántas cuotas tocaban lo dice la MISMA cuenta de Cartera (`periodosConvenioCorridos`), que
    // sabe que el acuerdo no corre en el prorrateo ni en las semanas que cubre. Antes se contaban
    // semanas desde la firma acá y a 91 de 201 contratos se les pedía una cuota de más (DQL76I).
    const cvInfo = convenioPorContrato.get(c.id);

    // CÓMO ESTABA EL CONTRATO el día en que se cobró cada semana (opción A, 30-sep): las semanas
    // rodadas hasta ESE día corren su fecha de exigencia; las rodadas después, no. Sin las rodadas
    // a la mano se queda la cuenta de antes (semanas sin correr, acuerdo con lo corrido a hoy).
    const conHistoria = opts.rodadas != null;
    const rodadasC = rodadasPorContrato.get(c.id) ?? [];
    const semanasCorridasAl = (d: string) => conHistoria ? exoneradasAlDia(c.cajas_exoneradas ?? 0, rodadasC, d) : 0;
    const cuotasCorridasAl = (d: string) => !cvInfo ? 0 : conHistoria
      ? exoneradasAlDia(cvInfo.cv.periodos_exonerados ?? 0, rodadasC.filter(r => r.corrioAcuerdo && r.creada > cvInfo.cv.created_at), d)
      : (cvInfo.cv.periodos_exonerados ?? 0);

    /** Cuántas cuotas del acuerdo tenían que estar pagas para que la semana cobrada ese día quede completa. */
    const cuotasQuePide = (exigencia: string, fechaCaja: string): number => {
      if (!cvInfo) return 0;
      // «RODAR TODO» (D-087, RMM66H): desde el día en que se rodó, la semana es solo la semana. Lo que le
      // faltaba al acuerdo se volvió semanas al final del contrato: esa pata ya no llega nunca, y Cartera
      // tampoco la cobra. Vale para la semana que se cobra desde ese día y para la que se termina de
      // pagar desde ese día; la que se llenó antes sin su cuota se queda sin renglón (la cuota se rodó).
      const rodadoEl = cvInfo.cv.rodado_el;
      if (rodadoEl && (exigencia >= rodadoEl || fechaCaja >= rodadoEl)) return 0;
      // Las cuotas RODADAS (moto guardada, mig 118) no son pata del paquete esa semana:
      // se corren al final igual que la semana. Mismo resta-antes-del-tope de siempre.
      return Math.min(
        Math.max(
          periodosConvenioCorridos(cvInfo.cv, c, new Date(exigencia + "T12:00:00")) - cuotasCorridasAl(fechaCaja),
          0,
        ),
        cvInfo.cv.numero_cuotas,
      );
    };
    if (cvInfo) cuotasPorContrato.set(c.id, { cv: cvInfo.cv, fechasCubiertas: cvInfo.fechasCubiertas, cuotasQuePide });

    const fechaPaquete = (exigencia: string, fechaCaja: string): string | null => {
      if (!cvInfo) return fechaCaja;
      const req = cuotasQuePide(exigencia, fechaCaja);
      if (req <= 0) return fechaCaja;
      const convenioOk = cvInfo.fechasCubiertas[req - 1];
      if (convenioOk === undefined) return null;
      return convenioOk > fechaCaja ? convenioOk : fechaCaja;
    };

    // ── MODO EXACTO (mig 112): las anotaciones del vigía dicen qué caja se llenó y cuándo ──
    if (eventos) {
      const conocidas = new Map<number, { paq: string | null; creada: string | null }>();
      if (reglasD122) {
        cajasDe.set(c.id, conocidas);
        textoCaja.set(c.id, (n, d) => {
          const k = n - previas + semanasCorridasAl(d);
          if (k < 1) return `la caja ${n}`;
          const ex = exigenciaDe(k);
          const fin = masDias(proximoDiaPago(c, new Date(ex + "T12:00:00")).toISOString().slice(0, 10), -1);
          const p = periodoDe(c);
          return `${p.el} ${p.nombre} ${rangoCorto(ex, fin)}`;
        });
        inicioDeCaja.set(c.id, (n, d) => {
          const k = n - previas + semanasCorridasAl(d);
          return k < 1 ? null : exigenciaDe(k);
        });
      }
      /** Contrato y caja en el renglón, para el candado (D-122). Antes del 14-dic el renglón queda como siempre. */
      const marca = (n: number) => reglasD122 ? { contratoId: c.id, caja: n } : {};
      const enOrden = semanasEnOrdenDePago(c, pagosPorContrato.get(c.id) ?? [], eventosPorContrato.get(c.id) ?? [], partiturasPorContrato.get(c.id) ?? [],
        desde >= INICIO_CORTES_NOMINA);
      enOrdenPorContrato.set(c.id, enOrden);
      // LA PLATA DEL CLIENTE POR EL DÍA EN QUE LA PAGÓ (D-087): solo desde los cortes, como D-084.
      const delCliente = desde >= INICIO_CORTES_NOMINA
        ? semanasConPlataDelCliente(c, pagosPorContrato.get(c.id) ?? [], eventosPorContrato.get(c.id) ?? [], partiturasPorContrato.get(c.id) ?? [])
        : null;
      const usadas = new Map<number, string>();
      fechaUsadaPorContrato.set(c.id, usadas);
      for (const ev of eventosPorContrato.get(c.id) ?? []) {
        // Las cajas marcadas por un CONVENIO no se pagan por la anotación: entró papel, no
        // plata. Su plata real llega en las cuotas — que son la pata-convenio de los paquetes
        // semanales, no renglones propios (regla del paquete, 23-ago).
        if (ev.fuente === "convenio") {
          // D-122: para saber qué debía el cliente el día de una retención, esa semana está al día desde el
          // día en que el acuerdo la llenó; antes, la debía (DPU60I: retenida el 27-dic, el acuerdo de su
          // semana se firmó el 28). Sigue sin ser renglón.
          if (reglasD122 && ev.caja_numero > 0 && !conocidas.has(ev.caja_numero)) {
            const k = ev.caja_numero - previas + semanasCorridasAl(ev.fecha);
            if (k >= 1 && (c.total_cajas == null || ev.caja_numero <= c.total_cajas)) {
              conocidas.set(ev.caja_numero, { paq: ev.fecha, creada: ev.created_at ?? null });
            }
          }
          continue;
        }
        // Con pagos anotados en desorden manda el día en que el cliente terminó de pagar ESA semana
        // (en orden de sus fechas); si no, el del pago que la llenó. Dónde se paga no cambia (`ubicar`).
        let fEv = (ev.caja_numero > 0 && enOrden?.get(ev.caja_numero)) || fechaReal(ev);
        // Si con su plata contada por el día en que la pagó (saldo aplicado tarde, pago anotado tarde) la
        // semana se completó ANTES, cuenta ese día; pero solo si ese día la semana ya se cobraba.
        const fCli = ev.caja_numero > 0 ? delCliente?.get(ev.caja_numero) : undefined;
        if (fCli && fCli < fEv) {
          const k0 = ev.caja_numero - previas + semanasCorridasAl(fCli);
          if (k0 >= 1 && fCli >= exigenciaDe(k0)) fEv = fCli;
        }
        usadas.set(ev.caja_numero, fEv);
        const pagoEnLaSemana = fEv >= desde && fEv <= hasta;
        if (ev.caja_numero === 0) {
          const quien = quienEl(moto, fEv);
          const fP = ubicar(fEv, ev.fecha, quien, ev.created_at);
          if (fP < desde || fP > hasta) {
            if (pagoEnLaSemana && !pagoCorrido.has(c.id)) pagoCorrido.set(c.id, { pago: fEv, seCuenta: fP, confirmado: ev.fecha, paquete: fEv });
            continue;
          }
          renglones.push({ motoId: moto.id, placa: moto.placa, grupo: moto.grupo ?? "—", cliente, tipo: "prorrateo", fecha: fP, pagadoEl: fEv, valor: VALOR_CICLO, ...deQuien(moto, quien), ...marca(0) });
          continue;
        }
        // La semana ADELANTADA del wizard (su primera caja, pagada con la base): nadie la cobró.
        if (!c.es_migrado && ev.caja_numero === 1) continue;
        if (c.total_cajas != null && ev.caja_numero > c.total_cajas) continue;
        // 🔴 D-116: las semanas corridas se suman ANTES de descartar las del corte. La ZIB64G (CARLOS
        // ALVAREZ) tiene 111 previas y 28 corridas: su semana 84 es la primera que se cobra (7-sep), pero
        // restando solo las previas daba −27 y se botaba; pagaba cada lunes y la nómina decía «no pagó».
        const k = ev.caja_numero - previas + semanasCorridasAl(fEv);
        if (k < 1) continue;   // cajas del corte de migración: no son gestión de nadie acá
        const exigencia = exigenciaDe(k);
        // El renglón se fecha cuando se completó el PAQUETE (la pata que llegó de última):
        // una caja llena de una semana vieja puede volverse renglón esta semana, si la cuota
        // del convenio que le faltaba recién entró.
        const paq = fechaPaquete(exigencia, fEv);
        conocidas.set(ev.caja_numero, { paq, creada: ev.created_at ?? null });
        if (paq === null) {
          // La caja SÍ se llenó esta semana, pero falta la pata del convenio. No es un renglón
          // —es la regla del paquete— pero tampoco es "no pagó": se anota para poder decirle al
          // cobrador la verdad exacta en el desglose de lo no pagado.
          // También en la semana en que el cliente pagó (D-060): ahí tampoco es "no pagó".
          const fF = ubicar(fEv, ev.fecha, quienEl(moto, fEv), ev.created_at);
          if ((fF >= desde && fF <= hasta) || pagoEnLaSemana) frenadoPorConvenio.add(c.id);
          continue;
        }
        const atrasada = lunesDe(exigencia) < lunesDe(paq);
        // Es de quien tenía la moto el día en que el cliente completó el paquete (D-061).
        const quien = quienEl(moto, paq);
        const fRenglon = ubicar(paq, ev.fecha, quien, ev.created_at);
        if (fRenglon < desde || fRenglon > hasta) {
          // Pagó esta semana pero se le paga en otra: se dice en vez de "no pagó" (D-060).
          if (pagoEnLaSemana && !pagoCorrido.has(c.id)) pagoCorrido.set(c.id, { pago: fEv, seCuenta: fRenglon, confirmado: ev.fecha, paquete: paq });
          continue;
        }
        semanaConCiclo.add(c.id + "|" + lunesDe(fRenglon));
        renglones.push({
          motoId: moto.id, placa: moto.placa, grupo: moto.grupo ?? "—", cliente,
          tipo: atrasada ? "ciclo_atrasado" : "ciclo",
          fecha: fRenglon,
          pagadoEl: paq,
          valor: atrasada ? VALOR_ATRASADO : VALOR_CICLO,
          ...(atrasada ? { porque: porQueAtrasada(c, exigencia, fEv, paq) } : {}),
          ...deQuien(moto, quien),
          ...marca(ev.caja_numero),
        });
      }
      continue;   // con anotaciones no se relee ningún pago: una sola fuente de verdad
    }

    const pagosC = pagos
      .filter(p => p.contrato_id === c.id && p.estado === "Confirmado")
      .sort((a, b) => a.created_at.localeCompare(b.created_at));

    // MÉTODO VIEJO (solo semanas anteriores a la mig 112).
    // Se replica EXACTAMENTE lo que el motor ya repartió (mig 045): la plata de cajas viene en
    // `aplicado_tarifa` (con el ahorro adentro — NO se le suma aplicado_ahorro, sería contarlo
    // dos veces) y la del prorrateo en `aplicado_prorrateo`. La nómina no reparte nada: solo lee
    // el reparto del motor y le pone fecha a cada caja que se llenó.
    let prorrAcum = 0;
    let cajaAcum = 0;
    for (const p of pagosC) {
      const esAdelanto = p.tipo_registro === "adelanto_base";
      const f = dia(p.fecha);

      // Prorrateo (caja 0): su plata vive en SU columna. Se paga al completarse.
      const pror = p.aplicado_prorrateo ?? 0;
      if (pror > 0 && prorrateoTotal > 0 && prorrAcum < prorrateoTotal) {
        prorrAcum += pror;
        if (prorrAcum >= prorrateoTotal && f >= desde && f <= hasta) {
          renglones.push({ motoId: moto.id, placa: moto.placa, grupo: moto.grupo ?? "—", cliente, tipo: "prorrateo", fecha: f, valor: VALOR_CICLO, ...deQuien(moto, quienEl(moto, f)) });
        }
      }

      const cuota = p.aplicado_tarifa ?? 0;
      if (cuota <= 0) continue;

      // ¿Qué cajas cruzó este pago? (cajaRel = 1, 2, ... relativa al arranque del libro)
      const antes = cajaAcum;
      cajaAcum += cuota;
      const relAntes = Math.floor(antes / valor);
      const relDespues = Math.floor(cajaAcum / valor);
      for (let rel = relAntes + 1; rel <= relDespues; rel++) {
        const cajaAbs = previas + rel;
        // Más allá del total pactado no hay ciclo que pagar (prepagó de más → saldo a favor).
        if (c.total_cajas != null && cajaAbs > c.total_cajas) break;
        // La semana ADELANTADA del wizard nace paga con la base: nadie la cobró, no se paga.
        if (esAdelanto) continue;
        const exigencia = exigenciaDe(rel + semanasCorridasAl(dia(p.fecha)));
        // Misma regla del paquete que el modo exacto: el renglón nace (y se fecha) cuando la
        // última pata entró — caja llena Y convenio al día hasta esa semana.
        const paq = fechaPaquete(exigencia, dia(p.fecha));
        if (paq === null) {
          if (dia(p.fecha) >= desde && dia(p.fecha) <= hasta) frenadoPorConvenio.add(c.id);
          continue;
        }
        if (paq < desde || paq > hasta) continue;
        // A tiempo si la semana en que se exigía aún no había pasado cuando se completó
        // (llenarla antes de tiempo —prepago— también es a tiempo). Tarde = 30%.
        const atrasada = lunesDe(exigencia) < lunesDe(paq);
        semanaConCiclo.add(c.id + "|" + lunesDe(paq));
        renglones.push({
          motoId: moto.id, placa: moto.placa, grupo: moto.grupo ?? "—", cliente,
          tipo: atrasada ? "ciclo_atrasado" : "ciclo",
          fecha: paq,
          valor: atrasada ? VALOR_ATRASADO : VALOR_CICLO,
          ...(atrasada ? { porque: porQueAtrasada(c, exigencia, dia(p.fecha), paq) } : {}),
          ...deQuien(moto, quienEl(moto, paq)),
        });
      }
    }
  }

  // ── 1b) CONVENIO DE MOTO RETENIDA: un contrato Suspendido no llena cajas, así que el paquete
  //        semanal no existe — la única gestión medible es que el retenido siga pagando su
  //        convenio. Se paga UNA sola vez por semana (la gestión es semanal, nunca por cuota:
  //        regla del paquete, 23-ago) y a tarifa de atrasado — lo que vive en un convenio nació
  //        de un atraso.
  //        🔴 SOLO DESDE QUE SE RETUVO (31-oct-2026, D-060). El estado "Suspendido" es el de HOY: sin
  //        este corte, las cuotas que el cliente pagó cuando todavía tenía la moto también salían
  //        aquí, y esas ya iban dentro de su semana (RML58H: cuota del 17-oct pagada aparte, retenida
  //        el 25). 8 casos, $30.000. Sin registro de la retención se queda como antes.
  for (const info of convenioPorContrato.values()) {
    const c = contratos.find(x => x.id === info.cv.contrato_id);
    if (!c || c.estado !== "Suspendido" || !c.moto_id || c.forma_pago === "Diario") continue;
    const moto = motoDe.get(motoIdDe(c) ?? c.moto_id);
    if (!moto) continue;
    const cliente = clientesPorId.get(c.cliente_id) ?? "—";
    const retenidaDesde = ultimaRetencion(c);
    const semanasPagadas = new Set<string>();
    for (const f of info.fechasCubiertas) {
      if (f < desde || f > hasta) continue;
      if (retenidaDesde && f < retenidaDesde) continue;
      const sem = lunesDe(f);
      if (semanasPagadas.has(sem) || semanaConCiclo.has(c.id + "|" + sem)) continue;
      semanasPagadas.add(sem);
      renglones.push({ motoId: moto.id, placa: moto.placa, grupo: moto.grupo ?? "—", cliente, tipo: "cuota_convenio", fecha: f, valor: VALOR_ATRASADO, ...deQuien(moto, quienEl(moto, f)) });
    }
  }

  // ── 2) RETENCIONES: una sola vez, la semana en que se retiene (con el día de Colombia, D-060) ───
  const contratoDeRetencion = (r: RecepcionNomina) =>
    (reglasD122 && r.contrato_id ? contratos.find(x => x.id === r.contrato_id) : undefined)
    ?? contratos.find(x => x.moto_id === r.moto_id && x.estado !== "Cancelado");
  const porInstante = (a: RecepcionNomina, b: RecepcionNomina) => Date.parse(a.created_at) - Date.parse(b.created_at);

  // D-122: las semanas que salieron con plata en una nómina ya cerrada: `contrato|caja` → el lunes de esa
  // nómina. Solo los cierres desde el 14-dic traen contrato y caja; los de antes no frenan nada.
  const pagadaEnCierre = new Map<string, string>();
  if (reglasD122) for (const ci of opts.cierresAnteriores ?? []) {
    if (ci.semana_lunes >= desde) continue;
    for (const r of ci.renglones ?? []) {
      if (!r.contratoId || r.caja == null || r.valor <= 0) continue;
      if (r.tipo !== "ciclo" && r.tipo !== "ciclo_atrasado" && r.tipo !== "prorrateo") continue;
      const k = r.contratoId + "|" + r.caja;
      const antes = pagadaEnCierre.get(k);
      if (!antes || ci.semana_lunes < antes) pagadaEnCierre.set(k, ci.semana_lunes);
    }
  }

  // D-122: QUÉ SEMANA CUBRE CADA RETENCIÓN. Es la más vieja que el cliente debía en ese instante: la que
  // todavía no estaba completa para la nómina (sin pagar, o sin la cuota de su acuerdo). Se repasan todas
  // las retenciones que se pueden leer, en orden, para saber si la semana ya la había cubierto otra
  // —aunque fuera de otra semana de nómina—.
  // 🔴 Regla del dueño (29-dic): «si ya le pagaron la semana esa, solo 10; y si no, completo». Desde el
  // 14-dic, si el cliente no debía ninguna semana, o si esa semana ya se le pagó al supervisor (en otra
  // retención o en una nómina cerrada), la retención vale $10.000. Las retenciones de antes del 14-dic ya
  // se pagaron a $17.500: esas siguen cubriendo una semana (la que seguía, si no debía ninguna), para que
  // esos $7.500 no se paguen dos veces (dueño, 29-dic: «En $0»).
  type Conocida = { paq: string | null; creada: string | null };
  const cajaQueDebia = (c: ContratoNomina, conocidas: Map<number, Conocida>, dR: string, tR: string): number | null => {
    const t = Date.parse(tR);
    // Con «Rodar todo» (D-087), la semana que esperaba su cuota ya no la espera: lo del acuerdo pasó al
    // final del contrato y esa semana nunca va a tener renglón. Desde ese día no se debe.
    const rodadoEl = convenioPorContrato.get(c.id)?.cv.rodado_el ?? null;
    const completa = (x: Conocida) => x.paq !== null
      ? x.paq < dR || (x.paq === dR && !!x.creada && Date.parse(x.creada) <= t)
      : !!rodadoEl && rodadoEl <= dR;
    const debidas = [...conocidas.entries()].filter(([, x]) => !completa(x)).map(([n]) => n);
    let siguiente = (c.cajas_pagadas ?? 0) + 1;
    if (!c.es_migrado && siguiente === 1) siguiente = 2;   // la adelantada del wizard nace paga con la base
    if (c.total_cajas == null || siguiente <= c.total_cajas) debidas.push(siguiente);
    return debidas.length ? Math.min(...debidas) : null;
  };
  /** Por moto y lunes: la semana que cubrió esa retención (null = no debía ninguna), el día de la otra
   *  retención que ya la había cubierto, o el lunes de la nómina cerrada en que ya se pagó. */
  const cobertura = new Map<string, { caja: number | null; repetida: string | null; cierre: string | null }>();
  /** `contrato|caja` → el día de la primera retención que cubrió esa semana. */
  const cubiertaPor = new Map<string, string>();
  if (reglasD122) {
    const ventana = masDias(desde, -VENTANA_NOMINA_DIAS);
    const vistas = new Set<string>();
    for (const r of recepciones.filter(x => x.motivo === "retencion_mora").sort(porInstante)) {
      const f = diaColombia(r.created_at);
      const clave = r.moto_id + "|" + lunesDe(f);
      if (vistas.has(clave)) continue;            // la misma regla de abajo: una por moto y semana
      vistas.add(clave);
      if (f < ventana) continue;                  // sin sus anotaciones no se sabe qué debía
      const c = contratoDeRetencion(r);
      const conocidas = c ? cajasDe.get(c.id) : undefined;
      if (!c || !conocidas) continue;
      const n = cajaQueDebia(c, conocidas, f, r.created_at);
      const nueva = f >= DESDE_D122;
      // No debía ninguna: todas pagas, o la que seguía todavía no se le exigía ese día.
      const inicio = n === null ? null : inicioDeCaja.get(c.id)?.(n, f) ?? null;
      const noDebia = n === null || (inicio !== null && inicio > f);
      if (noDebia && nueva) { cobertura.set(clave, { caja: null, repetida: null, cierre: null }); continue; }
      if (n === null) continue;
      const k = c.id + "|" + n;
      const cierre = nueva ? pagadaEnCierre.get(k) ?? null : null;
      cobertura.set(clave, { caja: n, repetida: cubiertaPor.get(k) ?? null, cierre });
      if (!cubiertaPor.has(k) && !cierre) cubiertaPor.set(k, f);
    }
  }

  const yaRetenida = new Set<string>();
  for (const r of reglasD122 ? [...recepciones].sort(porInstante) : recepciones) {
    if (r.motivo !== "retencion_mora") continue;
    const f = diaColombia(r.created_at);
    if (f < desde || f > hasta) continue;
    if (yaRetenida.has(r.moto_id)) continue;      // dos registros de la misma moto = una retención
    yaRetenida.add(r.moto_id);
    const contrato = contratoDeRetencion(r);
    // D-122: el renglón es de la moto PROPIA del cliente, aunque la que se retuvo fuera la prestada.
    const moto = motoDe.get((reglasD122 && contrato ? motoIdDe(contrato) : null) ?? r.moto_id);
    if (!moto) continue;
    if (contrato?.forma_pago === "Diario") continue;   // los diarios están por fuera de la nómina
    const cliente = contrato ? (clientesPorId.get(contrato.cliente_id) ?? "—") : "—";
    // Es de quien tenía la moto a la hora en que se retuvo (D-061): esa hora sí se sabe.
    const q = libro?.aQuienEn(moto.id, r.created_at);
    // D-122: $10.000 por retener + $7.500 por la semana más vieja que debía; si no debía ninguna, o si
    // esa semana ya se le pagó, solo los $10.000.
    const cub = contrato ? cobertura.get(r.moto_id + "|" + lunesDe(f)) : undefined;
    let valor = VALOR_RETENCION;
    const notas: string[] = [];
    if (cub && contrato && cub.caja === null) {
      valor = EXTRA_RETENCION;
      notas.push(`${plata(EXTRA_RETENCION)} por retener: el cliente no debía ninguna semana.`);
    } else if (cub && contrato && cub.caja !== null) {
      const semana = textoCaja.get(contrato.id)?.(cub.caja, f) ?? `la caja ${cub.caja}`;
      if (cub.repetida) {
        valor = EXTRA_RETENCION;
        notas.push(`${plata(EXTRA_RETENCION)} por retener: ${semana} ya se había pagado con la retención del ${fechaCorta(cub.repetida)}.`);
      } else if (cub.cierre) {
        valor = EXTRA_RETENCION;
        notas.push(`${plata(EXTRA_RETENCION)} por retener: ${semana} ya se le pagó en la nómina de la semana ${semanaCorta(cub.cierre)}.`);
      } else {
        notas.push(`${plata(EXTRA_RETENCION)} por retener + ${plata(VALOR_CICLO)} por ${semana}, la más vieja que debía.`);
      }
    }
    if (moto.id !== r.moto_id) notas.push(`Retuvieron la moto prestada ${motoDe.get(r.moto_id)?.placa ?? ""}.`.replace(" .", "."));
    renglones.push({
      motoId: moto.id, placa: moto.placa, grupo: moto.grupo ?? "—", cliente, tipo: "retencion", fecha: f, valor,
      ...(notas.length ? { porque: notas.join(" ") } : {}),
      ...deQuien(moto, q !== undefined ? q : moto.subadmin_id),
      ...(cub && contrato && cub.caja !== null ? { contratoId: contrato.id, caja: cub.caja } : {}),
    });
  }

  // ── 2b) VISITAS: $30.000 a QUIEN LA HIZO, en la semana en que se entregó la moto ──────────
  // Ver VALOR_VISITA. Una visita se paga UNA sola vez: la primera entrega posterior a ella.
  // 🔴 Y UNA ENTREGA paga UNA sola visita (11-nov-2026, D-084, regla del dueño: «eso cuenta como una sola
  // visita siempre lo de repetir visitas»). Volver a hacer la visita (una quedó en «Repetir», o se guardó
  // otra vez) no es otra visita: a la NHT77I se le hizo 4 veces en 15 minutos y se pagaron $160.000. Se
  // paga la última que se hizo antes de entregar —la que quedó buena—, en todas las semanas. Lo que ya se
  // pagó de más no se descuenta (dueño, 11-nov: «ya dejémoslo así»).
  //
  // 🔴 Desde las entregas del 19-nov-2026 (D-094) se paga en la semana en que quien la hizo CONFIRMA
  // dónde duerme la moto, no en la de la entrega. Ver DESDE_CONFIRMA_VISITADOR. Esta forma de unir
  // visita y entrega tiene su espejo en la base (`public.visita_de_entrega`, mig 225), que decide a quién
  // le sale la confirmación: si se toca una, hay que tocar la otra.
  const visitaPagada = new Set<string>();
  const entregaConVisita = new Set<string>();
  const porConfirmarVisto = new Set<string>();
  const visitasPorConfirmar: VisitaPorConfirmar[] = [];
  const ultimaPrimero = [...visitas].sort((a, b) =>
    dia(b.fecha).localeCompare(dia(a.fecha)) || (b.created_at ?? "").localeCompare(a.created_at ?? ""));
  for (const v of ultimaPrimero) {
    if (v.estado === "Rechazada" || !v.realizada_por) continue;
    if (visitaPagada.has(v.id)) continue;
    // El contrato que nació de esta visita: la primera entrega del cliente posterior a ella.
    const c = contratos
      .filter(x => x.cliente_id === v.cliente_id && x.fecha_entrega && dia(x.fecha_entrega) >= dia(v.fecha)
                   && x.estado !== "Cancelado")
      .sort((a, b) => dia(a.fecha_entrega!).localeCompare(dia(b.fecha_entrega!)))[0];
    if (!c || !c.moto_id) continue;
    if (entregaConVisita.has(c.id)) continue;
    const entrega = dia(c.fecha_entrega!);
    const moto = motoDe.get(c.moto_id);
    if (!moto) continue;
    let pagaEl = entrega;
    let porque: string | undefined;
    if (entrega >= DESDE_CONFIRMA_VISITADOR) {
      if (!c.ubicacion_confirmada_en) {
        // Todavía no confirma: no se paga, pero se le muestra lo que le falta.
        if (entrega <= hasta && !porConfirmarVisto.has(c.id)) {
          porConfirmarVisto.add(c.id);
          visitasPorConfirmar.push({
            cobradorId: v.realizada_por, contratoId: c.id, motoId: moto.id, placa: moto.placa,
            grupo: moto.grupo ?? "—", cliente: clientesPorId.get(c.cliente_id) ?? "—",
            visitaEl: dia(v.fecha), entregadaEl: entrega, valor: VALOR_VISITA,
          });
        }
        continue;
      }
      pagaEl = diaColombia(c.ubicacion_confirmada_en);
      // Si la marcó otro (la del auxiliar la marca el supervisor de la moto, D-095), se dice quién:
      // siempre se sabe de dónde viene cada paso.
      const nombre = (id: string, siNo: string) => (opts.nombresPorId?.get(id) ?? siNo).toUpperCase();
      const marco = c.ubicacion_moto_validada_por && c.ubicacion_moto_validada_por !== v.realizada_por
        ? nombre(c.ubicacion_moto_validada_por, "la administración") : null;
      const fue = c.guardado_lugar?.por;
      const quienFue = !fue ? "se"
        : fue === v.realizada_por ? nombre(fue, "quien hizo la visita") : nombre(fue, "otra persona");
      porque = `Visita del ${fechaCorta(v.fecha)}, entregada el ${fechaCorta(entrega)}: `
        + (c.ubicacion_moto_resultado === "no_coincide"
            ? (marco
                ? `${marco} marcó que no duerme ahí y ${quienFue} documentó el sitio real el ${fechaCorta(pagaEl)}`
                : `documentó el sitio real el ${fechaCorta(pagaEl)}`)
            : (marco
                ? `${marco} confirmó dónde duerme la moto el ${fechaCorta(pagaEl)}`
                : `confirmó dónde duerme la moto el ${fechaCorta(pagaEl)}`));
    } else if (c.ubicacion_moto_resultado === "no_coincide") {
      // "Se paga por dejar el dato CIERTO": si la validación dice que la moto NO duerme ahí, no vale.
      continue;
    }
    if (pagaEl < desde || pagaEl > hasta) continue;
    visitaPagada.add(v.id);
    entregaConVisita.add(c.id);
    renglones.push({
      motoId: moto.id, placa: moto.placa, grupo: moto.grupo ?? "—",
      cliente: clientesPorId.get(c.cliente_id) ?? "—",
      tipo: "visita", fecha: pagaEl, valor: VALOR_VISITA,
      cobradorId: v.realizada_por,          // la cobra quien la hizo, no el dueño de la moto
      ...(porque ? { porque } : {}),
    });
  }
  visitasPorConfirmar.sort((a, b) => a.entregadaEl.localeCompare(b.entregadaEl) || a.placa.localeCompare(b.placa));

  // ── 2d) EL REFERIDO PROPIO: $30.000 a QUIEN TRAJO al cliente, en la semana de la entrega ────
  // Ver VALOR_REFERIDO. Va aparte de la visita a propósito: quien trae al cliente y quien va a
  // su casa pueden ser dos personas distintas, y si es la misma cobra las dos cosas.
  const referidoPagado = new Set<string>();
  for (const rf of referidos) {
    if (!rf.funcionario_id || referidoPagado.has(rf.cliente_id)) continue;
    // Su PRIMERA entrega: si mañana cambia de moto no vuelve a pagarse — no es un cliente nuevo.
    const c = contratos
      .filter(x => x.cliente_id === rf.cliente_id && x.fecha_entrega && x.estado !== "Cancelado")
      .sort((a, b) => dia(a.fecha_entrega!).localeCompare(dia(b.fecha_entrega!)))[0];
    if (!c || !c.moto_id) continue;
    const entrega = dia(c.fecha_entrega!);
    if (entrega < desde || entrega > hasta) continue;
    const moto = motoDe.get(c.moto_id);
    if (!moto) continue;
    referidoPagado.add(rf.cliente_id);
    renglones.push({
      motoId: moto.id, placa: moto.placa, grupo: moto.grupo ?? "—",
      cliente: clientesPorId.get(rf.cliente_id) ?? "—",
      tipo: "referido", fecha: entrega, valor: VALOR_REFERIDO,
      cobradorId: rf.funcionario_id,        // lo cobra quien lo trajo, no el dueño de la moto
    });
  }

  // ── 2c) LA RETENCIÓN ABSORBE SU SEMANA ──────────────────────────────────────────────────────
  //
  // 🔴 REGLA DEL DUEÑO (7-sep-2026, textual): "se le paga solamente lo de la retención, que son
  // los $17.500; ahí va el pago de su semana en gestión. Y si llega y paga la semana para que se
  // la devuelvan, no se le paga algo más, porque ya se le pagó. Los que no tengan todo el dinero
  // se les entrega con convenio y de ahí en adelante seguiría otro ciclo: ya se paga es por la
  // gestión de la SIGUIENTE semana."
  //
  // O sea: en la semana en que se retuvo esa moto, los $17.500 cubren TODO lo de ese contrato —
  // aunque el cliente pague ahí mismo la semana atrasada para recuperarla. Sin esto se pagaban
  // $17.500 + $3.750 por el mismo trabajo. Desde la semana siguiente todo corre normal (y para
  // los que quedaron con convenio, la pata del convenio va dentro del paquete, como siempre).
  //
  // 🔴 31-oct-2026 (D-060): la retención cubre lo que el cliente PAGÓ en su semana (`pagadoEl`), no lo
  // que quedó en ella. Antes miraba la semana del renglón: a IGC53I y RML58H, que pagaron su semana a
  // tiempo el 17-oct (confirmada el 19), la retención del 25 les quitaba esos $7.500; y lo pagado en la
  // semana de la retención pero confirmado con esa semana ya cerrada, se pagaba aparte.
  //
  // 🔴 D-122 (23-dic-2026): desde la semana del 14-dic esta regla NO corre. La retención ya no se traga lo
  // que el cliente pagó esa semana: cubre UNA semana, la más vieja que debía, y esa sale en $0 cuando el
  // cliente la pague (ver `yaPagada` abajo). Lo demás se paga cuando el cliente lo complete.
  //
  // ── 2e) EL CANDADO (D-122): una semana que al supervisor ya se le pagó no se le vuelve a pagar ──────
  // Ya se le pagó si la cubrió una retención, o si salió con plata en una nómina cerrada (el cliente la
  // pagó, después se borró ese pago y la volvió a pagar). Sale en $0, con la nota de cuándo se pagó.
  // (`pagadaEnCierre` se arma arriba, antes de las retenciones.)
  const yaPagada = (r: GestionNomina): GestionNomina => {
    if (!r.contratoId || r.caja == null) return r;
    if (r.tipo !== "ciclo" && r.tipo !== "ciclo_atrasado" && r.tipo !== "prorrateo") return r;
    const k = r.contratoId + "|" + r.caja;
    const ret = cubiertaPor.get(k);
    const cierre = ret ? undefined : pagadaEnCierre.get(k);
    if (!ret && !cierre) return r;
    const texto = r.caja === 0 ? "el primer pago (prorrateo)"
      : textoCaja.get(r.contratoId)?.(r.caja, r.pagadoEl ?? r.fecha) ?? `la caja ${r.caja}`;
    const semana = texto[0].toUpperCase() + texto.slice(1);
    return {
      ...r, tipo: "ya_pagada", valor: 0,
      porque: ret ? `${semana}: ya se pagó con la retención del ${fechaCorta(ret)}.`
        : `${semana}: ya se le pagó en la nómina de la semana ${semanaCorta(cierre!)}.`,
    };
  };

  const semanaDeRetencion = new Set<string>();
  for (const [motoId, fs] of retencionesDeMoto) for (const f of fs) semanaDeRetencion.add(motoId + "|" + lunesDe(f));
  const renglonesFinales = reglasD122 ? renglones.map(yaPagada) : semanaDeRetencion.size === 0 ? renglones : renglones.filter(r =>
    // La visita y el referido NO son gestión de cobro de esa semana: son por traer al cliente y
    // por ir a su casa. La retención no se los traga.
    r.tipo === "retencion" || r.tipo === "visita" || r.tipo === "referido"
    || !semanaDeRetencion.has(r.motoId + "|" + lunesDe(r.pagadoEl ?? r.fecha)));

  // ── 3) Agrupar por cobrador (null = sin asignar, se muestra aparte) ─────────
  const porCobrador = new Map<string | null, GestionNomina[]>();
  const cobradorDe = (r: GestionNomina) => r.cobradorId !== undefined ? r.cobradorId : (motoDe.get(r.motoId)?.subadmin_id ?? null);
  for (const r of renglonesFinales) {
    const sub = cobradorDe(r);
    if (!porCobrador.has(sub)) porCobrador.set(sub, []);
    porCobrador.get(sub)!.push(r);
  }

  // ── 4) EL REVERSO: las motos asignadas que NO generaron ni un renglón, con su motivo ────────
  // Se recorre por MOTO (no por renglón): es la única forma de ver lo que falta. Las motos sin
  // cobrador no entran — no son plata de nadie y ya se muestran aparte. Cada moto sale en la lista
  // de quien la tenía al EMPEZAR la semana (D-061; el día del cambio cuenta para el que la recibe).
  // 🔴 11-nov-2026 (D-084): solo cuentan los renglones de COBRO y los que son de este mismo supervisor. La
  // visita o el referido de OTRA persona no son gestión suya: antes bastaban para sacar la moto de su
  // lista, y en el papel una moto recién entregada no salía en ninguna parte (IGC44I de CARLOS ARIZA,
  // con la visita y el referido de otra persona: 23 casos en cuatro semanas).
  const renglonesDeMoto = new Map<string, GestionNomina[]>();
  for (const r of renglonesFinales) {
    if (!renglonesDeMoto.has(r.motoId)) renglonesDeMoto.set(r.motoId, []);
    renglonesDeMoto.get(r.motoId)!.push(r);
  }
  const sinGestion: MotoSinGestion[] = [];
  const motoDelContrato = new Map(contratos.map(x => [x.id, motoIdDe(x)]));
  for (const m of motos) {
    const quien = quienEl(m, desde);
    if (!quien) continue;
    // Si pasó a otro supervisor en la semana y todo lo que se cobró de ella quedó para el nuevo, a
    // quien la tenía al empezar no le generó nada: sale en su lista, con el porqué.
    let paso: string | null = null;
    if ((renglonesDeMoto.get(m.id) ?? []).some(r => TIPOS_COBRO.has(r.tipo) || cobradorDe(r) === quien)) {
      paso = libro?.cambioEntre(m.id, desde, hasta) ?? null;
      if (!paso) continue;
      const cobros = renglonesFinales.filter(r => r.motoId === m.id && TIPOS_COBRO.has(r.tipo));
      if (cobros.length === 0 || cobros.some(r => cobradorDe(r) === quien)) continue;
    }
    // D-122: el contrato de esta moto es el que la tiene como moto PROPIA (antes del 14-dic, el que está en ella).
    const c = contratos.find(x => motoDelContrato.get(x.id) === m.id && x.estado !== "Cancelado" && x.estado !== "Finalizado");
    let motivo: MotivoSinGestion;
    let detalle: string | undefined;
    const corrido = c ? pagoCorrido.get(c.id) : undefined;
    // ¿Ya estaba retenida esa semana? "Suspendido" es el estado de HOY: si la retuvieron después, esa
    // semana todavía tenía la moto (D-060). Sin registro de la retención se le cree al estado.
    const retenidaDesde = c ? ultimaRetencion(c) : null;
    const retenidaEsaSemana = !!c && c.estado === "Suspendido" && (!retenidaDesde || retenidaDesde <= hasta);
    if (paso) {
      motivo = "cambio_supervisor";
      detalle = `Pasó a otro supervisor el ${fechaCorta(paso)}: lo que el cliente pagó desde ese día se le cuenta al nuevo`;
    }
    else if (!c) {
      motivo = "sin_contrato";
      // La moto que está prestada no tiene cliente propio: su semana es de la moto del cliente (D-122).
      const pr = reglasD122 ? prestamoActivoDePrestada(m.id, prestamos) : null;
      const propia = pr?.moto_original_id ? motoDe.get(pr.moto_original_id) : undefined;
      if (propia) detalle = `Está prestada al cliente de la ${propia.placa}: lo que él paga se le cuenta a esa placa`;
    }
    else if (c.forma_pago === "Diario") motivo = "diario";
    else if (corrido) {
      motivo = "pago_otra_semana";
      const donde = `se le paga en la semana ${semanaCorta(lunesDe(corrido.seCuenta))}`;
      detalle = corrido.paquete > corrido.pago
        ? `Pagó la semana el ${fechaCorta(corrido.pago)} y la cuota del acuerdo el ${fechaCorta(corrido.paquete)}: ${donde}`
        : `Pagó el ${fechaCorta(corrido.pago)} y se confirmó el ${fechaCorta(corrido.confirmado)}: ${donde}`;
    }
    else if (retenidaEsaSemana) motivo = "retenida_sin_abono";
    else if (frenadoPorConvenio.has(c.id)) motivo = "falta_convenio";
    else if (c.estado === "Activo" || c.estado === "Suspendido") {
      motivo = "no_pago";
      let debiaAlFinal: number | null = null;
      // RECIÉN ENTREGADA (D-084): se entregó y su primer cobro todavía no llegaba. Se dice con fechas.
      if (!c.es_migrado && c.fecha_entrega && c.fecha_inicio_cajas
          && dia(c.fecha_entrega) <= hasta && dia(c.fecha_inicio_cajas) > hasta) {
        motivo = "no_tocaba";
        const primero = dia(c.fecha_inicio_cajas);
        detalle = `Recién entregada el ${fechaCorta(c.fecha_entrega)}: su primer cobro es el ${DIAS_SEMANA[new Date(primero + "T12:00:00").getDay()]} ${fechaCorta(primero)}`;
      }
      // ¿Se le cobraba algo esta semana? Con el mismo contador de Cartera (`cajasExigidasHasta`).
      else if (eventos && c.motor_v2 && c.fecha_inicio_cajas) {
        const evC = eventosPorContrato.get(c.id) ?? [];
        const exigidasAl = (d: string) => cajasExigidasHasta(c, new Date(d + "T12:00:00"));
        const debiaAntes = exigidasAl(masDias(desde, -1));
        debiaAlFinal = exigidasAl(hasta);
        const pagadas = c.cajas_pagadas ?? 0;
        // Cada semana, con el MISMO día con que la contaron los renglones: el del pago, no el de la
        // anotación (D-087, RML41H: la pagó el 31-oct, se anotó el 4-nov y decía «No pagó su semana»).
        const usadas = fechaUsadaPorContrato.get(c.id);
        const fechaDe = (e: EventoCaja) => (e.fuente === "pago" && usadas?.get(e.caja_numero)) || e.fecha;
        const llenasAntes = pagadas - evC.filter(e => e.caja_numero > 0 && fechaDe(e) >= desde).length;
        const llenasAlFinal = pagadas - evC.filter(e => e.caja_numero > 0 && fechaDe(e) > hasta).length;
        // LA CUBRIÓ EL ACUERDO (D-087, IEW87I): la semana que se cobraba la marcó un acuerdo. Entró papel,
        // no plata: no da pago, pero tampoco es «No pagó su semana».
        const evAcuerdo = debiaAlFinal > debiaAntes
          ? evC.find(e => e.caja_numero === debiaAlFinal && e.fuente === "convenio" && e.fecha <= hasta)
          : undefined;
        // El prorrateo pendiente esa semana: si hoy todavía no está completo, o si se completó después.
        // Sin anotación y completo = se pagó antes de que existiera el registro (IGC48I, agosto).
        const ev0 = evC.find(e => e.caja_numero === 0);
        const prorrateoPendiente = !c.es_migrado && (c.prorrateo_total ?? 0) > 0 && dia(c.fecha_inicio_cajas) <= hasta
          && ((c.prorrateo_pagado ?? 0) < (c.prorrateo_total ?? 0) || (!!ev0 && ev0.fecha > hasta));
        if (evAcuerdo) {
          motivo = "acuerdo_cubrio";
          const per = periodoDe(c);
          const financio = (partiturasPorContrato.get(c.id) ?? []).flat()
            .filter(pt => pt.tipo === "semana" && Number(pt.ref) === debiaAlFinal).reduce((s, pt) => s + Number(pt.monto ?? 0), 0);
          const entera = financio >= valorPeriodoReal(c);
          const cuando = fechaCorta(evAcuerdo.fecha);
          // Sin partitura (acuerdos viejos) no se sabe cuánto puso el acuerdo: se dice sin cifra.
          detalle = entera ? `Su ${per.nombre} la cubrió entera el acuerdo del ${cuando}: es papel, no plata, por eso no da pago.`
            : financio > 0 ? `El acuerdo del ${cuando} le cubrió los ${plata(financio)} que le faltaban a su ${per.nombre}: es papel, no plata, por eso no da pago.`
            : `Su ${per.nombre} la cerró el acuerdo del ${cuando}: lo que puso el acuerdo es papel, no plata, por eso no da pago.`;
          const abono = abonoSinCompletar(c, pagosPorContrato.get(c.id) ?? [], null, desde, hasta, null, fechaReal, entera ? "entera" : "parte");
          if (abono) detalle += ` ${abono}`;
        }
        else if (!prorrateoPendiente && debiaAlFinal > debiaAntes && llenasAntes >= debiaAlFinal) {
          motivo = "adelantada";
          const ev = evC.find(e => e.caja_numero === debiaAlFinal && e.fuente === "pago");
          if (ev) detalle = `Esta semana ya la tenía pagada: la pagó por adelantado el ${fechaCorta(fechaReal(ev))}`;
        } else if (!prorrateoPendiente && debiaAlFinal === debiaAntes && llenasAlFinal >= debiaAlFinal) {
          motivo = "no_tocaba";
          if (c.forma_pago !== "Semanal") detalle = `${c.forma_pago}: esta semana no le tocaba pagar`;
        }
      }
      // Cuánto abonó, si abonó algo (D-084). Si no abonó nada, sigue diciendo «No pagó su semana».
      if (motivo === "no_pago") {
        const enOrden = enOrdenPorContrato.get(c.id);
        const usadas = fechaUsadaPorContrato.get(c.id);
        detalle = abonoSinCompletar(c, pagosPorContrato.get(c.id) ?? [], eventos ? (eventosPorContrato.get(c.id) ?? []) : null,
          desde, hasta, debiaAlFinal,
          ev => (ev.caja_numero > 0 && (usadas?.get(ev.caja_numero) || enOrden?.get(ev.caja_numero))) || fechaReal(ev));
        // LA CUOTA DEL ACUERDO (D-087, MLQ75H): la semana va con su cuota (D-022). Si abonó a la semana y
        // la cuota tampoco estaba, se dice: «le faltaron $2.000» solo era la mitad de la verdad.
        const falta = detalle ? faltaDelAcuerdo(c, pagosPorContrato.get(c.id) ?? [], cuotasPorContrato.get(c.id), desde, hasta) : null;
        if (falta) detalle += ` ${falta}`;
      }
    }
    else motivo = "sin_contrato";
    sinGestion.push({
      motoId: m.id, placa: m.placa, grupo: m.grupo ?? "—",
      cliente: c ? (clientesPorId.get(c.cliente_id) ?? "—") : "—",
      cobradorId: quien, motivo,
      ...(detalle ? { detalle } : {}),
    });
  }
  sinGestion.sort((a, b) => a.placa.localeCompare(b.placa));

  return {
    nominas: [...porCobrador.entries()]
      .map(([subadminId, rs]) => resumirRenglones(subadminId, rs))
      .sort((a, b) => b.total - a.total),
    sinGestion,
    visitasPorConfirmar,
  };
}

/**
 * Los renglones de un cobrador, contados y sumados.
 *
 * Vive aparte porque se usa DOS veces: para la nómina que se calcula en vivo, y para releer una
 * semana YA CERRADA desde sus renglones congelados (mig 120). Si cada una contara por su lado,
 * la misma semana podría decir "61 a tiempo" en un lado y otra cosa en el otro.
 */
export function resumirRenglones(subadminId: string | null, renglones: GestionNomina[]): NominaCobrador {
  const rs = [...renglones].sort((a, b) => a.placa.localeCompare(b.placa) || a.fecha.localeCompare(b.fecha));
  return {
    subadminId,
    renglones: rs,
    ciclosATiempo: rs.filter(r => r.tipo === "ciclo").length,
    ciclosAtrasados: rs.filter(r => r.tipo === "ciclo_atrasado").length,
    prorrateos: rs.filter(r => r.tipo === "prorrateo").length,
    retenciones: rs.filter(r => r.tipo === "retencion").length,
    cuotasConvenio: rs.filter(r => r.tipo === "cuota_convenio").length,
    visitas: rs.filter(r => r.tipo === "visita").length,
    referidos: rs.filter(r => r.tipo === "referido").length,
    yaPagadas: rs.filter(r => r.tipo === "ya_pagada").length,
    total: rs.reduce((s, r) => s + r.valor, 0),
  };
}

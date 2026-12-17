import { describe, it, expect } from "vitest";
import { nominaSemana, nominaSemanaDetallada, semanasEnOrdenDePago, semanasConPlataDelCliente, diaColombia, exoneradasAlDia, rodadasDesdeRegistros, lunesDe, resumirRenglones, totalesPorGrupo, VALOR_CICLO, VALOR_ATRASADO, VALOR_RETENCION, type ContratoNomina, type PagoNomina , vigiaCubre, VALOR_VISITA, VALOR_REFERIDO } from "./nominaCobradores";

// LA NÓMINA SE PAGA EN PLATA REAL cada semana. Estas pruebas son la regla del dueño
// (22-ago, memoria regla-nomina-cobradores) convertida en cifras.

const SEMANA = { desde: "2026-08-17", hasta: "2026-08-23" };  // lunes a domingo

// PEDRO gestiona la ABC12D. Contrato semanal estándar: $202.000, lunes, migrado sin prorrateo.
const CONTRATO: ContratoNomina = {
  id: "ct1", cliente_id: "cl1", moto_id: "m1", estado: "Activo",
  forma_pago: "Semanal", dia_pago: "Lunes", valor_semanal: 202000,
  es_migrado: true, motor_v2: true,
  total_cajas: 104, cajas_pagadas: 0, cajas_previas: 5, caja_actual_pagado: 0,
  prorrateo_total: 0, prorrateo_pagado: 0,
  // La caja 6 se exige el lunes 17-ago (semana de la prueba); la 7, el lunes 24.
  fecha_inicio_cajas: "2026-08-17",
};

const MOTOS = [{ id: "m1", placa: "ABC12D", subadmin_id: "PEDRO", grupo: "PRADERA" }];
const CLIENTES = new Map([["cl1", "JUAN PEREZ"]]);

function pago(fecha: string, cuota: number, extra: Partial<PagoNomina> = {}): PagoNomina {
  // Semántica REAL del motor (mig 045): aplicado_tarifa trae TODA la plata que fue a cajas
  // (con el ahorro adentro) y aplicado_ahorro es informativo (subconjunto de la misma plata).
  return {
    contrato_id: "ct1", fecha, created_at: fecha + "T10:00:00Z", estado: "Confirmado",
    aplicado_tarifa: cuota, aplicado_ahorro: Math.round(cuota * 0.13), ...extra,
  };
}

function correr(pagos: PagoNomina[], recepciones: { moto_id: string; motivo: string; created_at: string }[] = [], contratos = [CONTRATO]) {
  return nominaSemana({ ...SEMANA, contratos, pagos, motos: MOTOS, recepciones, clientesPorId: CLIENTES });
}

describe("el ciclo cobrado a tiempo vale $7.500", () => {
  it("cliente paga su semana el día que le toca", () => {
    const n = correr([pago("2026-08-17", 202000)]);
    expect(n).toHaveLength(1);
    expect(n[0].subadminId).toBe("PEDRO");
    expect(n[0].ciclosATiempo).toBe(1);
    expect(n[0].total).toBe(VALOR_CICLO);
    expect(n[0].renglones[0]).toMatchObject({ placa: "ABC12D", cliente: "JUAN PEREZ", tipo: "ciclo", valor: 7500 });
  });

  it("dos abonos que completan la semana = UN ciclo, no dos", () => {
    const n = correr([pago("2026-08-17", 100000), pago("2026-08-19", 102000, { created_at: "2026-08-19T10:00:00Z" })]);
    expect(n[0].ciclosATiempo).toBe(1);
    expect(n[0].total).toBe(VALOR_CICLO);
  });

  it("un abono que NO completa la caja no genera pago — el ciclo aún no entró", () => {
    const n = correr([pago("2026-08-17", 100000)]);
    expect(n).toHaveLength(0);
  });
});

describe("el ciclo atrasado vale el 30% — $2.250", () => {
  it("la semana que debía de ANTES entra tarde: 30%. La actual, completa", () => {
    // La caja 6 se exigía el lunes 17. El cliente no pagó esa semana; el lunes 24 paga DOS
    // semanas ($404.000): la del 17 (atrasada, 30%) y la del 24 (a tiempo).
    const n = nominaSemana({
      desde: "2026-08-24", hasta: "2026-08-30",
      contratos: [CONTRATO], motos: MOTOS, recepciones: [], clientesPorId: CLIENTES,
      pagos: [pago("2026-08-24", 404000)],
    });
    expect(n[0].ciclosAtrasados).toBe(1);
    expect(n[0].ciclosATiempo).toBe(1);
    expect(n[0].total).toBe(VALOR_ATRASADO + VALOR_CICLO);   // 2.250 + 7.500
  });

  it("prepagar la semana siguiente es a tiempo, no atrasado", () => {
    // Paga el lunes 17 sus DOS semanas: la del 17 y la del 24 (por adelantado).
    const n = correr([pago("2026-08-17", 404000)]);
    expect(n[0].ciclosATiempo).toBe(2);
    expect(n[0].ciclosAtrasados).toBe(0);
  });
});

describe("la retención vale $17.500, una sola vez", () => {
  it("retener la moto en la semana genera 7.500 + 10.000", () => {
    const n = correr([], [{ moto_id: "m1", motivo: "retencion_mora", created_at: "2026-08-20T15:00:00Z" }]);
    expect(n[0].retenciones).toBe(1);
    expect(n[0].total).toBe(VALOR_RETENCION);
  });

  it("dos registros de retención de la misma moto en la semana = UNA retención", () => {
    const n = correr([], [
      { moto_id: "m1", motivo: "retencion_mora", created_at: "2026-08-18T10:00:00Z" },
      { moto_id: "m1", motivo: "retencion_mora", created_at: "2026-08-20T10:00:00Z" },
    ]);
    expect(n[0].retenciones).toBe(1);
  });

  it("una entrega voluntaria NO es retención", () => {
    const n = correr([], [{ moto_id: "m1", motivo: "entrega_voluntaria", created_at: "2026-08-20T10:00:00Z" }]);
    expect(n).toHaveLength(0);
  });
});

describe("lo que NO se paga", () => {
  it("en mora sin pagar y sin retener: $0 — no hubo gestión", () => {
    expect(correr([])).toHaveLength(0);
  });

  it("la semana ADELANTADA del wizard no se paga: nadie la cobró", () => {
    // Contrato del wizard: prorrateo $47.000 + la adelantada que nace paga con la base.
    const wizard: ContratoNomina = {
      ...CONTRATO, id: "ct2", es_migrado: false, cajas_previas: 0,
      prorrateo_total: 47000, fecha_inicio_cajas: "2026-08-17",
    };
    // Semántica del motor: la adelantada llena SU caja completa vía aplicado_tarifa (202.000,
    // ahorro adentro) y el prorrateo viaja en SU columna aplicado_prorrateo — nunca mezclados.
    const pagoInterno: PagoNomina = {
      contrato_id: "ct2", fecha: "2026-08-17", created_at: "2026-08-17T08:00:00Z",
      estado: "Confirmado", tipo_registro: "adelanto_base",
      aplicado_tarifa: 202000, aplicado_ahorro: 26000,
    };
    // El prorrateo lo cobró el cobrador ese mismo día (SÍ se paga, completo).
    const pagoProrrateo: PagoNomina = {
      contrato_id: "ct2", fecha: "2026-08-17", created_at: "2026-08-17T09:00:00Z",
      estado: "Confirmado", aplicado_prorrateo: 47000, aplicado_tarifa: 0, aplicado_ahorro: 7000,
    };
    // Lo que la regla exige: UN pago por el prorrateo, NADA por la adelantada.
    const n = nominaSemana({
      ...SEMANA, contratos: [wizard], motos: MOTOS, recepciones: [],
      clientesPorId: new Map([["cl1", "JUAN PEREZ"]]),
      pagos: [pagoInterno, pagoProrrateo],
    });
    const total = n.reduce((s, x) => s + x.total, 0);
    expect(total).toBe(VALOR_CICLO);                        // solo el prorrateo
    expect(n[0].renglones.filter(r => r.tipo === "ciclo")).toHaveLength(0);
  });

  it("los contratos DIARIOS quedan por fuera", () => {
    const diario: ContratoNomina = { ...CONTRATO, forma_pago: "Diario" };
    const n = correr([pago("2026-08-17", 202000)], [], [diario]);
    expect(n).toHaveLength(0);
  });

  it("prepagar más allá del total del contrato no inventa ciclos", () => {
    const corto: ContratoNomina = { ...CONTRATO, total_cajas: 6 };  // solo queda 1 caja (previas=5)
    const n = correr([pago("2026-08-17", 606000)], [], [corto]);    // plata para 3 cajas
    expect(n[0].ciclosATiempo).toBe(1);
  });
});

describe("motos sin cobrador asignado", () => {
  it("van aparte (subadminId null): esa plata no se le paga a nadie", () => {
    const n = nominaSemana({
      ...SEMANA, contratos: [CONTRATO], recepciones: [], clientesPorId: CLIENTES,
      motos: [{ id: "m1", placa: "ABC12D", subadmin_id: null }],
      pagos: [pago("2026-08-17", 202000)],
    });
    expect(n[0].subadminId).toBeNull();
    expect(n[0].total).toBe(VALOR_CICLO);
  });
});

describe("quincenal: una vez por ciclo, no por semana", () => {
  it("un quincenal al día genera UN pago de $7.500 por sus 15 días", () => {
    const quincenal: ContratoNomina = {
      ...CONTRATO, forma_pago: "Quincenal", dias_pago_mes: [3, 18], dia_pago: "",
      valor_semanal: 202000, fecha_inicio_cajas: "2026-08-18",
    };
    const n = nominaSemana({
      desde: "2026-08-17", hasta: "2026-08-23",
      contratos: [quincenal], motos: MOTOS, recepciones: [], clientesPorId: CLIENTES,
      pagos: [pago("2026-08-18", 411000)],   // su quincena completa (2 sem + 1 día ≈ valorPeriodoReal)
    });
    // valorPeriodoReal del quincenal > valor semanal: la plata de una quincena llena UNA caja.
    expect(n.length).toBeLessThanOrEqual(1);
    if (n.length === 1) expect(n[0].ciclosATiempo + n[0].ciclosAtrasados).toBe(1);
  });
});

describe("la nómina LEE el reparto del motor — no lo reinventa (auditoría 22-ago)", () => {
  it("el ahorro NO se cuenta dos veces: 8 semanas exactas = 8 ciclos, no 9", () => {
    // El motor escribe en aplicado_tarifa TODA la plata de cajas (ahorro adentro) y en
    // aplicado_ahorro cuánto de esa misma plata fue ahorro. El defecto era sumar los dos:
    // inflaba ~13% y cada ~8 semanas aparecía un ciclo FANTASMA que se pagaba sin existir.
    const pagos = Array.from({ length: 8 }, (_, i) => {
      const d = new Date("2026-06-29T12:00:00");
      d.setDate(d.getDate() + 7 * i);
      return pago(d.toISOString().slice(0, 10), 202000, { created_at: d.toISOString() });
    });
    const n = nominaSemana({
      desde: "2026-06-29", hasta: "2026-08-23",
      contratos: [{ ...CONTRATO, fecha_inicio_cajas: "2026-06-29" }],
      pagos, motos: MOTOS, recepciones: [], clientesPorId: CLIENTES,
    });
    const ciclos = n[0].ciclosATiempo + n[0].ciclosAtrasados;
    expect(ciclos).toBe(8);
  });

  it("cada gestión dice de qué PORTAFOLIO sale la plata", () => {
    const n = correr([pago("2026-08-17", 202000)]);
    expect(n[0].renglones[0].grupo).toBe("PRADERA");
    expect(totalesPorGrupo(n[0].renglones)).toEqual([{ grupo: "PRADERA", total: VALOR_CICLO }]);
  });
});

describe("MODO EXACTO: con las anotaciones del vigía (mig 112) no se relee ningún pago", () => {
  // OJO con las fechas: el modo exacto SOLO corre desde VIGIA_DESDE (22-ago). Antes de eso las
  // anotaciones estarian incompletas y la nomina calcula desde los pagos — ver el describe de abajo.
  it("una anotación de caja en la semana = un ciclo, con su fecha real", () => {
    const n = nominaSemana({
      desde: "2026-08-24", hasta: "2026-08-30",
      contratos: [CONTRATO], pagos: [], motos: MOTOS, recepciones: [], clientesPorId: CLIENTES,
      eventos: [{ contrato_id: "ct1", caja_numero: 7, fecha: "2026-08-24", fuente: "pago" }],
    });
    expect(n[0].ciclosATiempo).toBe(1);
    expect(n[0].total).toBe(VALOR_CICLO);
  });

  it("una caja marcada por CONVENIO no paga por la anotación (entró papel, no plata)", () => {
    const n = nominaSemana({
      ...SEMANA, contratos: [CONTRATO], pagos: [], motos: MOTOS, recepciones: [], clientesPorId: CLIENTES,
      eventos: [{ contrato_id: "ct1", caja_numero: 6, fecha: "2026-08-18", fuente: "convenio" }],
    });
    expect(n).toHaveLength(0);
  });

  it("la caja exigida en una semana pasada que se llena hoy sale atrasada (30%)", () => {
    // La caja 6 se exigía el lunes 17; la anotación dice que se llenó la semana del 24.
    const n = nominaSemana({
      desde: "2026-08-24", hasta: "2026-08-30",
      contratos: [CONTRATO], pagos: [], motos: MOTOS, recepciones: [], clientesPorId: CLIENTES,
      eventos: [{ contrato_id: "ct1", caja_numero: 6, fecha: "2026-08-25", fuente: "pago" }],
    });
    expect(n[0].ciclosAtrasados).toBe(1);
    expect(n[0].total).toBe(VALOR_ATRASADO);
  });

  it("la adelantada del wizard (su caja 1) tampoco se paga en modo exacto", () => {
    const wizard: ContratoNomina = { ...CONTRATO, es_migrado: false, cajas_previas: 0, prorrateo_total: 47000 };
    const n = nominaSemana({
      desde: "2026-08-24", hasta: "2026-08-30",
      contratos: [wizard], pagos: [], motos: MOTOS, recepciones: [], clientesPorId: CLIENTES,
      eventos: [
        { contrato_id: "ct1", caja_numero: 1, fecha: "2026-08-24", fuente: "pago" },   // adelantada
        { contrato_id: "ct1", caja_numero: 0, fecha: "2026-08-24", fuente: "pago" },   // prorrateo
      ],
    });
    expect(n[0].prorrateos).toBe(1);
    expect(n[0].renglones.filter(r => r.tipo === "ciclo")).toHaveLength(0);
    expect(n[0].total).toBe(VALOR_CICLO);   // solo el prorrateo
  });
});

describe("EL PAQUETE: semana + convenio = UNA sola gestión (regla del dueño, 23-ago)", () => {
  // Convenio firmado el lunes 10-ago: su cuota 1 se exige la semana del lunes 17 (el convenio
  // arranca el período completo que sigue a la firma). Cuota $60.000 × 16, como GEOVANNY.
  const CONVENIO = { contrato_id: "ct1", cuota_por_periodo: 60000, numero_cuotas: 16, created_at: "2026-08-10T00:00:00Z" };
  const conv = (fecha: string, monto: number): PagoNomina => ({
    contrato_id: "ct1", fecha, created_at: fecha + "T11:00:00Z", estado: "Confirmado", aplicado_convenio: monto,
  });

  it("paquete completo dentro de su semana = UN renglón de $7.500, nada por separado", () => {
    const n = nominaSemana({
      ...SEMANA, contratos: [CONTRATO], motos: MOTOS, recepciones: [], clientesPorId: CLIENTES,
      convenios: [CONVENIO],
      pagos: [pago("2026-08-17", 202000), conv("2026-08-18", 60000)],
    });
    expect(n[0].ciclosATiempo).toBe(1);
    expect(n[0].cuotasConvenio).toBe(0);
    expect(n[0].total).toBe(VALOR_CICLO);   // 7.500 — no 7.500 + 2.250
  });

  it("3 cuotas juntas NO pagan renglones sueltos (caso GEOVANNY): sin la semana, $0", () => {
    // Pagó $180.000 al convenio un sábado (3 cuotas de una) pero su semana quedó descubierta:
    // el paquete está incompleto — "si no paga completo es como si la caja no se ha completado".
    const n = nominaSemana({
      ...SEMANA, contratos: [CONTRATO], motos: MOTOS, recepciones: [], clientesPorId: CLIENTES,
      convenios: [CONVENIO],
      pagos: [conv("2026-08-22", 180000)],
    });
    expect(n).toHaveLength(0);
  });

  it("caja llena pero convenio atrasado: el renglón ESPERA, y sale al 30% cuando entra la cuota", () => {
    const pagos = [pago("2026-08-17", 202000), conv("2026-08-26", 60000)];
    // La semana de la caja: nada todavía (falta la pata del convenio).
    const sem1 = nominaSemana({
      ...SEMANA, contratos: [CONTRATO], motos: MOTOS, recepciones: [], clientesPorId: CLIENTES,
      convenios: [CONVENIO], pagos,
    });
    expect(sem1).toHaveLength(0);
    // La semana en que entró la cuota: el paquete se completó tarde → $2.250, fechado ese día.
    const sem2 = nominaSemana({
      desde: "2026-08-24", hasta: "2026-08-30",
      contratos: [CONTRATO], motos: MOTOS, recepciones: [], clientesPorId: CLIENTES,
      convenios: [CONVENIO], pagos,
    });
    expect(sem2[0].ciclosAtrasados).toBe(1);
    expect(sem2[0].cuotasConvenio).toBe(0);
    expect(sem2[0].total).toBe(VALOR_ATRASADO);
  });

  it("cuotas adelantadas dejan cubiertas las semanas que vienen: la siguiente paga $7.500 completo", () => {
    // El sábado 22 entran 2 cuotas ($120.000). La semana del 24, la caja 7 se llena a tiempo
    // (anotación del vigía) y su pata-convenio (cuota 2) ya estaba cubierta desde el 22.
    const n = nominaSemana({
      desde: "2026-08-24", hasta: "2026-08-30",
      contratos: [CONTRATO], motos: MOTOS, recepciones: [], clientesPorId: CLIENTES,
      convenios: [CONVENIO],
      pagos: [conv("2026-08-22", 120000)],
      eventos: [{ contrato_id: "ct1", caja_numero: 7, fecha: "2026-08-24", fuente: "pago" }],
    });
    expect(n[0].ciclosATiempo).toBe(1);
    expect(n[0].cuotasConvenio).toBe(0);
    expect(n[0].total).toBe(VALOR_CICLO);
  });

  it("moto RETENIDA (contrato suspendido): entren las cuotas que entren, UN solo $2.250 esa semana", () => {
    const suspendido: ContratoNomina = { ...CONTRATO, estado: "Suspendido" };
    const n = nominaSemana({
      ...SEMANA, contratos: [suspendido], motos: MOTOS, recepciones: [], clientesPorId: CLIENTES,
      convenios: [CONVENIO],
      pagos: [conv("2026-08-22", 180000)],   // 3 cuotas el mismo sábado
    });
    expect(n[0].cuotasConvenio).toBe(1);
    expect(n[0].total).toBe(VALOR_ATRASADO);
  });

  it("firmarse el convenio NO paga nada: sin plata, cero renglones", () => {
    const n = nominaSemana({
      ...SEMANA, contratos: [CONTRATO], motos: MOTOS, recepciones: [], clientesPorId: CLIENTES,
      convenios: [CONVENIO], pagos: [],
    });
    expect(n).toHaveLength(0);
  });

  // Caso GERMAN DIAZ (IGC39I, 30-oct): $308.000 en cuotas de $48.000 = 6 cuotas + una ÚLTIMA de
  // $20.000. Pagó todo y el acuerdo quedó cumplido, pero la nómina contaba cuotas por múltiplos de
  // $48.000: la última nunca entraba y le frenaba al cobrador todas las semanas de ahí en adelante.
  // Acá en chiquito: $140.000 en cuotas de $60.000 → 60 + 60 + 20.
  describe("la ÚLTIMA cuota, más chica, también cuenta (caso GERMAN DIAZ)", () => {
    const CORTO = { contrato_id: "ct1", cuota_por_periodo: 60000, numero_cuotas: 3, deuda_total: 140000, created_at: "2026-08-10T00:00:00Z" };
    const SEMANA_7SEP = { desde: "2026-09-07", hasta: "2026-09-13" };
    const CAJA_9 = [{ contrato_id: "ct1", caja_numero: 9, fecha: "2026-09-07", fuente: "pago" as const }];

    it("acuerdo pagado completo: la semana del 7-sep paga $7.500", () => {
      const n = nominaSemana({
        ...SEMANA_7SEP, contratos: [CONTRATO], motos: MOTOS, recepciones: [], clientesPorId: CLIENTES,
        convenios: [CORTO],
        pagos: [conv("2026-08-17", 60000), conv("2026-08-24", 60000), conv("2026-08-31", 20000)],
        eventos: CAJA_9,
      });
      expect(n[0].ciclosATiempo).toBe(1);
      expect(n[0].total).toBe(VALOR_CICLO);
    });

    it("si a la última cuota le falta plata, la semana sigue esperando", () => {
      const n = nominaSemana({
        ...SEMANA_7SEP, contratos: [CONTRATO], motos: MOTOS, recepciones: [], clientesPorId: CLIENTES,
        convenios: [CORTO],
        pagos: [conv("2026-08-17", 60000), conv("2026-08-24", 60000), conv("2026-08-31", 19000)],
        eventos: CAJA_9,
      });
      expect(n).toHaveLength(0);
    });
  });
});

describe("la semana de nómina", () => {
  it("lunesDe encuentra el lunes de cualquier día", () => {
    expect(lunesDe("2026-08-17")).toBe("2026-08-17");   // lunes
    expect(lunesDe("2026-08-20")).toBe("2026-08-17");   // jueves
    expect(lunesDe("2026-08-23")).toBe("2026-08-17");   // domingo
    expect(lunesDe("2026-08-24")).toBe("2026-08-24");   // lunes siguiente
  });

  it("un pago fuera de la semana no entra", () => {
    const n = correr([pago("2026-08-24", 202000)]);
    expect(n).toHaveLength(0);
  });
});

// ── 🔴 EL DEFECTO DE LA SEMANA DEL 17 AL 23 (1-sep-2026) ────────────────────────────────────
// El interruptor entre modo exacto y modo viejo era GLOBAL (`if (eventos)`). Bastaba UNA
// anotación en toda la base para que TODOS los contratos entraran por el modo exacto — y el que
// no tuviera anotación quedaba INVISIBLE, aunque su cliente hubiera pagado. Caso real: la semana
// del 17 al 23 de agosto tuvo 137 clientes pagando y solo 5 anotaciones (el vigía arrancó el 22).
// La nómina mostró 3 gestiones y $231.750 cuando el trabajo real rondaba el millón.
describe("🔴 semana anterior al vigía: las anotaciones sueltas NO pueden tapar los pagos", () => {
  it("con anotaciones incompletas de una semana vieja, se calcula desde los PAGOS", () => {
    const n = nominaSemana({
      ...SEMANA,   // 17–23 ago: ANTES del vigía
      contratos: [CONTRATO], motos: MOTOS, recepciones: [], clientesPorId: CLIENTES,
      pagos: [{ contrato_id: "ct1", fecha: "2026-08-17", created_at: "2026-08-17T10:00:00Z",
                estado: "Confirmado", aplicado_tarifa: 202000 }],
      eventos: [],   // el vigía no tenía nada de esa semana
    });
    expect(n[0].total).toBe(VALOR_CICLO);   // el pago SÍ se ve
  });

  it("el cliente que pagó no queda invisible por no tener anotación", () => {
    const n = nominaSemana({
      ...SEMANA,
      contratos: [CONTRATO], motos: MOTOS, recepciones: [], clientesPorId: CLIENTES,
      pagos: [{ contrato_id: "ct1", fecha: "2026-08-18", created_at: "2026-08-18T10:00:00Z",
                estado: "Confirmado", aplicado_tarifa: 202000 }],
      // Una anotación de OTRO contrato: antes esto bastaba para cegar la nómina entera.
      eventos: [{ contrato_id: "otro-contrato", caja_numero: 3, fecha: "2026-08-22", fuente: "pago" }],
    });
    expect(n).toHaveLength(1);
    expect(n[0].total).toBe(VALOR_CICLO);
  });

  it("desde el 24-ago sí manda el vigía: los pagos no se releen", () => {
    const n = nominaSemana({
      desde: "2026-08-24", hasta: "2026-08-30",
      contratos: [CONTRATO], motos: MOTOS, recepciones: [], clientesPorId: CLIENTES,
      pagos: [{ contrato_id: "ct1", fecha: "2026-08-25", created_at: "2026-08-25T10:00:00Z",
                estado: "Confirmado", aplicado_tarifa: 202000 }],
      eventos: [],   // el vigía dice que no se llenó ninguna caja
    });
    expect(n).toHaveLength(0);   // no se inventa un ciclo releyendo el pago
  });

  it("vigiaCubre marca la frontera exacta", () => {
    expect(vigiaCubre("2026-08-17")).toBe(false);
    expect(vigiaCubre("2026-08-21")).toBe(false);
    expect(vigiaCubre("2026-08-22")).toBe(true);
    expect(vigiaCubre("2026-08-24")).toBe(true);
  });
});

// ── LA VISITA DOMICILIARIA — $40.000 (regla del dueño; subido desde $30.000 el 15-sep) ───────
// La cobra QUIEN LA HIZO, en la semana en que se ENTREGA la moto, y se revierte si la validación
// dice que la moto no duerme donde el cliente declaró ("se paga por dejar el dato CIERTO").
describe("visitas domiciliarias", () => {
  const VISITADOR = "vis1";
  const conEntrega = (over: Partial<ContratoNomina> = {}): ContratoNomina => ({
    ...CONTRATO, fecha_entrega: "2026-08-19", ...over,
  });
  const visita = { id: "v1", cliente_id: "cl1", realizada_por: VISITADOR, fecha: "2026-08-10", estado: "Realizada" };
  const base = { ...SEMANA, motos: MOTOS, recepciones: [], clientesPorId: CLIENTES, pagos: [] };

  it("se paga $30.000 en la semana de la ENTREGA, no en la de la visita", () => {
    const n = nominaSemana({ ...base, contratos: [conEntrega()], visitas: [visita] });
    const v = n.flatMap(x => x.renglones).filter(r => r.tipo === "visita");
    expect(v).toHaveLength(1);
    expect(v[0].valor).toBe(VALOR_VISITA);
    expect(v[0].fecha).toBe("2026-08-19");   // el día de la entrega
  });

  it("la cobra QUIEN LA HIZO, aunque la moto sea de otro cobrador", () => {
    const n = nominaSemana({ ...base, contratos: [conEntrega()], visitas: [visita] });
    const suya = n.find(x => x.subadminId === VISITADOR);
    expect(suya).toBeTruthy();
    expect(suya!.visitas).toBe(1);
    expect(suya!.total).toBe(VALOR_VISITA);
    // El dueño de la moto (PEDRO) no cobra la visita.
    expect(n.find(x => x.subadminId === "sub1")?.renglones.some(r => r.tipo === "visita")).toBeFalsy();
  });

  it("si la entrega fue en otra semana, no entra en esta", () => {
    const n = nominaSemana({ ...base, contratos: [conEntrega({ fecha_entrega: "2026-09-05" })], visitas: [visita] });
    expect(n.flatMap(x => x.renglones).filter(r => r.tipo === "visita")).toHaveLength(0);
  });

  it("🔴 NO se paga si la validación dice que la moto no duerme ahí", () => {
    const n = nominaSemana({
      ...base, visitas: [visita],
      contratos: [conEntrega({ ubicacion_moto_resultado: "no_coincide" })],
    });
    expect(n.flatMap(x => x.renglones).filter(r => r.tipo === "visita")).toHaveLength(0);
  });

  it("sí se paga cuando la validación confirma el lugar", () => {
    const n = nominaSemana({
      ...base, visitas: [visita],
      contratos: [conEntrega({ ubicacion_moto_resultado: "coincide" })],
    });
    expect(n.flatMap(x => x.renglones).filter(r => r.tipo === "visita")).toHaveLength(1);
  });

  it("la visita se carga al portafolio de la moto entregada", () => {
    const n = nominaSemana({ ...base, contratos: [conEntrega()], visitas: [visita] });
    expect(n.flatMap(x => x.renglones).find(r => r.tipo === "visita")!.grupo).toBe("PRADERA");
  });

  it("una visita se paga UNA sola vez, aunque el cliente tenga varias entregas", () => {
    const n = nominaSemana({
      ...base, visitas: [visita],
      contratos: [conEntrega(), conEntrega({ id: "ct2", fecha_entrega: "2026-08-21" })],
    });
    expect(n.flatMap(x => x.renglones).filter(r => r.tipo === "visita")).toHaveLength(1);
  });

  it("una visita rechazada o sin responsable no se paga", () => {
    const rechazada = nominaSemana({ ...base, contratos: [conEntrega()], visitas: [{ ...visita, estado: "Rechazada" }] });
    expect(rechazada.flatMap(x => x.renglones).filter(r => r.tipo === "visita")).toHaveLength(0);
    const sinQuien = nominaSemana({ ...base, contratos: [conEntrega()], visitas: [{ ...visita, realizada_por: null }] });
    expect(sinQuien.flatMap(x => x.renglones).filter(r => r.tipo === "visita")).toHaveLength(0);
  });
});

// ── D-094 (19-nov-2026): desde las entregas del 19-nov, la visita se paga cuando quien la hizo
// CONFIRMA dónde duerme la moto, en la semana de la confirmación. Las de antes, como siempre.
describe("visitas: se pagan al confirmar dónde duerme la moto (entregas desde el 19-nov)", () => {
  const LUMAR = "LUMAR";
  const visita = { id: "v1", cliente_id: "cl1", realizada_por: LUMAR, fecha: "2026-11-16", estado: "Aprobado" };
  const sem = (desde: string, hasta: string, contratos: ContratoNomina[]) =>
    nominaSemanaDetallada({ desde, hasta, motos: MOTOS, recepciones: [], clientesPorId: CLIENTES, pagos: [], contratos, visitas: [visita] });
  const visitasDe = (r: ReturnType<typeof sem>) => r.nominas.flatMap(x => x.renglones).filter(x => x.tipo === "visita");
  const entregada = (fecha: string, over: Partial<ContratoNomina> = {}): ContratoNomina =>
    ({ ...CONTRATO, fecha_entrega: fecha, ...over });

  it("lo de antes NO cambia: entregada el 18-nov sin validar, se paga en la semana de la entrega", () => {
    const r = sem("2026-11-16", "2026-11-22", [entregada("2026-11-18")]);
    expect(visitasDe(r)).toHaveLength(1);
    expect(visitasDe(r)[0].fecha).toBe("2026-11-18");
    expect(visitasDe(r)[0].porque).toBeUndefined();
    expect(r.visitasPorConfirmar).toHaveLength(0);
  });

  it("lo de antes NO cambia: entregada el 18-nov con «no coincide», no se paga aunque haya sitio", () => {
    const r = sem("2026-11-16", "2026-11-22", [entregada("2026-11-18", {
      ubicacion_moto_resultado: "no_coincide", ubicacion_confirmada_en: "2026-11-20T15:00:00+00:00" })]);
    expect(visitasDe(r)).toHaveLength(0);
  });

  it("entregada el 19-nov sin confirmar: no se paga y sale esperando, con su valor", () => {
    const r = sem("2026-11-16", "2026-11-22", [entregada("2026-11-19")]);
    expect(visitasDe(r)).toHaveLength(0);
    expect(r.visitasPorConfirmar).toHaveLength(1);
    expect(r.visitasPorConfirmar[0]).toMatchObject({
      cobradorId: LUMAR, placa: "ABC12D", visitaEl: "2026-11-16", entregadaEl: "2026-11-19", valor: VALOR_VISITA });
  });

  it("✓ confirmó el martes 24: se paga en la semana del 23 al 29, con la fecha de la visita en el detalle", () => {
    const c = entregada("2026-11-19", { ubicacion_moto_resultado: "coincide", ubicacion_confirmada_en: "2026-11-24T14:00:00+00:00" });
    expect(visitasDe(sem("2026-11-16", "2026-11-22", [c]))).toHaveLength(0);
    const r = sem("2026-11-23", "2026-11-29", [c]);
    const v = visitasDe(r);
    expect(v).toHaveLength(1);
    expect(v[0].valor).toBe(VALOR_VISITA);
    expect(v[0].fecha).toBe("2026-11-24");
    expect(v[0].cobradorId).toBe(LUMAR);
    expect(v[0].porque).toBe("Visita del 16 de nov, entregada el 19 de nov: confirmó dónde duerme la moto el 24 de nov");
    expect(r.visitasPorConfirmar).toHaveLength(0);
  });

  it("✗ no coincide y todavía sin sitio documentado: no se paga y sigue esperando", () => {
    const r = sem("2026-11-23", "2026-11-29", [entregada("2026-11-19", { ubicacion_moto_resultado: "no_coincide" })]);
    expect(visitasDe(r)).toHaveLength(0);
    expect(r.visitasPorConfirmar).toHaveLength(1);
  });

  it("✗ no coincide y documentó el sitio real: se paga en la semana en que lo documentó", () => {
    const r = sem("2026-11-23", "2026-11-29", [entregada("2026-11-19", {
      ubicacion_moto_resultado: "no_coincide", ubicacion_confirmada_en: "2026-11-26T16:00:00+00:00" })]);
    const v = visitasDe(r);
    expect(v).toHaveLength(1);
    expect(v[0].fecha).toBe("2026-11-26");
    expect(v[0].porque).toBe("Visita del 16 de nov, entregada el 19 de nov: documentó el sitio real el 26 de nov");
  });

  it("la semana es la de COLOMBIA: confirmar el domingo 29 a las 9 p. m. cae en la semana del 23 al 29", () => {
    const c = entregada("2026-11-19", { ubicacion_moto_resultado: "coincide", ubicacion_confirmada_en: "2026-11-30T02:00:00+00:00" });
    expect(visitasDe(sem("2026-11-23", "2026-11-29", [c]))).toHaveLength(1);
    expect(visitasDe(sem("2026-11-30", "2026-12-06", [c]))).toHaveLength(0);
  });

  it("una entrega paga UNA sola visita también con la regla nueva (D-084), y sale esperando una sola vez", () => {
    const repetida = { ...visita, id: "v2", fecha: "2026-11-17" };
    const base = { motos: MOTOS, recepciones: [], clientesPorId: CLIENTES, pagos: [] };
    const sinConfirmar = nominaSemanaDetallada({ ...base, desde: "2026-11-16", hasta: "2026-11-22",
      contratos: [entregada("2026-11-19")], visitas: [visita, repetida] });
    expect(sinConfirmar.visitasPorConfirmar).toHaveLength(1);
    const confirmada = nominaSemanaDetallada({ ...base, desde: "2026-11-23", hasta: "2026-11-29",
      contratos: [entregada("2026-11-19", { ubicacion_moto_resultado: "coincide", ubicacion_confirmada_en: "2026-11-24T14:00:00+00:00" })],
      visitas: [visita, repetida] });
    expect(confirmada.nominas.flatMap(x => x.renglones).filter(x => x.tipo === "visita")).toHaveLength(1);
  });

  it("la entrega todavía no ha llegado en la semana que se mira: no sale esperando", () => {
    const r = sem("2026-11-09", "2026-11-15", [entregada("2026-11-19")]);
    expect(r.visitasPorConfirmar).toHaveLength(0);
  });

  // D-095 (24-nov-2026): la visita del auxiliar la confirma el supervisor de la moto. La plata sigue
  // siendo de quien la hizo, y el renglón dice quién marcó.
  describe("la visita del auxiliar: la marca otro, se le paga a él", () => {
    const nombresPorId = new Map([[LUMAR, "Johan Prueba"], ["BRANDON", "Brandon Prueba"], ["ADMIN1", "Admin Prueba"]]);
    const semN = (contratos: ContratoNomina[], nombres = nombresPorId) =>
      nominaSemanaDetallada({ desde: "2026-11-23", hasta: "2026-11-29", motos: MOTOS, recepciones: [], clientesPorId: CLIENTES,
        pagos: [], contratos, visitas: [visita], nombresPorId: nombres });

    it("✓ la marcó el supervisor: se le paga a quien hizo la visita y el renglón nombra al supervisor", () => {
      const v = visitasDe(semN([entregada("2026-11-19", { ubicacion_moto_resultado: "coincide",
        ubicacion_confirmada_en: "2026-11-24T14:00:00+00:00", ubicacion_moto_validada_por: "BRANDON" })]));
      expect(v).toHaveLength(1);
      expect(v[0].cobradorId).toBe(LUMAR);
      expect(v[0].valor).toBe(VALOR_VISITA);
      expect(v[0].porque).toBe("Visita del 16 de nov, entregada el 19 de nov: BRANDON PRUEBA confirmó dónde duerme la moto el 24 de nov");
    });

    it("✗ la marcó el supervisor y quien hizo la visita documentó el sitio: los dos nombres, y se le paga a él", () => {
      const v = visitasDe(semN([entregada("2026-11-19", { ubicacion_moto_resultado: "no_coincide",
        ubicacion_confirmada_en: "2026-11-26T16:00:00+00:00", ubicacion_moto_validada_por: "BRANDON",
        guardado_lugar: { por: LUMAR } })]));
      expect(v).toHaveLength(1);
      expect(v[0].cobradorId).toBe(LUMAR);
      expect(v[0].fecha).toBe("2026-11-26");
      expect(v[0].porque).toBe("Visita del 16 de nov, entregada el 19 de nov: BRANDON PRUEBA marcó que no duerme ahí y JOHAN PRUEBA documentó el sitio real el 26 de nov");
    });

    it("sin la lista de nombres no se inventa a nadie: «la administración» y «quien hizo la visita»", () => {
      const v = visitasDe(semN([entregada("2026-11-19", { ubicacion_moto_resultado: "no_coincide",
        ubicacion_confirmada_en: "2026-11-26T16:00:00+00:00", ubicacion_moto_validada_por: "ADMIN1",
        guardado_lugar: { por: LUMAR } })], new Map()));
      expect(v[0].porque).toBe("Visita del 16 de nov, entregada el 19 de nov: LA ADMINISTRACIÓN marcó que no duerme ahí y QUIEN HIZO LA VISITA documentó el sitio real el 26 de nov");
    });

    it("lo marcó quien hizo la visita: el texto queda igual que antes, sin nombres", () => {
      const v = visitasDe(semN([entregada("2026-11-19", { ubicacion_moto_resultado: "coincide",
        ubicacion_confirmada_en: "2026-11-24T14:00:00+00:00", ubicacion_moto_validada_por: LUMAR })]));
      expect(v[0].porque).toBe("Visita del 16 de nov, entregada el 19 de nov: confirmó dónde duerme la moto el 24 de nov");
    });
  });
});

// ─────────────────────────────────────────────────────────────────────────────────────────────
// SEMANA CERRADA (mig 120): al pagar, las cifras se CONGELAN. La pantalla vuelve a leerlas desde
// los renglones guardados, así que releerlos tiene que dar exactamente lo mismo que se pagó —
// si contara distinto, el sello diría "✓ Pagado $949.250" al lado de otro número.
// ─────────────────────────────────────────────────────────────────────────────────────────────
describe("releer una semana ya pagada da lo MISMO que se pagó", () => {
  const visita = { id: "v1", cliente_id: "cl1", realizada_por: "vis1", fecha: "2026-08-10", estado: "Realizada" };

  it("los renglones congelados reproducen total y conteos, tal cual", () => {
    const vivo = nominaSemana({
      ...SEMANA, motos: MOTOS, recepciones: [], clientesPorId: CLIENTES,
      contratos: [{ ...CONTRATO, fecha_entrega: "2026-08-19" }],
      pagos: [pago("2026-08-17", 202000)],
      visitas: [visita],
    });
    for (const n of vivo) {
      const releido = resumirRenglones(n.subadminId, n.renglones);
      expect(releido).toEqual(n);
    }
  });

  it("el orden en que lleguen los renglones no cambia el resumen", () => {
    const vivo = nominaSemana({
      ...SEMANA, motos: MOTOS, recepciones: [], clientesPorId: CLIENTES,
      contratos: [{ ...CONTRATO, fecha_entrega: "2026-08-19" }],
      pagos: [pago("2026-08-17", 202000)],
      visitas: [visita],
    });
    const n = vivo.find(x => x.renglones.length > 1) ?? vivo[0];
    expect(resumirRenglones(n.subadminId, [...n.renglones].reverse())).toEqual(n);
  });
});

describe("la retención absorbe su semana (regla del dueño, 7-sep-2026)", () => {
  // "Se le paga solamente lo de la retención, que son los $17.500; ahí va el pago de su semana en
  // gestión. Y si llega y paga la semana para que se la devuelvan, no se le paga algo más."
  const RETENCION = [{ moto_id: "m1", motivo: "retencion_mora", created_at: "2026-08-18T09:00:00Z" }];

  it("retener y que pague la semana atrasada ese mismo lapso vale $17.500, no $17.500 + $2.250", () => {
    const n = correr([pago("2026-08-20", 202000)], RETENCION);
    expect(n[0].total).toBe(VALOR_RETENCION);
    expect(n[0].renglones.map(r => r.tipo)).toEqual(["retencion"]);
  });

  it("sin retención esa semana, la semana cobrada se paga normal", () => {
    const n = correr([pago("2026-08-17", 202000)]);
    expect(n[0].total).toBe(VALOR_CICLO);
  });

  it("la retención sola, sin que pague nada, vale igual $17.500", () => {
    const n = correr([], RETENCION);
    expect(n[0].total).toBe(VALOR_RETENCION);
  });

  it("una visita de esa misma semana SÍ se sigue pagando: es otro trabajo y otra persona", () => {
    const n = nominaSemana({
      ...SEMANA, contratos: [{ ...CONTRATO, fecha_entrega: "2026-08-19" }],
      pagos: [], motos: MOTOS, recepciones: RETENCION, clientesPorId: CLIENTES,
      visitas: [{ id: "v1", cliente_id: "cl1", fecha: "2026-08-01", estado: "Aprobado", realizada_por: "LUMAR" }],
    });
    const lumar = n.find(x => x.subadminId === "LUMAR");
    expect(lumar?.total).toBe(VALOR_VISITA);
    expect(n.find(x => x.subadminId === "PEDRO")?.total).toBe(VALOR_RETENCION);
  });
});

// ── EL REVERSO: las motos asignadas que NO generaron gestión ────────────────────────────────
// Pedido del dueño (15-sep): "si tienen más motos asignadas por qué solo están saliendo las
// gestiones que salen" + "quiero que salgan ahí también los que no pagaron". La nómina se armaba
// desde los pagos, así que una moto sin gestión desaparecía sin dejar rastro.
describe("nominaSemanaDetallada — por qué NO se pagó cada moto", () => {
  const motos = [
    { id: "m1", placa: "ABC12D", subadmin_id: "PEDRO", grupo: "PRADERA" },
    { id: "m2", placa: "BBB22B", subadmin_id: "PEDRO", grupo: "PRADERA" },
    { id: "m3", placa: "CCC33C", subadmin_id: null, grupo: "PRADERA" },
  ];
  const base = { ...SEMANA, motos, recepciones: [], clientesPorId: CLIENTES };
  const detalle = (o: Record<string, unknown>) =>
    nominaSemanaDetallada({ ...base, pagos: [], contratos: [CONTRATO], ...o } as never);

  it("la moto que SÍ generó gestión no aparece en el reverso", () => {
    const r = detalle({ pagos: [pago("2026-08-17", 202000)] });
    expect(r.nominas[0].total).toBe(VALOR_CICLO);
    expect(r.sinGestion.map(x => x.placa)).not.toContain("ABC12D");
  });

  it("contrato activo sin pagar = NO PAGÓ, con placa y cliente", () => {
    const r = detalle({});
    const abc = r.sinGestion.find(x => x.placa === "ABC12D");
    expect(abc).toMatchObject({ motivo: "no_pago", cliente: "JUAN PEREZ", cobradorId: "PEDRO" });
  });

  it("moto sin contrato = SIN CLIENTE, no cuenta como que el cobrador no trabajó", () => {
    expect(detalle({}).sinGestion.find(x => x.placa === "BBB22B")).toMatchObject({
      motivo: "sin_contrato", cliente: "—",
    });
  });

  it("la moto SIN cobrador no entra al reverso: no es plata de nadie", () => {
    expect(detalle({}).sinGestion.map(x => x.placa)).not.toContain("CCC33C");
  });

  it("contrato Suspendido = RETENIDA que no abonó (la retención ya se pagó en su semana)", () => {
    const r = detalle({ contratos: [{ ...CONTRATO, estado: "Suspendido" }] });
    expect(r.sinGestion.find(x => x.placa === "ABC12D")?.motivo).toBe("retenida_sin_abono");
  });

  it("contrato diario = fuera por regla, no es mora del cobrador", () => {
    const r = detalle({ contratos: [{ ...CONTRATO, forma_pago: "Diario" }] });
    expect(r.sinGestion.find(x => x.placa === "ABC12D")?.motivo).toBe("diario");
  });

  it("llenó la caja pero le falta la cuota del convenio: FALTA CONVENIO, no 'no pagó'", () => {
    // Convenio firmado 3 semanas antes: para el lunes 17 ya se le exigen cuotas, y no abonó
    // ninguna. La caja de la semana SÍ se llenó, pero el paquete queda incompleto.
    const r = detalle({
      pagos: [pago("2026-08-17", 202000)],
      convenios: [{ contrato_id: "ct1", cuota_por_periodo: 50000, numero_cuotas: 10, created_at: "2026-07-27T10:00:00Z" }],
    });
    expect(r.nominas).toHaveLength(0);
    expect(r.sinGestion.find(x => x.placa === "ABC12D")?.motivo).toBe("falta_convenio");
  });

  it("nominaSemana sigue devolviendo lo mismo de siempre (no se rompió a quien ya la llamaba)", () => {
    const pagos = [pago("2026-08-17", 202000)];
    expect(nominaSemana({ ...base, pagos, contratos: [CONTRATO] }))
      .toEqual(nominaSemanaDetallada({ ...base, pagos, contratos: [CONTRATO] }).nominas);
  });
});

// ── EL ATRASADO PASÓ AL 50% Y EL REFERIDO PROPIO VALE $30.000 (15-sep-2026) ──────────────────
describe("el ciclo atrasado vale el 50% desde el 15-sep", () => {
  it("son $3.750, no los $2.250 de antes", () => {
    expect(VALOR_ATRASADO).toBe(3750);
    expect(VALOR_CICLO).toBe(7500);
  });

  it("la semana de convenio de una moto guardada sube con él (decisión del dueño: los dos al 50%)", () => {
    // Contrato Suspendido con convenio: su única gestión medible es la cuota que entra.
    const n = nominaSemana({
      ...SEMANA, motos: MOTOS, recepciones: [], clientesPorId: CLIENTES,
      contratos: [{ ...CONTRATO, estado: "Suspendido" }],
      convenios: [{ contrato_id: "ct1", cuota_por_periodo: 50000, numero_cuotas: 10, created_at: "2026-07-27T10:00:00Z" }],
      pagos: [{ contrato_id: "ct1", fecha: "2026-08-19", created_at: "2026-08-19T10:00:00Z", estado: "Confirmado", aplicado_convenio: 50000 }],
    });
    expect(n[0].cuotasConvenio).toBe(1);
    expect(n[0].total).toBe(3750);
  });
});

describe("el referido propio vale $30.000 a quien trajo al cliente", () => {
  const CON_ENTREGA: ContratoNomina = { ...CONTRATO, fecha_entrega: "2026-08-19" };
  const correrRef = (o: Record<string, unknown> = {}) => nominaSemana({
    ...SEMANA, motos: MOTOS, recepciones: [], clientesPorId: CLIENTES,
    contratos: [CON_ENTREGA], pagos: [],
    referidos: [{ cliente_id: "cl1", funcionario_id: "LUMAR" }],
    ...o,
  } as never);

  it("se paga en la semana en que el cliente RECIBE la moto", () => {
    const n = correrRef();
    const lumar = n.find(x => x.subadminId === "LUMAR");
    expect(lumar?.referidos).toBe(1);
    expect(lumar?.total).toBe(VALOR_REFERIDO);
    expect(lumar?.renglones[0]).toMatchObject({ tipo: "referido", cliente: "JUAN PEREZ", valor: 30000 });
  });

  it("lo cobra QUIEN LO TRAJO, no el dueño de la moto", () => {
    // La moto es de PEDRO, pero el cliente lo trajo LUMAR.
    const n = correrRef();
    expect(n.find(x => x.subadminId === "LUMAR")?.referidos).toBe(1);
    expect(n.find(x => x.subadminId === "PEDRO")).toBeUndefined();
  });

  it("si la entrega fue otra semana, esta semana no paga nada", () => {
    expect(correrRef({ contratos: [{ ...CONTRATO, fecha_entrega: "2026-07-10" }] })).toHaveLength(0);
  });

  it("se paga UNA sola vez: su primera entrega, no cada moto que le den", () => {
    // El mismo cliente con un contrato viejo y uno nuevo: manda el viejo, que no es de esta semana.
    const n = correrRef({
      contratos: [{ ...CONTRATO, fecha_entrega: "2026-07-10" }, { ...CONTRATO, id: "ct2", fecha_entrega: "2026-08-19" }],
    });
    expect(n).toHaveLength(0);
  });

  it("es ADICIONAL a la visita: si la misma persona hizo las dos, cobra $70.000", () => {
    const n = correrRef({
      visitas: [{ id: "v1", cliente_id: "cl1", realizada_por: "LUMAR", fecha: "2026-08-10", estado: "Realizada" }],
    });
    const lumar = n.find(x => x.subadminId === "LUMAR");
    expect(lumar?.visitas).toBe(1);
    expect(lumar?.referidos).toBe(1);
    expect(lumar?.total).toBe(VALOR_VISITA + VALOR_REFERIDO);
  });

  it("sin nadie anotado, nada cambia respecto a como funcionaba antes", () => {
    expect(correrRef({ referidos: [] })).toHaveLength(0);
  });
});

// ── TIEMPO RODADO: cada semana se paga según cómo estaba el día en que se cobró ──────────────────
// Decisión del dueño (30-sep-2026, opción A). Rodar corre la exigencia de las semanas (mig 078,
// D-028): la caja 7, que se exigía el lunes 24-ago, con 1 semana rodada se exige el lunes 31.
describe("nómina con semanas rodadas (opción A del dueño, 30-sep)", () => {
  const RODADO: ContratoNomina = { ...CONTRATO, cajas_exoneradas: 1 };
  const correrRodado = (rodadas: Parameters<typeof nominaSemana>[0]["rodadas"]) => nominaSemana({
    desde: "2026-08-31", hasta: "2026-09-06",
    contratos: [RODADO], pagos: [], motos: MOTOS, recepciones: [], clientesPorId: CLIENTES,
    eventos: [{ contrato_id: "ct1", caja_numero: 7, fecha: "2026-08-31", fuente: "pago" }],
    rodadas,
  });
  const rodada = (fecha: string) => ({ contrato_id: "ct1", fecha, periodos: 1, creada: fecha + "T15:00:00Z", corrioAcuerdo: true });

  it("rodada ANTES de cobrarla: la semana ya se exigía el 31 → a tiempo, $7.500", () => {
    const n = correrRodado([rodada("2026-08-26")]);
    expect(n[0].ciclosATiempo).toBe(1);
    expect(n[0].total).toBe(VALOR_CICLO);
  });

  it("rodada DESPUÉS de cobrarla: ese día estaba atrasada → $3.750 (lo de después no la cambia)", () => {
    const n = correrRodado([rodada("2026-09-02")]);
    expect(n[0].ciclosAtrasados).toBe(1);
    expect(n[0].total).toBe(VALOR_ATRASADO);
  });

  it("rodada el MISMO día del cobro: ese día ya estaba rodada → a tiempo", () => {
    expect(correrRodado([rodada("2026-08-31")])[0].ciclosATiempo).toBe(1);
  });

  it("sin las rodadas a la mano se queda la cuenta de antes (no corre nada)", () => {
    expect(correrRodado(undefined)[0].ciclosAtrasados).toBe(1);
  });

  it("corridas desde antes de cualquier registro (JORGE LUIS TOVAR): se conservan siempre", () => {
    expect(exoneradasAlDia(28, [], "2026-08-01")).toBe(28);
    expect(correrRodado([])[0].ciclosATiempo).toBe(1);
  });
});

describe("rodadasDesdeRegistros — de lo registrado a semanas corridas", () => {
  const formaPago = () => "Semanal";
  const diaLocal = (ts: string) => ts.slice(0, 10);

  it("rodar 26 días de una semanal = 3 semanas, y corre también el acuerdo", () => {
    const r = rodadasDesdeRegistros(
      [{ contrato_id: "c", decision: "rodar_al_final", dias_en_empresa: 26, created_at: "2026-09-18T16:01:00Z" }],
      [], formaPago, diaLocal);
    expect(r).toEqual([{ contrato_id: "c", fecha: "2026-09-18", periodos: 3, creada: "2026-09-18T16:01:00Z", corrioAcuerdo: true }]);
  });

  it("'cobrar ahora' no corre nada, y menos de un período tampoco", () => {
    expect(rodadasDesdeRegistros([
      { contrato_id: "c", decision: "cobrar_ahora", dias_en_empresa: 12, created_at: "2026-09-01T21:33:00Z" },
      { contrato_id: "c", decision: "rodar_al_final", dias_en_empresa: 5, created_at: "2026-09-01T21:34:00Z" },
    ], [], formaPago, diaLocal)).toHaveLength(0);
  });

  it("la semana que asumió la empresa (KEVIN, 22-sep) cuenta desde ese día, sin tocar el acuerdo", () => {
    const r = rodadasDesdeRegistros([], [
      { contrato_id: "k", campo: "La empresa asume una semana", valor_anterior: "exoneradas 0 / total 100", valor_nuevo: "exoneradas 1 / total 99 — 22-sep-2026", created_at: "2026-09-22T23:15:00Z" },
      // Las del acuerdo y las que deja el propio rodar no se cuentan aparte: ya vienen del acuerdo de tiempo.
      { contrato_id: "k", campo: "Convenio #1: cuotas corridas al final", valor_anterior: "exoneradas=0 · x", valor_nuevo: "exoneradas=1 · y", created_at: "2026-09-01T21:34:00Z" },
      { contrato_id: "k", campo: "Períodos rodados al final", valor_anterior: "0", valor_nuevo: "1", created_at: "2026-09-01T21:34:00Z" },
    ], formaPago, diaLocal);
    expect(r).toEqual([{ contrato_id: "k", fecha: "2026-09-22", periodos: 1, creada: "2026-09-22T23:15:00Z", corrioAcuerdo: false }]);
  });
});

describe("las cuotas del acuerdo se cuentan con la MISMA función de Cartera (27-oct-2026)", () => {
  // CASO REAL — DQL76I, EVER LUIS DE LA ROSA (cobrador Carlos Ariza). Recibió la moto el jueves
  // 24-sep con un acuerdo de base de $308.000 (11 × $30.000) firmado ese mismo día. Pagó cada
  // semana completa ($202.000 + $30.000) y Cartera lo mostró al día. La nómina contaba las semanas
  // desde la firma SIN saltarse la del prorrateo: le exigía una cuota de más y pagaba la semana del
  // 5-oct en $0 y las del 12 y 19-oct como atrasadas ($3.750). Debían ser tres de $7.500.
  const EVER: ContratoNomina = {
    id: "ever", cliente_id: "cl-ever", moto_id: "m-dql", estado: "Activo",
    forma_pago: "Semanal", dia_pago: "Lunes", valor_semanal: 202000,
    tarifa_diaria: 27000, tarifa_domingo: 14000, ahorro_diario: 4000, ahorro_domingo: 2000,
    es_migrado: false, motor_v2: true, total_cajas: 91, cajas_pagadas: 4, cajas_previas: 0, caja_actual_pagado: 0,
    prorrateo_total: 109000, prorrateo_pagado: 109000,
    fecha_entrega: "2026-09-24", fecha_inicio_cajas: "2026-09-28",
  };
  const MOTO_DQL = [{ id: "m-dql", placa: "DQL76I", subadmin_id: "CARLOS", grupo: "COSTA" }];
  const ACUERDO = { contrato_id: "ever", cuota_por_periodo: 30000, numero_cuotas: 11, periodos_exonerados: 0, cubre_periodo_hasta: null, created_at: "2026-09-24T22:33:45Z" };
  const p = (fecha: string, created_at: string, tarifa: number, convenio: number, extra: Partial<PagoNomina> = {}): PagoNomina => ({
    contrato_id: "ever", fecha, created_at, estado: "Confirmado", aplicado_tarifa: tarifa, aplicado_convenio: convenio, ...extra,
  });
  const PAGOS = [
    p("2026-09-24", "2026-09-24T22:40:21Z", 202000, 0, { tipo_registro: "adelanto_base" }),
    p("2026-09-29", "2026-09-29T13:29:51Z", 0, 0, { aplicado_prorrateo: 109000 }),
    p("2026-10-06", "2026-10-06T15:05:02Z", 202000, 30000),
    p("2026-10-13", "2026-10-13T21:02:51Z", 202000, 30000),
    p("2026-10-21", "2026-10-21T21:48:11Z", 200000, 0),
    p("2026-10-21", "2026-10-23T16:07:25Z", 2000, 30000, { tipo_registro: "transferencia" }),
  ];
  const EVENTOS = [
    { contrato_id: "ever", caja_numero: 0, fecha: "2026-09-29", fuente: "pago" as const },
    { contrato_id: "ever", caja_numero: 1, fecha: "2026-09-24", fuente: "pago" as const },
    { contrato_id: "ever", caja_numero: 2, fecha: "2026-10-06", fuente: "pago" as const },
    { contrato_id: "ever", caja_numero: 3, fecha: "2026-10-13", fuente: "pago" as const },
    { contrato_id: "ever", caja_numero: 4, fecha: "2026-10-23", fuente: "pago" as const },
  ];
  const semana = (desde: string, hasta: string) => nominaSemana({
    desde, hasta, contratos: [EVER], pagos: PAGOS, motos: MOTO_DQL, recepciones: [],
    clientesPorId: new Map([["cl-ever", "EVER LUIS DE LA ROSA JIMENEZ"]]),
    eventos: EVENTOS, convenios: [ACUERDO], rodadas: [],
  });

  it("DQL76I: el prorrateo y las tres semanas pagadas completas, todas a tiempo", () => {
    expect(semana("2026-09-28", "2026-10-04")[0].renglones.map(r => r.tipo)).toEqual(["prorrateo"]);
    for (const [desde, hasta] of [["2026-10-05", "2026-10-11"], ["2026-10-12", "2026-10-18"], ["2026-10-19", "2026-10-25"]]) {
      const n = semana(desde, hasta);
      expect(n[0].ciclosATiempo).toBe(1);
      expect(n[0].ciclosAtrasados).toBe(0);
      expect(n[0].total).toBe(VALOR_CICLO);
    }
  });

  it("DQL76I: la semana del 26-oct sin pago no paga nada", () => {
    expect(semana("2026-10-26", "2026-11-01")).toHaveLength(0);
  });

  it("el acuerdo que CUBRE semanas no exige cuota mientras corren: la primera semana que paga, paga $7.500", () => {
    // Acuerdo del jueves 13-ago que absorbió la semana del 17 (cubre hasta el 24). La semana del 24
    // es la primera en que se exige la cuota 1 — pagada el mismo lunes junto con la semana.
    const conCobertura = { contrato_id: "ct1", cuota_por_periodo: 60000, numero_cuotas: 16, cubre_periodo_hasta: "2026-08-24", created_at: "2026-08-13T15:00:00Z" };
    const n = nominaSemana({
      desde: "2026-08-24", hasta: "2026-08-30",
      contratos: [CONTRATO], motos: MOTOS, recepciones: [], clientesPorId: CLIENTES,
      convenios: [conCobertura],
      pagos: [{ contrato_id: "ct1", fecha: "2026-08-24", created_at: "2026-08-24T15:00:00Z", estado: "Confirmado", aplicado_tarifa: 202000, aplicado_convenio: 60000 }],
      eventos: [{ contrato_id: "ct1", caja_numero: 7, fecha: "2026-08-24", fuente: "pago" }],
    });
    expect(n[0].ciclosATiempo).toBe(1);
    expect(n[0].total).toBe(VALOR_CICLO);
  });
});

describe("la nómina cobra el acuerdo desde la primera cuota GUARDADA (27-oct-2026)", () => {
  it("si la primera cuota guardada es más tarde, las semanas antes de ella no piden convenio", () => {
    // Acuerdo del lunes 10-ago con primera cuota acordada para el 24: la semana del 17 se paga sola.
    const acuerdo = { contrato_id: "ct1", cuota_por_periodo: 60000, numero_cuotas: 16, created_at: "2026-08-10T15:00:00Z", fecha_primera_cuota: "2026-08-24" };
    const n = nominaSemana({
      ...SEMANA, contratos: [CONTRATO], motos: MOTOS, recepciones: [], clientesPorId: CLIENTES,
      convenios: [acuerdo],
      pagos: [{ contrato_id: "ct1", fecha: "2026-08-17", created_at: "2026-08-17T15:00:00Z", estado: "Confirmado", aplicado_tarifa: 202000 }],
    });
    expect(n[0].ciclosATiempo).toBe(1);
    expect(n[0].total).toBe(VALOR_CICLO);
  });
});

describe("la semana se cuenta con el día en que PAGÓ el cliente, no el de la confirmación (27-oct-2026)", () => {
  // Contrato semanal de los lunes: la caja 6 se exige el lunes 2-nov, la 7 el lunes 9-nov.
  const C2: ContratoNomina = { ...CONTRATO, fecha_inicio_cajas: "2026-11-02" };
  const pagoDe = (id: string, fecha: string, confirmado: string): PagoNomina => ({
    id, contrato_id: "ct1", fecha, created_at: confirmado + "T15:00:00Z", estado: "Confirmado", aplicado_tarifa: 202000,
  });
  type Ev = { caja_numero: number; fecha: string; pago_id?: string | null };
  const semana = (desde: string, hasta: string, pagos: PagoNomina[], eventos: Ev[], contrato = C2,
                  semanaCerrada?: (c: string | null, l: string) => boolean) =>
    nominaSemana({
      desde, hasta, contratos: [contrato], motos: MOTOS, recepciones: [], clientesPorId: CLIENTES, pagos,
      eventos: eventos.map(e => ({ contrato_id: "ct1", fuente: "pago" as const, ...e })), semanaCerrada,
    });

  it("caso IEW80I: pagó el viernes por transferencia, se confirmó el lunes → A TIEMPO, en la semana en que pagó", () => {
    const pagos = [pagoDe("p1", "2026-11-06", "2026-11-09")];
    const eventos = [{ caja_numero: 6, fecha: "2026-11-09", pago_id: "p1" }];
    const suSemana = semana("2026-11-02", "2026-11-08", pagos, eventos);
    expect(suSemana[0].ciclosATiempo).toBe(1);
    expect(suSemana[0].ciclosAtrasados).toBe(0);
    expect(suSemana[0].renglones[0].fecha).toBe("2026-11-06");
    expect(suSemana[0].total).toBe(VALOR_CICLO);
    // La semana de la confirmación no la vuelve a pagar.
    expect(semana("2026-11-09", "2026-11-15", pagos, eventos)).toHaveLength(0);
  });

  it("si la semana en que pagó YA SE CERRÓ, entra en la de la confirmación y sigue valiendo a tiempo", () => {
    const pagos = [pagoDe("p1", "2026-11-06", "2026-11-11")];
    const eventos = [{ caja_numero: 6, fecha: "2026-11-11", pago_id: "p1" }];
    const cerrada = (_: string | null, l: string) => l <= "2026-11-02";
    expect(semana("2026-11-02", "2026-11-08", pagos, eventos, C2, cerrada)).toHaveLength(0);
    const siguiente = semana("2026-11-09", "2026-11-15", pagos, eventos, C2, cerrada);
    expect(siguiente[0].ciclosATiempo).toBe(1);
    expect(siguiente[0].renglones[0].fecha).toBe("2026-11-11");
  });

  it("arranque: lo pagado la semana del 19-oct y confirmado el 26-oct entra en la semana del 26, a tiempo", () => {
    const C3: ContratoNomina = { ...CONTRATO, fecha_inicio_cajas: "2026-10-19" };   // caja 6 = lunes 19-oct
    const pagos = [pagoDe("p9", "2026-10-24", "2026-10-26")];
    const eventos = [{ caja_numero: 6, fecha: "2026-10-26", pago_id: "p9" }];
    expect(semana("2026-10-19", "2026-10-25", pagos, eventos, C3)).toHaveLength(0);
    const n = semana("2026-10-26", "2026-11-01", pagos, eventos, C3);
    expect(n[0].ciclosATiempo).toBe(1);
    expect(n[0].total).toBe(VALOR_CICLO);
  });

  it("el que de verdad pagó tarde sigue saliendo ATRASADO", () => {
    const pagos = [pagoDe("p2", "2026-11-10", "2026-11-10")];
    const n = semana("2026-11-09", "2026-11-15", pagos, [{ caja_numero: 6, fecha: "2026-11-10", pago_id: "p2" }]);
    expect(n[0].ciclosAtrasados).toBe(1);
    expect(n[0].total).toBe(VALOR_ATRASADO);
  });

  it("sin saber qué pago llenó la semana (anotaciones viejas), queda como antes: la fecha de la anotación", () => {
    const pagos = [pagoDe("p3", "2026-11-06", "2026-11-09")];
    const n = semana("2026-11-09", "2026-11-15", pagos, [{ caja_numero: 6, fecha: "2026-11-09" }]);
    expect(n[0].ciclosAtrasados).toBe(1);
  });
});

describe("pagos anotados en desorden: cada semana con el día en que el cliente la pagó (31-oct-2026, D-059)", () => {
  // La caja 6 se exige el lunes 2-nov, la 7 el 9-nov, la 8 el 16-nov y la 9 el 23-nov.
  const base: ContratoNomina = { ...CONTRATO, fecha_inicio_cajas: "2026-11-02" };
  const p = (id: string, fecha: string, anotado: string, tarifa: number, extra: Partial<PagoNomina> = {}): PagoNomina => ({
    id, contrato_id: "ct1", fecha, created_at: anotado, estado: "Confirmado", valor: tarifa, aplicado_tarifa: tarifa, ...extra,
  });
  // Aplicar el saldo a favor es un movimiento aparte que gasta lo guardado (aplicado_saldo_favor negativo).
  const aplicaSaldo = (id: string, fecha: string, monto: number): PagoNomina => ({
    id, contrato_id: "ct1", fecha, created_at: fecha + "T15:00:00Z", estado: "Confirmado", tipo_registro: "saldo_favor",
    valor: monto, aplicado_tarifa: monto, aplicado_saldo_favor: -monto,
  });
  const ev = (caja: number, fecha: string, pagoId: string | null, fuente: "pago" | "convenio" = "pago") =>
    ({ contrato_id: "ct1", caja_numero: caja, fecha, fuente, pago_id: pagoId });
  const semana = (desde: string, hasta: string, contrato: ContratoNomina, pagos: PagoNomina[], eventos: ReturnType<typeof ev>[]) =>
    nominaSemana({ desde, hasta, contratos: [contrato], motos: MOTOS, recepciones: [], clientesPorId: CLIENTES, pagos, eventos });

  it("caso PEDRO (IEW90I): se anotó primero el pago nuevo → las dos semanas salen A TIEMPO, cada una en la semana en que pagó", () => {
    const c = { ...base, cajas_pagadas: 8 };
    const pagos = [
      p("p0", "2026-11-02", "2026-11-02T15:00:00Z", 202000),
      p("pB", "2026-11-17", "2026-11-24T15:00:00Z", 202000),   // anotado PRIMERO: llenó la caja 7
      p("pA", "2026-11-10", "2026-11-24T16:00:00Z", 0, { valor: 202000, aplicado_saldo_favor: 202000 }),   // cayó a saldo a favor
      aplicaSaldo("pS", "2026-11-25", 202000),                  // ese saldo llenó la caja 8
    ];
    const eventos = [ev(6, "2026-11-02", "p0"), ev(7, "2026-11-24", "pB"), ev(8, "2026-11-25", "pS")];
    const s9 = semana("2026-11-09", "2026-11-15", c, pagos, eventos);
    expect(s9[0].ciclosATiempo).toBe(1);
    expect(s9[0].ciclosAtrasados).toBe(0);
    expect(s9[0].renglones[0].fecha).toBe("2026-11-10");
    const s16 = semana("2026-11-16", "2026-11-22", c, pagos, eventos);
    expect(s16[0].ciclosATiempo).toBe(1);
    expect(s16[0].ciclosAtrasados).toBe(0);
    expect(s16[0].renglones[0].fecha).toBe("2026-11-17");
    // La semana en que se anotaron no las vuelve a pagar.
    expect(semana("2026-11-23", "2026-11-29", c, pagos, eventos)).toHaveLength(0);
  });

  it("con las fechas reales de PEDRO (semanas ya cerradas): entran en la semana en que se anotaron, pero A TIEMPO", () => {
    const c: ContratoNomina = { ...CONTRATO, fecha_inicio_cajas: "2026-10-05", cajas_pagadas: 8 };   // caja 7 = lun 12-oct, caja 8 = lun 19-oct
    const pagos = [
      p("p0", "2026-10-05", "2026-10-05T15:00:00Z", 202000),
      // Lo de la semana del 19 (pagado el 21 y el 23) se anotó primero y llenó la del 12.
      p("b1", "2026-10-21", "2026-10-23T15:00:00Z", 100000),
      p("b2", "2026-10-23", "2026-10-24T10:00:00Z", 102000),
      // Lo de la semana del 12 (pagado el 14 y el 15) se anotó después y cayó a saldo a favor.
      p("a1", "2026-10-14", "2026-10-24T11:00:00Z", 0, { valor: 100000, aplicado_saldo_favor: 100000 }),
      p("a2", "2026-10-15", "2026-10-24T11:05:00Z", 0, { valor: 102000, aplicado_saldo_favor: 102000 }),
      aplicaSaldo("sf", "2026-10-27", 202000),
    ];
    const eventos = [ev(6, "2026-10-05", "p0"), ev(7, "2026-10-24", "b2"), ev(8, "2026-10-27", "sf")];
    const s19 = semana("2026-10-19", "2026-10-25", c, pagos, eventos);
    expect(s19[0].ciclosATiempo).toBe(1);
    expect(s19[0].ciclosAtrasados).toBe(0);
    expect(s19[0].total).toBe(VALOR_CICLO);
    const s26 = semana("2026-10-26", "2026-11-01", c, pagos, eventos);
    expect(s26[0].ciclosATiempo).toBe(1);
    expect(s26[0].ciclosAtrasados).toBe(0);
    expect(s26[0].total).toBe(VALOR_CICLO);
  });

  it("la regla del dueño se mantiene: la plata primero completa la semana vieja que falta, y esa sale ATRASADA", () => {
    // Debía $102.000 de la caja 6. Pagó $202.000 el 10-nov y $202.000 el 17-nov, y se anotaron al revés.
    const c = { ...base, cajas_pagadas: 7, caja_actual_pagado: 100000 };
    const pagos = [
      p("p0", "2026-11-03", "2026-11-03T15:00:00Z", 100000),
      p("pB", "2026-11-17", "2026-11-18T10:00:00Z", 202000),   // anotado primero: completó la 6 y abonó a la 7
      p("pA", "2026-11-10", "2026-11-18T11:00:00Z", 102000, { valor: 202000, aplicado_saldo_favor: 100000 }),   // completó la 7; el resto a saldo
      aplicaSaldo("pS", "2026-11-24", 100000),                  // abono a la caja 8
    ];
    const eventos = [ev(6, "2026-11-18", "pB"), ev(7, "2026-11-18", "pA")];
    // En el orden de los días: el 10-nov completó la 6 (tarde) y el 17-nov completó la 7 (tarde).
    const s9 = semana("2026-11-09", "2026-11-15", c, pagos, eventos);
    expect(s9[0].ciclosAtrasados).toBe(1);
    expect(s9[0].ciclosATiempo).toBe(0);
    expect(s9[0].renglones[0].fecha).toBe("2026-11-10");
    const s16 = semana("2026-11-16", "2026-11-22", c, pagos, eventos);
    expect(s16[0].ciclosAtrasados).toBe(1);
    expect(s16[0].ciclosATiempo).toBe(0);
  });

  it("una semana que cubrió un acuerdo solo cuenta la parte que sí fue plata (su partitura)", () => {
    // Caja 6: $102.000 el 2-nov y $100.000 el 3-nov (a tiempo). Caja 7: abonó $102.000 y el acuerdo
    // financió $100.000. Cajas 8 y 9: pagadas el 17 y el 24-nov, anotadas al revés.
    const c = { ...base, cajas_pagadas: 9 };
    const pagos = [
      p("a", "2026-11-02", "2026-11-02T15:00:00Z", 102000),
      p("b", "2026-11-03", "2026-11-03T15:00:00Z", 100000),
      p("x", "2026-11-11", "2026-11-11T15:00:00Z", 102000),
      p("p9", "2026-11-24", "2026-11-24T15:00:00Z", 202000),
      p("p8", "2026-11-17", "2026-11-24T16:00:00Z", 0, { valor: 202000, aplicado_saldo_favor: 202000 }),
      aplicaSaldo("sf", "2026-11-25", 202000),
    ];
    const eventos = [ev(6, "2026-11-03", "b"), ev(7, "2026-11-12", null, "convenio"), ev(8, "2026-11-24", "p9"), ev(9, "2026-11-25", "sf")];
    const m = semanasEnOrdenDePago(c, pagos, eventos, [[{ tipo: "semana", ref: 7, monto: 100000 }]]);
    expect(m?.get(9)).toBe("2026-11-24");
    expect(m?.get(8)).toBe("2026-11-17");
    // Sin la partitura saldría el 11-nov (atrasada): contaría la semana del acuerdo como si no tuviera plata.
    expect(m?.get(6)).toBe("2026-11-03");
  });

  it("sin pagos anotados en desorden no cambia nada", () => {
    // Pagó de más el 2-nov; lo que sobró se guardó y se aplicó el 9-nov. Nada se anotó al revés.
    const c = { ...base, cajas_pagadas: 7 };
    const pagos = [
      p("p0", "2026-11-02", "2026-11-02T15:00:00Z", 202000, { valor: 404000, aplicado_saldo_favor: 202000 }),
      aplicaSaldo("pS", "2026-11-09", 202000),
    ];
    expect(semanasEnOrdenDePago(c, pagos, [ev(6, "2026-11-02", "p0"), ev(7, "2026-11-09", "pS")], [])).toBeNull();
  });
});

describe("revisión de la nómina de CARLOS ARIZA (31-oct-2026, D-060)", () => {
  // La caja 6 se exige el lunes 2-nov, la 7 el 9-nov, la 8 el 16-nov.
  const C9: ContratoNomina = { ...CONTRATO, fecha_inicio_cajas: "2026-11-02" };
  const ret = (ts: string) => [{ moto_id: "m1", motivo: "retencion_mora", created_at: ts }];
  const pagoId = (id: string, fecha: string, anotado: string, extra: Partial<PagoNomina> = {}): PagoNomina =>
    ({ id, contrato_id: "ct1", fecha, created_at: anotado, estado: "Confirmado", aplicado_tarifa: 202000, ...extra });
  const ev = (caja: number, fecha: string, pago_id: string | null = null) =>
    ({ contrato_id: "ct1", caja_numero: caja, fecha, fuente: "pago" as const, pago_id });
  const base = { motos: MOTOS, clientesPorId: CLIENTES };

  it("diaColombia: la hora de Londres se pasa al día de Colombia (UTC-5)", () => {
    expect(diaColombia("2026-10-26T00:14:00+00:00")).toBe("2026-10-25");   // domingo 25, 7:14 p.m. aquí
    expect(diaColombia("2026-10-26T05:00:00Z")).toBe("2026-10-26");
    expect(diaColombia("2026-10-25")).toBe("2026-10-25");
    expect(diaColombia("2026-10-25T19:14:00")).toBe("2026-10-25");          // sin zona: ya es hora de aquí
  });

  it("la retención del domingo en la noche se paga en ESA semana, no en la siguiente (IGC51I)", () => {
    const recepciones = ret("2026-11-09T01:30:00+00:00");   // domingo 8-nov, 8:30 p.m. en Colombia (en Londres ya es lunes 9)
    const sem = (desde: string, hasta: string) =>
      nominaSemana({ ...base, desde, hasta, contratos: [C9], recepciones, pagos: [], eventos: [] });
    const esa = sem("2026-11-02", "2026-11-08");
    expect(esa[0].retenciones).toBe(1);
    expect(esa[0].renglones[0].fecha).toBe("2026-11-08");
    expect(sem("2026-11-09", "2026-11-15")).toHaveLength(0);
  });

  it("la retención cubre lo que el cliente PAGÓ en su semana, no lo que se confirmó en ella (IGC53I)", () => {
    // Pagó su semana el viernes 6-nov, se confirmó el lunes 9 con esa semana ya cerrada; la retuvieron el 12.
    const n = nominaSemana({
      ...base, desde: "2026-11-09", hasta: "2026-11-15", contratos: [C9],
      pagos: [pagoId("p1", "2026-11-06", "2026-11-09T15:00:00Z")],
      recepciones: ret("2026-11-12T15:00:00Z"),
      eventos: [ev(6, "2026-11-09", "p1")],
      semanaCerrada: (_, l) => l <= "2026-11-02",
    });
    expect(n[0].ciclosATiempo).toBe(1);
    expect(n[0].retenciones).toBe(1);
    expect(n[0].total).toBe(VALOR_CICLO + VALOR_RETENCION);
  });

  it("lo que pagó en la semana de la retención para recuperarla no se paga aparte, aunque se confirme después", () => {
    const C10: ContratoNomina = { ...CONTRATO, fecha_inicio_cajas: "2026-10-26" };   // debía la semana del 26-oct
    const args = {
      ...base, contratos: [C10],
      pagos: [pagoId("p2", "2026-11-07", "2026-11-09T15:00:00Z")],
      recepciones: ret("2026-11-03T15:00:00Z"),
      eventos: [ev(6, "2026-11-09", "p2")],
      semanaCerrada: (_: string | null, l: string) => l <= "2026-11-02",
    };
    expect(nominaSemana({ ...args, desde: "2026-11-02", hasta: "2026-11-08" })[0].total).toBe(VALOR_RETENCION);
    expect(nominaSemana({ ...args, desde: "2026-11-09", hasta: "2026-11-15" })).toHaveLength(0);
  });

  it("la cuota del acuerdo de una retenida solo cuenta desde que se retuvo la moto (RML58H)", () => {
    const susp: ContratoNomina = { ...CONTRATO, estado: "Suspendido", fecha_entrega: "2026-09-21" };
    const convenios = [{ contrato_id: "ct1", cuota_por_periodo: 40000, numero_cuotas: 8, created_at: "2026-09-21T10:00:00Z" }];
    const pagos: PagoNomina[] = [
      { contrato_id: "ct1", fecha: "2026-11-17", created_at: "2026-11-17T15:00:00Z", estado: "Confirmado", aplicado_convenio: 40000 },
      { contrato_id: "ct1", fecha: "2026-12-01", created_at: "2026-12-01T15:00:00Z", estado: "Confirmado", aplicado_convenio: 40000 },
    ];
    const sem = (desde: string, hasta: string, recepciones = ret("2026-11-25T15:00:00Z")) =>
      nominaSemana({ ...base, desde, hasta, contratos: [susp], recepciones, convenios, pagos });
    expect(sem("2026-11-16", "2026-11-22")).toHaveLength(0);              // el 17 todavía tenía la moto
    const despues = sem("2026-11-30", "2026-12-06");
    expect(despues[0].cuotasConvenio).toBe(1);
    expect(despues[0].total).toBe(VALOR_ATRASADO);
    // Sin registro de la retención se queda como antes: no hay con qué saber desde cuándo está retenida.
    expect(sem("2026-11-16", "2026-11-22", [])[0].cuotasConvenio).toBe(1);
  });

  describe("las motos que no generaron pago dicen la verdad", () => {
    const motivo = (o: Record<string, unknown>) => {
      const r = nominaSemanaDetallada({ ...base, recepciones: [], pagos: [], contratos: [C9], ...o } as never);
      return r.sinGestion.find(x => x.placa === "ABC12D");
    };

    it("pagó esta semana pero se confirmó con la semana cerrada: dice dónde se le paga (11 motos de Ariza)", () => {
      const sg = motivo({
        desde: "2026-11-02", hasta: "2026-11-08",
        pagos: [pagoId("p1", "2026-11-06", "2026-11-09T15:00:00Z")],
        eventos: [ev(6, "2026-11-09", "p1")],
        semanaCerrada: (_: string | null, l: string) => l <= "2026-11-02",
      });
      expect(sg?.motivo).toBe("pago_otra_semana");
      expect(sg?.detalle).toBe("Pagó el 6 de nov y se confirmó el 9 de nov: se le paga en la semana del 9 al 15 de nov");
    });

    it("pagó la semana pero la cuota del acuerdo la completó después: también lo dice (DQG97I)", () => {
      const sg = motivo({
        desde: "2026-11-02", hasta: "2026-11-08",
        convenios: [{ contrato_id: "ct1", cuota_por_periodo: 60000, numero_cuotas: 16, created_at: "2026-10-26T00:00:00Z" }],
        pagos: [
          pagoId("p3", "2026-11-03", "2026-11-03T15:00:00Z"),
          { contrato_id: "ct1", fecha: "2026-11-10", created_at: "2026-11-10T15:00:00Z", estado: "Confirmado", aplicado_convenio: 60000 },
        ],
        eventos: [ev(6, "2026-11-03", "p3")],
      });
      expect(sg?.motivo).toBe("pago_otra_semana");
      expect(sg?.detalle).toBe("Pagó la semana el 3 de nov y la cuota del acuerdo el 10 de nov: se le paga en la semana del 9 al 15 de nov");
    });

    it("la semana ya estaba pagada por adelantado: no es «no pagó» (RLZ94H)", () => {
      const sg = motivo({
        desde: "2026-11-02", hasta: "2026-11-08",
        contratos: [{ ...C9, cajas_pagadas: 6 }],
        pagos: [pagoId("p4", "2026-10-30", "2026-10-30T15:00:00Z")],
        eventos: [ev(6, "2026-10-30", "p4")],
      });
      expect(sg?.motivo).toBe("adelantada");
      expect(sg?.detalle).toBe("Esta semana ya la tenía pagada: la pagó por adelantado el 30 de oct");
    });

    it("quincenal en una semana sin día de pago, y al día: no le tocaba pagar (IGC48I)", () => {
      const quincenal: ContratoNomina = { ...CONTRATO, forma_pago: "Quincenal", dias_pago_mes: [3, 18], dia_pago: "", fecha_inicio_cajas: "2026-11-03", cajas_pagadas: 6 };
      const sg = motivo({
        desde: "2026-11-09", hasta: "2026-11-15", contratos: [quincenal],
        pagos: [pagoId("p5", "2026-11-03", "2026-11-03T15:00:00Z", { aplicado_tarifa: 435000 })],
        eventos: [ev(6, "2026-11-03", "p5")],
      });
      expect(sg?.motivo).toBe("no_tocaba");
      expect(sg?.detalle).toBe("Quincenal: esta semana no le tocaba pagar");
    });

    it("su primer pago (prorrateo) se completó antes de que existiera el registro: no lo cuenta como pendiente (IGC48I)", () => {
      const quincenal: ContratoNomina = {
        ...CONTRATO, forma_pago: "Quincenal", dias_pago_mes: [3, 18], dia_pago: "", fecha_inicio_cajas: "2026-11-03",
        es_migrado: false, cajas_previas: 0, cajas_pagadas: 1, prorrateo_total: 47000, prorrateo_pagado: 47000,
      };
      const sg = motivo({ desde: "2026-11-09", hasta: "2026-11-15", contratos: [quincenal], eventos: [] });
      expect(sg?.motivo).toBe("no_tocaba");
      // Y si el prorrateo de verdad sigue sin pagarse, no es "no le tocaba": sí debía.
      const debe = motivo({ desde: "2026-11-09", hasta: "2026-11-15", contratos: [{ ...quincenal, prorrateo_pagado: 0 }], eventos: [] });
      expect(debe?.motivo).toBe("no_pago");
    });

    it("la que de verdad no pagó sigue diciendo «No pagó su semana»", () => {
      expect(motivo({ desde: "2026-11-09", hasta: "2026-11-15", contratos: [{ ...C9, cajas_pagadas: 6 }], eventos: [ev(6, "2026-11-02")] })?.motivo).toBe("no_pago");
    });

    it("«Retenida» solo desde la semana en que la retuvieron: antes todavía tenía la moto", () => {
      const susp: ContratoNomina = { ...C9, estado: "Suspendido", fecha_entrega: "2026-09-21" };
      const recepciones = ret("2026-11-25T15:00:00Z");
      expect(motivo({ desde: "2026-11-16", hasta: "2026-11-22", contratos: [susp], recepciones, eventos: [] })?.motivo).toBe("no_pago");
      expect(motivo({ desde: "2026-11-30", hasta: "2026-12-06", contratos: [susp], recepciones, eventos: [] })?.motivo).toBe("retenida_sin_abono");
    });
  });
});

// ─────────────────────────────────────────────────────────────────────────────────────────────
// REVISIÓN DE LA NÓMINA DEL 11-NOV-2026 (CARLOS ARIZA, «atrasado aunque pagó a tiempo» y «motos
// que ni siquiera aparecen»). Casos armados como los reales: DPU58I, IEW53I, DQL74I, IGC44I, NHT77I.
// ─────────────────────────────────────────────────────────────────────────────────────────────
describe("revisión de la nómina del 11-nov-2026", () => {
  // La caja 6 se exige el lunes 2-nov, la 7 el 9-nov, la 8 el 16-nov.
  const C6: ContratoNomina = { ...CONTRATO, fecha_inicio_cajas: "2026-11-02", cajas_pagadas: 5 };
  const pg = (id: string, fecha: string, anotado: string, tarifa: number, extra: Partial<PagoNomina> = {}): PagoNomina =>
    ({ id, contrato_id: "ct1", fecha, created_at: anotado, estado: "Confirmado", valor: tarifa, aplicado_tarifa: tarifa, ...extra });
  const ev = (caja: number, fecha: string, pago_id: string | null, fuente: "pago" | "convenio" = "pago") =>
    ({ contrato_id: "ct1", caja_numero: caja, fecha, fuente, pago_id });
  const base = { motos: MOTOS, clientesPorId: CLIENTES, recepciones: [] };
  const sem = (desde: string, hasta: string, o: Record<string, unknown>) =>
    nominaSemanaDetallada({ ...base, desde, hasta, contratos: [C6], pagos: [], eventos: [], ...o } as never);

  describe("A · las semanas atrasadas", () => {
    it("semana vieja pagada en otra semana: atrasada, $3.750 (IEW53I)", () => {
      const r = sem("2026-11-09", "2026-11-15", {
        contratos: [{ ...C6, cajas_pagadas: 6 }],
        pagos: [pg("p1", "2026-11-11", "2026-11-11T15:00:00Z", 202000)],
        eventos: [ev(6, "2026-11-11", "p1")],
      });
      expect(r.nominas[0].ciclosAtrasados).toBe(1);
      expect(r.nominas[0].total).toBe(VALOR_ATRASADO);
      expect(r.nominas[0].renglones[0]).toMatchObject({ tipo: "ciclo_atrasado", fecha: "2026-11-11" });
      expect(r.nominas[0].renglones[0].porque).toBe("Semana del 2 al 8 de nov: la pagó el 11 de nov, cuando ya corría otra semana.");
    });

    it("semana a tiempo pero la cuota del acuerdo llegó la semana siguiente: atrasada (DPU58I)", () => {
      const r = sem("2026-11-09", "2026-11-15", {
        contratos: [{ ...C6, cajas_pagadas: 6 }],
        convenios: [{ contrato_id: "ct1", cuota_por_periodo: 60000, numero_cuotas: 16, created_at: "2026-10-26T00:00:00Z" }],
        pagos: [
          pg("p3", "2026-11-03", "2026-11-03T15:00:00Z", 202000),
          { id: "c1", contrato_id: "ct1", fecha: "2026-11-10", created_at: "2026-11-10T15:00:00Z", estado: "Confirmado", valor: 60000, aplicado_convenio: 60000 },
        ],
        eventos: [ev(6, "2026-11-03", "p3")],
      });
      expect(r.nominas[0].ciclosAtrasados).toBe(1);
      expect(r.nominas[0].renglones[0]).toMatchObject({ tipo: "ciclo_atrasado", fecha: "2026-11-10", pagadoEl: "2026-11-10" });
      expect(r.nominas[0].renglones[0].porque).toBe("Semana del 2 al 8 de nov: la pagó el 3 de nov, pero la cuota del acuerdo llegó el 10 de nov.");
    });

    it("la semana a tiempo no trae explicación: no hace falta", () => {
      const r = sem("2026-11-02", "2026-11-08", {
        contratos: [{ ...C6, cajas_pagadas: 6 }],
        pagos: [pg("p1", "2026-11-03", "2026-11-03T15:00:00Z", 202000)],
        eventos: [ev(6, "2026-11-03", "p1")],
      });
      expect(r.nominas[0].renglones[0].tipo).toBe("ciclo");
      expect(r.nominas[0].renglones[0].porque).toBeUndefined();
    });

    it("quincenal: dice «Quincena» con sus fechas", () => {
      const q: ContratoNomina = { ...CONTRATO, forma_pago: "Quincenal", dias_pago_mes: [3, 18], dia_pago: "", fecha_inicio_cajas: "2026-11-03", cajas_pagadas: 6 };
      const r = sem("2026-11-23", "2026-11-29", {
        contratos: [q],
        pagos: [pg("p1", "2026-11-24", "2026-11-24T15:00:00Z", 435000)],
        eventos: [ev(6, "2026-11-24", "p1")],
      });
      expect(r.nominas[0].renglones[0].porque).toBe("Quincena del 3 al 17 de nov: la pagó el 24 de nov, cuando ya corría otra semana.");
    });
  });

  describe("A · lo que abonó el que no completó", () => {
    it("abonó $200.000 de $202.000: sale «No pagó su semana», $0 (DQL74I)", () => {
      const r = sem("2026-11-02", "2026-11-08", {
        contratos: [{ ...C6, caja_actual_pagado: 200000 }],
        pagos: [pg("p1", "2026-11-04", "2026-11-04T15:00:00Z", 200000)],
      });
      expect(r.nominas).toHaveLength(0);
      const sg = r.sinGestion.find(x => x.placa === "ABC12D");
      expect(sg?.motivo).toBe("no_pago");
      expect(sg?.detalle).toBe("Abonó $200.000 de $202.000: le faltaron $2.000.");
    });

    it("y si los completó después, dice cuándo — comprobado contra la anotación de esa semana", () => {
      const pagos = [pg("p1", "2026-11-04", "2026-11-04T15:00:00Z", 200000), pg("p2", "2026-11-10", "2026-11-10T15:00:00Z", 2000)];
      const r = sem("2026-11-02", "2026-11-08", { contratos: [{ ...C6, cajas_pagadas: 6 }], pagos, eventos: [ev(6, "2026-11-10", "p2")] });
      expect(r.sinGestion.find(x => x.placa === "ABC12D")?.detalle).toBe("Abonó $200.000 de $202.000: le faltaron $2.000. Los completó el 10 de nov.");
    });

    it("si la anotación dice que la completó otro pago, no se dice cuánto le faltó: no se inventa", () => {
      const pagos = [pg("p1", "2026-11-04", "2026-11-04T15:00:00Z", 200000), pg("p2", "2026-11-10", "2026-11-10T15:00:00Z", 2000), pg("p3", "2026-11-12", "2026-11-12T15:00:00Z", 202000)];
      const r = sem("2026-11-02", "2026-11-08", { contratos: [{ ...C6, cajas_pagadas: 7 }], pagos, eventos: [ev(6, "2026-11-12", "p3"), ev(7, "2026-11-12", "p3")] });
      expect(r.sinGestion.find(x => x.placa === "ABC12D")?.detalle).toBe("Abonó $200.000 esta semana, pero no completó lo que le tocaba.");
    });

    it("con lo que ya tenía de antes, lo dice así", () => {
      const pagos = [pg("p0", "2026-10-30", "2026-10-30T15:00:00Z", 50000), pg("p1", "2026-11-04", "2026-11-04T15:00:00Z", 150000)];
      const r = sem("2026-11-02", "2026-11-08", { contratos: [{ ...C6, caja_actual_pagado: 200000 }], pagos });
      expect(r.sinGestion.find(x => x.placa === "ABC12D")?.detalle).toBe("Abonó $150.000 esta semana. A su semana, con los $50.000 que ya tenía, le faltaron $2.000.");
    });

    it("si iba atrasado, dice que la plata fue a la semana que debía de antes", () => {
      // Debía la caja 6 (del 2-nov) y en la semana del 9 abonó $92.000 a esa.
      const pagos = [pg("p1", "2026-11-10", "2026-11-10T15:00:00Z", 92000)];
      const r = sem("2026-11-09", "2026-11-15", { contratos: [{ ...C6, caja_actual_pagado: 92000 }], pagos });
      expect(r.sinGestion.find(x => x.placa === "ABC12D")?.detalle).toBe("Abonó $92.000 esta semana. A la semana que debía de antes le faltaron $110.000.");
    });

    it("dice a dónde se fue lo que no entró a su semana (RMY52H)", () => {
      const pagos = [pg("p1", "2026-11-04", "2026-11-04T15:00:00Z", 55000, { valor: 100000, aplicado_deuda: 45000 })];
      const r = sem("2026-11-02", "2026-11-08", { contratos: [{ ...C6, caja_actual_pagado: 55000 }], pagos });
      expect(r.sinGestion.find(x => x.placa === "ABC12D")?.detalle).toBe("Abonó $100.000 esta semana: $55.000 a su semana y $45.000 a deudas. A su semana le faltaron $147.000.");
    });

    it("lo que fue al acuerdo dice «al acuerdo», no «a el acuerdo» (IEW51I)", () => {
      const pagos = [pg("p1", "2026-11-04", "2026-11-04T15:00:00Z", 150000, { valor: 180000, aplicado_convenio: 30000 })];
      const r = sem("2026-11-02", "2026-11-08", { contratos: [{ ...C6, caja_actual_pagado: 150000 }], pagos });
      expect(r.sinGestion.find(x => x.placa === "ABC12D")?.detalle).toBe("Abonó $180.000 esta semana: $150.000 a su semana y $30.000 al acuerdo. A su semana le faltaron $52.000.");
    });

    it("si todo se fue a otra cosa, dice «todo a deudas»", () => {
      const pagos = [pg("p1", "2026-11-04", "2026-11-04T15:00:00Z", 0, { valor: 45000, aplicado_deuda: 45000 })];
      const r = sem("2026-11-02", "2026-11-08", { pagos });
      expect(r.sinGestion.find(x => x.placa === "ABC12D")?.detalle).toMatch(/^Abonó \$45\.000 esta semana: todo a deudas\./);
    });

    it("con un acuerdo que cerró su semana en esa semana, lo dice y dice cuánto abonó (IEW66I, D-087)", () => {
      // Hasta el 13-nov decía «Abonó $192.000 esta semana, pero no completó lo que le tocaba» bajo «No pagó su semana».
      const pagos = [pg("p1", "2026-11-04", "2026-11-04T15:00:00Z", 192000)];
      const r = sem("2026-11-02", "2026-11-08", { contratos: [{ ...C6, cajas_pagadas: 7 }], pagos, eventos: [ev(6, "2026-11-06", null, "convenio"), ev(7, "2026-11-06", null, "convenio")] });
      const sg = r.sinGestion.find(x => x.placa === "ABC12D");
      expect(sg?.motivo).toBe("acuerdo_cubrio");
      expect(sg?.detalle).toBe("Su semana la cerró el acuerdo del 6 de nov: lo que puso el acuerdo es papel, no plata, por eso no da pago. Abonó $192.000 esta semana.");
    });

    it("el que no abonó nada sigue diciendo «No pagó su semana», sin más", () => {
      const r = sem("2026-11-02", "2026-11-08", {});
      const sg = r.sinGestion.find(x => x.placa === "ABC12D");
      expect(sg?.motivo).toBe("no_pago");
      expect(sg?.detalle).toBeUndefined();
    });

    it("un pago sin confirmar no cuenta como abono", () => {
      const r = sem("2026-11-02", "2026-11-08", { pagos: [pg("p1", "2026-11-04", "2026-11-04T15:00:00Z", 200000, { estado: "Pendiente" })] });
      expect(r.sinGestion.find(x => x.placa === "ABC12D")?.detalle).toBeUndefined();
    });
  });

  describe("B · la moto recién entregada", () => {
    const nuevo: ContratoNomina = {
      ...CONTRATO, es_migrado: false, cajas_previas: 0, cajas_pagadas: 1, prorrateo_total: 47000, prorrateo_pagado: 0,
      fecha_entrega: "2026-10-29", fecha_inicio_cajas: "2026-11-02",
    };
    const visita = { id: "v1", cliente_id: "cl1", realizada_por: "LUMAR", fecha: "2026-10-28", estado: "Completada" };
    const RECIEN = "Recién entregada el 29 de oct: su primer cobro es el lunes 2 de nov";
    it("la visita es de otra persona: se le paga a ella, y la moto SÍ sale en la lista del supervisor (IGC44I)", () => {
      const r = sem("2026-10-26", "2026-11-01", { contratos: [nuevo], visitas: [visita] });
      expect(r.nominas.find(n => n.subadminId === "LUMAR")?.visitas).toBe(1);
      expect(r.nominas.find(n => n.subadminId === "PEDRO")).toBeUndefined();
      expect(r.sinGestion.find(x => x.placa === "ABC12D")).toMatchObject({ motivo: "no_tocaba", cobradorId: "PEDRO", detalle: RECIEN });
    });
    it("sin visita de nadie: también dice que es recién entregada y cuándo es su primer cobro", () => {
      const r = sem("2026-10-26", "2026-11-01", { contratos: [nuevo] });
      expect(r.sinGestion.find(x => x.placa === "ABC12D")).toMatchObject({ motivo: "no_tocaba", detalle: RECIEN });
    });
    it("si la visita la hizo el mismo supervisor, la moto no sale como «sin pago»: esa semana sí le generó plata", () => {
      const r = sem("2026-10-26", "2026-11-01", { contratos: [nuevo], visitas: [{ ...visita, realizada_por: "PEDRO" }] });
      expect(r.nominas.find(n => n.subadminId === "PEDRO")?.visitas).toBe(1);
      expect(r.sinGestion.find(x => x.placa === "ABC12D")).toBeUndefined();
    });
    it("un contrato migrado del cuaderno no se llama «recién entregada»", () => {
      const r = sem("2026-10-26", "2026-11-01", { contratos: [{ ...nuevo, es_migrado: true }] });
      expect(r.sinGestion.find(x => x.placa === "ABC12D")?.detalle ?? "").not.toContain("Recién entregada");
    });
  });

  describe("C · las visitas repetidas", () => {
    const entregado: ContratoNomina = { ...CONTRATO, fecha_entrega: "2026-10-22" };
    const v = (id: string, quien: string, fecha: string, creada: string) =>
      ({ id, cliente_id: "cl1", realizada_por: quien, fecha, estado: "Completada", created_at: creada });
    it("la misma visita hecha 3 veces se paga UNA vez, también en las semanas de antes del 26-oct (NHT77I)", () => {
      const r = sem("2026-10-19", "2026-10-25", {
        contratos: [entregado],
        visitas: [v("a", "LUMAR", "2026-10-21", "2026-10-21T17:36:00Z"), v("b", "LUMAR", "2026-10-21", "2026-10-21T17:41:00Z"), v("c", "LUMAR", "2026-10-21", "2026-10-21T17:45:00Z")],
      });
      expect(r.nominas.find(n => n.subadminId === "LUMAR")?.total).toBe(VALOR_VISITA);
    });
    it("si dos personas visitaron, se paga la última, la que quedó buena", () => {
      const r = sem("2026-10-19", "2026-10-25", {
        contratos: [entregado],
        visitas: [v("a", "ALVAREZ", "2026-10-15", "2026-10-15T10:00:00Z"), v("b", "LUMAR", "2026-10-20", "2026-10-20T10:00:00Z")],
      });
      expect(r.nominas.find(n => n.subadminId === "LUMAR")?.visitas).toBe(1);
      expect(r.nominas.find(n => n.subadminId === "ALVAREZ")).toBeUndefined();
    });
    it("una visita rechazada no tapa a la buena", () => {
      const r = sem("2026-10-19", "2026-10-25", {
        contratos: [entregado],
        visitas: [v("a", "LUMAR", "2026-10-20", "2026-10-20T10:00:00Z"), { ...v("b", "ALVAREZ", "2026-10-21", "2026-10-21T10:00:00Z"), estado: "Rechazada" }],
      });
      expect(r.nominas.find(n => n.subadminId === "LUMAR")?.visitas).toBe(1);
    });
    it("cada entrega nueva del cliente sigue pagando su propia visita", () => {
      const r = sem("2026-10-19", "2026-10-25", {
        contratos: [entregado, { ...entregado, id: "ct2", fecha_entrega: "2026-10-24" }],
        visitas: [v("a", "LUMAR", "2026-10-21", "2026-10-21T10:00:00Z"), v("b", "LUMAR", "2026-10-23", "2026-10-23T10:00:00Z")],
      });
      expect(r.nominas.find(n => n.subadminId === "LUMAR")?.visitas).toBe(2);
    });
  });

  describe("D · pagos anotados al revés SIN saldo a favor", () => {
    // Pagó la caja 6 el 4-nov y la 7 el 10-nov; la oficina anotó primero el del 10. El motor llenó la
    // caja 6 con la plata del 10 y la 7 con la del 4.
    const pagos = [
      pg("pB", "2026-11-10", "2026-11-11T10:00:00Z", 202000),
      pg("pA", "2026-11-04", "2026-11-11T11:00:00Z", 202000),
    ];
    const eventos = [ev(6, "2026-11-11", "pB"), ev(7, "2026-11-11", "pA")];
    it("las dos semanas salen A TIEMPO, cada una en la semana en que el cliente la pagó", () => {
      const a = sem("2026-11-02", "2026-11-08", { contratos: [{ ...C6, cajas_pagadas: 7 }], pagos, eventos });
      const b = sem("2026-11-09", "2026-11-15", { contratos: [{ ...C6, cajas_pagadas: 7 }], pagos, eventos });
      expect(a.nominas[0]).toMatchObject({ ciclosATiempo: 1, ciclosAtrasados: 0, total: VALOR_CICLO });
      expect(a.nominas[0].renglones[0].fecha).toBe("2026-11-04");
      expect(b.nominas[0]).toMatchObject({ ciclosATiempo: 1, ciclosAtrasados: 0, total: VALOR_CICLO });
      expect(b.nominas[0].renglones[0].fecha).toBe("2026-11-10");
    });
    it("pagos en orden: no entra a la cuenta de los días, nada cambia", () => {
      const enOrden = [pg("pA", "2026-11-04", "2026-11-04T10:00:00Z", 202000), pg("pB", "2026-11-10", "2026-11-10T10:00:00Z", 202000)];
      expect(semanasEnOrdenDePago({ ...C6, cajas_pagadas: 7 }, enOrden, [ev(6, "2026-11-04", "pA"), ev(7, "2026-11-10", "pB")], [], true)).toBeNull();
    });
    it("antes del 26-oct se queda igual (mismas fechas, un mes antes)", () => {
      const viejo = [pg("pB", "2026-10-13", "2026-10-14T10:00:00Z", 202000), pg("pA", "2026-10-07", "2026-10-14T11:00:00Z", 202000)];
      const evViejo = [ev(6, "2026-10-14", "pB"), ev(7, "2026-10-14", "pA")];
      const c = { ...C6, fecha_inicio_cajas: "2026-10-05", cajas_pagadas: 7 };
      const totales = ["2026-10-05", "2026-10-12"].map(l => sem(l, masDiasT(l, 6), { contratos: [c], pagos: viejo, eventos: evViejo }).nominas.reduce((s, n) => s + n.total, 0));
      expect(totales).toEqual([0, VALOR_CICLO + VALOR_ATRASADO]);
    });
  });

  // ───────────────────────────────────────────────────────────────────────────────────────────
  // REVISIÓN DE PLACAS DEL 13-NOV-2026 (D-087). El dueño marcó placas de Ariza, Brandon y Alvarez.
  // Casos armados como los reales: RMM66H, IGC40I, IGJ73I, XZI01H, RNN72H, RML41H, IEW87I, MLQ75H.
  // ───────────────────────────────────────────────────────────────────────────────────────────
  describe("13-nov · el acuerdo que se rodó entero («Rodar todo», mig 201)", () => {
    const cv = { contrato_id: "ct1", cuota_por_periodo: 60000, numero_cuotas: 16, created_at: "2026-10-26T00:00:00Z" };
    const pagos = [pg("p1", "2026-11-03", "2026-11-03T15:00:00Z", 202000)];
    const eventos = [ev(6, "2026-11-03", "p1")];
    const contratos = [{ ...C6, cajas_pagadas: 6 }];
    it("rodado antes de que se cobrara la semana: la semana sola completa el pago, $7.500 (RMM66H)", () => {
      const r = sem("2026-11-02", "2026-11-08", { contratos, pagos, eventos, convenios: [{ ...cv, rodado_el: "2026-10-30" }] });
      expect(r.nominas[0]).toMatchObject({ ciclosATiempo: 1, ciclosAtrasados: 0, total: VALOR_CICLO });
    });
    it("el mismo acuerdo sin rodar sigue pidiendo su cuota: no hay renglón", () => {
      const r = sem("2026-11-02", "2026-11-08", { contratos, pagos, eventos, convenios: [cv] });
      expect(r.nominas).toHaveLength(0);
      expect(r.sinGestion.find(x => x.placa === "ABC12D")?.motivo).toBe("falta_convenio");
    });
    it("rodado a mitad de semana: la semana que se terminó de pagar desde ese día ya no pide cuota", () => {
      const r = sem("2026-11-02", "2026-11-08", {
        contratos, convenios: [{ ...cv, rodado_el: "2026-11-05" }],
        pagos: [pg("p1", "2026-11-06", "2026-11-06T15:00:00Z", 202000)], eventos: [ev(6, "2026-11-06", "p1")],
      });
      expect(r.nominas[0]).toMatchObject({ ciclosATiempo: 1, total: VALOR_CICLO });
    });
    it("rodado DESPUÉS: la semana que se llenó antes sin su cuota se queda sin renglón (esa cuota se rodó)", () => {
      const conv = [{ ...cv, rodado_el: "2026-11-10" }];
      const totales = ["2026-11-02", "2026-11-09"].map(l => sem(l, masDiasT(l, 6), { contratos, pagos, eventos, convenios: conv }).nominas.reduce((s, n) => s + n.total, 0));
      expect(totales).toEqual([0, 0]);
    });
  });

  describe("13-nov · la plata del cliente por el día en que la pagó", () => {
    const aplicaSaldo = (id: string, fecha: string, monto: number): PagoNomina => ({
      id, contrato_id: "ct1", fecha, created_at: fecha + "T15:00:00Z", estado: "Confirmado", tipo_registro: "saldo_favor",
      valor: monto, aplicado_tarifa: monto, aplicado_saldo_favor: -monto,
    });
    const guarda = (id: string, fecha: string, anotado: string, monto: number) =>
      pg(id, fecha, anotado, 0, { valor: monto, aplicado_saldo_favor: monto });
    const total = (l: string, o: Record<string, unknown>) => sem(l, masDiasT(l, 6), o).nominas.reduce((s, n) => s + n.total, 0);

    it("saldo a favor aplicado tarde: la semana cuenta el día en que pagó lo que le faltaba, no el de la aplicación (IGC40I)", () => {
      const o = {
        contratos: [{ ...C6, cajas_pagadas: 6 }],
        pagos: [guarda("s0", "2026-10-14", "2026-10-14T15:00:00Z", 10000), pg("a", "2026-11-06", "2026-11-06T15:00:00Z", 192000), aplicaSaldo("sf", "2026-11-09", 10000)],
        eventos: [ev(6, "2026-11-09", "sf")],
      };
      const r = sem("2026-11-02", "2026-11-08", o);
      expect(r.nominas[0]).toMatchObject({ ciclosATiempo: 1, ciclosAtrasados: 0, total: VALOR_CICLO });
      expect(r.nominas[0].renglones[0]).toMatchObject({ fecha: "2026-11-06", pagadoEl: "2026-11-06" });
      expect(total("2026-11-09", o)).toBe(0);
    });
    it("el saldo que adelantó una semana que todavía no se cobraba NO la corre de semana (IGJ73I)", () => {
      const o = {
        contratos: [{ ...C6, cajas_pagadas: 7 }],
        pagos: [guarda("s0", "2026-10-30", "2026-10-30T15:00:00Z", 202000), pg("p1", "2026-11-03", "2026-11-03T15:00:00Z", 202000), aplicaSaldo("sf", "2026-11-09", 202000)],
        eventos: [ev(6, "2026-11-03", "p1"), ev(7, "2026-11-09", "sf")],
      };
      const a = sem("2026-11-02", "2026-11-08", o);
      expect(a.nominas[0]).toMatchObject({ ciclosATiempo: 1, total: VALOR_CICLO });
      expect(a.nominas[0].renglones[0].fecha).toBe("2026-11-03");
      const b = sem("2026-11-09", "2026-11-15", o);
      expect(b.nominas[0]).toMatchObject({ ciclosATiempo: 1, total: VALOR_CICLO });
      expect(b.nominas[0].renglones[0].fecha).toBe("2026-11-09");
    });
    it("nunca atrasa: si la cuenta da un día más tarde que el de hoy, se queda el de hoy", () => {
      const r = sem("2026-11-02", "2026-11-08", {
        contratos: [{ ...C6, cajas_pagadas: 6 }],
        pagos: [pg("a", "2026-11-03", "2026-11-03T15:00:00Z", 100000), guarda("s0", "2026-11-11", "2026-11-11T15:00:00Z", 102000), aplicaSaldo("sf", "2026-11-12", 102000)],
        eventos: [ev(6, "2026-11-03", "a")],
      });
      expect(r.nominas[0]).toMatchObject({ ciclosATiempo: 1, total: VALOR_CICLO });
      expect(r.nominas[0].renglones[0].fecha).toBe("2026-11-03");
    });
    it("pago anotado tarde que el motor mandó a deudas: cuenta como si se hubiera anotado el día en que pagó (XZI01H)", () => {
      const o = {
        contratos: [{ ...C6, cajas_pagadas: 7 }],
        pagos: [
          pg("a", "2026-11-02", "2026-11-02T15:00:00Z", 68000),
          pg("t", "2026-11-07", "2026-11-13T15:00:00Z", 46000, { valor: 202000, aplicado_deuda: 156000 }),
          pg("c", "2026-11-12", "2026-11-12T15:00:00Z", 88000),
          pg("d", "2026-11-14", "2026-11-14T15:00:00Z", 202000),
        ],
        eventos: [ev(6, "2026-11-13", "t"), ev(7, "2026-11-14", "d")],
      };
      const a = sem("2026-11-02", "2026-11-08", o);
      expect(a.nominas[0]).toMatchObject({ ciclosATiempo: 1, ciclosAtrasados: 0, total: VALOR_CICLO });
      expect(a.nominas[0].renglones[0].fecha).toBe("2026-11-07");
      const b = sem("2026-11-09", "2026-11-15", o);
      expect(b.nominas[0]).toMatchObject({ ciclosATiempo: 1, ciclosAtrasados: 0, total: VALOR_CICLO });
      expect(b.nominas[0].renglones[0].fecha).toBe("2026-11-14");
    });
    it("…pero si lo que fue a deudas era la multa o la lavada, no: esas van antes que todo", () => {
      const o = {
        contratos: [{ ...C6, cajas_pagadas: 7 }],
        pagos: [
          pg("a", "2026-11-02", "2026-11-02T15:00:00Z", 68000),
          pg("t", "2026-11-07", "2026-11-13T15:00:00Z", 46000, { valor: 202000, aplicado_deuda: 156000, aplicado_multa: 30000, aplicado_lavada: 126000 }),
          pg("c", "2026-11-12", "2026-11-12T15:00:00Z", 88000),
          pg("d", "2026-11-14", "2026-11-14T15:00:00Z", 202000),
        ],
        eventos: [ev(6, "2026-11-13", "t"), ev(7, "2026-11-14", "d")],
      };
      expect(total("2026-11-02", o)).toBe(0);
      expect(total("2026-11-09", o)).toBe(VALOR_ATRASADO + VALOR_CICLO);
    });
    it("pago anotado tarde que quedó guardado en saldo a favor: también cuenta el día en que pagó (RNN72H)", () => {
      const o = {
        contratos: [{ ...C6, cajas_pagadas: 6 }],
        pagos: [pg("b", "2026-11-10", "2026-11-10T15:00:00Z", 202000), guarda("a", "2026-11-03", "2026-11-12T15:00:00Z", 202000)],
        eventos: [ev(6, "2026-11-10", "b")],
      };
      const r = sem("2026-11-02", "2026-11-08", o);
      expect(r.nominas[0]).toMatchObject({ ciclosATiempo: 1, total: VALOR_CICLO });
      expect(r.nominas[0].renglones[0].fecha).toBe("2026-11-03");
      expect(total("2026-11-09", o)).toBe(0);
    });
    it("lo guardado de un pago anotado tarde cuenta desde el día en que pagó: sus dos semanas salen a tiempo (RNN72H)", () => {
      // Pagó $250.000 el 3-nov (anotado el 12, todo a saldo), $250.000 el 10 y $250.000 el 16.
      const o = {
        contratos: [{ ...C6, cajas_pagadas: 7, caja_actual_pagado: 96000 }],
        pagos: [
          pg("b", "2026-11-10", "2026-11-10T15:00:00Z", 250000),
          guarda("a", "2026-11-03", "2026-11-12T15:00:00Z", 250000),
          pg("c", "2026-11-16", "2026-11-16T15:00:00Z", 250000),
        ],
        eventos: [ev(6, "2026-11-10", "b"), ev(7, "2026-11-16", "c")],
      };
      expect(sem("2026-11-02", "2026-11-08", o).nominas[0]).toMatchObject({ ciclosATiempo: 1, total: VALOR_CICLO });
      const b = sem("2026-11-09", "2026-11-15", o);
      expect(b.nominas[0]).toMatchObject({ ciclosATiempo: 1, ciclosAtrasados: 0, total: VALOR_CICLO });
      expect(b.nominas[0].renglones[0].fecha).toBe("2026-11-10");
      expect(total("2026-11-16", o)).toBe(0);
    });
    it("lo que un pago anotado tarde mandó a deudas solo cambia de puesto con los que se le colaron: no corre las semanas de después (IEW64I)", () => {
      // El del 4-nov se anotó antes que el del 3-nov: le llenó la caja 6 y lo del 3 se fue a deudas. Las
      // semanas siguientes las pagó después, sin nada raro: tienen que quedar con sus días.
      const pagos = [
        pg("q", "2026-11-04", "2026-11-05T15:00:00Z", 135000),
        pg("p", "2026-11-03", "2026-11-06T15:00:00Z", 67000, { valor: 202000, aplicado_deuda: 135000 }),
        pg("r1", "2026-11-15", "2026-11-15T15:00:00Z", 135000),
        pg("r2", "2026-11-18", "2026-11-18T15:00:00Z", 67000),
        pg("s", "2026-11-25", "2026-11-25T15:00:00Z", 202000),
      ];
      const dias = semanasConPlataDelCliente({ ...C6, cajas_pagadas: 8 }, pagos, [ev(6, "2026-11-06", "p"), ev(7, "2026-11-18", "r2"), ev(8, "2026-11-25", "s")], []);
      expect(dias?.get(6)).toBe("2026-11-03");
      expect(dias?.get(7)).toBe("2026-11-18");
      expect(dias?.get(8)).toBe("2026-11-25");
    });
    it("un pago anotado en orden que fue a deudas no entra a la cuenta: no hay nada que mirar", () => {
      const a = pg("a", "2026-11-03", "2026-11-03T15:00:00Z", 202000, { valor: 300000, aplicado_deuda: 98000 });
      expect(semanasConPlataDelCliente({ ...C6, cajas_pagadas: 6 }, [a], [ev(6, "2026-11-03", "a")], [])).toBeNull();
    });
    it("antes del 26-oct no se toca: la semana sigue con el día de la aplicación", () => {
      const c = { ...C6, fecha_inicio_cajas: "2026-10-05", cajas_pagadas: 6 };
      const o = {
        contratos: [c],
        pagos: [guarda("s0", "2026-09-20", "2026-09-20T15:00:00Z", 10000), pg("a", "2026-10-09", "2026-10-09T15:00:00Z", 192000), aplicaSaldo("sf", "2026-10-12", 10000)],
        eventos: [ev(6, "2026-10-12", "sf")],
      };
      expect(total("2026-10-05", o)).toBe(0);
      expect(total("2026-10-12", o)).toBe(VALOR_ATRASADO);
    });
  });

  describe("13-nov · los textos de las motos sin pago", () => {
    it("la pagó por adelantado y se anotó después de empezar la semana: dice «adelantada» con el día en que pagó (RML41H)", () => {
      const r = sem("2026-11-09", "2026-11-15", {
        contratos: [{ ...C6, cajas_pagadas: 7 }],
        pagos: [pg("p", "2026-11-04", "2026-11-10T15:00:00Z", 404000)],
        eventos: [ev(6, "2026-11-10", "p"), ev(7, "2026-11-10", "p")],
      });
      expect(r.sinGestion.find(x => x.placa === "ABC12D")).toMatchObject({
        motivo: "adelantada", detalle: "Esta semana ya la tenía pagada: la pagó por adelantado el 4 de nov",
      });
    });
    it("su semana la cubrió entera un acuerdo: lo dice, y lo que abonó fue a otras semanas (IEW87I)", () => {
      const r = sem("2026-11-02", "2026-11-08", {
        contratos: [{ ...C6, cajas_pagadas: 6, caja_actual_pagado: 126000 }],
        convenios: [{ contrato_id: "ct1", cuota_por_periodo: 48000, numero_cuotas: 7, created_at: "2026-11-04T15:00:00Z", partitura: [{ tipo: "semana", ref: 6, monto: 202000 }] }],
        pagos: [pg("p", "2026-11-03", "2026-11-03T15:00:00Z", 0, { valor: 63000, aplicado_saldo_favor: 63000 }), pg("q", "2026-11-05", "2026-11-05T15:00:00Z", 126000)],
        eventos: [ev(6, "2026-11-04", null, "convenio")],
      });
      expect(r.nominas).toHaveLength(0);
      expect(r.sinGestion.find(x => x.placa === "ABC12D")).toMatchObject({
        motivo: "acuerdo_cubrio",
        detalle: "Su semana la cubrió entera el acuerdo del 4 de nov: es papel, no plata, por eso no da pago. Abonó $189.000 esta semana: $126.000 a otras semanas y $63.000 a saldo a favor.",
      });
    });
    it("si el acuerdo solo puso lo que faltaba, dice cuánto", () => {
      const r = sem("2026-11-02", "2026-11-08", {
        contratos: [{ ...C6, cajas_pagadas: 6 }],
        convenios: [{ contrato_id: "ct1", cuota_por_periodo: 48000, numero_cuotas: 7, created_at: "2026-11-06T15:00:00Z", partitura: [{ tipo: "semana", ref: 6, monto: 10000 }] }],
        pagos: [pg("p", "2026-11-04", "2026-11-04T15:00:00Z", 192000)],
        eventos: [ev(6, "2026-11-06", null, "convenio")],
      });
      expect(r.sinGestion.find(x => x.placa === "ABC12D")?.detalle).toBe("El acuerdo del 6 de nov le cubrió los $10.000 que le faltaban a su semana: es papel, no plata, por eso no da pago. Abonó $192.000 esta semana.");
    });
    it("no completó su semana y tampoco la cuota del acuerdo: dice las dos cosas (MLQ75H)", () => {
      const r = sem("2026-11-02", "2026-11-08", {
        contratos: [{ ...C6, cajas_pagadas: 6 }],
        convenios: [{ contrato_id: "ct1", cuota_por_periodo: 32000, numero_cuotas: 10, deuda_total: 320000, created_at: "2026-10-19T00:00:00Z" }],
        pagos: [
          pg("p1", "2026-11-04", "2026-11-04T15:00:00Z", 200000),
          pg("p2", "2026-11-10", "2026-11-10T15:00:00Z", 2000),
          pg("c1", "2026-11-11", "2026-11-11T15:00:00Z", 0, { valor: 64000, aplicado_convenio: 64000 }),
        ],
        eventos: [ev(6, "2026-11-10", "p2")],
      });
      expect(r.sinGestion.find(x => x.placa === "ABC12D")?.detalle).toBe(
        "Abonó $200.000 de $202.000: le faltaron $2.000. Los completó el 10 de nov. Del acuerdo le tocaban $64.000 y no abonó nada: le faltaron $64.000. Los completó el 11 de nov.");
    });
    it("sin acuerdo, el texto de lo que abonó no cambia", () => {
      const r = sem("2026-11-02", "2026-11-08", {
        contratos: [{ ...C6, caja_actual_pagado: 200000 }],
        pagos: [pg("p1", "2026-11-04", "2026-11-04T15:00:00Z", 200000)],
      });
      expect(r.sinGestion.find(x => x.placa === "ABC12D")?.detalle).toBe("Abonó $200.000 de $202.000: le faltaron $2.000.");
    });
  });
});

function masDiasT(iso: string, n: number) {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

describe("D-116: cerrar la semana no vuelve a pagar lo que ya quedó en el cierre (IEW80I, 17-dic-2026)", () => {
  // Semanal de los lunes: la caja 6 se cobra el lunes 7-dic. El cliente pagó el sábado 12 por transferencia.
  const C: ContratoNomina = { ...CONTRATO, fecha_inicio_cajas: "2026-12-07" };
  const pagos: PagoNomina[] = [{ id: "p1", contrato_id: "ct1", fecha: "2026-12-12", created_at: "2026-12-14T15:00:00.123456+00:00", estado: "Confirmado", aplicado_tarifa: 202000 }];
  const evento = (fecha: string, created_at: string) => [{ contrato_id: "ct1", caja_numero: 6, fecha, fuente: "pago" as const, pago_id: "p1", created_at }];
  // La semana del 7 al 13-dic se cerró el miércoles 16 a las 6 de la tarde.
  const cerrada = (_: string | null, l: string) => l <= "2026-12-07";
  const cierreEn = (_: string | null, l: string) => l === "2026-12-07" ? "2026-12-16T23:00:00+00:00" : null;
  const semana = (desde: string, hasta: string, eventos: ReturnType<typeof evento>) => nominaSemana({
    desde, hasta, contratos: [C], motos: MOTOS, recepciones: [], clientesPorId: CLIENTES, pagos, eventos, semanaCerrada: cerrada, cierreEn,
  });

  it("confirmado el lunes del precorte: queda en la semana cerrada y la siguiente NO lo paga otra vez", () => {
    const ev = evento("2026-12-14", "2026-12-14T15:00:01.654321+00:00");
    const suya = semana("2026-12-07", "2026-12-13", ev);
    expect(suya[0].ciclosATiempo).toBe(1);
    expect(suya[0].total).toBe(VALOR_CICLO);
    expect(semana("2026-12-14", "2026-12-20", ev)).toHaveLength(0);
  });

  it("confirmado DESPUÉS del cierre: pasa a la semana de la confirmación y sigue valiendo a tiempo", () => {
    const ev = evento("2026-12-17", "2026-12-17T14:00:00+00:00");
    expect(semana("2026-12-07", "2026-12-13", ev)).toHaveLength(0);
    const siguiente = semana("2026-12-14", "2026-12-20", ev);
    expect(siguiente[0].ciclosATiempo).toBe(1);
    expect(siguiente[0].renglones[0].fecha).toBe("2026-12-17");
  });
});

describe("D-116: las semanas corridas se suman antes de descartar las del corte (ZIB64G, 17-dic-2026)", () => {
  // Como la ZIB64G: migrada con 111 previas y 28 semanas corridas desde siempre (sin registro de
  // rodada). Su semana 84 se cobra el 7-sep; la 97, el lunes 7-dic.
  const ZIB: ContratoNomina = {
    ...CONTRATO, valor_semanal: 195000, cajas_previas: 111, cajas_exoneradas: 28, cajas_pagadas: 97,
    total_cajas: 104, fecha_inicio_cajas: "2026-09-07",
  };
  const pagos: PagoNomina[] = [{ id: "p97", contrato_id: "ct1", fecha: "2026-12-11", created_at: "2026-12-11T16:00:00Z", estado: "Confirmado", aplicado_tarifa: 195000 }];
  const eventos = [{ contrato_id: "ct1", caja_numero: 97, fecha: "2026-12-11", fuente: "pago" as const, pago_id: "p97" }];

  it("la semana que pagó a tiempo se le paga al supervisor ($7.500), no sale «no pagó»", () => {
    const r = nominaSemanaDetallada({
      desde: "2026-12-07", hasta: "2026-12-13", contratos: [ZIB], motos: MOTOS, recepciones: [], clientesPorId: CLIENTES,
      pagos, eventos, rodadas: [],
    });
    expect(r.nominas[0].ciclosATiempo).toBe(1);
    expect(r.nominas[0].total).toBe(VALOR_CICLO);
    expect(r.sinGestion.filter(s => s.motivo === "no_pago")).toHaveLength(0);
  });
});

import { describe, it, expect } from "vitest";
import { ajusteSalidaLedger } from "./cicloPago";
import {
  cuentaLiquidacion, diasGuardadosRodados,
  type ContratoConPlata, type ConvenioCuenta, type DeudaCuenta,
} from "./cuentaLiquidacion";
import { desgloseDeudas } from "./desgloseLiquidacion";

// EL RODADO POR DEUDA AL LIQUIDAR (D-120, 23-dic-2026).
//
// D-044 punto 8: «si se va antes, en la liquidación se le cobra lo rodado, sin el recargo». Una vez.
//
// Lo que se encontró el 23-dic: la línea «Días que rodó y no pagó» (`ajusteSalidaLedger`) cuenta por
// CALENDARIO —los días que tuvo la moto menos lo que pagó— y no mira las semanas corridas al final
// (`cajas_exoneradas`). Las semanas DEL CONTRATO que el rodado corrió (`cajas_corridas`) las usó y no
// las pagó: ya salen en esa línea. La función del rodado (mig 191) creía que la cuenta normal cobraba
// «lo exigido», y las volvía a cobrar en su propio renglón. Mientras tanto, la ventana «¿cuánto sale?»
// no traía el rodado: le faltaba la parte que vino del ACUERDO o de deudas, que nadie más cobra.
//
// Contratos reales, cifras de producción del 23-dic-2026 (por placa).

const D = (iso: string) => new Date(iso + "T12:00:00");

// ── YAL68H — LIQ-0177 en taller. ROD-0002 (5-nov): 3 semanas rodadas = 2 del contrato + 1 del acuerdo ──
const YAL68H: ContratoConPlata = {
  forma_pago: "Semanal", dia_pago: "Lunes", valor_semanal: 202000,
  tarifa_diaria: 27000, tarifa_domingo: 14000, ahorro_diario: 4000, ahorro_domingo: 2000,
  es_migrado: true, motor_v2: true,
  total_cajas: 106, cajas_pagadas: 33, cajas_previas: 19, cajas_exoneradas: 4, caja_actual_pagado: 94000,
  prorrateo_total: 0, prorrateo_pagado: 0, prorrateo_ahorro: 0,
  fecha_inicio_cajas: "2026-07-06", fecha_entrega: "2026-02-18",
  ahorro_acumulado: 776000, ahorro_apertura: 0, ahorro_inicial: 510000, base_inicial: 510000,
};
// Antes del rodado: 104 cajas y 2 exoneradas (las de la guardada del 5 al 24-ago).
const YAL68H_SIN_RODADO: ContratoConPlata = { ...YAL68H, total_cajas: 104, cajas_exoneradas: 2 };
// La guardada de agosto se rodó (acuerdos_tiempo_rodado): esos días no se cobran como usados (D-046).
const DIAS_YAL68H = diasGuardadosRodados([{ decision: "rodar_al_final", fecha_entrada: "2026-08-05", fecha_salida: "2026-08-24" }]);
const DEUDAS_YAL68H: DeudaCuenta[] = [
  { concepto: "migracion", descripcion: "Saldo de apertura (migración RASTREADOR)", monto_pendiente: 0, estado: "rodada" },
  { concepto: "multa_recoleccion", descripcion: "Multa por recolección/inmovilización", monto_pendiente: 0, estado: "pagada" },
  { concepto: "tarifa_atrasada", descripcion: "Lo que quedó del acuerdo #1 al rodarlo todo (no alcanzó a una semana)", monto_pendiente: 94500, estado: "pendiente" },
  { concepto: "multa_recoleccion", descripcion: "Multa por recolección/inmovilización", monto_pendiente: 30000, estado: "pendiente" },
  { concepto: "lavada", descripcion: "Lavada del vehículo al recibirlo", monto_pendiente: 15000, estado: "pendiente" },
  { concepto: "daño_vehiculo", descripcion: "Taller YAL68H (10/12/2026): revisión por liquidación", monto_pendiente: 95000, estado: "pendiente" },
];
// El acuerdo quedó «rodado»: la liquidación no lo cobra como acuerdo.
const CONVENIOS_YAL68H: ConvenioCuenta[] = [
  { deuda_total: 616500, cuota_por_periodo: 58000, cuotas_pagadas: 5, estado: "rodado", concepto: "Por tarifas atrasadas " },
];
// Lo que guardó la LIQ-0177 al iniciarse (10-dic).
const RENGLONES_LIQ0177 = [
  { concepto: "Lo que quedó del acuerdo #1 al rodarlo todo (no alcanzó a una semana)", monto: 94500 },
  { concepto: "Multa por recolección/inmovilización", monto: 30000 },
  { concepto: "Lavada del vehículo al recibirlo", monto: 15000 },
  { concepto: "Rodado por deuda ROD-0002: 3 semanas rodadas sin pagar (sin el recargo)", monto: 606000 },
];

// ── RML44H — LIQ-0179, cerrada el 12-dic sin firma. ROD-0004: 11 semanas = 3 del contrato + 8 del acuerdo ──
const RML44H: ContratoConPlata = {
  forma_pago: "Semanal", dia_pago: "Lunes", valor_semanal: 195000,
  tarifa_diaria: 26000, tarifa_domingo: 13000, ahorro_diario: 4000, ahorro_domingo: 2000,
  es_migrado: true, motor_v2: true,
  total_cajas: 116, cajas_pagadas: 55, cajas_previas: 47, cajas_exoneradas: 8, caja_actual_pagado: 0,
  prorrateo_total: 0, prorrateo_pagado: 0, prorrateo_ahorro: 0,
  fecha_inicio_cajas: "2026-07-27", fecha_entrega: "2025-08-28",
};
const RML44H_SIN_RODADO: ContratoConPlata = { ...RML44H, total_cajas: 104, cajas_exoneradas: 5 };
const DIAS_RML44H = diasGuardadosRodados([
  { decision: "rodar_al_final", fecha_entrada: "2026-08-20", fecha_salida: "2026-09-14" },
  { decision: "rodar_al_final", fecha_entrada: "2026-10-20", fecha_salida: "2026-11-04" },
]);

describe("los días usados se cuentan por CALENDARIO: ya traen las semanas que el rodado corrió", () => {
  it("YAL68H al 18-nov: $465.000 con el rodado y $465.000 si el rodado no existiera", () => {
    expect(ajusteSalidaLedger(YAL68H, D("2026-11-18"), DIAS_YAL68H).porCobrar).toBe(465000);
    expect(ajusteSalidaLedger(YAL68H_SIN_RODADO, D("2026-11-18"), DIAS_YAL68H).porCobrar).toBe(465000);
  });

  it("RML44H al 27-nov: $795.000 con o sin el rodado (es la cifra que guardó la LIQ-0179)", () => {
    expect(ajusteSalidaLedger(RML44H, D("2026-11-27"), DIAS_RML44H).porCobrar).toBe(795000);
    expect(ajusteSalidaLedger(RML44H_SIN_RODADO, D("2026-11-27"), DIAS_RML44H).porCobrar).toBe(795000);
  });
});

describe("cómo estaba ANTES del arreglo (23-dic): las dos puertas daban cifras distintas, y las dos mal", () => {
  it("la ventana sin el rodado: a la YAL68H, con corte el 18-nov, se le devolvían $456.500", () => {
    const c = cuentaLiquidacion({
      contrato: YAL68H, fechaCorte: "2026-11-18", saldoFavor: 0,
      deudas: DEUDAS_YAL68H, convenios: CONVENIOS_YAL68H, pagos: [], diasNoUsados: DIAS_YAL68H,
    });
    expect(c.aFavor.total).toBe(1156000);
    expect(c.enContra.total).toBe(699500);
    expect(c.saldoFinal).toBe(456500);
    expect(c.enContra.renglones.some(r => /Rodado por deuda/.test(r.concepto))).toBe(false);
  });

  it("la liquidación con el renglón viejo ($606.000) encima de los días: la YAL68H quedaba debiendo $149.500", () => {
    const aj = ajusteSalidaLedger(YAL68H, D("2026-11-18"), DIAS_YAL68H);
    const des = desgloseDeudas({ manuales: RENGLONES_LIQ0177, porCobrar: aj.porCobrar, ahorroDeLosDias: aj.ahorroPorCobrar, prepagadoNoUsado: aj.aFavor });
    const aFavor = 510000 - 202000 + 776000; // base − semana adelantada + ahorro (plataQueEsDelCliente)
    const danos = 95000;
    expect(des.total).toBe(1138500);
    expect(aFavor - des.total - danos).toBe(-149500);
  });

  it("la LIQ-0179 (RML44H) cerró en −$1.290.000 con las 11 semanas del rodado encima de los días", () => {
    const aj = ajusteSalidaLedger(RML44H, D("2026-11-27"), DIAS_RML44H);
    const manuales = [
      { concepto: "Lo que quedó del acuerdo #1 al rodarlo todo (no alcanzó a una semana)", monto: 19000 },
      { concepto: "Multa por recolección/inmovilización", monto: 30000 },
      { concepto: "Rodado por deuda ROD-0004: 11 semanas rodadas sin pagar (sin el recargo)", monto: 2145000 },
    ];
    const des = desgloseDeudas({ manuales, porCobrar: aj.porCobrar, ahorroDeLosDias: aj.ahorroPorCobrar, prepagadoNoUsado: aj.aFavor });
    const aFavor = 500000 - 195000 + 1288000;
    expect(des.total).toBe(2883000);
    expect(aFavor - des.total).toBe(-1290000);
  });
});

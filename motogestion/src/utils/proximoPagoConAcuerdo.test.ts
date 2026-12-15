import { describe, it, expect } from "vitest";
import {
  proximaCuotaConvenio,
  cuotaAcuerdoEnFecha,
  fechaProximoPago,
  loQueDebe,
  type ContratoCiclo,
} from "./cicloPago";

// EL PRÓXIMO PAGO CON EL ACUERDO (7-nov-2026).
//
// Visto en la DPU45I (NORIS ELENA CASTRO MARTINEZ). A su acuerdo de la base ya se le habían exigido
// las 8 cuotas ($308.000) y había abonado $300.000. Cartera le anunciaba «próximo pago $242.000
// (cuota $202.000 + convenio $40.000)» y «Próxima cuota 9-nov». Pero el lunes 9 no le toca otra
// cuota: le tocan su semana y los $8.000 que ya debe. Lo que se COBRA estaba bien (`loQueDebe`
// topa en `deuda_total`); lo que se ANUNCIABA sumaba la cuota pactada completa, la hubiera o no.
// Medido ese día: el anuncio sobraba en 44 contratos activos ($2.189.000) y en 14 suspendidos, y ZALA
// anunciaba una cuota del acuerdo que ya no existía en 39.
//
// Las cifras son las REALES de producción del 7-nov-2026 (contratos, acuerdos y abonos).

const d = (iso: string) => new Date(iso + "T12:00:00");

const NORIS: ContratoCiclo = {
  forma_pago: "Semanal", dia_pago: "Lunes", valor_semanal: 202000,
  tarifa_diaria: 27000, ahorro_diario: 4000, tarifa_domingo: 14000, ahorro_domingo: 2000,
  fecha_entrega: "2026-09-05", fecha_inicio_cajas: "2026-09-07",
  prorrateo_total: 47000, prorrateo_pagado: 47000,
  motor_v2: true, total_cajas: 96, cajas_pagadas: 9, caja_actual_pagado: 0, cajas_exoneradas: 0, cajas_previas: 0,
};
const BASE_NORIS = {
  cuota_por_periodo: 40000, deuda_total: 308000, created_at: "2026-09-05T20:53:34.247792+00:00",
  cubre_periodo_hasta: null, fecha_primera_cuota: "2026-09-14", periodos_exonerados: 0,
};
// Lo que entró a su acuerdo, abono por abono (`aplicado_convenio`), con la hora en que se registró.
const ABONOS_NORIS = [
  { fecha: "2026-09-14", created_at: "2026-09-14T17:13:56.945961+00:00", valor: 242000, aplicado_convenio: 40000 },
  { fecha: "2026-09-21", created_at: "2026-09-22T14:26:58.329661+00:00", valor: 242000, aplicado_convenio: 40000 },
  { fecha: "2026-09-28", created_at: "2026-09-29T13:59:23.825953+00:00", valor: 242000, aplicado_convenio: 40000 },
  { fecha: "2026-10-05", created_at: "2026-10-06T17:45:44.614663+00:00", valor: 242000, aplicado_convenio: 40000 },
  { fecha: "2026-10-12", created_at: "2026-10-13T15:15:36.350799+00:00", valor: 242000, aplicado_convenio: 40000 },
  { fecha: "2026-10-20", created_at: "2026-10-21T16:52:32.775938+00:00", valor: 242000, aplicado_convenio: 40000 },
  { fecha: "2026-10-27", created_at: "2026-10-28T18:54:15.168125+00:00", valor: 222000, aplicado_convenio: 20000 },
  { fecha: "2026-10-30", created_at: "2026-10-30T15:03:40.404637+00:00", valor: 40000, aplicado_convenio: 20000 },
  { fecha: "2026-11-03", created_at: "2026-11-05T17:57:08.747394+00:00", valor: 202000, aplicado_convenio: 20000 },
];
const abonosHasta = (abonos: typeof ABONOS_NORIS, iso: string) => abonos.filter(p => p.created_at.slice(0, 10) <= iso);

const RMZ64H: ContratoCiclo = {
  forma_pago: "Semanal", dia_pago: "Miércoles", valor_semanal: 202000,
  tarifa_diaria: 27000, ahorro_diario: 4000, tarifa_domingo: 14000, ahorro_domingo: 2000,
  fecha_entrega: "2026-09-02", fecha_inicio_cajas: "2026-09-09",
  prorrateo_total: 202000, prorrateo_pagado: 202000,
  motor_v2: true, total_cajas: 83, cajas_pagadas: 8, caja_actual_pagado: 0, cajas_exoneradas: 0, cajas_previas: 0,
};
const BASE_RMZ64H = {
  cuota_por_periodo: 35000, deuda_total: 308000, created_at: "2026-09-02T21:32:01.864963+00:00",
  cubre_periodo_hasta: null, fecha_primera_cuota: "2026-09-16", periodos_exonerados: 0,
};
const ABONOS_RMZ64H = [
  { fecha: "2026-09-19", created_at: "2026-09-19T13:39:46.329566+00:00", valor: 210000, aplicado_convenio: 8000 },
  { fecha: "2026-09-25", created_at: "2026-10-01T21:03:29.290004+00:00", valor: 210000, aplicado_convenio: 54000 },
  { fecha: "2026-10-01", created_at: "2026-10-01T22:18:50.900407+00:00", valor: 210000, aplicado_convenio: 8000 },
  { fecha: "2026-10-08", created_at: "2026-10-08T16:54:31.252935+00:00", valor: 230000, aplicado_convenio: 28000 },
  { fecha: "2026-10-13", created_at: "2026-10-13T15:16:43.720647+00:00", valor: 70000, aplicado_convenio: 24000 },
  { fecha: "2026-10-16", created_at: "2026-10-16T20:16:30.559336+00:00", valor: 230000, aplicado_convenio: 28000 },
  { fecha: "2026-10-17", created_at: "2026-10-22T21:46:23.775941+00:00", valor: 25000, aplicado_convenio: 25000 },
  { fecha: "2026-10-23", created_at: "2026-10-23T21:29:47.364621+00:00", valor: 50000, aplicado_convenio: 28000 },
  { fecha: "2026-10-24", created_at: "2026-10-24T16:23:15.665713+00:00", valor: 7000, aplicado_convenio: 7000 },
  { fecha: "2026-10-30", created_at: "2026-10-30T20:47:12.973004+00:00", valor: 237000, aplicado_convenio: 35000 },
];

// Lo que ya funcionaba y NO cambia: cuánto se le cobra hoy. Va primero para que, si alguien toca la
// cuenta del anuncio, se note enseguida que no se movió la del cobro.
describe("lo que se cobra hoy no cambia", () => {
  it("NORIS debe hoy $8.000 del acuerdo: se le exigieron $308.000 y abonó $300.000", () => {
    const debe = loQueDebe(NORIS, ABONOS_NORIS, [], BASE_NORIS, d("2026-11-07"));
    expect(debe.acuerdo).toMatchObject({ toca: 308000, pagado: 300000, falta: 8000 });
  });

  it("RMZ64H debe hoy $35.000 del acuerdo: se le exigieron 8 cuotas ($280.000) y abonó $245.000", () => {
    const debe = loQueDebe(RMZ64H, ABONOS_RMZ64H, [], BASE_RMZ64H, d("2026-11-07"));
    expect(debe.acuerdo).toMatchObject({ toca: 280000, pagado: 245000, falta: 35000 });
  });
});

describe("proximaCuotaConvenio — no anuncia una cuota que ya no existe", () => {
  it("NORIS: las 8 cuotas ya se exigieron, así que no hay próxima cuota", () => {
    expect(proximaCuotaConvenio(BASE_NORIS, NORIS, d("2026-11-07"))).toBeNull();
  });

  it("RMZ64H: le queda la novena, el miércoles 11", () => {
    expect(proximaCuotaConvenio(BASE_RMZ64H, RMZ64H, d("2026-11-07"))).toBe("2026-11-11");
  });

  it("a mitad del acuerdo sigue diciendo lo de siempre: el día de pago siguiente", () => {
    expect(proximaCuotaConvenio(BASE_NORIS, NORIS, d("2026-10-01"))).toBe("2026-10-05");
  });

  it("antes de la última cuota la anuncia: NORIS el 30-oct tenía la octava el lunes 2-nov", () => {
    expect(proximaCuotaConvenio(BASE_NORIS, NORIS, d("2026-10-30"))).toBe("2026-11-02");
  });

  it("con cuotas rodadas al final (moto guardada) la curva se corre y sí queda una cuota", () => {
    const rodada = { ...BASE_NORIS, periodos_exonerados: 1 };
    expect(proximaCuotaConvenio(rodada, NORIS, d("2026-11-07"))).toBe("2026-11-09");
  });

  it("sin el total pactado (la ventana del acuerdo, al proponer la primera cuota) no se topa nada", () => {
    expect(proximaCuotaConvenio({ cuota_por_periodo: 1, created_at: "2026-09-05", cubre_periodo_hasta: null }, NORIS, d("2026-11-07"))).toBe("2026-11-09");
  });
});

describe("cuotaAcuerdoEnFecha — lo del acuerdo que se suma al próximo pago", () => {
  it("NORIS: el lunes 9 el acuerdo no suma nada (lo que debe ya está en el cobro de hoy)", () => {
    expect(cuotaAcuerdoEnFecha(BASE_NORIS, NORIS, ABONOS_NORIS, d("2026-11-07"), "2026-11-09")).toBe(0);
  });

  it("RMZ64H: el miércoles 11 suma $28.000, que es lo que queda del acuerdo, no la cuota de $35.000", () => {
    expect(cuotaAcuerdoEnFecha(BASE_RMZ64H, RMZ64H, ABONOS_RMZ64H, d("2026-11-07"), "2026-11-11")).toBe(28000);
  });

  it("a mitad del acuerdo suma la cuota completa, como siempre", () => {
    const hasta = abonosHasta(ABONOS_NORIS, "2026-10-01");
    expect(cuotaAcuerdoEnFecha(BASE_NORIS, NORIS, hasta, d("2026-10-01"), "2026-10-05")).toBe(40000);
  });

  it("la última cuota de NORIS era de $28.000: el 30-oct el lunes 2-nov debía sumar eso", () => {
    const hasta = abonosHasta(ABONOS_NORIS, "2026-10-30");
    expect(cuotaAcuerdoEnFecha(BASE_NORIS, NORIS, hasta, d("2026-10-30"), "2026-11-02")).toBe(28000);
  });

  it("si ya adelantó parte de la próxima cuota, suma solo lo que le falta de ella", () => {
    const hasta = abonosHasta(ABONOS_NORIS, "2026-10-01");
    const conAdelanto = [...hasta, { fecha: "2026-10-01", created_at: "2026-10-01T15:00:00+00:00", valor: 10000, aplicado_convenio: 10000 }];
    expect(cuotaAcuerdoEnFecha(BASE_NORIS, NORIS, conAdelanto, d("2026-10-01"), "2026-10-05")).toBe(30000);
  });

  it("con una cuota rodada, el lunes 9 vence el resto: $28.000 menos los $20.000 que ya tenía adelantados", () => {
    const rodada = { ...BASE_NORIS, periodos_exonerados: 1 };
    expect(cuotaAcuerdoEnFecha(rodada, NORIS, ABONOS_NORIS, d("2026-11-07"), "2026-11-09")).toBe(8000);
  });

  it("un día de pago en que el acuerdo no cobra (prorrateo del contrato) no suma nada", () => {
    // Sin la primera cuota guardada, para que decida la regla del prorrateo y no esa fecha.
    const sinPrimera = { ...BASE_NORIS, fecha_primera_cuota: null };
    const enProrrateo = { ...NORIS, prorrateo_pagado: 0, cajas_pagadas: 0 };
    expect(cuotaAcuerdoEnFecha(sinPrimera, enProrrateo, [], d("2026-09-06"), "2026-09-07")).toBe(0);
    // Y el día de pago siguiente ya sí suma la cuota: la prueba no pasa por no sumar nunca.
    expect(cuotaAcuerdoEnFecha(sinPrimera, enProrrateo, [], d("2026-09-08"), "2026-09-14")).toBe(40000);
  });

  it("sin acuerdo o sin fecha, nada", () => {
    expect(cuotaAcuerdoEnFecha(null, NORIS, ABONOS_NORIS, d("2026-11-07"), "2026-11-09")).toBe(0);
    expect(cuotaAcuerdoEnFecha(BASE_NORIS, NORIS, ABONOS_NORIS, d("2026-11-07"), null)).toBe(0);
  });
});

// La fecha del próximo pago ya se corregía en Cartera; se mudó a cicloPago para que la prueba espejo
// de ZALA la compare con la MISMA función. Estas pruebas fijan lo que Cartera ya hacía.
describe("fechaProximoPago — la misma fecha que ya mostraba Cartera", () => {
  it("sin nada raro, es la fecha de la próxima semana", () => {
    expect(fechaProximoPago(NORIS, BASE_NORIS, "2026-11-09", d("2026-11-07"))).toBe("2026-11-09");
  });

  it("si la fecha quedó atrás (contrato suspendido, con la cuenta parada), es el próximo día de pago", () => {
    expect(fechaProximoPago(NORIS, null, "2026-08-12", d("2026-11-07"))).toBe("2026-11-09");
  });

  it("si el acuerdo cubre semanas hasta una fecha que no ha pasado, el próximo pago es esa fecha", () => {
    expect(fechaProximoPago(NORIS, { cubre_periodo_hasta: "2026-11-16" }, "2026-11-09", d("2026-11-07"))).toBe("2026-11-16");
  });

  it("una cobertura que ya pasó no cuenta", () => {
    expect(fechaProximoPago(NORIS, { cubre_periodo_hasta: "2026-09-07" }, "2026-11-09", d("2026-11-07"))).toBe("2026-11-09");
  });

  it("sin fecha (terminó sus semanas), no inventa una", () => {
    expect(fechaProximoPago(NORIS, null, null, d("2026-11-07"))).toBeNull();
  });
});

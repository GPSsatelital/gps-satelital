import { describe, it, expect } from "vitest";
import { nominaSemana, nominaSemanaDetallada, VALOR_CICLO, VALOR_ATRASADO, VALOR_RETENCION, type ContratoNomina, type PagoNomina, type EventoCaja } from "./nominaCobradores";

// D-122 (23-dic-2026): las reglas de la retención, la moto prestada y el candado, decididas por el
// dueño una por una. Rigen desde la semana del 14-dic. Este archivo tiene dos partes:
//   1. LO QUE NO CAMBIA: escrito ANTES de tocar el código, con el comportamiento de hoy. Si algo de
//      acá se rompe, el cambio tocó algo que no debía.
//   2. LAS REGLAS NUEVAS, con sus cifras.

// PEDRO tiene la OWN11A (la moto propia del cliente). ANA tiene la LEN22B (la que se presta).
const MOTOS = [
  { id: "mO", placa: "OWN11A", subadmin_id: "PEDRO", grupo: "COSTA" },
  { id: "mL", placa: "LEN22B", subadmin_id: "ANA", grupo: "RASTREADOR" },
];
const CLIENTES = new Map([["cl1", "JUAN PEREZ"]]);

// Semanal de los lunes, migrado con 5 previas: la caja 6 se cobra el lunes 23-nov, la 7 el 30-nov,
// la 8 el 7-dic, la 9 el 14-dic y la 10 el 21-dic.
const BASE: ContratoNomina = {
  id: "ct1", cliente_id: "cl1", moto_id: "mO", estado: "Activo",
  forma_pago: "Semanal", dia_pago: "Lunes", valor_semanal: 202000,
  es_migrado: true, motor_v2: true,
  total_cajas: 104, cajas_pagadas: 6, cajas_previas: 5, caja_actual_pagado: 0,
  prorrateo_total: 0, prorrateo_pagado: 0,
  fecha_inicio_cajas: "2026-11-23",
};

/** Un pago que llena `cajas` semanas, el día `fecha` (hora de Londres `hora`). */
function pagoCajas(id: string, fecha: string, cajas: number, hora = "15:00:00"): PagoNomina {
  return { id, contrato_id: "ct1", fecha, created_at: `${fecha}T${hora}Z`, estado: "Confirmado", aplicado_tarifa: 202000 * cajas };
}
function caja(n: number, fecha: string, pagoId: string, hora = "15:00:00"): EventoCaja {
  return { contrato_id: "ct1", caja_numero: n, fecha, fuente: "pago", pago_id: pagoId, created_at: `${fecha}T${hora}Z` };
}
function retencion(instante: string, moto = "mO") {
  return { moto_id: moto, motivo: "retencion_mora", created_at: instante, contrato_id: "ct1" };
}
const P6 = pagoCajas("p6", "2026-11-23", 1);
const C6 = caja(6, "2026-11-23", "p6");

describe("D-122 · lo que NO cambia", () => {
  it("una semana de antes del 14-dic sigue igual: la retención se traga lo que el cliente pagó esa semana", () => {
    // Retenida el miércoles 9-dic a las 3 p. m.; ese mismo día paga las cajas 7 y 8 para recuperarla.
    const contratos = [{ ...BASE, cajas_pagadas: 8 }];
    const pagos = [P6, pagoCajas("p78", "2026-12-09", 2, "22:00:00")];
    const eventos = [C6, caja(7, "2026-12-09", "p78", "22:00:00"), caja(8, "2026-12-09", "p78", "22:00:01")];
    const n = nominaSemana({
      desde: "2026-12-07", hasta: "2026-12-13", contratos, pagos, eventos, motos: MOTOS, clientesPorId: CLIENTES,
      recepciones: [retencion("2026-12-09T20:00:00Z")],
    });
    expect(n).toHaveLength(1);
    expect(n[0].subadminId).toBe("PEDRO");
    expect(n[0].retenciones).toBe(1);
    expect(n[0].total).toBe(VALOR_RETENCION);
    expect(n[0].renglones.map(r => r.tipo)).toEqual(["retencion"]);
  });

  it("una semana de antes del 14-dic sigue igual: con moto prestada, la semana va a la placa prestada", () => {
    // Préstamo activo: el contrato está hoy en la LEN22B. Paga la caja 7 el martes 8-dic.
    const contratos = [{ ...BASE, moto_id: "mL", cajas_pagadas: 7 }];
    const pagos = [P6, pagoCajas("p7", "2026-12-08", 1)];
    const eventos = [C6, caja(7, "2026-12-08", "p7")];
    const prestamos = [{ contrato_id: "ct1", estado: "activo" as const, moto_original_id: "mO", moto_prestada_id: "mL" }];
    const n = nominaSemana({
      desde: "2026-12-07", hasta: "2026-12-13", contratos, pagos, eventos, motos: MOTOS, clientesPorId: CLIENTES,
      recepciones: [], prestamos,
    });
    expect(n).toHaveLength(1);
    expect(n[0].subadminId).toBe("ANA");
    expect(n[0].renglones[0].placa).toBe("LEN22B");
    expect(n[0].total).toBe(VALOR_ATRASADO);
  });

  it("desde el 14-dic, sin retención ni préstamo, las semanas se pagan igual que hoy", () => {
    // Cajas 7 y 8 a tiempo; la 9 (lunes 14) la paga el martes 15; la 10 (lunes 21) la prepaga el domingo 20.
    const contratos = [{ ...BASE, cajas_pagadas: 10 }];
    const pagos = [P6, pagoCajas("p7", "2026-11-30", 1), pagoCajas("p8", "2026-12-07", 1), pagoCajas("p9", "2026-12-15", 1), pagoCajas("p10", "2026-12-20", 1)];
    const eventos = [C6, caja(7, "2026-11-30", "p7"), caja(8, "2026-12-07", "p8"), caja(9, "2026-12-15", "p9"), caja(10, "2026-12-20", "p10")];
    const n = nominaSemana({
      desde: "2026-12-14", hasta: "2026-12-20", contratos, pagos, eventos, motos: MOTOS, clientesPorId: CLIENTES, recepciones: [],
    });
    expect(n).toHaveLength(1);
    expect(n[0].ciclosATiempo).toBe(2);
    expect(n[0].total).toBe(2 * VALOR_CICLO);
  });

  it("desde el 14-dic, el paquete semana + cuota del acuerdo sigue igual (como la IEW62I)", () => {
    // Acuerdo firmado el lunes 7-dic: su cuota 1 va con la semana del 14-dic. Paga la semana el 14 y la
    // cuota el 22: el 14-dic no hay renglón y el 22 sale atrasada.
    const convenios = [{ contrato_id: "ct1", cuota_por_periodo: 50000, numero_cuotas: 4, created_at: "2026-12-07T00:00:00Z" }];
    const contratos = [{ ...BASE, cajas_pagadas: 9 }];
    const conv = (id: string, fecha: string, monto: number): PagoNomina => ({ id, contrato_id: "ct1", fecha, created_at: `${fecha}T16:00:00Z`, estado: "Confirmado", aplicado_convenio: monto });
    const pagos = [P6, pagoCajas("p7", "2026-11-30", 1), pagoCajas("p8", "2026-12-07", 1), pagoCajas("p9", "2026-12-14", 1), conv("q1", "2026-12-22", 50000)];
    const eventos = [C6, caja(7, "2026-11-30", "p7"), caja(8, "2026-12-07", "p8"), caja(9, "2026-12-14", "p9")];
    const semana = (desde: string, hasta: string) => nominaSemana({ desde, hasta, contratos, pagos, eventos, convenios, motos: MOTOS, clientesPorId: CLIENTES, recepciones: [] });
    expect(semana("2026-12-14", "2026-12-20")).toHaveLength(0);
    const sig = semana("2026-12-21", "2026-12-27");
    expect(sig[0].ciclosAtrasados).toBe(1);
    expect(sig[0].total).toBe(VALOR_ATRASADO);
  });

  it("el reverso de una semana sin pago sigue diciendo «No pagó su semana»", () => {
    const contratos = [{ ...BASE, cajas_pagadas: 8 }];
    const pagos = [P6, pagoCajas("p7", "2026-11-30", 1), pagoCajas("p8", "2026-12-07", 1)];
    const eventos = [C6, caja(7, "2026-11-30", "p7"), caja(8, "2026-12-07", "p8")];
    const r = nominaSemanaDetallada({
      desde: "2026-12-14", hasta: "2026-12-20", contratos, pagos, eventos, motos: MOTOS, clientesPorId: CLIENTES, recepciones: [],
    });
    expect(r.nominas).toHaveLength(0);
    expect(r.sinGestion.find(s => s.placa === "OWN11A")?.motivo).toBe("no_pago");
  });
});

// ─────────────────────────────────────────────────────────────────────────────────────────────────
// 2. LAS REGLAS NUEVAS (D-122), desde la semana del 14-dic.
// ─────────────────────────────────────────────────────────────────────────────────────────────────

/** La semana de nómina de un lunes, con todo lo de este archivo. */
function semanaD(desde: string, o: {
  contratos?: ContratoNomina[]; pagos?: PagoNomina[]; eventos?: EventoCaja[];
  recepciones?: ReturnType<typeof retencion>[];
  convenios?: Parameters<typeof nominaSemanaDetallada>[0]["convenios"];
  prestamos?: Parameters<typeof nominaSemanaDetallada>[0]["prestamos"];
  cierresAnteriores?: Parameters<typeof nominaSemanaDetallada>[0]["cierresAnteriores"];
}) {
  const d = new Date(desde + "T12:00:00"); d.setDate(d.getDate() + 6);
  return nominaSemanaDetallada({
    desde, hasta: d.toISOString().slice(0, 10), motos: MOTOS, clientesPorId: CLIENTES,
    contratos: o.contratos ?? [BASE], pagos: o.pagos ?? [P6], eventos: o.eventos ?? [C6],
    recepciones: o.recepciones ?? [], convenios: o.convenios, prestamos: o.prestamos, cierresAnteriores: o.cierresAnteriores,
  });
}
const de = (r: ReturnType<typeof semanaD>, quien: string) => r.nominas.find(n => n.subadminId === quien);

describe("D-122 · la retención paga $10.000 + $7.500 por la semana MÁS VIEJA que debía", () => {
  // Debía las semanas del 30-nov (caja 7), del 7-dic (caja 8) y del 14-dic (caja 9). Se la retienen el
  // martes 15-dic a las 3 p. m. y el miércoles 16 paga las tres para recuperarla.
  const contratos = [{ ...BASE, cajas_pagadas: 9 }];
  const pagos = [P6, pagoCajas("p789", "2026-12-16", 3)];
  const eventos = [C6, caja(7, "2026-12-16", "p789"), caja(8, "2026-12-16", "p789", "15:00:01"), caja(9, "2026-12-16", "p789", "15:00:02")];
  const r = semanaD("2026-12-14", { contratos, pagos, eventos, recepciones: [retencion("2026-12-15T20:00:00Z")] });
  const pedro = de(r, "PEDRO")!;

  it("la retención vale $17.500 y dice qué semana cubrió", () => {
    const ret = pedro.renglones.find(x => x.tipo === "retencion")!;
    expect(ret.valor).toBe(VALOR_RETENCION);
    expect(ret.porque).toBe("$10.000 por retener + $7.500 por la semana del 30 de nov al 6 de dic, la más vieja que debía.");
    expect(ret.caja).toBe(7);
    expect(ret.contratoId).toBe("ct1");
  });

  it("la semana que cubrió sale en $0 con su nota: ya se pagó con la retención", () => {
    const ya = pedro.renglones.filter(x => x.tipo === "ya_pagada");
    expect(ya).toHaveLength(1);
    expect(ya[0].valor).toBe(0);
    expect(ya[0].caja).toBe(7);
    expect(ya[0].porque).toBe("La semana del 30 de nov al 6 de dic: ya se pagó con la retención del 15 de dic.");
    expect(pedro.yaPagadas).toBe(1);
  });

  it("ya no se traga lo demás: la del 7-dic se paga atrasada y la del 14-dic a tiempo", () => {
    expect(pedro.ciclosAtrasados).toBe(1);
    expect(pedro.ciclosATiempo).toBe(1);
    expect(pedro.total).toBe(VALOR_RETENCION + VALOR_ATRASADO + VALOR_CICLO);   // $28.750
  });

  it("si el cliente no paga nada, la retención igual vale $17.500", () => {
    const sola = semanaD("2026-12-14", { recepciones: [retencion("2026-12-15T20:00:00Z")] });
    expect(de(sola, "PEDRO")!.total).toBe(VALOR_RETENCION);
  });

  it("si paga solo la semana cubierta y no vuelve, no se le paga nada más", () => {
    const c7 = [{ ...BASE, cajas_pagadas: 7 }];
    const sola = semanaD("2026-12-14", {
      contratos: c7, pagos: [P6, pagoCajas("p7", "2026-12-16", 1)], eventos: [C6, caja(7, "2026-12-16", "p7")],
      recepciones: [retencion("2026-12-15T20:00:00Z")],
    });
    expect(de(sola, "PEDRO")!.total).toBe(VALOR_RETENCION);
  });

  it("lo que el cliente ya había pagado antes de la retención no lo cubre: cubre la que sigue", () => {
    // Pagó la del 30-nov el lunes 14 por transferencia; se la confirmaron el miércoles 16, después de retenerla.
    const c7 = [{ ...BASE, cajas_pagadas: 7 }];
    const x = semanaD("2026-12-14", {
      contratos: c7, pagos: [P6, pagoCajas("p7", "2026-12-14", 1)], eventos: [C6, caja(7, "2026-12-16", "p7")],
      recepciones: [retencion("2026-12-15T20:00:00Z")],
    });
    const p = de(x, "PEDRO")!;
    expect(p.renglones.find(r => r.tipo === "retencion")!.caja).toBe(8);
    expect(p.ciclosAtrasados).toBe(1);
    expect(p.total).toBe(VALOR_RETENCION + VALOR_ATRASADO);
  });
});

describe("D-122 · retenerla otra vez por la misma semana paga solo $10.000", () => {
  const r1 = retencion("2026-12-15T20:00:00Z");
  const r2 = retencion("2026-12-22T20:00:00Z");

  it("no pagó la semana cubierta: la segunda retención vale $10.000 y dice por qué", () => {
    const x = semanaD("2026-12-21", { recepciones: [r1, r2] });
    const ret = de(x, "PEDRO")!.renglones.find(r => r.tipo === "retencion")!;
    expect(ret.valor).toBe(10000);
    expect(ret.porque).toBe("$10.000 por retener: la semana del 30 de nov al 6 de dic ya se había pagado con la retención del 15 de dic.");
  });

  it("si en el medio pagó la semana cubierta, la segunda cubre la siguiente y vale $17.500", () => {
    const c7 = [{ ...BASE, cajas_pagadas: 7 }];
    const x = semanaD("2026-12-21", {
      contratos: c7, pagos: [P6, pagoCajas("p7", "2026-12-16", 1)], eventos: [C6, caja(7, "2026-12-16", "p7")], recepciones: [r1, r2],
    });
    const ret = de(x, "PEDRO")!.renglones.find(r => r.tipo === "retencion")!;
    expect(ret.valor).toBe(VALOR_RETENCION);
    expect(ret.caja).toBe(8);
  });

  it("la desprendible suma lo que vale cada retención, no N × $17.500", async () => {
    const { htmlDesprendibleNomina } = await import("./generarDesprendibleNomina");
    const x = semanaD("2026-12-21", { recepciones: [r1, r2] });
    const h = htmlDesprendibleNomina(de(x, "PEDRO")!, "PEDRO", "2026-12-21", "2026-12-27", "ANGELA");
    expect(h).toContain("1 retención (1 a $10.000");
    expect(h).toContain("la semana más vieja que debía el cliente");
  });
});

describe("D-122 · una retención de antes del 14-dic también cubre su semana", () => {
  it("retenida el 9-dic; el cliente paga la del 30-nov el 16-dic: sale en $0", () => {
    const c7 = [{ ...BASE, cajas_pagadas: 7 }];
    const x = semanaD("2026-12-14", {
      contratos: c7, pagos: [P6, pagoCajas("p7", "2026-12-16", 1)], eventos: [C6, caja(7, "2026-12-16", "p7")],
      recepciones: [retencion("2026-12-09T20:00:00Z")],
    });
    const p = de(x, "PEDRO")!;
    expect(p.total).toBe(0);
    expect(p.renglones[0].porque).toBe("La semana del 30 de nov al 6 de dic: ya se pagó con la retención del 9 de dic.");
  });
});

describe("D-122 · «Rodar todo» no cambia, y la retención no cubre una semana que ya no se espera", () => {
  // Acuerdo firmado el lunes 23-nov: su cuota va con cada semana desde la del 30-nov. Pagó las semanas del
  // 30-nov y del 7-dic, pero no las cuotas: las dos semanas quedaron esperando la cuota.
  const conv = { contrato_id: "ct1", cuota_por_periodo: 50000, numero_cuotas: 4, created_at: "2026-11-23T00:00:00Z" };
  const contratos = [{ ...BASE, cajas_pagadas: 8 }];
  const pagos = [P6, pagoCajas("p7", "2026-11-30", 1), pagoCajas("p8", "2026-12-07", 1)];
  const eventos = [C6, caja(7, "2026-11-30", "p7"), caja(8, "2026-12-07", "p8")];

  it("sin rodar, la semana más vieja que debía es la del 30-nov (le falta la cuota)", () => {
    const x = semanaD("2026-12-14", { contratos, pagos, eventos, convenios: [conv], recepciones: [retencion("2026-12-15T20:00:00Z")] });
    expect(de(x, "PEDRO")!.renglones.find(r => r.tipo === "retencion")!.caja).toBe(7);
  });

  it("rodado el 10-dic, esas semanas ya no esperan nada: cubre la del 14-dic", () => {
    const x = semanaD("2026-12-14", { contratos, pagos, eventos, convenios: [{ ...conv, rodado_el: "2026-12-10" }], recepciones: [retencion("2026-12-15T20:00:00Z")] });
    expect(de(x, "PEDRO")!.renglones.find(r => r.tipo === "retencion")!.caja).toBe(9);
  });
});

describe("D-122 · con moto prestada, la semana es de la moto PROPIA del cliente", () => {
  const prestamos = [{ contrato_id: "ct1", estado: "activo", moto_original_id: "mO", moto_prestada_id: "mL" }];
  const contratos = [{ ...BASE, moto_id: "mL", cajas_pagadas: 9 }];
  const pagos = [P6, pagoCajas("p7", "2026-11-30", 1), pagoCajas("p8", "2026-12-07", 1), pagoCajas("p9", "2026-12-15", 1)];
  const eventos = [C6, caja(7, "2026-11-30", "p7"), caja(8, "2026-12-07", "p8"), caja(9, "2026-12-15", "p9")];

  it("se le paga a PEDRO, con la placa OWN11A, aunque el cliente ande en la LEN22B de ANA", () => {
    const x = semanaD("2026-12-14", { contratos, pagos, eventos, prestamos });
    expect(de(x, "ANA")).toBeUndefined();
    const p = de(x, "PEDRO")!;
    expect(p.renglones[0].placa).toBe("OWN11A");
    expect(p.renglones[0].grupo).toBe("COSTA");
    expect(p.total).toBe(VALOR_CICLO);
  });

  it("a ANA le sale la LEN22B sin cliente, diciendo de quién es lo que paga", () => {
    const x = semanaD("2026-12-14", { contratos, pagos, eventos, prestamos });
    const len = x.sinGestion.find(s => s.placa === "LEN22B")!;
    expect(len.cobradorId).toBe("ANA");
    expect(len.motivo).toBe("sin_contrato");
    expect(len.detalle).toBe("Está prestada al cliente de la OWN11A: lo que él paga se le cuenta a esa placa");
    expect(x.sinGestion.find(s => s.placa === "OWN11A")).toBeUndefined();
  });

  it("si retienen la prestada, la retención es de la moto propia y lo dice", () => {
    const c8 = [{ ...BASE, moto_id: "mL", cajas_pagadas: 8 }];
    const x = semanaD("2026-12-14", {
      contratos: c8, pagos: pagos.slice(0, 3), eventos: eventos.slice(0, 3), prestamos,
      recepciones: [retencion("2026-12-15T20:00:00Z", "mL")],
    });
    const ret = de(x, "PEDRO")!.renglones.find(r => r.tipo === "retencion")!;
    expect(ret.placa).toBe("OWN11A");
    expect(ret.porque).toBe("$10.000 por retener + $7.500 por la semana del 14 al 20 de dic, la más vieja que debía. Retuvieron la moto prestada LEN22B.");
  });
});

describe("D-122 · el candado: una semana pagada en una nómina cerrada no se vuelve a pagar", () => {
  // La del 14-dic (caja 9) se pagó en la nómina cerrada de la semana del 14 al 20-dic. Después se borró ese
  // pago y el cliente la volvió a pagar el martes 22.
  const contratos = [{ ...BASE, cajas_pagadas: 9 }];
  const pagos = [P6, pagoCajas("p7", "2026-11-30", 1), pagoCajas("p8", "2026-12-07", 1), pagoCajas("p9b", "2026-12-22", 1)];
  const eventos = [C6, caja(7, "2026-11-30", "p7"), caja(8, "2026-12-07", "p8"), caja(9, "2026-12-22", "p9b")];
  const cerrada = { semana_lunes: "2026-12-14", renglones: [{ tipo: "ciclo" as const, valor: VALOR_CICLO, contratoId: "ct1", caja: 9 }] };

  it("sale en $0 con la semana de la nómina en que ya se pagó", () => {
    const x = semanaD("2026-12-21", { contratos, pagos, eventos, cierresAnteriores: [cerrada] });
    const p = de(x, "PEDRO")!;
    expect(p.total).toBe(0);
    expect(p.renglones[0].tipo).toBe("ya_pagada");
    expect(p.renglones[0].porque).toBe("La semana del 14 al 20 de dic: ya se le pagó en la nómina de la semana del 14 al 20 de dic.");
  });

  it("sin ese cierre, se paga normal (atrasada)", () => {
    const x = semanaD("2026-12-21", { contratos, pagos, eventos, cierresAnteriores: [] });
    expect(de(x, "PEDRO")!.total).toBe(VALOR_ATRASADO);
  });

  it("los cierres de antes del 14-dic no traen contrato ni caja: no frenan nada", () => {
    const vieja = { semana_lunes: "2026-12-07", renglones: [{ tipo: "ciclo" as const, valor: VALOR_CICLO }] };
    const x = semanaD("2026-12-21", { contratos, pagos, eventos, cierresAnteriores: [vieja] });
    expect(de(x, "PEDRO")!.total).toBe(VALOR_ATRASADO);
  });

  it("desde el 14-dic cada renglón guarda su contrato y su caja, para que el candado sirva", () => {
    const x = semanaD("2026-12-21", { contratos, pagos, eventos });
    expect(de(x, "PEDRO")!.renglones[0]).toMatchObject({ contratoId: "ct1", caja: 9 });
  });
});

describe("D-122 · «si ya le pagaron la semana esa, solo 10; y si no, completo» (dueño, 29-dic)", () => {
  // Pagó a tiempo las semanas del 30-nov, del 7-dic y del 14-dic (cajas 7, 8 y 9).
  const contratos = [{ ...BASE, cajas_pagadas: 10 }];
  const pagos = [P6, pagoCajas("p7", "2026-11-30", 1), pagoCajas("p8", "2026-12-07", 1), pagoCajas("p9", "2026-12-14", 1), pagoCajas("p10", "2026-12-21", 1)];
  const eventos = [C6, caja(7, "2026-11-30", "p7"), caja(8, "2026-12-07", "p8"), caja(9, "2026-12-14", "p9"), caja(10, "2026-12-21", "p10")];

  it("retenido el sábado 19-dic sin deber ninguna semana: la retención vale $10.000 y lo dice", () => {
    const x = semanaD("2026-12-14", { contratos, pagos, eventos, recepciones: [retencion("2026-12-19T20:00:00Z")] });
    const ret = de(x, "PEDRO")!.renglones.find(r => r.tipo === "retencion")!;
    expect(ret.valor).toBe(10000);
    expect(ret.porque).toBe("$10.000 por retener: el cliente no debía ninguna semana.");
    expect(ret.caja).toBeUndefined();
  });

  it("y la semana siguiente se le paga normal cuando el cliente la paga", () => {
    const x = semanaD("2026-12-21", { contratos, pagos, eventos, recepciones: [retencion("2026-12-19T20:00:00Z")] });
    const p = de(x, "PEDRO")!;
    expect(p.renglones.map(r => `${r.tipo} ${r.valor}`)).toEqual(["ciclo 7500"]);
  });

  it("retenido el mismo lunes en que se le exigía la semana, sin pagarla: la debía, vale $17.500", () => {
    const c9 = [{ ...BASE, cajas_pagadas: 9 }];
    const x = semanaD("2026-12-21", { contratos: c9, pagos: pagos.slice(0, 4), eventos: eventos.slice(0, 4), recepciones: [retencion("2026-12-21T20:00:00Z")] });
    const ret = de(x, "PEDRO")!.renglones.find(r => r.tipo === "retencion")!;
    expect(ret.valor).toBe(VALOR_RETENCION);
    expect(ret.caja).toBe(10);
  });

  it("la semana que cubriría ya se le pagó en una nómina cerrada: la retención vale $10.000", () => {
    // La del 14-dic salió con plata en la nómina cerrada del 14 al 20-dic; después se borró el pago y
    // el cliente quedó debiéndola. Lo retienen el martes 22-dic.
    const c8 = [{ ...BASE, cajas_pagadas: 8 }];
    const cerrada = { semana_lunes: "2026-12-14", renglones: [{ tipo: "ciclo" as const, valor: VALOR_CICLO, contratoId: "ct1", caja: 9 }] };
    const x = semanaD("2026-12-21", {
      contratos: c8, pagos: pagos.slice(0, 3), eventos: eventos.slice(0, 3),
      recepciones: [retencion("2026-12-22T20:00:00Z")], cierresAnteriores: [cerrada],
    });
    const ret = de(x, "PEDRO")!.renglones.find(r => r.tipo === "retencion")!;
    expect(ret.valor).toBe(10000);
    expect(ret.porque).toBe("$10.000 por retener: la semana del 14 al 20 de dic ya se le pagó en la nómina de la semana del 14 al 20 de dic.");
  });

  it("una retención de ANTES del 14-dic sin deber nada ya se pagó a $17.500: su semana siguiente sale en $0", () => {
    // Retenido el sábado 12-dic con la del 7-dic ya pagada; paga la del 14-dic el martes 15.
    const c9 = [{ ...BASE, cajas_pagadas: 9 }];
    const x = semanaD("2026-12-14", {
      contratos: c9, pagos: [...pagos.slice(0, 3), pagoCajas("p9", "2026-12-15", 1)],
      eventos: [...eventos.slice(0, 3), caja(9, "2026-12-15", "p9")], recepciones: [retencion("2026-12-12T20:00:00Z")],
    });
    const p = de(x, "PEDRO")!;
    expect(p.total).toBe(0);
    expect(p.renglones[0].porque).toBe("La semana del 14 al 20 de dic: ya se pagó con la retención del 12 de dic.");
  });
});

describe("D-122 · la semana que llena un acuerdo cuenta como al día desde el día del acuerdo, no antes", () => {
  const pagos = [P6, pagoCajas("p7", "2026-11-30", 1), pagoCajas("p8", "2026-12-07", 1), pagoCajas("p9", "2026-12-14", 1)];
  const base = [C6, caja(7, "2026-11-30", "p7"), caja(8, "2026-12-07", "p8"), caja(9, "2026-12-14", "p9")];
  const porAcuerdo = (n: number, fecha: string): EventoCaja => ({ ...caja(n, fecha, "x", "19:43:00"), fuente: "convenio", pago_id: null });

  it("DPU60I: retenido el domingo 27-dic a las 10 p. m.; el acuerdo de esa semana se firmó el 28: la debía, $17.500", () => {
    const contratos = [{ ...BASE, cajas_pagadas: 11 }];
    const eventos = [...base, porAcuerdo(10, "2026-12-28"), porAcuerdo(11, "2026-12-28")];
    const x = semanaD("2026-12-21", { contratos, pagos, eventos, recepciones: [retencion("2026-12-28T03:16:00Z")] });
    const ret = de(x, "PEDRO")!.renglones.find(r => r.tipo === "retencion")!;
    expect(ret.valor).toBe(VALOR_RETENCION);
    expect(ret.caja).toBe(10);
    expect(ret.porque).toBe("$10.000 por retener + $7.500 por la semana del 21 al 27 de dic, la más vieja que debía.");
  });

  it("si el acuerdo ya la había llenado antes de la retención, esa semana no la debía", () => {
    const contratos = [{ ...BASE, cajas_pagadas: 10 }];
    const eventos = [...base, porAcuerdo(10, "2026-12-21")];
    const x = semanaD("2026-12-21", { contratos, pagos, eventos, recepciones: [retencion("2026-12-22T20:00:00Z")] });
    const ret = de(x, "PEDRO")!.renglones.find(r => r.tipo === "retencion")!;
    expect(ret.valor).toBe(10000);
    expect(ret.porque).toBe("$10.000 por retener: el cliente no debía ninguna semana.");
  });

  it("la semana del acuerdo sigue sin ser renglón: entró papel, no plata", () => {
    const contratos = [{ ...BASE, cajas_pagadas: 11 }];
    const eventos = [...base, porAcuerdo(10, "2026-12-28"), porAcuerdo(11, "2026-12-28")];
    const x = semanaD("2026-12-21", { contratos, pagos, eventos });
    expect(de(x, "PEDRO")?.renglones ?? []).toEqual([]);
  });
});

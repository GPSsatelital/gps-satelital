import { describe, expect, it } from "vitest";
import type { Deuda } from "../hooks/useDeudas";
import type { Convenio } from "../hooks/useConvenios";
import {
  agruparDeudas, leerQuitada, historiaDeDeuda, textoCambio, abonoQueSePierde, yaAbonado, fmtDia,
  type NotaDeuda,
} from "./historiaDeudas";

// Cifras REALES de producción, leídas el 1-dic-2026.

const BRANDON = "brandon";
const nombres: Record<string, string> = { [BRANDON]: "Brandon Rojas" };
const nombre = (id: string | null) => (id ? nombres[id] ?? null : null);

const deuda = (p: Partial<Deuda> & Pick<Deuda, "id" | "concepto" | "monto" | "monto_pendiente" | "estado" | "created_at">): Deuda => ({
  contrato_id: "libinto", descripcion: "", registrado_por: BRANDON, convenio_id: null, ...p,
});

const nota = (p: Partial<NotaDeuda> & Pick<NotaDeuda, "id" | "campo" | "created_at">): NotaDeuda => ({
  contrato_id: "libinto", deuda_id: null, valor_anterior: null, valor_nuevo: null, editado_por: null, ...p,
});

// LIBINTO PATERNINA (XZT89H): una deuda en cada estado.
const DEUDAS_LIBINTO: Deuda[] = [
  deuda({ id: "9225d168", concepto: "migracion", descripcion: "EXCEL VIEJO", monto: 880000, monto_pendiente: 880000, estado: "en_convenio", convenio_id: "2d447a27", created_at: "2026-08-05T02:03:21.85052+00:00" }),
  deuda({ id: "821a042f", concepto: "multa_recoleccion", descripcion: "Multa por recolección/inmovilización", monto: 20000, monto_pendiente: 0, estado: "pagada", created_at: "2026-08-05T14:19:29.249641+00:00" }),
  deuda({ id: "74e535a3", concepto: "multa_recoleccion", descripcion: "Inmovilizacion del día sábado 19/09", monto: 30000, monto_pendiente: 30000, estado: "pendiente", created_at: "2026-11-17T15:47:18.795869+00:00" }),
  deuda({ id: "ef5530db", concepto: "multa_recoleccion", descripcion: "Inmovilizacion atrasadas ", monto: 30000, monto_pendiente: 30000, estado: "pendiente", created_at: "2026-11-17T18:09:48.530995+00:00" }),
];

const NOTAS_LIBINTO: NotaDeuda[] = [
  nota({ id: "a1", campo: "Deuda ELIMINADA", created_at: "2026-11-17T15:04:43.876547+00:00", editado_por: BRANDON,
    valor_anterior: "lavada — Lavada del vehículo al recibirlo · pendiente $15.000 de $15.000 · estaba pendiente · creada el 16/11/2026", valor_nuevo: "(eliminada)" }),
  nota({ id: "a2", campo: "Deuda ELIMINADA", created_at: "2026-11-17T15:32:56.034969+00:00", editado_por: BRANDON,
    valor_anterior: "multa_recoleccion — Multa por recolección/inmovilización · pendiente $30.000 de $30.000 · estaba pendiente · creada el 16/11/2026", valor_nuevo: "(eliminada)" }),
  nota({ id: "a3", campo: "Deuda ELIMINADA", created_at: "2026-11-17T15:33:03.152595+00:00", editado_por: BRANDON,
    valor_anterior: "multa_recoleccion — Inmovilizacion del día sábado 19/09 · pendiente $30.000 de $30.000 · estaba pendiente · creada el 21/09/2026", valor_nuevo: "(eliminada)" }),
  nota({ id: "a4", campo: "Deuda: descripción", created_at: "2026-11-26T17:14:20.808041+00:00", editado_por: BRANDON,
    valor_anterior: "Tarifas atrasadas ", valor_nuevo: "Inmovilizacion atrasadas " }),
];

const CONVENIO_LIBINTO = {
  id: "2d447a27", contrato_id: "libinto", numero_convenio: 1, deuda_total: 1082000, cuota_por_periodo: 100000,
  numero_cuotas: 11, cuotas_pagadas: 9, estado: "activo", created_at: "2026-08-05T18:08:29.88483+00:00",
} as Convenio;

describe("agruparDeudas — la pestaña ya no sale vacía cuando la deuda «pasó a otro lado»", () => {
  const g = agruparDeudas(DEUDAS_LIBINTO, NOTAS_LIBINTO);

  it("cada deuda va a su grupo por su estado", () => {
    expect(g.porCobrar.map(d => d.id)).toEqual(["74e535a3", "ef5530db"]);
    expect(g.enAcuerdo.map(d => d.id)).toEqual(["9225d168"]);
    expect(g.pagadas.map(d => d.id)).toEqual(["821a042f"]);
    expect(g.rodadas).toEqual([]);
    expect(g.quitadas).toHaveLength(3);
  });

  it("por cobrar hoy = solo lo que les falta a las pendientes (las del acuerdo NO suman)", () => {
    // Si sumara los $880.000 del acuerdo diría que debe $940.000: el defecto de LIBINTO de agosto.
    expect(g.totalPorCobrar).toBe(60000);
  });

  it("la quitada más nueva va primero", () => {
    expect(g.quitadas.map(q => q.nota.id)).toEqual(["a3", "a2", "a1"]);
  });

  it("el cambio de antes de la mig 231 (sin deuda_id) va aparte, no se le pega a ninguna deuda", () => {
    expect(g.cambiosSinDeuda.map(n => n.id)).toEqual(["a4"]);
  });

  it("las correcciones hechas con SQL («Deuda nueva», …) también son cambios a mano", () => {
    const n = nota({ id: "sql", campo: "Deuda nueva", created_at: "2026-11-10T00:00:00Z", valor_anterior: "(no existía)", valor_nuevo: "migracion $70.000" });
    expect(agruparDeudas(DEUDAS_LIBINTO, [n]).cambiosSinDeuda.map(x => x.id)).toEqual(["sql"]);
    expect(textoCambio(n)).toBe("Deuda nueva: «(no existía)» → «migracion $70.000»");
  });

  it("un cambio de una deuda que después se quitó también va aparte", () => {
    const n = nota({ id: "x", campo: "Deuda: monto original", created_at: "2026-11-20T00:00:00Z", deuda_id: "ya-no-existe" });
    expect(agruparDeudas(DEUDAS_LIBINTO, [n]).cambiosSinDeuda.map(x => x.id)).toEqual(["x"]);
  });
});

describe("leerQuitada — el renglón que escribe la base al borrar (mig 189)", () => {
  it("lee concepto, descripción, montos, estado y fecha", () => {
    const q = leerQuitada(NOTAS_LIBINTO[0]);
    expect(q).toMatchObject({ concepto: "lavada", descripcion: "Lavada del vehículo al recibirlo", pendiente: 15000, monto: 15000, estaba: "pendiente", creadaEl: "16/11/2026" });
  });

  it("la lavada de SAMIR (quitada por SQL el 1-dic, ya pagada, sin usuario)", () => {
    const q = leerQuitada(nota({ id: "s", campo: "Deuda ELIMINADA", created_at: "2026-12-01T18:20:00Z",
      valor_anterior: "lavada — Lavada del vehículo al recibirlo · pendiente $0 de $15.000 · estaba pagada · creada el 12/11/2026" }));
    expect(q).toMatchObject({ pendiente: 0, monto: 15000, estaba: "pagada", creadaEl: "12/11/2026" });
    expect(q.nota.editado_por).toBeNull();
  });

  it("si el texto no tiene el formato, no inventa: deja el texto y los campos en null", () => {
    const q = leerQuitada(nota({ id: "r", campo: "Deuda ELIMINADA", created_at: "2026-01-01T00:00:00Z", valor_anterior: "algo raro" }));
    expect(q).toMatchObject({ texto: "algo raro", concepto: null, monto: null });
  });

  it("descripción vacía", () => {
    const q = leerQuitada(nota({ id: "v", campo: "Deuda ELIMINADA", created_at: "2026-01-01T00:00:00Z",
      valor_anterior: "otro — (sin descripción) · pendiente $1.234.500 de $2.000.000 · estaba pendiente · creada el 01/02/2026" }));
    expect(q).toMatchObject({ descripcion: "", pendiente: 1234500, monto: 2000000 });
  });
});

describe("historiaDeDeuda — solo lo que la base tiene escrito", () => {
  it("la deuda del sistema viejo de LIBINTO, dentro del acuerdo que va en 9 de 11", () => {
    const pasos = historiaDeDeuda(DEUDAS_LIBINTO[0], { convenio: CONVENIO_LIBINTO, notas: NOTAS_LIBINTO, nombre });
    expect(pasos.map(p => p.tipo)).toEqual(["nacio", "acuerdo", "estado"]);
    expect(pasos[0]).toMatchObject({ titulo: "La anotó Brandon Rojas", detalle: "Saldo del sistema viejo · EXCEL VIEJO" });
    expect(pasos[1]).toMatchObject({ titulo: "Entró al acuerdo N.º 1", detalle: "El acuerdo se firmó el 5 ago 2026 · Va 9 de 11 cuotas" });
    // Nunca «debe $880.000»: eso fue lo que entró, el acuerdo ya va casi pagado.
    expect(pasos[2]).toMatchObject({ titulo: "Se paga con las cuotas del acuerdo", detalle: "Entró por $880.000" });
  });

  it("una pagada dice que se pagó, pero NO con qué pago ni cuándo (la base no lo guarda)", () => {
    const pasos = historiaDeDeuda(DEUDAS_LIBINTO[1], { convenio: null, notas: [], nombre });
    expect(pasos.at(-1)).toEqual({ fecha: null, tipo: "estado", titulo: "Pagada completa", detalle: "Valía $20.000" });
  });

  it("los cambios a mano con deuda_id salen en su deuda, en orden", () => {
    const d = DEUDAS_LIBINTO[2];
    const notas = [
      nota({ id: "c2", campo: "Deuda: monto pendiente", deuda_id: d.id, created_at: "2026-11-20T10:00:00Z", valor_anterior: "30000", valor_nuevo: "20000", editado_por: BRANDON }),
      nota({ id: "c1", campo: "Deuda: descripción", deuda_id: d.id, created_at: "2026-11-19T10:00:00Z", valor_anterior: "a", valor_nuevo: "b" }),
    ];
    const pasos = historiaDeDeuda(d, { convenio: null, notas, nombre });
    expect(pasos.filter(p => p.tipo === "cambio").map(p => p.titulo)).toEqual(["Se cambió a mano", "La cambió Brandon Rojas"]);
  });

  it("pendiente con abonos dice cuánto le falta y cuánto abonó", () => {
    const d = deuda({ id: "p", concepto: "lavada", monto: 15000, monto_pendiente: 5000, estado: "pendiente", created_at: "2026-11-01T12:00:00Z" });
    expect(historiaDeDeuda(d, { convenio: null, notas: [], nombre }).at(-1))
      .toMatchObject({ titulo: "Le falta $5.000 de $15.000", detalle: "Ya abonó $10.000" });
  });

  it("sin saber quién la anotó, no se inventa un nombre", () => {
    const d = { ...DEUDAS_LIBINTO[2], registrado_por: null };
    expect(historiaDeDeuda(d, { convenio: null, notas: [], nombre })[0].titulo).toBe("Se anotó");
  });
});

describe("textoCambio", () => {
  it("la descripción de LIBINTO", () => {
    expect(textoCambio(NOTAS_LIBINTO[3])).toBe("Descripción: «Tarifas atrasadas» → «Inmovilizacion atrasadas»");
  });
  it("los montos van en pesos", () => {
    expect(textoCambio(nota({ id: "m", campo: "Deuda: monto original", created_at: "x", valor_anterior: "390000", valor_nuevo: "219000" })))
      .toBe("Valor: $390.000 → $219.000");
  });
  it("el motivo va en palabras", () => {
    expect(textoCambio(nota({ id: "k", campo: "Deuda: concepto", created_at: "x", valor_anterior: "otro", valor_nuevo: "lavada" })))
      .toBe("Motivo: Otro → Lavada");
  });
});

describe("abonoQueSePierde — el aviso antes de guardar", () => {
  // JAIRO MARIMON (RLI14H), 18-sep: valía $390.000, había abonado $380.000, le faltaban $10.000.
  const jairo = { monto: 390000, monto_pendiente: 10000 };

  it("lo que ya abonó", () => {
    expect(yaAbonado(jairo)).toBe(380000);
  });

  it("$219.000 en las dos casillas: los $380.000 abonados dejan de contar", () => {
    expect(abonoQueSePierde(jairo, 219000, 219000)).toBe(380000);
  });

  it("nuevo valor $219.000 con $0 pendiente: $161.000 de lo abonado ya no caben", () => {
    expect(abonoQueSePierde(jairo, 219000, 0)).toBe(161000);
  });

  it("subir el valor sin tocar lo abonado no avisa", () => {
    expect(abonoQueSePierde({ monto: 30000, monto_pendiente: 20000 }, 40000, 30000)).toBe(0);
  });

  it("sin abonos no hay nada que perder", () => {
    expect(abonoQueSePierde({ monto: 30000, monto_pendiente: 30000 }, 10000, 10000)).toBe(0);
  });
});

describe("fmtDia", () => {
  it("día de Colombia, sin la hora", () => {
    expect(fmtDia("2026-08-05")).toBe("5 ago 2026");
    expect(fmtDia("2026-12-01T18:20:00Z")).toBe("1 dic 2026");
  });
});

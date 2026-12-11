import { describe, it, expect } from "vitest";
import {
  recepcionDelContrato, entradaVigente, diaDeLaRecepcion, contratoParaRecepcion,
  type RecepcionMin, type ContratoMin, type RecepcionConDestino,
} from "./recepcionDelContrato";

// Esta función decide la FECHA DE CORTE de una liquidación: hasta qué día se le cobra al cliente.
// Equivocarse acá es cobrarle semanas de más a uno o de menos a otro, así que va con pruebas.

const MOTO = "moto-iew65i";
const rec = (p: Partial<RecepcionMin> & { created_at: string }): RecepcionMin => ({
  contrato_id: null, cliente_id: null, moto_id: MOTO, ...p,
});

// ── ANTONIO MONTERROZA (IEW65I) — el caso real que lo destapó ──────────────────
// Su recepción del 30-jul quedó guardada SOLO con la moto: contrato_id y cliente_id en null.
const ANTONIO: ContratoMin = {
  id: "662f1dfa", cliente_id: "115c3e68", moto_id: MOTO, fecha_entrega: "2026-06-01",
};

describe("recepción huérfana (sin contrato ni cliente)", () => {
  it("se le asigna al contrato que tenía la moto ese día", () => {
    const r = rec({ created_at: "2026-07-30T13:24:46Z" });
    expect(recepcionDelContrato([r], ANTONIO, [ANTONIO])).toBe(r);
  });

  it("una recepción ANTERIOR a la entrega no es de ese contrato", () => {
    const r = rec({ created_at: "2026-05-01T10:00:00Z" });
    expect(recepcionDelContrato([r], ANTONIO, [ANTONIO])).toBeNull();
  });
});

describe("motos reasignadas — que no se le cuelgue la recepción al dueño equivocado", () => {
  // Las 4 motos que se le quitaron a un cliente y se le entregaron a otro. Una misma placa con
  // recepciones de dueños distintos: agarrar la del otro corre la fecha de corte.
  const VIEJO: ContratoMin = { id: "c-viejo", cliente_id: "cli-viejo", moto_id: MOTO, fecha_entrega: "2025-10-25" };
  const NUEVO: ContratoMin = { id: "c-nuevo", cliente_id: "cli-nuevo", moto_id: MOTO, fecha_entrega: "2026-08-10" };
  const TODOS = [VIEJO, NUEVO];

  it("una recepción de julio es del dueño VIEJO, no del nuevo", () => {
    const r = rec({ created_at: "2026-07-20T09:00:00Z" });
    expect(recepcionDelContrato([r], VIEJO, TODOS)).toBe(r);
    expect(recepcionDelContrato([r], NUEVO, TODOS)).toBeNull();
  });

  it("una recepción posterior a la reasignación es del dueño NUEVO", () => {
    const r = rec({ created_at: "2026-08-15T09:00:00Z" });
    expect(recepcionDelContrato([r], NUEVO, TODOS)).toBe(r);
    expect(recepcionDelContrato([r], VIEJO, TODOS)).toBeNull();
  });

  it("cada contrato se queda con la suya cuando hay varias", () => {
    const rVieja = rec({ created_at: "2026-07-20T09:00:00Z" });
    const rNueva = rec({ created_at: "2026-08-15T09:00:00Z" });
    expect(recepcionDelContrato([rVieja, rNueva], VIEJO, TODOS)).toBe(rVieja);
    expect(recepcionDelContrato([rVieja, rNueva], NUEVO, TODOS)).toBe(rNueva);
  });
});

describe("recepciones que sí dicen de quién son", () => {
  it("la enlazada al contrato manda", () => {
    const mia = rec({ created_at: "2026-07-01T09:00:00Z", contrato_id: ANTONIO.id });
    expect(recepcionDelContrato([mia], ANTONIO, [ANTONIO])).toBe(mia);
  });

  it("la enlazada a OTRO contrato no se toca, aunque sea la misma moto", () => {
    const ajena = rec({ created_at: "2026-07-30T09:00:00Z", contrato_id: "otro-contrato" });
    expect(recepcionDelContrato([ajena], ANTONIO, [ANTONIO])).toBeNull();
  });

  it("sin contrato pero con cliente, alcanza el cliente", () => {
    const mia = rec({ created_at: "2026-07-30T09:00:00Z", cliente_id: ANTONIO.cliente_id });
    const ajena = rec({ created_at: "2026-07-31T09:00:00Z", cliente_id: "otro-cliente" });
    expect(recepcionDelContrato([mia, ajena], ANTONIO, [ANTONIO])).toBe(mia);
  });
});

describe("casos borde", () => {
  it("sin recepciones devuelve null", () => {
    expect(recepcionDelContrato([], ANTONIO, [ANTONIO])).toBeNull();
  });

  it("un contrato sin moto no agarra ninguna", () => {
    const sinMoto: ContratoMin = { ...ANTONIO, moto_id: null };
    expect(recepcionDelContrato([rec({ created_at: "2026-07-30T09:00:00Z" })], sinMoto, [sinMoto])).toBeNull();
  });

  it("se queda con la MÁS RECIENTE cuando hay varias suyas", () => {
    const vieja = rec({ created_at: "2026-07-01T09:00:00Z", contrato_id: ANTONIO.id });
    const nueva = rec({ created_at: "2026-07-30T09:00:00Z", contrato_id: ANTONIO.id });
    expect(recepcionDelContrato([vieja, nueva], ANTONIO, [ANTONIO])).toBe(nueva);
  });
});

// ── LO QUE ESTA FUNCIÓN HACE HOY Y SE CONSERVA (9-dic) ─────────────────────────
// Inmovilizaciones lee de aquí si el cliente se llevó la llave, y eso es de la ÚLTIMA recepción,
// sea cual sea. La fecha de corte ya NO sale de aquí: sale de `entradaVigente` (abajo). Estas
// pruebas dejan escrito que esta función sigue devolviendo la última, aunque sea una devolución o
// la de una moto prestada, para que nadie la «arregle» creyendo que decide la fecha.
describe("recepcionDelContrato sigue devolviendo la ÚLTIMA (se conserva)", () => {
  it("aunque la última sea la devolución de la moto al cliente", () => {
    const guardada = rec({ created_at: "2026-09-17T15:00:00Z", contrato_id: ANTONIO.id });
    const devuelta = { ...rec({ created_at: "2026-10-02T15:00:00Z", contrato_id: ANTONIO.id }) };
    expect(recepcionDelContrato([guardada, devuelta], ANTONIO, [ANTONIO])).toBe(devuelta);
  });

  it("aunque la última sea de la moto PRESTADA enlazada al contrato", () => {
    const guardada = rec({ created_at: "2026-09-17T15:00:00Z", contrato_id: ANTONIO.id });
    const prestada = rec({ created_at: "2026-09-20T15:00:00Z", contrato_id: ANTONIO.id, moto_id: "otra-moto" });
    expect(recepcionDelContrato([guardada, prestada], ANTONIO, [ANTONIO])).toBe(prestada);
  });
});

// ── LA FECHA DE CORTE: desde qué día está la moto en la empresa (9-dic) ────────
const r2 = (created_at: string, motivo: string, ubicacion_destino: string, extra: Partial<RecepcionConDestino> = {}): RecepcionConDestino =>
  ({ contrato_id: ANTONIO.id, cliente_id: null, moto_id: MOTO, created_at, motivo, ubicacion_destino, ...extra });

describe("entradaVigente — la fecha que se propone como corte", () => {
  it("JORDAN: entregó el 22-sep y la liquidación se abrió el 24 → cuenta la PRIMERA entrada", () => {
    const entrega = r2("2026-09-22T15:00:00Z", "entrega_voluntaria", "bodega", { contrato_id: null });
    const liq = r2("2026-09-24T15:00:00Z", "liquidacion", "taller");
    expect(entradaVigente([liq, entrega], ANTONIO, [ANTONIO])).toBe(entrega);
  });

  it("JAIME (RLZ95H): guardada el 17-sep y devuelta el 2-oct → la moto está con él: null", () => {
    const guardada = r2("2026-09-17T15:00:00Z", "retencion_mora", "bodega");
    const devuelta = r2("2026-10-02T15:00:00Z", "otro", "con_cliente");
    expect(entradaVigente([guardada, devuelta], ANTONIO, [ANTONIO])).toBeNull();
  });

  it("guardada, devuelta y guardada otra vez → la última vez que entró", () => {
    const a = r2("2026-08-11T15:00:00Z", "entrega_voluntaria", "bodega");
    const b = r2("2026-08-29T15:00:00Z", "otro", "con_cliente");
    const c = r2("2026-09-11T15:00:00Z", "entrega_voluntaria", "bodega");
    expect(entradaVigente([c, a, b], ANTONIO, [ANTONIO])).toBe(c);
  });

  it("retenida y luego pasada al taller sin devolverla → desde que la retuvieron", () => {
    const ret = r2("2026-10-02T15:00:00Z", "retencion_mora", "bodega");
    const taller = r2("2026-10-20T15:00:00Z", "liquidacion", "taller");
    expect(entradaVigente([ret, taller], ANTONIO, [ANTONIO])).toBe(ret);
  });

  it("los movimientos de la moto PRESTADA no cuentan, aunque estén enlazados al contrato", () => {
    const guardada = r2("2026-09-17T15:00:00Z", "retencion_mora", "bodega");
    const entregaPrestada = r2("2026-09-18T15:00:00Z", "prestamo_entrega", "con_cliente", { moto_id: "prestada" });
    const devPrestada = r2("2026-09-30T15:00:00Z", "prestamo_devolucion", "bodega", { moto_id: "prestada" });
    expect(entradaVigente([guardada, entregaPrestada, devPrestada], ANTONIO, [ANTONIO])).toBe(guardada);
  });

  it("una recepción de OTRA moto enlazada al contrato (moto cambiada) no cuenta", () => {
    const otra = r2("2026-09-17T15:00:00Z", "retencion_mora", "bodega", { moto_id: "moto-vieja" });
    expect(entradaVigente([otra], ANTONIO, [ANTONIO])).toBeNull();
  });

  it("sin recepciones, o con un contrato sin moto → null", () => {
    expect(entradaVigente([], ANTONIO, [ANTONIO])).toBeNull();
    const sinMoto: ContratoMin = { ...ANTONIO, moto_id: null };
    expect(entradaVigente([r2("2026-09-17T15:00:00Z", "retencion_mora", "bodega")], sinMoto, [sinMoto])).toBeNull();
  });

  it("respeta de quién es la recepción igual que recepcionDelContrato (la de otro contrato no cuenta)", () => {
    const ajena = r2("2026-09-17T15:00:00Z", "retencion_mora", "bodega", { contrato_id: "otro-contrato" });
    expect(entradaVigente([ajena], ANTONIO, [ANTONIO])).toBeNull();
  });
});

describe("diaDeLaRecepcion — el día en hora de Colombia", () => {
  it("guardada a las 8 p. m. del 22-sep en Cartagena (1 a. m. del 23 en hora universal) es del 22", () => {
    expect(diaDeLaRecepcion({ created_at: "2026-09-23T01:00:00Z" })).toBe("2026-09-22");
  });
  it("a mediodía no cambia nada", () => {
    expect(diaDeLaRecepcion({ created_at: "2026-09-22T17:00:00Z" })).toBe("2026-09-22");
  });
});

describe("contratoParaRecepcion — la recepción nace diciendo de quién es (11-dic)", () => {
  // Las 5 entregas voluntarias desde el 1-nov se guardaron sin contrato ni cliente desde la ficha de
  // la moto. Ahora se guardan pegadas al contrato que tiene la moto.
  const ACTIVO = { id: "c-activo", cliente_id: "cli-activo", moto_id: MOTO, fecha_entrega: "2026-08-10", estado: "Activo" };
  const SUSP_VIEJO = { id: "c-susp-viejo", cliente_id: "cli-1", moto_id: MOTO, fecha_entrega: "2025-10-25", estado: "Suspendido" };
  const SUSP_NUEVO = { id: "c-susp-nuevo", cliente_id: "cli-2", moto_id: MOTO, fecha_entrega: "2026-06-01", estado: "Suspendido" };
  const FINALIZADO = { id: "c-fin", cliente_id: "cli-3", moto_id: MOTO, fecha_entrega: "2026-09-01", estado: "Finalizado" };
  const DE_OTRA_MOTO = { id: "c-otra", cliente_id: "cli-4", moto_id: "otra-moto", fecha_entrega: "2026-09-01", estado: "Activo" };

  it("el contrato Activo de esa moto gana", () => {
    expect(contratoParaRecepcion(MOTO, [SUSP_NUEVO, FINALIZADO, ACTIVO, DE_OTRA_MOTO])).toBe(ACTIVO);
  });

  it("sin Activo, el Suspendido más reciente", () => {
    expect(contratoParaRecepcion(MOTO, [SUSP_VIEJO, SUSP_NUEVO, FINALIZADO])).toBe(SUSP_NUEVO);
  });

  it("sin Activo ni Suspendido (moto nueva o devuelta) no es de nadie: se guarda como antes", () => {
    expect(contratoParaRecepcion(MOTO, [FINALIZADO, DE_OTRA_MOTO])).toBeNull();
    expect(contratoParaRecepcion(MOTO, [])).toBeNull();
  });

  it("la recepción guardada así es del contrato que tiene la moto y NO del dueño anterior", () => {
    // Moto reasignada: el viejo quedó suspendido y el nuevo la tiene activa.
    const VIEJO = { ...SUSP_VIEJO };
    const NUEVO = { ...ACTIVO };
    const dueno = contratoParaRecepcion(MOTO, [VIEJO, NUEVO])!;
    const r = rec({ created_at: "2026-12-10T15:00:00Z", contrato_id: dueno.id, cliente_id: dueno.cliente_id });
    expect(recepcionDelContrato([r], NUEVO, [VIEJO, NUEVO])).toBe(r);
    expect(recepcionDelContrato([r], VIEJO, [VIEJO, NUEVO])).toBeNull();
  });
});

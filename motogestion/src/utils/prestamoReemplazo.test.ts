import { describe, it, expect } from "vitest";
import {
  cuentaAlquiler, prestamoActivoDelContrato, prestamoActivoDePrestada, prestamoActivoDeOriginal,
  placasDelContrato, contratoTienePlaca, type PagoDeAlquiler,
} from "./prestamoReemplazo";

const C = "contrato-nihayl";
const PROPIA = "moto-rml42h";
const PRESTADA = "moto-dpu52i";

const prestamo = {
  contrato_id: C, estado: "activo", moto_prestada_id: PRESTADA, moto_original_id: PROPIA,
  fecha_inicio: "2026-11-26", fecha_fin: null as string | null, tarifa_dia: 27000,
};
const pago = (valor: number, extra: Partial<PagoDeAlquiler> = {}): PagoDeAlquiler => ({
  contrato_id: C, tipo_registro: "alquiler_reemplazo", estado: "Confirmado", fecha: "2026-11-27", valor, ...extra,
});

// La cuenta tal como la hacía Inmovilizaciones antes de mudarla: si alguno de estos cambia,
// el recuadro del cliente y la pantalla de devolución dejarían de decir lo mismo.
describe("cuentaAlquiler — comportamiento que ya tenía Inmovilizaciones", () => {
  it("7 días de préstamo a $27.000 y dos días pagados", () => {
    expect(cuentaAlquiler(prestamo, [pago(27000), pago(27000, { fecha: "2026-11-28" })], "2026-12-03"))
      .toEqual({ dias: 7, generado: 189000, pagado: 54000, saldo: 135000 });
  });

  it("el mismo día que empieza cuenta 1 día, no 0", () => {
    expect(cuentaAlquiler(prestamo, [], "2026-11-26")).toEqual({ dias: 1, generado: 27000, pagado: 0, saldo: 27000 });
  });

  it("un préstamo cerrado se cuenta hasta su fecha de fin, no hasta hoy", () => {
    const cerrado = { ...prestamo, estado: "cerrado", fecha_fin: "2026-11-29" };
    expect(cuentaAlquiler(cerrado, [], "2026-12-03").dias).toBe(3);
  });

  it("no cuenta pagos rechazados, de otro contrato, de cuota normal ni de antes del préstamo", () => {
    const r = cuentaAlquiler(prestamo, [
      pago(27000, { estado: "Rechazado" }),
      pago(27000, { contrato_id: "otro" }),
      pago(202000, { tipo_registro: "normal" }),
      pago(27000, { fecha: "2026-11-20" }),
    ], "2026-12-03");
    expect(r.pagado).toBe(0);
    expect(r.saldo).toBe(189000);
  });

  it("un pago por confirmar sí cuenta como pagado", () => {
    expect(cuentaAlquiler(prestamo, [pago(27000, { estado: "Pendiente" })], "2026-12-03").pagado).toBe(27000);
  });

  it("si pagó de más, le falta $0 (nunca negativo)", () => {
    expect(cuentaAlquiler(prestamo, [pago(300000)], "2026-12-03").saldo).toBe(0);
  });
});

describe("quién anda en una prestada", () => {
  const cerrado = { ...prestamo, contrato_id: "contrato-viejo", estado: "cerrado" };

  it("el contrato con préstamo activo anda en prestada; con uno cerrado, no", () => {
    expect(prestamoActivoDelContrato(C, [prestamo])).toBe(prestamo);
    expect(prestamoActivoDelContrato("contrato-viejo", [cerrado])).toBeNull();
  });

  it("la moto prestada y la moto propia se reconocen cada una por su lado", () => {
    expect(prestamoActivoDePrestada(PRESTADA, [prestamo])).toBe(prestamo);
    expect(prestamoActivoDePrestada(PROPIA, [prestamo])).toBeNull();
    expect(prestamoActivoDeOriginal(PROPIA, [prestamo])).toBe(prestamo);
    expect(prestamoActivoDeOriginal(PRESTADA, [prestamo])).toBeNull();
  });
});

describe("buscar un contrato por placa", () => {
  const motos = [{ id: PROPIA, placa: "RML42H" }, { id: PRESTADA, placa: "DPU52I" }];
  const contrato = { id: C, moto_id: PRESTADA };

  it("mientras anda en la prestada, se encuentra por las dos placas", () => {
    expect(placasDelContrato(contrato, motos, [prestamo])).toEqual(["DPU52I", "RML42H"]);
    expect(contratoTienePlaca(contrato, motos, [prestamo], "rml42")).toBe(true);
    expect(contratoTienePlaca(contrato, motos, [prestamo], "dpu52")).toBe(true);
  });

  it("sin préstamo, solo por la placa que tiene", () => {
    const normal = { id: "otro", moto_id: PROPIA };
    expect(placasDelContrato(normal, motos, [prestamo])).toEqual(["RML42H"]);
    expect(contratoTienePlaca(normal, motos, [prestamo], "dpu52")).toBe(false);
  });

  it("un contrato sin moto no tiene placas", () => {
    expect(placasDelContrato({ id: "x", moto_id: null }, motos, [])).toEqual([]);
  });
});

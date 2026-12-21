import { describe, it, expect } from "vitest";
import { SIN_SUPERVISOR, nombreDelFiltro, opcionesSupervisor, supervisorDelContrato } from "./supervisorCartera";

// D-118: el filtro de Cartera por supervisor. Lo que no se puede romper: que cada contrato caiga en
// UN solo supervisor (o en «Sin supervisor») y que las cuentas de la lista sumen el total.

const motoPorId = new Map<string, { subadmin_id?: string | null }>([
  ["m1", { subadmin_id: "brandon" }],
  ["m2", { subadmin_id: "brandon" }],
  ["m3", { subadmin_id: "ariza" }],
  ["m4", { subadmin_id: null }],
  ["m5", {}],
]);
const nombres: Record<string, string> = { brandon: "Brandon Rojas", ariza: "Carlos Ariza" };
const nombreDe = (id: string) => nombres[id] ?? null;

describe("supervisorDelContrato", () => {
  it("es el supervisor de su moto", () => {
    expect(supervisorDelContrato("m1", motoPorId)).toBe("brandon");
  });
  it("moto sin supervisor, moto que no llegó o contrato sin moto: «Sin supervisor»", () => {
    expect(supervisorDelContrato("m4", motoPorId)).toBe(SIN_SUPERVISOR);
    expect(supervisorDelContrato("m5", motoPorId)).toBe(SIN_SUPERVISOR);
    expect(supervisorDelContrato("no-existe", motoPorId)).toBe(SIN_SUPERVISOR);
    expect(supervisorDelContrato(null, motoPorId)).toBe(SIN_SUPERVISOR);
  });
});

describe("opcionesSupervisor", () => {
  const contratos = [{ moto_id: "m1" }, { moto_id: "m2" }, { moto_id: "m3" }, { moto_id: "m4" }, { moto_id: null }];

  it("por nombre, con su cuenta, y «Sin supervisor» al final", () => {
    expect(opcionesSupervisor(contratos, motoPorId, nombreDe)).toEqual([
      { id: "brandon", nombre: "BRANDON ROJAS", cuenta: 2 },
      { id: "ariza", nombre: "CARLOS ARIZA", cuenta: 1 },
      { id: SIN_SUPERVISOR, nombre: "Sin supervisor", cuenta: 2 },
    ]);
  });

  it("las cuentas suman el total: ningún contrato se pierde ni se cuenta dos veces", () => {
    const total = opcionesSupervisor(contratos, motoPorId, nombreDe).reduce((s, o) => s + o.cuenta, 0);
    expect(total).toBe(contratos.length);
  });

  it("sin contratos sueltos no aparece «Sin supervisor»", () => {
    const ops = opcionesSupervisor([{ moto_id: "m1" }], motoPorId, nombreDe);
    expect(ops.map(o => o.id)).toEqual(["brandon"]);
  });

  it("el filtro que llegó desde Reportes se agrega con 0 si hoy no tiene contratos", () => {
    const ops = opcionesSupervisor([{ moto_id: "m1" }], motoPorId, nombreDe, "ariza");
    expect(ops).toContainEqual({ id: "ariza", nombre: "CARLOS ARIZA", cuenta: 0 });
  });
});

describe("nombreDelFiltro", () => {
  it("en mayúscula, o «Sin supervisor»", () => {
    expect(nombreDelFiltro("brandon", nombreDe)).toBe("BRANDON ROJAS");
    expect(nombreDelFiltro(SIN_SUPERVISOR, nombreDe)).toBe("Sin supervisor");
    expect(nombreDelFiltro("desconocido", nombreDe)).toBe("SUPERVISOR");
  });
});

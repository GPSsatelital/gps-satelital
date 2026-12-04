import { describe, it, expect } from "vitest";
import { edadEnAnios, entraPorExcepcion, fechaEnQueCumple, problemaIngreso, problemaNacimiento, soloDigitos, textoEdad } from "./edad";

// D-098 (3-dic-2026): para ingresar, el cliente debe tener 22 años o más. Estos casos son los
// que se equivocan fácil: el día exacto del cumpleaños, el 29 de febrero y las fechas imposibles.
// La base (mig 233) hace la MISMA cuenta; si se cambia aquí, se cambia allá.

describe("edadEnAnios", () => {
  it("cumple hoy: ya tiene los años", () => {
    expect(edadEnAnios("2004-12-03", "2026-12-03")).toBe(22);
  });
  it("cumple mañana: todavía le falta uno", () => {
    expect(edadEnAnios("2004-12-04", "2026-12-03")).toBe(21);
  });
  it("cumplió ayer", () => {
    expect(edadEnAnios("2004-12-02", "2026-12-03")).toBe(22);
  });
  it("29 de febrero: en año no bisiesto cumple el 1 de marzo", () => {
    expect(edadEnAnios("2004-02-29", "2026-02-28")).toBe(21);
    expect(edadEnAnios("2004-02-29", "2026-03-01")).toBe(22);
  });
  it("29 de febrero: en año bisiesto cumple ese mismo día", () => {
    expect(edadEnAnios("2006-02-29", "2028-02-29")).toBeNull(); // 2006 no tuvo 29 de febrero
    expect(edadEnAnios("2004-02-29", "2028-02-28")).toBe(23);
    expect(edadEnAnios("2004-02-29", "2028-02-29")).toBe(24);
  });
  it("fechas imposibles o vacías no dan edad", () => {
    expect(edadEnAnios("2005-02-30", "2026-12-03")).toBeNull();
    expect(edadEnAnios("", "2026-12-03")).toBeNull();
    expect(edadEnAnios(null, "2026-12-03")).toBeNull();
    expect(edadEnAnios("15/03/2005", "2026-12-03")).toBeNull();
  });
});

describe("fechaEnQueCumple", () => {
  it("día normal", () => {
    expect(fechaEnQueCumple("2005-03-15", 22)).toBe("2027-03-15");
  });
  it("29 de febrero hacia año no bisiesto → 1 de marzo", () => {
    expect(fechaEnQueCumple("2004-02-29", 22)).toBe("2026-03-01");
  });
  it("29 de febrero hacia año bisiesto → 29 de febrero", () => {
    expect(fechaEnQueCumple("2004-02-29", 24)).toBe("2028-02-29");
  });
});

describe("problemaNacimiento — al ingresar", () => {
  const hoy = "2026-12-03";
  it("22 años justos el día de hoy: entra", () => {
    expect(problemaNacimiento("2004-12-03", hoy, "ingreso")).toBeNull();
  });
  it("cumple 22 mañana: no entra y dice cuándo cumple", () => {
    expect(problemaNacimiento("2004-12-04", hoy, "ingreso"))
      .toBe("Tiene 21 años: el mínimo es 22. Cumple 22 el 04/12/2026.");
  });
  it("sin fecha: no entra", () => {
    expect(problemaNacimiento("", hoy, "ingreso")).toBe("Falta la fecha de nacimiento (está en la cédula).");
    expect(problemaNacimiento(null, hoy, "ingreso")).toBe("Falta la fecha de nacimiento (está en la cédula).");
  });
  it("fecha futura: no entra", () => {
    expect(problemaNacimiento("2026-12-04", hoy, "ingreso")).toBe("La fecha de nacimiento no puede ser después de hoy.");
  });
  it("error de dedo (más de 100 años): no entra", () => {
    expect(problemaNacimiento("0199-05-10", hoy, "ingreso")).toBe("Revise la fecha de nacimiento: daría 1827 años.");
  });
  it("100 años justos todavía es creíble", () => {
    expect(problemaNacimiento("1926-12-03", hoy, "ingreso")).toBeNull();
  });
  it("29 de febrero de 2004, el 28-feb-2026: todavía no entra", () => {
    expect(problemaNacimiento("2004-02-29", "2026-02-28", "ingreso"))
      .toBe("Tiene 21 años: el mínimo es 22. Cumple 22 el 01/03/2026.");
    expect(problemaNacimiento("2004-02-29", "2026-03-01", "ingreso")).toBeNull();
  });
});

describe("problemaNacimiento — al editar a uno que ya estaba", () => {
  const hoy = "2026-12-03";
  it("puede quedar vacía", () => {
    expect(problemaNacimiento("", hoy, "dato")).toBeNull();
  });
  it("no hay mínimo: un activo de 21 se guarda con su fecha", () => {
    expect(problemaNacimiento("2005-03-15", hoy, "dato")).toBeNull();
  });
  it("pero tiene que ser creíble", () => {
    expect(problemaNacimiento("2027-01-01", hoy, "dato")).toBe("La fecha de nacimiento no puede ser después de hoy.");
    expect(problemaNacimiento("0199-05-10", hoy, "dato")).toBe("Revise la fecha de nacimiento: daría 1827 años.");
  });
});

// D-099 (4-dic-2026): el administrador principal puede autorizar a alguien de 18 a 21 años.
// Con 17 o menos no entra nadie. La base (mig 236, problema_ingreso) da los mismos textos.
describe("problemaIngreso — con y sin la autorización del administrador principal", () => {
  const hoy = "2026-12-04";
  it("21 años con autorización: entra", () => {
    expect(problemaIngreso("2005-03-15", hoy, true)).toBeNull();
  });
  it("21 años sin autorización: no entra y dice quién puede autorizarlo", () => {
    expect(problemaIngreso("2005-03-15", hoy, false))
      .toBe("Tiene 21 años: el mínimo es 22. Cumple 22 el 15/03/2027. Solo el administrador principal puede autorizarlo por excepción.");
  });
  it("18 años justos hoy con autorización: entra", () => {
    expect(problemaIngreso("2008-12-04", hoy, true)).toBeNull();
  });
  it("cumple 18 mañana: ni con autorización entra", () => {
    expect(problemaIngreso("2008-12-05", hoy, true))
      .toBe("Tiene 17 años: ni con autorización entra antes de los 18. Cumple 18 el 05/12/2026.");
  });
  it("17 años sin autorización: el aviso de siempre, sin ofrecer la excepción", () => {
    expect(problemaIngreso("2008-12-05", hoy, false))
      .toBe("Tiene 17 años: el mínimo es 22. Cumple 22 el 05/12/2030.");
  });
  it("22 años o más: entra con o sin autorización", () => {
    expect(problemaIngreso("2004-12-04", hoy, false)).toBeNull();
    expect(problemaIngreso("2004-12-04", hoy, true)).toBeNull();
  });
  it("la autorización no salva una fecha vacía, futura o de dedo", () => {
    expect(problemaIngreso(null, hoy, true)).toBe("Falta la fecha de nacimiento (está en la cédula).");
    expect(problemaIngreso("2026-12-05", hoy, true)).toBe("La fecha de nacimiento no puede ser después de hoy.");
    expect(problemaIngreso("0199-05-10", hoy, true)).toBe("Revise la fecha de nacimiento: daría 1827 años.");
  });
  it("29 de febrero: con 17 el 28-feb, cumple 18 el 1 de marzo", () => {
    expect(problemaIngreso("2008-02-29", "2026-02-28", true))
      .toBe("Tiene 17 años: ni con autorización entra antes de los 18. Cumple 18 el 01/03/2026.");
    expect(problemaIngreso("2008-02-29", "2026-03-01", true)).toBeNull();
  });
});

describe("entraPorExcepcion — cuándo sale el aviso amarillo", () => {
  const hoy = "2026-12-04";
  it("solo con autorización y de 18 a 21 años", () => {
    expect(entraPorExcepcion("2005-03-15", hoy, true)).toBe(true);
    expect(entraPorExcepcion("2005-03-15", hoy, false)).toBe(false);
    expect(entraPorExcepcion("2004-12-04", hoy, true)).toBe(false);
    expect(entraPorExcepcion("2008-12-05", hoy, true)).toBe(false);
    expect(entraPorExcepcion(null, hoy, true)).toBe(false);
  });
});

describe("soloDigitos", () => {
  it("la cédula con puntos o espacios queda en números", () => {
    expect(soloDigitos("1.047.000.000")).toBe("1047000000");
    expect(soloDigitos(" 1047 000 000 ")).toBe("1047000000");
    expect(soloDigitos(null)).toBe("");
  });
});

describe("textoEdad", () => {
  it("con fecha", () => {
    expect(textoEdad("1997-03-15", "2026-12-03")).toBe("29 años · nació 15/03/1997");
  });
  it("sin fecha", () => {
    expect(textoEdad(null, "2026-12-03")).toBe("Sin dato");
  });
});

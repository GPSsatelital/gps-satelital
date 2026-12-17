import { describe, it, expect } from "vitest";
import wizard from "../pages/WizardContrato.tsx?raw";
import {
  LISTA_ACTA, MODALIDAD_ACTA, ultimaSalidaHaciaElCliente, ultimaEntradaALaEmpresa, diasDeTenencia, kmRodados,
  fechaLargaActa, horaActa, fechaCortaActa, diaColombia, textoDias, miles, numeroActaTexto,
  personaDeFirma, opcionesDeFirma, faltaParaGuardar, resumenLista, comparacionLista, textoActa, textoCopiaWhatsApp,
  faltaEnActa, filaNuevaActa, tiqueteDelActa, idNuevoActa, BORRADOR_ACTA_VACIO, textoLlave, contratoDeLaVezAnterior, etiquetaFirmaActa,
  type ActaPrevia, type BorradorActa, type DatosNuevaActa, type DatosTextoActa, type FilaActa, type ListaActa,
  type RecepcionParaActa,
} from "./actaVehiculo";

// ACTA DE ENTREGA Y RECIBO (D-066, mig 216). Estas pruebas cuidan lo que el acta afirma ante una
// autoridad: desde cuándo tenía la moto el cliente, cuántos días y km, y el texto que firma.

const rec = (id: string, destino: string, creada: string, km: number | null = null, moto = "m1"): RecepcionParaActa => ({
  id, moto_id: moto, ubicacion_destino: destino, created_at: creada, kilometros: km,
});
const contrato = { moto_id: "m1", fecha_entrega: "2026-07-02" };

describe("acta — la lista de chequeo", () => {
  it("trae los 9 puntos del asistente con las mismas palabras", () => {
    for (const p of LISTA_ACTA.slice(0, 9)) expect(wizard).toContain(`"${p.label}"`);
  });
  it("suma la placa, la licencia de tránsito, el SOAT y el casco", () => {
    expect(LISTA_ACTA.slice(9).map(p => p.clave)).toEqual(["placa", "licencia_transito", "soat", "casco"]);
  });
  it("cuenta Sí, No y sin revisar", () => {
    expect(resumenLista({ frenos: "si", llantas: "no", placa: null })).toEqual({ si: 1, no: 1, sinRevisar: 11 });
  });
  it("marca el cambio contra la vez anterior, y no lo inventa si antes no se revisó", () => {
    const c = comparacionLista({ espejos: "si" }, { espejos: "no", frenos: "si" });
    expect(c.find(x => x.clave === "espejos")?.cambio).toBe(true);
    expect(c.find(x => x.clave === "frenos")?.cambio).toBe(false);
  });
});

describe("acta — las fechas van en hora de Colombia", () => {
  it("la hora que guarda el servidor se lee en Cartagena", () => {
    expect(fechaLargaActa({ fecha: "2026-11-07T17:06:25.166984+00:00", soloFecha: false }))
      .toBe("sábado 7 de noviembre de 2026, a las 12:06 p. m.");
  });
  it("una fecha de solo día no lleva hora", () => {
    expect(fechaLargaActa({ fecha: "2026-07-02", soloFecha: true })).toBe("jueves 2 de julio de 2026");
  });
  it("a las 3 de la madrugada en UTC todavía es el día anterior en Cartagena", () => {
    expect(diaColombia("2026-11-07T03:00:00Z")).toBe("2026-11-06");
    expect(horaActa("2026-11-07T03:00:00Z")).toBe("10:00 p. m.");
  });
  it("la medianoche y el mediodía", () => {
    expect(horaActa("2026-11-07T05:00:00Z")).toBe("12:00 a. m.");
    expect(horaActa("2026-11-07T17:00:00Z")).toBe("12:00 p. m.");
  });
  it("la fecha corta del mensaje", () => {
    expect(fechaCortaActa({ fecha: "2026-11-07T17:06:25Z", soloFecha: false })).toBe("7/11/2026");
  });
});

describe("acta — días y kilómetros", () => {
  it("cuenta días de calendario de Colombia", () => {
    expect(diasDeTenencia({ fecha: "2026-07-02", soloFecha: true }, "2026-11-01T20:00:00Z")).toBe(122);
    expect(diasDeTenencia({ fecha: "2026-11-06T22:00:00Z", soloFecha: false }, "2026-11-07T14:00:00Z")).toBe(1);
    expect(diasDeTenencia({ fecha: "2026-11-07T13:00:00Z", soloFecha: false }, "2026-11-07T17:00:00Z")).toBe(0);
  });
  it("dice los días en palabras", () => {
    expect([textoDias(0), textoDias(1), textoDias(34)]).toEqual(["menos de un día", "1 día", "34 días"]);
  });
  it("rodó la diferencia", () => {
    expect(kmRodados(12430, 8210)).toEqual({ km: 4220, aviso: null });
  });
  it("si salen negativos, avisa en vez de restar", () => {
    const r = kmRodados(8000, 8210);
    expect(r.km).toBeNull();
    expect(r.aviso).toContain("8.210");
  });
  it("sin dato no inventa", () => {
    expect(kmRodados(null, 8210)).toEqual({ km: null, aviso: null });
  });
  it("escribe los miles y el número del acta como van en el papel", () => {
    expect([miles(999), miles(12430), miles(1234567)]).toEqual(["999", "12.430", "1.234.567"]);
    expect([numeroActaTexto(45), numeroActaTexto(12345)]).toEqual(["0045", "12345"]);
  });
});

describe("acta — desde cuándo la tenía el cliente", () => {
  it("con solo la entrega del contrato, cuenta desde ese día y con sus km", () => {
    const r = ultimaSalidaHaciaElCliente({ motoId: "m1", contrato, kmEntregaContrato: 8210, recepciones: [], actas: [] });
    expect(r.aviso).toBeNull();
    expect(r.salida).toMatchObject({ fuente: "contrato", fecha: "2026-07-02", soloFecha: true, km: 8210 });
  });
  it("si se le recogió y se le devolvió, cuenta desde la devolución", () => {
    const r = ultimaSalidaHaciaElCliente({
      motoId: "m1", contrato, kmEntregaContrato: 8210, actas: [],
      recepciones: [rec("r1", "bodega", "2026-09-10T15:00:00Z", 10100), rec("r2", "con_cliente", "2026-09-14T16:00:00Z", 10105)],
    });
    expect(r.salida).toMatchObject({ fuente: "recepcion", fecha: "2026-09-14T16:00:00Z", km: 10105 });
  });
  it("si volvió a la empresa y no hay salida después, no afirma una fecha", () => {
    const r = ultimaSalidaHaciaElCliente({
      motoId: "m1", contrato, kmEntregaContrato: 8210, actas: [], recepciones: [rec("r1", "bodega", "2026-09-10T15:00:00Z")],
    });
    expect(r.salida).toBeNull();
    expect(r.aviso).toContain("10/9/2026");
  });
  it("la recepción que esta acta documenta no cuenta como «volvió»", () => {
    const r = ultimaSalidaHaciaElCliente({
      motoId: "m1", contrato, kmEntregaContrato: 8210, actas: [],
      recepciones: [rec("actual", "bodega", "2026-11-07T17:00:00Z")], recepcionActualId: "actual",
    });
    expect(r.salida?.fuente).toBe("contrato");
    expect(r.aviso).toBeNull();
  });
  it("una recepción del mismo día de la entrega del contrato se toma como anterior a la entrega", () => {
    const r = ultimaSalidaHaciaElCliente({
      motoId: "m1", contrato, kmEntregaContrato: 8210, actas: [], recepciones: [rec("r0", "bodega", "2026-07-02T14:00:00Z")],
    });
    expect(r.salida?.fuente).toBe("contrato");
  });
  it("en un préstamo no cuenta la entrega del contrato (es de otra moto)", () => {
    const r = ultimaSalidaHaciaElCliente({
      motoId: "p9", contrato, kmEntregaContrato: 8210, actas: [],
      recepciones: [rec("rp", "con_cliente", "2026-10-20T13:00:00Z", 5000, "p9"), rec("otra", "con_cliente", "2026-10-25T13:00:00Z", 1, "m1")],
    });
    expect(r.salida).toMatchObject({ fuente: "recepcion", km: 5000 });
  });
  it("si la salida tiene acta, manda el acta (trae la lista); la anulada no cuenta", () => {
    const acta: ActaPrevia = {
      id: "a1", recepcion_id: "r2", moto_id: "m1", sentido: "entrega", created_at: "2026-09-14T16:00:05Z",
      tenencia_desde: "2026-09-14T16:00:05Z", km: 10105, anulada_at: null,
      detalle: { lista: { espejos: "si" }, estado: { condicion: "buena", danos: null } },
    };
    const recepciones = [rec("r1", "bodega", "2026-09-10T15:00:00Z"), rec("r2", "con_cliente", "2026-09-14T16:00:00Z", 10105)];
    const conActa = ultimaSalidaHaciaElCliente({ motoId: "m1", contrato, kmEntregaContrato: 8210, recepciones, actas: [acta] });
    expect(conActa.salida).toMatchObject({ fuente: "acta", lista: { espejos: "si" }, condicion: "buena" });
    const anulada = ultimaSalidaHaciaElCliente({
      motoId: "m1", contrato, kmEntregaContrato: 8210, recepciones, actas: [{ ...acta, anulada_at: "2026-09-15T10:00:00Z" }],
    });
    expect(anulada.salida?.fuente).toBe("recepcion");
  });
  it("para una entrega, la vez anterior es cuando la moto entró a la empresa", () => {
    const v = ultimaEntradaALaEmpresa({
      motoId: "m1", contrato, kmEntregaContrato: 8210, actas: [],
      recepciones: [rec("r1", "bodega", "2026-11-01T15:00:00Z", 12430), rec("r2", "con_cliente", "2026-09-14T16:00:00Z")],
    });
    expect(v).toMatchObject({ fuente: "recepcion", km: 12430 });
  });
});

describe("acta — quién estuvo y si firmó", () => {
  it("cada forma dice quién estuvo y si firmó", () => {
    expect(personaDeFirma("firma")).toEqual({ persona: "cliente", firmo: true });
    expect(personaDeFirma("acompanante")).toEqual({ persona: "acompanante", firmo: true });
    expect(personaDeFirma("se_nego")).toEqual({ persona: "cliente", firmo: false });
    expect(personaDeFirma("otra")).toEqual({ persona: "otra", firmo: false });
    expect(personaDeFirma("nadie")).toEqual({ persona: "nadie", firmo: false });
  });
  it("al ENTREGAR solo firma el cliente o su acompañante registrada (D-115)", () => {
    expect(opcionesDeFirma("entrega").map(o => o.forma)).toEqual(["firma"]);
    expect(opcionesDeFirma("entrega", "  ").map(o => o.forma)).toEqual(["firma"]);
    const conElla = opcionesDeFirma("entrega", " Maria Gomez ");
    expect(conElla.map(o => o.forma)).toEqual(["firma", "acompanante"]);
    expect(conElla[1].label).toBe("Firma la acompañante, MARIA GOMEZ");
  });
  it("al RECIBIR siguen las 4 de antes, y la acompañante no aparece", () => {
    expect(opcionesDeFirma("recibe").map(o => o.forma)).toEqual(["firma", "se_nego", "otra", "nadie"]);
    expect(opcionesDeFirma("recibe", "Maria Gomez").map(o => o.forma)).toEqual(["firma", "se_nego", "otra", "nadie"]);
  });
  it("no deja guardar lo que la base va a rechazar", () => {
    expect(faltaParaGuardar({ sentido: "recibe", forma: null, firma: null, personaNombre: null })).not.toBeNull();
    expect(faltaParaGuardar({ sentido: "recibe", forma: "firma", firma: null, personaNombre: null })).toBe("Falta la firma del cliente.");
    expect(faltaParaGuardar({ sentido: "recibe", forma: "otra", firma: null, personaNombre: "Al" })).toContain("nombre");
    expect(faltaParaGuardar({ sentido: "entrega", forma: "nadie", firma: null, personaNombre: null })).not.toBeNull();
  });
  it("una moto no se entrega sin la firma del cliente o de su acompañante (D-115)", () => {
    const sinFirma = "Al entregar la moto firma el cliente o su acompañante.";
    expect(faltaParaGuardar({ sentido: "entrega", forma: "se_nego", firma: null, personaNombre: null })).toBe(sinFirma);
    expect(faltaParaGuardar({ sentido: "entrega", forma: "otra", firma: null, personaNombre: "Pedro Gomez" })).toBe(sinFirma);
    expect(faltaParaGuardar({ sentido: "entrega", forma: "nadie", firma: null, personaNombre: null })).toBe(sinFirma);
    expect(faltaParaGuardar({ sentido: "entrega", forma: "firma", firma: null, personaNombre: null })).toBe("Falta la firma del cliente.");
    expect(faltaParaGuardar({ sentido: "entrega", forma: "acompanante", firma: null, personaNombre: null })).toBe("Falta la firma de la acompañante.");
  });
  it("con «No había nadie» hay que decir dónde encontraron la moto (D-115)", () => {
    expect(faltaParaGuardar({ sentido: "recibe", forma: "nadie", firma: null, personaNombre: null })).toBe("Escriba dónde encontraron la moto.");
    expect(faltaParaGuardar({ sentido: "recibe", forma: "nadie", firma: null, personaNombre: null, dondeEstaba: "  ahí " })).toBe("Escriba dónde encontraron la moto.");
  });
  it("deja guardar lo que está completo", () => {
    expect(faltaParaGuardar({ sentido: "recibe", forma: "firma", firma: "data:image/png;base64,AAA", personaNombre: null })).toBeNull();
    expect(faltaParaGuardar({ sentido: "recibe", forma: "nadie", firma: null, personaNombre: null, dondeEstaba: "Frente a la tienda de la calle 30" })).toBeNull();
    expect(faltaParaGuardar({ sentido: "recibe", forma: "otra", firma: null, personaNombre: "Pedro Gomez" })).toBeNull();
    expect(faltaParaGuardar({ sentido: "entrega", forma: "firma", firma: "data:image/png;base64,AAA", personaNombre: null })).toBeNull();
    expect(faltaParaGuardar({ sentido: "entrega", forma: "acompanante", firma: "data:image/png;base64,AAA", personaNombre: null })).toBeNull();
  });
});

describe("acta — el texto que se firma", () => {
  const base: DatosTextoActa = {
    sentido: "recibe", motivo: "retencion_mora", cliente: "Juan Perez", placa: "XYZ12H", folioContrato: "AB12CD34", persona: "cliente", firmo: true,
    tieneHuella: true, funcionario: "Brandon Rojas", hora: "2026-11-01T20:00:00Z", desde: { fecha: "2026-07-02", soloFecha: true },
  };

  it("un recibo dice cuántos días, desde cuándo y hasta cuándo", () => {
    expect(textoActa(base).tenencia).toBe(
      "JUAN PEREZ tuvo la moto bajo su tenencia durante 122 días: desde el jueves 2 de julio de 2026 hasta el domingo 1 de noviembre de 2026, a las 3:00 p. m.",
    );
  });
  it("y desde cuándo la moto queda a cargo de la empresa", () => {
    expect(textoActa(base).custodia).toBe(
      "Desde el domingo 1 de noviembre de 2026, a las 3:00 p. m., la moto queda a cargo de CLUB MOTEROS CARTAGENA.",
    );
  });
  it("se amarra al contrato, dice la modalidad y cita las cláusulas", () => {
    const t = textoActa(base);
    expect(t.queSeHace).toBe(
      "CLUB MOTEROS CARTAGENA, en nombre del arrendador del contrato N.º AB12CD34, recibe la motocicleta de placa XYZ12H, "
        + `que JUAN PEREZ tenía en ${MODALIDAD_ACTA}. Motivo: recolección por mora.`,
    );
    expect(textoActa({ ...base, sentido: "entrega", motivo: "devolucion_cliente" }).queSeHace).toMatch(
      /^CLUB MOTEROS CARTAGENA, en nombre del arrendador del contrato N\.º AB12CD34, le entrega a JUAN PEREZ la motocicleta/,
    );
    expect(t.responsabilidad[0]).toContain("cláusula tercera, parágrafo segundo");
    expect(t.responsabilidad[0]).toContain("cláusula décima");
  });
  it("no lleva el nombre ni la cédula del arrendador (decisión del dueño, 7-nov, D-068)", () => {
    const variantes: DatosTextoActa[] = [
      base, { ...base, hora: null }, { ...base, sentido: "entrega", motivo: "devolucion_cliente", desde: null },
      { ...base, motivo: "prestamo_devolucion" }, { ...base, sentido: "entrega", motivo: "prestamo_entrega", valorDiaPrestamo: 27000 },
      { ...base, folioContrato: null }, { ...base, persona: "otra", firmo: false, personaNombre: "Pedro" },
    ];
    for (const v of variantes) expect(JSON.stringify(textoActa(v))).not.toMatch(/FREDY|AVENDAÑO|1\.047\.393\.901|1047393901/);
  });
  it("sin contrato, o con la moto prestada, no habla en nombre del arrendador", () => {
    expect(textoActa({ ...base, folioContrato: null }).queSeHace).toMatch(/^CLUB MOTEROS CARTAGENA recibe la motocicleta de placa XYZ12H/);
    expect(textoActa({ ...base, motivo: "prestamo_devolucion" }).queSeHace).toMatch(
      /^CLUB MOTEROS CARTAGENA recibe la motocicleta de placa XYZ12H, que JUAN PEREZ tenía como moto prestada de reemplazo/,
    );
  });
  it("lleva la frase de las multas que llegan después, con las palabras aprobadas", () => {
    expect(textoActa(base).responsabilidad).toContain(
      "Las multas, comparendos y fotomultas con fecha dentro de ese tiempo son responsabilidad del arrendatario, aunque lleguen después de hoy.",
    );
  });
  it("dice que no es un paz y salvo", () => {
    expect(textoActa(base).noEsPazYSalvo).toContain("No es un paz y salvo");
  });
  it("la moto prestada no dice opción de adquisición ni cita el contrato", () => {
    const t = textoActa({ ...base, sentido: "entrega", motivo: "prestamo_entrega", desde: null, valorDiaPrestamo: 27000 });
    expect(t.queSeHace).not.toContain(MODALIDAD_ACTA);
    expect(t.queSeHace).toContain("Se cobra aparte, a $ 27.000 al día, y no hace parte de su contrato ni de su opción de adquisición.");
    expect(t.responsabilidad.join(" ")).not.toContain("cláusula");
    expect(t.responsabilidad).toContain(
      "Las multas, comparendos y fotomultas con fecha dentro de ese tiempo son responsabilidad del arrendatario, aunque lleguen después de hoy.",
    );
  });
  it("si se negó, lo dice; si fue otra persona, la nombra; si no había nadie, también", () => {
    expect(textoActa({ ...base, firmo: false }).firmaCliente).toBe("JUAN PEREZ estaba presente y se negó a firmar. Firma solo la empresa, con las fotos.");
    expect(textoActa({ ...base, persona: "otra", firmo: false, personaNombre: "Pedro Gomez" }).quienEstuvo).toBe("La entregó PEDRO GOMEZ, no el arrendatario.");
    expect(textoActa({ ...base, persona: "nadie", firmo: false }).quienEstuvo).toBe("Al recibirla no había nadie con la moto.");
  });
  it("si firmó, dice de dónde sale la huella", () => {
    expect(textoActa(base).firmaCliente).toContain("La huella es la que dejó al registrarse");
    expect(textoActa({ ...base, tieneHuella: false }).firmaCliente).toContain("No tiene huella registrada");
  });
  it("el borrador no inventa la hora: la pone la base al guardar", () => {
    const t = textoActa({ ...base, hora: null });
    expect(t.tenencia).toBe("JUAN PEREZ tuvo la moto bajo su tenencia desde el jueves 2 de julio de 2026 hasta el momento en que se guarde esta acta.");
    expect(t.firmaEmpresa).toBe("Por la empresa: BRANDON ROJAS, a la hora en que se guarde esta acta.");
  });
  it("sin «desde», lo dice en vez de afirmar una fecha", () => {
    expect(textoActa({ ...base, desde: null }).tenencia).toContain("El sistema no tiene registro de desde cuándo JUAN PEREZ tenía la moto.");
  });
  it("una entrega deja la moto bajo la responsabilidad del cliente hasta que la devuelva", () => {
    const t = textoActa({ ...base, sentido: "entrega", motivo: "devolucion_cliente", desde: null });
    expect(t.tenencia).toBe(
      "Desde el domingo 1 de noviembre de 2026, a las 3:00 p. m., y hasta que la devuelva a la empresa, la moto queda bajo la tenencia y la responsabilidad de JUAN PEREZ.",
    );
    expect(t.custodia).toBeNull();
  });
  it("ningún texto lleva emojis", () => {
    const variantes: DatosTextoActa[] = [
      base, { ...base, hora: null }, { ...base, desde: null, firmo: false },
      { ...base, sentido: "entrega", motivo: "prestamo_entrega", valorDiaPrestamo: 27000 },
      { ...base, persona: "otra", firmo: false, personaNombre: "Pedro" }, { ...base, persona: "nadie", firmo: false },
      { ...base, persona: "nadie", firmo: false, dondeEstaba: "En la esquina" },
      { ...base, sentido: "entrega", motivo: "devolucion_cliente", persona: "acompanante", personaNombre: "Maria" },
    ];
    const todo = variantes.map(v => JSON.stringify(textoActa(v))).join(" ");
    expect(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}]/u.test(todo)).toBe(false);
  });
});

describe("acta — la copia para el cliente por WhatsApp", () => {
  it("lleva el número, la placa, el momento, los km y el código", () => {
    const w = textoCopiaWhatsApp({
      saludo: "Juan Perez", numero: 45, codigo: "7F3A-91C2", placa: "XYZ12H", sentido: "recibe", hora: "2026-11-07T17:06:25Z", km: 12430,
    });
    expect(w).toContain("Hola, Juan Perez.");
    expect(w).toContain("acta N.º 0045, de la moto XYZ12H");
    expect(w).toContain("Recibimos la moto el 7/11/2026 a las 12:06 p. m., con 12.430 km.");
    expect(w).toContain("queda a cargo de la empresa");
    expect(w).toContain("Código de verificación: 7F3A-91C2.");
  });
  it("en una entrega dice que queda bajo su responsabilidad", () => {
    const w = textoCopiaWhatsApp({
      saludo: "Juan Perez", numero: 46, codigo: "0000-0000", placa: "XYZ12H", sentido: "entrega", hora: "2026-11-07T17:06:25Z", km: null,
    });
    expect(w).toContain(
      "Le entregamos la moto el 7/11/2026 a las 12:06 p. m. Desde ese momento la moto queda bajo su responsabilidad hasta que la devuelva.",
    );
    expect(w).not.toContain("..");
  });
});

describe("acta — ninguna frase queda con punto doble («p. m..»)", () => {
  const base: DatosTextoActa = {
    sentido: "recibe", motivo: "retencion_mora", cliente: "Juan Perez", placa: "XYZ12H", persona: "cliente", firmo: true,
    tieneHuella: true, funcionario: "Brandon Rojas", hora: "2026-11-07T17:06:25.166984+00:00", desde: { fecha: "2026-07-02", soloFecha: true },
  };
  const variantes: DatosTextoActa[] = [
    base, { ...base, hora: null }, { ...base, desde: null }, { ...base, desde: null, hora: null },
    { ...base, sentido: "entrega", motivo: "devolucion_cliente", desde: null },
    { ...base, sentido: "entrega", motivo: "prestamo_entrega", desde: null, valorDiaPrestamo: 27000 },
    { ...base, motivo: "prestamo_devolucion" }, { ...base, persona: "otra", firmo: false, personaNombre: "Pedro Gomez" },
    { ...base, persona: "nadie", firmo: false }, { ...base, firmo: false, tieneHuella: false },
  ];
  it("en el acta", () => {
    for (const v of variantes) {
      const t = textoActa(v);
      const frases = [t.queSeHace, t.quienEstuvo, t.tenencia, ...t.responsabilidad, t.custodia ?? "", t.noEsPazYSalvo, t.firmaCliente, t.firmaEmpresa];
      for (const f of frases) expect(f).not.toContain("..");
    }
  });
  it("en la copia de WhatsApp", () => {
    for (const sentido of ["recibe", "entrega"] as const) {
      for (const km of [12430, null]) {
        const w = textoCopiaWhatsApp({ saludo: "Juan", numero: 7, codigo: "AAAA-BBBB", placa: "XYZ12H", sentido, hora: "2026-11-07T17:06:25Z", km });
        expect(w).not.toContain("..");
      }
    }
  });
});

// ── La ventana (fase 4): qué falta, la fila que se guarda y el tiquete ───────────────────────────

const listaCompleta = (): ListaActa => Object.fromEntries(LISTA_ACTA.map(p => [p.clave, "si"])) as ListaActa;
const completo: BorradorActa = {
  ...BORRADOR_ACTA_VACIO, lista: listaCompleta(), pertenencias: "no", forma: "firma", firma: "data:image/png;base64,FIRMA",
};

describe("acta — lo que le falta para guardarse, en el orden de la pantalla", () => {
  it("primero la lista: los 13 puntos con Sí o No (D-069)", () => {
    expect(faltaEnActa("recibe", BORRADOR_ACTA_VACIO)).toBe("Faltan 13 puntos de la lista por contestar.");
    const { casco: _, ...sinCasco } = listaCompleta();
    expect(faltaEnActa("recibe", { ...completo, lista: sinCasco })).toBe("Falta 1 punto de la lista por contestar.");
    expect(faltaEnActa("recibe", { ...completo, lista: { ...listaCompleta(), soat: null } })).toBe("Falta 1 punto de la lista por contestar.");
  });
  it("después, si dejó algo suyo en la moto, y qué", () => {
    expect(faltaEnActa("recibe", { ...completo, pertenencias: null })).toBe("Diga si el cliente dejó algo suyo en la moto.");
    expect(faltaEnActa("recibe", { ...completo, pertenencias: "si", pertenenciasTexto: " c " })).toBe("Escriba qué dejó el cliente en la moto.");
    expect(faltaEnActa("recibe", { ...completo, pertenencias: "si", pertenenciasTexto: "casco rojo" })).toBeNull();
  });
  it("en una entrega no se pregunta qué dejó", () => {
    expect(faltaEnActa("entrega", { ...completo, pertenencias: null })).toBeNull();
  });
  it("al final, quién estuvo y la firma", () => {
    expect(faltaEnActa("recibe", { ...completo, forma: null })).toBe("Diga quién estuvo en la entrega y si firmó.");
    expect(faltaEnActa("recibe", { ...completo, firma: null })).toBe("Falta la firma del cliente.");
    expect(faltaEnActa("recibe", { ...completo, forma: "otra", personaNombre: "Al" })).toBe("Escriba el nombre de quien entregó la moto.");
    expect(faltaEnActa("recibe", completo)).toBeNull();
  });
});

const datosNueva = (cambios: Partial<DatosNuevaActa> = {}): DatosNuevaActa => ({
  id: "00000000-0000-4000-8000-000000000001", sentido: "recibe", motivo: "retencion_mora", recepcionId: "r9", motoId: "m1",
  contratoId: "c1", clienteId: "k1", borrador: completo, firmaUrl: "https://x/storage/v1/object/public/documentos/actas/a/firma.png",
  huellaRegistroUrl: "https://x/storage/v1/object/public/documentos/huella.png", km: 12430.4,
  antes: { fecha: "2026-07-02", soloFecha: true, fuente: "contrato", km: 8210, condicion: null, danos: null, lista: null },
  avisoDesde: null, ubicacion: { lat: 10.4, lng: -75.5, precision_m: 15 },
  cliente: { nombre: "Juan Perez", cedula: "1234567", telefono: "3001234567" },
  moto: { placa: "XYZ12H", marca: "AKT", modelo: "NKD 125", color: "Negro", grupo: "COSTA" },
  folioContrato: "C1", funcionario: "Brandon Rojas",
  estado: { condicion: "regular", danos: "Rayón", llave: true, observaciones: null },
  fotos: [{ label: "Delantera", url: "https://x/foto.jpg" }],
  ...cambios,
});

describe("acta — la fila que se guarda respeta los candados de la base (mig 216)", () => {
  it("un recibo firmado lleva la firma, la huella del registro y el «desde» de la última salida", () => {
    const f = filaNuevaActa(datosNueva());
    expect(f).toMatchObject({ persona: "cliente", firmo: true, km: 12430, km_anterior: 8210, persona_nombre: null });
    expect(f.firma_url).toContain("firma.png");
    expect(f.huella_url).toContain("huella.png");
    expect(f.tenencia_desde).toBe("2026-07-02T00:00:00-05:00");
    expect(f.detalle.version).toBe(2);
    expect(f.detalle).not.toHaveProperty("acompanante");
    expect(f.detalle).not.toHaveProperty("dondeEstaba");
    expect(f.detalle.pertenencias).toBeNull();
    expect(f).not.toHaveProperty("numero");
    expect(f).not.toHaveProperty("codigo");
  });
  it("si no firmó, no lleva ni firma ni huella (la base no lo dejaría)", () => {
    for (const forma of ["se_nego", "otra", "nadie"] as const) {
      const f = filaNuevaActa(datosNueva({ borrador: { ...completo, forma, personaNombre: "  Maria Gomez " } }));
      expect(f.firmo).toBe(false);
      expect(f.firma_url).toBeNull();
      expect(f.huella_url).toBeNull();
      expect(f.persona_nombre).toBe(forma === "otra" ? "Maria Gomez" : null);
    }
  });
  it("sin huella registrada, firma igual y la huella queda vacía", () => {
    expect(filaNuevaActa(datosNueva({ huellaRegistroUrl: null })).huella_url).toBeNull();
  });
  it("lo que dejó en la moto se guarda escrito; «No dejó nada» queda vacío", () => {
    const f = filaNuevaActa(datosNueva({ borrador: { ...completo, pertenencias: "si", pertenenciasTexto: "  casco rojo " } }));
    expect(f.detalle.pertenencias).toBe("casco rojo");
  });
  it("sin saber desde cuándo la tenía, no inventa el «desde»", () => {
    const f = filaNuevaActa(datosNueva({ antes: null, avisoDesde: "El sistema no tiene registro de cuándo salió la moto hacia el cliente." }));
    expect(f.tenencia_desde).toBeNull();
    expect(f.km_anterior).toBeNull();
    expect(f.detalle.avisoDesde).toContain("no tiene registro");
  });
  it("en una entrega el «desde» lo pone la base", () => {
    expect(filaNuevaActa(datosNueva({ sentido: "entrega", motivo: "devolucion_cliente" })).tenencia_desde).toBeNull();
  });
  it("no deja armar una fila a medias", () => {
    expect(() => filaNuevaActa(datosNueva({ borrador: { ...completo, forma: null } }))).toThrow();
    expect(() => filaNuevaActa(datosNueva({ firmaUrl: null }))).toThrow();
  });
});

describe("acta — firma la acompañante al entregar (D-115, mig 245)", () => {
  const acompanante = { nombre: "  Maria Gomez ", cedula: " 7654321 ", huellaUrl: "https://x/storage/v1/object/public/documentos/huella-ella.png" };
  const entregaElla = (cambios: Partial<DatosNuevaActa> = {}) => datosNueva({
    sentido: "entrega", motivo: "devolucion_cliente", acompanante, borrador: { ...completo, forma: "acompanante" }, ...cambios,
  });
  it("la fila lleva su nombre, su firma y SU huella; su nombre y su cédula quedan congelados", () => {
    const f = filaNuevaActa(entregaElla());
    expect(f).toMatchObject({ persona: "acompanante", firmo: true, persona_nombre: "Maria Gomez" });
    expect(f.firma_url).toContain("firma.png");
    expect(f.huella_url).toContain("huella-ella.png");
    expect(f.detalle.acompanante).toEqual({ nombre: "Maria Gomez", cedula: "7654321" });
    expect(f.detalle.cliente.nombre).toBe("Juan Perez");
  });
  it("sin huella de ella, firma igual y la huella queda vacía (no se usa la del cliente)", () => {
    expect(filaNuevaActa(entregaElla({ acompanante: { ...acompanante, huellaUrl: null } })).huella_url).toBeNull();
  });
  it("si el cliente no tiene acompañante registrada, no se arma la fila", () => {
    expect(() => filaNuevaActa(entregaElla({ acompanante: null }))).toThrow("acompañante");
    expect(() => filaNuevaActa(entregaElla({ firmaUrl: null }))).toThrow("acompañante");
  });
  it("la lista de actas dice que firmó la acompañante", () => {
    expect(etiquetaFirmaActa({ firmo: true, persona: "acompanante", anulada_at: null })).toEqual({ texto: "Firmó la acompañante", tono: "ok" });
  });
  it("el texto dice quién la recibe y que firma en nombre del cliente", () => {
    const t = textoActa({
      sentido: "entrega", motivo: "devolucion_cliente", cliente: "Juan Perez", placa: "XYZ12H", folioContrato: "AB12CD34",
      persona: "acompanante", firmo: true, personaNombre: "Maria Gomez", tieneHuella: true, funcionario: "Brandon Rojas", hora: "2026-11-01T20:00:00Z",
    });
    expect(t.quienEstuvo).toBe("La recibe MARIA GOMEZ, la acompañante registrada del arrendatario, en nombre de JUAN PEREZ.");
    expect(t.firmaCliente).toBe(
      "Firma MARIA GOMEZ en la pantalla, como acompañante y en nombre de JUAN PEREZ. La huella es la que ella dejó al registrarse en la empresa.",
    );
    expect(t.tenencia).toContain("bajo la tenencia y la responsabilidad de JUAN PEREZ");
  });
  it("la copia por WhatsApp dice a quién se le entregó", () => {
    const w = textoCopiaWhatsApp({
      saludo: "Juan", numero: 46, codigo: "0000-0000", placa: "XYZ12H", sentido: "entrega", hora: "2026-11-07T17:06:25Z", km: 12430,
      acompanante: "Maria Gomez",
    });
    expect(w).toContain("Le entregamos la moto a MARIA GOMEZ, su acompañante, el 7/11/2026 a las 12:06 p. m., con 12.430 km.");
  });
  it("el tiquete lo dice también", () => {
    const f = filaNuevaActa(entregaElla());
    const t = tiqueteDelActa({
      ...f, numero: 46, codigo: "0000-0000", created_at: "2026-11-07T20:40:00Z", tenencia_desde: "2026-11-07T20:40:00Z", tenencia_hasta: null,
      anulada_at: null, motivo_anulacion: null,
    });
    expect(t.lineas).toContainEqual({ label: "La recibió", valor: "MARIA GOMEZ (acompañante)" });
  });
});

describe("acta — la moto abandonada: «No había nadie» (D-115)", () => {
  it("se guarda dónde la encontraron, y sin firma ni huella", () => {
    const f = filaNuevaActa(datosNueva({ borrador: { ...completo, forma: "nadie", dondeEstaba: "  Frente a la tienda de la calle 30 " } }));
    expect(f).toMatchObject({ persona: "nadie", firmo: false, firma_url: null, huella_url: null, persona_nombre: null });
    expect(f.detalle.dondeEstaba).toBe("Frente a la tienda de la calle 30");
  });
  it("el texto lo dice, con un solo punto al final", () => {
    const base: DatosTextoActa = {
      sentido: "recibe", motivo: "retencion_mora", cliente: "Juan Perez", placa: "XYZ12H", persona: "nadie", firmo: false,
      funcionario: "Brandon Rojas", hora: "2026-11-01T20:00:00Z",
    };
    expect(textoActa({ ...base, dondeEstaba: "Frente a la tienda de la calle 30" }).quienEstuvo)
      .toBe("Al recibirla no había nadie con la moto. Dónde la encontraron: Frente a la tienda de la calle 30.");
    expect(textoActa({ ...base, dondeEstaba: "En el parqueadero." }).quienEstuvo).not.toContain("..");
    // Las actas de antes no tienen el dato: el papel queda como estaba.
    expect(textoActa(base).quienEstuvo).toBe("Al recibirla no había nadie con la moto.");
  });
});

describe("acta — el tiquete", () => {
  const guardada = (): FilaActa => {
    const f = filaNuevaActa(datosNueva());
    return {
      ...f, numero: 45, codigo: "7F3A-91C2", created_at: "2026-11-07T20:40:00.123456+00:00",
      tenencia_desde: "2026-07-02T05:00:00+00:00", tenencia_hasta: "2026-11-07T20:40:00.123456+00:00",
      anulada_at: null, motivo_anulacion: null,
    };
  };
  it("dice el número, la hora de Colombia, los días y quién la recibió, sin plata", () => {
    const t = tiqueteDelActa(guardada());
    expect(t.placa).toBe("XYZ12H");
    expect(t.codigo).toBe("7F3A-91C2");
    expect(t.lineas).toEqual([
      { label: "Acta", valor: "N.º 0045" },
      { label: "Fecha", valor: "7/11/2026" },
      { label: "Hora", valor: "3:40 p. m." },
      { label: "Cliente", valor: "JUAN PEREZ" },
      { label: "Contrato", valor: "C1" },
      { label: "Kilómetros", valor: "12.430" },
      { label: "Tuvo la moto", valor: "128 días" },
      { label: "Desde", valor: "2/7/2026" },
      { label: "Recibió", valor: "BRANDON ROJAS" },
    ]);
    expect(JSON.stringify(t)).not.toContain("$");
  });
  it("solo sale de un acta guardada", () => {
    expect(() => tiqueteDelActa({ ...guardada(), numero: null })).toThrow();
  });
});

describe("acta — el id que pone la app", () => {
  // La columna `actas_vehiculo.id` es uuid: un id con otro formato haría fallar el guardado.
  const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  it("es un uuid v4, también sin crypto.randomUUID (la app abierta sin https)", () => {
    expect(idNuevoActa()).toMatch(UUID_V4);
    const original = globalThis.crypto.randomUUID;
    try {
      Object.defineProperty(globalThis.crypto, "randomUUID", { value: undefined, configurable: true });
      const ids = new Set(Array.from({ length: 50 }, () => idNuevoActa()));
      expect(ids.size).toBe(50);
      for (const id of ids) expect(id).toMatch(UUID_V4);
    } finally {
      Object.defineProperty(globalThis.crypto, "randomUUID", { value: original, configurable: true });
    }
  });
});

describe("acta — la llave en el papel (D-070)", () => {
  it("en un recibo dice cómo llegó la llave", () => {
    expect(textoLlave(true)).toBe("El cliente entregó su llave");
    expect(textoLlave(false)).toBe("Se usó la copia de la empresa");
    expect(textoLlave(null)).toBe("No se preguntó");
  });
  it("en una entrega no dice «No se preguntó»: se entrega con la llave, o dice lo de la llave que se quedó", () => {
    expect(textoLlave(null, "entrega")).toBe("Se entrega con la llave");
    expect(textoLlave(true, "entrega")).toBe("Devolvió la llave que se había quedado");
    expect(textoLlave(false, "entrega")).toBe("No devolvió la llave que se había quedado");
    // Al recibir la prestada, la llave es de la empresa (15-dic).
    expect(textoLlave(true, "recibe", "prestamo_devolucion")).toBe("Devolvió la llave de la moto prestada");
    expect(textoLlave(false, "recibe", "prestamo_devolucion")).toBe("No devolvió la llave de la moto prestada");
    expect(textoLlave(null, "recibe", "prestamo_devolucion")).toBe("No se preguntó");
    // Los demás recibos no cambian.
    expect(textoLlave(false, "recibe", "retencion_mora")).toBe("Se usó la copia de la empresa");
  });
  it("la lista de actas dice cómo terminó la firma, y la anulada primero (15-dic)", () => {
    expect(etiquetaFirmaActa({ firmo: true, persona: "cliente", anulada_at: null })).toEqual({ texto: "Firmó", tono: "ok" });
    expect(etiquetaFirmaActa({ firmo: false, persona: "cliente", anulada_at: null })).toEqual({ texto: "Se negó", tono: "warn" });
    expect(etiquetaFirmaActa({ firmo: false, persona: "otra", anulada_at: null }).texto).toBe("Otra persona");
    expect(etiquetaFirmaActa({ firmo: false, persona: "nadie", anulada_at: null }).texto).toBe("No había nadie");
    expect(etiquetaFirmaActa({ firmo: true, persona: "cliente", anulada_at: "2026-12-15T10:00:00Z" })).toEqual({ texto: "Anulada", tono: "bad" });
  });
});

describe("acta — en un préstamo el contrato no cuenta para «desde cuándo»", () => {
  // Mientras dura el préstamo, el contrato apunta a la PRESTADA (p1), pero su fecha de entrega es la de la moto propia.
  const contratoPrestando = { moto_id: "p1", fecha_entrega: "2026-02-10" };
  const salidaPrestamo = rec("rp", "con_cliente", "2026-10-20T15:00:00Z", 30100, "p1");

  it("con el contrato, la devolución de la prestada tomaría la fecha del contrato si faltara la salida del préstamo", () => {
    const r = ultimaSalidaHaciaElCliente({ motoId: "p1", contrato: contratoPrestando, kmEntregaContrato: 5000, recepciones: [], actas: [] });
    expect(r.salida?.fuente).toBe("contrato");
  });
  it("sin el contrato, el «desde» es la salida del préstamo", () => {
    const r = ultimaSalidaHaciaElCliente({
      motoId: "p1", contrato: contratoDeLaVezAnterior("prestamo_devolucion", contratoPrestando), kmEntregaContrato: 5000,
      recepciones: [salidaPrestamo], actas: [],
    });
    expect(r.salida).toMatchObject({ fuente: "recepcion", fecha: "2026-10-20T15:00:00Z", km: 30100 });
  });
  it("y si no hay registro de la salida del préstamo, lo dice en vez de inventar la fecha del contrato", () => {
    const r = ultimaSalidaHaciaElCliente({
      motoId: "p1", contrato: contratoDeLaVezAnterior("prestamo_devolucion", contratoPrestando), kmEntregaContrato: 5000,
      recepciones: [], actas: [],
    });
    expect(r.salida).toBeNull();
    expect(r.aviso).toBe("El sistema no tiene registro de cuándo salió la moto hacia el cliente.");
  });
  it("fuera del préstamo el contrato sí cuenta", () => {
    expect(contratoDeLaVezAnterior("retencion_mora", contrato)).toBe(contrato);
    expect(contratoDeLaVezAnterior("liquidacion", contrato)).toBe(contrato);
    expect(contratoDeLaVezAnterior("devolucion_cliente", contrato)).toBe(contrato);
    expect(contratoDeLaVezAnterior("prestamo_entrega", contrato)).toBeNull();
  });
});

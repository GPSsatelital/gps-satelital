import { describe, it, expect } from "vitest";
import { generarHTMLActaVehiculo } from "./useDocumentos";
import { MODALIDAD_ACTA, papelDelActa, instanteParaGuardar, type DetalleActa, type FilaActa } from "../utils/actaVehiculo";

// EL PAPEL DEL ACTA DE ENTREGA Y RECIBO (D-066, mig 216). Sale solo de la fila guardada, así que
// estas pruebas arman filas como las que devuelve la base y revisan lo que dice el PDF.

const detalle: DetalleActa = {
  version: 1,
  cliente: { nombre: "Juan Perez", cedula: "1234567", telefono: "3001234567" },
  moto: { placa: "XYZ12H", marca: "AKT", modelo: "NKD 125", color: "Negro", grupo: "COSTA" },
  contrato: { folio: "AB12CD34" },
  funcionario: "Brandon Rojas",
  estado: { condicion: "regular", danos: "Rayón en el tanque", llave: true, observaciones: null },
  lista: { luces_delanteras: "si", espejos: "no", placa: "si" },
  pertenencias: null,
  fotos: [{ label: "Delantera", url: "data:image/png;base64,FOTO" }],
  antes: { fecha: "2026-07-02", soloFecha: true, fuente: "contrato", km: 8210, condicion: null, danos: null, lista: null },
  avisoDesde: null,
  valorDiaPrestamo: null,
};

// Así la devuelve la base: el «desde» de un día sin hora quedó a las 12:00 a. m. de Colombia (05:00 UTC).
const fila: FilaActa = {
  numero: 45, codigo: "7F3A-91C2", created_at: "2026-11-01T20:00:00.123456+00:00", sentido: "recibe", motivo: "retencion_mora",
  persona: "cliente", persona_nombre: null, firmo: true, firma_url: "data:image/png;base64,FIRMA", huella_url: null,
  km: 12430, km_anterior: 8210, tenencia_desde: "2026-07-02T05:00:00+00:00", tenencia_hasta: "2026-11-01T20:00:00.123456+00:00",
  ubicacion: { lat: 10.39972, lng: -75.51444, precision_m: 15 }, anulada_at: null, motivo_anulacion: null, detalle,
};

describe("acta — lo que dice el papel, sacado de la fila", () => {
  it("el «desde» de un día sin hora se sigue leyendo como día", () => {
    const p = papelDelActa(fila);
    expect(p.desde).toEqual({ fecha: "2026-07-02", soloFecha: true });
    expect(p.dias).toBe(122);
    expect(p.rodados.km).toBe(4220);
    expect(p.texto.tenencia).toBe(
      "JUAN PEREZ tuvo la moto bajo su tenencia durante 122 días: desde el jueves 2 de julio de 2026 hasta el domingo 1 de noviembre de 2026, a las 3:00 p. m.",
    );
  });
  it("un día sin hora se guarda a la medianoche de Colombia, y un instante tal cual", () => {
    expect(instanteParaGuardar({ fecha: "2026-07-02", soloFecha: true })).toBe("2026-07-02T00:00:00-05:00");
    expect(instanteParaGuardar({ fecha: "2026-09-14T16:00:00Z", soloFecha: false })).toBe("2026-09-14T16:00:00Z");
  });
  it("en una entrega no hay «desde» del cliente ni días: empieza ahora", () => {
    const p = papelDelActa({ ...fila, sentido: "entrega", motivo: "devolucion_cliente", tenencia_desde: fila.created_at, tenencia_hasta: null });
    expect(p.desde).toBeNull();
    expect(p.dias).toBeNull();
    expect(p.texto.tenencia).toContain("queda bajo la tenencia y la responsabilidad de JUAN PEREZ");
  });
  it("sin número es un borrador", () => {
    expect(papelDelActa({ ...fila, numero: null, codigo: null, created_at: null }).borrador).toBe(true);
  });
});

describe("acta — el PDF", () => {
  it("lleva el número, el código, el grupo, el contrato y el tiempo con la moto", () => {
    const html = generarHTMLActaVehiculo(fila);
    expect(html).toContain("ACTA DE ENTREGA Y RECIBO DE MOTOCICLETA");
    expect(html).toContain("Acta N.º 0045");
    expect(html).toContain("Código de verificación: <b>7F3A-91C2</b>");
    expect(html).toContain("COSTA");
    expect(html).toContain("Contrato AB12CD34");
    expect(html).toContain("122 días");
    expect(html).toContain("Rodó 4.220 km desde 8.210 km");
    expect(html).toContain(papelDelActa(fila).texto.tenencia);
    expect(html).toContain("No es un paz y salvo");
    expect(html).toContain("Ubicación del teléfono: 10.39972, -75.51444 (± 15 m).");
  });
  it("se amarra al contrato y no lleva el nombre ni la cédula del arrendador (D-068)", () => {
    const html = generarHTMLActaVehiculo(fila);
    expect(html).toContain("CLUB MOTEROS CARTAGENA, en nombre del arrendador del contrato N.º AB12CD34, recibe la motocicleta");
    expect(html).not.toMatch(/FREDY|AVENDAÑO|1\.047\.393\.901|1047393901/);
  });
  it("una copia guardada no dice «copia de revisión»; la de revisión y el borrador sí", () => {
    expect(generarHTMLActaVehiculo(fila)).not.toContain("COPIA DE REVISIÓN");
    expect(generarHTMLActaVehiculo(fila, { revision: true })).toContain("COPIA DE REVISIÓN");
    const borrador = generarHTMLActaVehiculo({ ...fila, numero: null, codigo: null, created_at: null, tenencia_hasta: null });
    expect(borrador).toContain("COPIA DE REVISIÓN");
    expect(borrador).toContain("Acta N.º sin número");
    expect(borrador).toContain("Todavía no está guardada");
    expect(borrador).not.toContain("Código de verificación");
  });
  it("la lista dice Sí, No y Sin revisar en palabras, sin casillas", () => {
    const html = generarHTMLActaVehiculo(fila);
    expect(html).toContain("Lista de chequeo: 2 sí, 1 no, 10 sin revisar.");
    expect(html).toContain("Sin revisar");
    expect(html).not.toMatch(/[☐☑☒]/);
    expect(html).not.toContain("La vez anterior</th>");
  });
  it("con la lista de la vez anterior, la pone al lado y marca lo que cambió", () => {
    const html = generarHTMLActaVehiculo({
      ...fila,
      detalle: { ...detalle, antes: { ...detalle.antes!, fuente: "acta", soloFecha: false, fecha: "2026-09-14T16:00:00Z", lista: { espejos: "si" } } },
    });
    expect(html).toContain("La vez anterior</th>");
    expect(html).toContain("· cambió");
  });
  it("si no firmó, no hay firma y dice por qué", () => {
    const html = generarHTMLActaVehiculo({ ...fila, firmo: false, firma_url: null });
    expect(html).not.toContain("base64,FIRMA");
    expect(html).toContain("Se negó a firmar");
    expect(html).toContain("estaba presente y se negó a firmar");
  });
  it("lo escrito a mano no se cuela como código", () => {
    const html = generarHTMLActaVehiculo({
      ...fila, persona: "otra", firmo: false, firma_url: null, persona_nombre: "<img src=x onerror=alert(1)>",
      detalle: { ...detalle, estado: { ...detalle.estado, danos: "<script>alert(2)</script>" }, pertenencias: "casco \"rojo\"" },
    });
    expect(html).not.toContain("<img src=x");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;IMG SRC=X ONERROR=ALERT(1)&gt;");
    expect(html).toContain("casco &quot;rojo&quot;");
  });
  it("sin ubicación lo dice, y la anulada se ve anulada", () => {
    expect(generarHTMLActaVehiculo({ ...fila, ubicacion: null })).toContain("El teléfono no dio la ubicación.");
    const anulada = generarHTMLActaVehiculo({ ...fila, anulada_at: "2026-11-02T15:00:00Z", motivo_anulacion: "Se escribió mal el km" });
    expect(anulada).toContain("ANULADA el lunes 2 de noviembre de 2026, a las 10:00 a. m.");
    expect(anulada).toContain("Motivo: Se escribió mal el km. Esta acta ya no vale.");
  });
  it("la moto prestada no dice «arrendamiento con opción de adquisición»", () => {
    const html = generarHTMLActaVehiculo({
      ...fila, sentido: "entrega", motivo: "prestamo_entrega", tenencia_desde: fila.created_at, tenencia_hasta: null,
      detalle: { ...detalle, valorDiaPrestamo: 27000, antes: null },
    });
    expect(html).not.toContain(MODALIDAD_ACTA);
    expect(html).toContain("$ 27.000 al día");
  });
  it("ninguna frase del papel queda con punto doble («p. m..»)", () => {
    const variantes: FilaActa[] = [
      fila, { ...fila, numero: null, codigo: null, created_at: null, tenencia_hasta: null },
      { ...fila, ubicacion: null }, { ...fila, firmo: false, firma_url: null },
      { ...fila, anulada_at: "2026-11-02T15:00:00Z", motivo_anulacion: "Se escribió mal el km." },
      { ...fila, detalle: { ...detalle, antes: { ...detalle.antes!, condicion: "buena", danos: "Rayón en el tanque." } } },
      {
        ...fila, sentido: "entrega", motivo: "prestamo_entrega", tenencia_desde: fila.created_at, tenencia_hasta: null,
        detalle: { ...detalle, valorDiaPrestamo: 27000 },
      },
    ];
    for (const v of variantes) {
      const visible = generarHTMLActaVehiculo(v).replace(/<[^>]+>/g, " ");
      expect(visible).not.toMatch(/\.\s*\./);
    }
  });
  it("la vez anterior se lee con la misma palabra del recuadro de estado", () => {
    const html = generarHTMLActaVehiculo({ ...fila, detalle: { ...detalle, antes: { ...detalle.antes!, condicion: "buena" } } });
    expect(html).toContain("La vez anterior (la entrega del contrato, 2/7/2026): estado general «Buena», 8.210 km.");
  });
  it("no lleva emojis ni colores que html2canvas no entiende", () => {
    const variantes = [
      generarHTMLActaVehiculo(fila), generarHTMLActaVehiculo(fila, { revision: true }),
      generarHTMLActaVehiculo({ ...fila, persona: "nadie", firmo: false, firma_url: null }),
      generarHTMLActaVehiculo({ ...fila, sentido: "entrega", motivo: "prestamo_entrega", detalle: { ...detalle, valorDiaPrestamo: 27000 } }),
    ].join(" ");
    expect(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}]/u.test(variantes)).toBe(false);
    expect(variantes).not.toContain("var(--");
  });
});

describe("acta — cuando la moto sale (D-070)", () => {
  const entrega: FilaActa = {
    ...fila, sentido: "entrega", motivo: "devolucion_cliente", tenencia_desde: fila.created_at, tenencia_hasta: null,
    detalle: { ...detalle, estado: { ...detalle.estado, llave: null } },
  };
  it("no lleva «Lo del cliente que quedó en la moto» y la llave dice que se entrega con ella", () => {
    const html = generarHTMLActaVehiculo(entrega);
    expect(html).not.toContain("Lo del cliente que quedó en la moto");
    expect(html).toContain("Se entrega con la llave");
    expect(html).not.toContain("No se preguntó");
  });
  it("si el cliente se había quedado con una llave, dice si la devolvió", () => {
    const conLlave = (llave: boolean) => generarHTMLActaVehiculo({ ...entrega, detalle: { ...entrega.detalle, estado: { ...entrega.detalle.estado, llave } } });
    expect(conLlave(true)).toContain("Devolvió la llave que se había quedado");
    expect(conLlave(false)).toContain("No devolvió la llave que se había quedado");
  });
  it("el recibo sigue diciendo lo que el cliente dejó en la moto", () => {
    expect(generarHTMLActaVehiculo(fila)).toContain("Lo del cliente que quedó en la moto");
    expect(generarHTMLActaVehiculo({ ...fila, detalle: { ...detalle, pertenencias: "Casco rojo" } })).toContain("Casco rojo");
    expect(generarHTMLActaVehiculo(fila)).toContain("El cliente entregó su llave");
  });
});

describe("acta — el papel cuando firma la acompañante o no había nadie (D-115)", () => {
  const entregaElla: FilaActa = {
    ...fila, sentido: "entrega", motivo: "devolucion_cliente", tenencia_desde: fila.created_at, tenencia_hasta: null,
    persona: "acompanante", persona_nombre: "Maria Gomez", firmo: true, firma_url: "data:image/png;base64,FIRMAELLA",
    huella_url: "data:image/png;base64,HUELLAELLA",
    detalle: { ...detalle, version: 2, estado: { ...detalle.estado, llave: null }, acompanante: { nombre: "Maria Gomez", cedula: "7654321" } },
  };
  it("la caja de firma lleva el nombre, la cédula, la firma y la huella de ella", () => {
    const html = generarHTMLActaVehiculo(entregaElla);
    expect(html).toContain("base64,FIRMAELLA");
    expect(html).toContain("base64,HUELLAELLA");
    expect(html).toContain("MARIA GOMEZ<br/>C.C. 7654321<br/>Acompañante, en nombre del arrendatario");
    expect(html).not.toContain("JUAN PEREZ<br/>C.C. 1234567<br/>Firma / Huella");
  });
  it("y el texto dice que la recibe ella en nombre del cliente", () => {
    const html = generarHTMLActaVehiculo(entregaElla);
    expect(html).toContain("La recibe MARIA GOMEZ, la acompañante registrada del arrendatario, en nombre de JUAN PEREZ.");
    expect(html).toContain("Texto del acta, versión 2.");
  });
  it("con «No había nadie» dice dónde la encontraron", () => {
    const html = generarHTMLActaVehiculo({
      ...fila, persona: "nadie", firmo: false, firma_url: null,
      detalle: { ...detalle, dondeEstaba: "Frente a la tienda de la calle 30, con la llave puesta" },
    });
    expect(html).toContain("Al recibirla no había nadie con la moto. Dónde la encontraron: Frente a la tienda de la calle 30, con la llave puesta.");
    expect(html).toContain("No había nadie");
  });
});

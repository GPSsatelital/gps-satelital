import { describe, it, expect } from "vitest";
import { puedeReabrirse } from "../hooks/useLiquidaciones";

// 🔴 LO QUE ESTA PRUEBA PROTEGE (14-dic-2026, D-113)
//
// Regla del dueño: «el que ya firmó ya firmó, solo se devuelven las que se cierran sin firma».
// Nació de la LIQ-0178 (RICHARD TARRA, NGY99I): se cerró sin firma para entregarle la moto a otro
// cliente, él llegó después a hacer las cuentas y no había cómo reabrirla. Ese día había 76 de 139
// liquidaciones cerradas sin firma.
//
// La base (`reabrir_liquidacion`, mig 243) vuelve a revisar todo y más; esto decide qué se MUESTRA.

const cerradaSinFirma = {
  estado: "cerrada" as const,
  documento_firmado_url: null,
  firma_cliente_url: null,
  contrato_destino_id: null,
  antes_del_cierre: { tomada_en: "2026-12-14T22:00:00Z" },
};

describe("puedeReabrirse — el botón «Reabrir para corregir la cuenta»", () => {
  it("cerrada sin firma, con la foto del cierre, para el administrador principal: sí", () => {
    expect(puedeReabrirse(cerradaSinFirma, "ADMIN_PRINCIPAL")).toBe("si");
  });

  it("🔴 FIRMADA con el papel: no — el que ya firmó, firmó", () => {
    expect(puedeReabrirse({ ...cerradaSinFirma, documento_firmado_url: "https://x/firmado.pdf" }, "ADMIN_PRINCIPAL")).toBe("no");
  });

  it("🔴 FIRMADA en pantalla (sin papel): tampoco", () => {
    expect(puedeReabrirse({ ...cerradaSinFirma, firma_cliente_url: "https://x/firma.png" }, "ADMIN_PRINCIPAL")).toBe("no");
  });

  it("solo el administrador principal: nadie más ve el botón", () => {
    for (const rol of ["ADMIN", "SECRETARIA", "SUBADMIN", "AUXILIAR", "MECANICO", "SOCIO", ""]) {
      expect(puedeReabrirse(cerradaSinFirma, rol)).toBe("no");
    }
  });

  it("si no está cerrada no hay nada que reabrir", () => {
    for (const estado of ["iniciada", "en_taller", "calculada", "documento_generado", "firmada", "anulada"] as const) {
      expect(puedeReabrirse({ ...cerradaSinFirma, estado }, "ADMIN_PRINCIPAL")).toBe("no");
    }
  });

  it("si su saldo ya pasó a un contrato nuevo: no", () => {
    expect(puedeReabrirse({ ...cerradaSinFirma, contrato_destino_id: "c-nuevo" }, "ADMIN_PRINCIPAL")).toBe("no");
  });

  it("cerrada antes de la mig 243 (sin foto): lo dice en vez de esconderlo", () => {
    expect(puedeReabrirse({ ...cerradaSinFirma, antes_del_cierre: null }, "ADMIN_PRINCIPAL")).toBe("sin_foto");
    expect(puedeReabrirse({ ...cerradaSinFirma, antes_del_cierre: undefined }, "ADMIN_PRINCIPAL")).toBe("sin_foto");
  });

  it("sin foto y además firmada: no (la firma manda)", () => {
    expect(puedeReabrirse({ ...cerradaSinFirma, antes_del_cierre: null, documento_firmado_url: "https://x/f.pdf" }, "ADMIN_PRINCIPAL")).toBe("no");
  });
});

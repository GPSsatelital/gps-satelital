import { createPortal } from "react-dom";
import { FileText, MessageCircle, Printer } from "lucide-react";
import TicketActa from "./TicketActa";
import { abrirDocumento } from "../lib/storagePrivado";
import { nombreCorto, normalizarWhatsapp, urlWaMe } from "../utils/mensajeria";
import { labelStyle, primaryBtn, secondaryBtn } from "../styles/shared";
import { numeroActaTexto, textoCopiaWhatsApp, tiqueteDelActa } from "../utils/actaVehiculo";
import type { ActaVentana } from "../hooks/useActaVehiculo";

// Lo que se ve cuando el acta quedó guardada: su número y su código, y las dos copias del cliente
// (WhatsApp o tiquete). La ventana NO se cierra sola: el funcionario la cierra cuando ya le dio la copia.

const conIcono = { display: "flex", alignItems: "center", justifyContent: "center", gap: 8, width: "100%", boxSizing: "border-box" as const };

export default function CopiaActa({ acta, onCerrar }: { acta: ActaVentana; onCerrar: () => void }) {
  const g = acta.guardada;
  if (!g || g.numero == null || !g.codigo || !g.created_at || !acta.cliente || !acta.moto) return null;

  const numero = normalizarWhatsapp(acta.cliente.whatsapp || acta.cliente.telefono);
  const mensaje = textoCopiaWhatsApp({
    saludo: nombreCorto(acta.cliente.nombre), numero: g.numero, codigo: g.codigo, placa: acta.moto.placa,
    sentido: g.sentido, hora: g.created_at, km: g.km, acompanante: g.persona === "acompanante" ? g.persona_nombre : null,
  });

  return (
    <div style={{ display: "grid", gap: 10, minWidth: 0, textAlign: "left" }}>
      <div role="status" style={{ background: "var(--ok-soft)", border: "1px solid var(--ok-line)", borderRadius: 12, padding: "12px 14px" }}>
        <div style={{ fontSize: 15, fontWeight: 700, color: "var(--ok-ink)" }}>Acta N.º {numeroActaTexto(g.numero)} guardada</div>
        <div style={{ fontSize: 12, color: "var(--ok-ink)", marginTop: 2 }}>
          Código de verificación: <span style={{ fontWeight: 700, letterSpacing: 1 }}>{g.codigo}</span>
        </div>
      </div>

      <div style={{ ...labelStyle, marginBottom: 0 }}>Copia para el cliente</div>
      {numero ? (
        <a href={urlWaMe(numero, mensaje)} target="_blank" rel="noopener noreferrer"
          style={{ ...primaryBtn, ...conIcono, textDecoration: "none", padding: "12px 16px", fontSize: 15 }}>
          <MessageCircle size={18} aria-hidden /> Enviar copia por WhatsApp
        </a>
      ) : (
        <div style={{ fontSize: 12, color: "var(--warn-ink)", background: "var(--warn-soft)", borderRadius: 10, padding: "8px 12px" }}>
          El cliente no tiene un WhatsApp válido registrado. Dele la copia en tiquete.
        </div>
      )}
      <button type="button" onClick={() => window.print()} style={{ ...secondaryBtn, ...conIcono, color: "var(--text)" }}>
        <Printer size={18} aria-hidden /> Imprimir tiquete
      </button>

      {g.pdf_url ? (
        <button type="button" onClick={() => abrirDocumento(g.pdf_url)} style={{ ...secondaryBtn, ...conIcono, color: "var(--text)" }}>
          <FileText size={18} aria-hidden /> Ver el PDF
        </button>
      ) : (
        <button type="button" onClick={acta.generarPdf} disabled={acta.generandoPdf}
          style={{ ...secondaryBtn, ...conIcono, color: "var(--text)", opacity: acta.generandoPdf ? 0.6 : 1 }}>
          <FileText size={18} aria-hidden /> {acta.generandoPdf ? "Armando el PDF..." : "Generar el PDF"}
        </button>
      )}
      {acta.avisoPdf && (
        <div role="alert" style={{ fontSize: 12, color: "var(--warn-ink)", background: "var(--warn-soft)", borderRadius: 10, padding: "8px 12px" }}>
          {acta.avisoPdf}
        </div>
      )}

      <button type="button" onClick={onCerrar} style={{ ...secondaryBtn, width: "100%" }}>Cerrar</button>

      {/* Al body: el tiquete se imprime solo, fuera de la ventana centrada. */}
      {createPortal(<TicketActa datos={tiqueteDelActa(g)} />, document.body)}
    </div>
  );
}

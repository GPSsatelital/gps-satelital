import type React from "react";
import { labelStyle } from "../styles/shared";

/**
 * ¿DÓNDE FIRMÓ EL SUPERVISOR? (D-116, 17-dic-2026). En la pantalla, o en el papel impreso: entonces la
 * constancia es la foto de ese papel. Lo usan el cierre de la semana y el pago del 15 y el 30.
 * Mismo aspecto que el selector de «Rodar» (ModalRodadoPorDeuda).
 */
export default function DondeFirmo({ enPapel, onCambio }: { enPapel: boolean; onCambio: (enPapel: boolean) => void }) {
  const opcion = (activo: boolean): React.CSSProperties => ({
    flex: 1, minWidth: 0, minHeight: 44, padding: "8px 12px", borderRadius: 10, fontSize: 13, cursor: "pointer", textAlign: "left",
    border: `1px solid ${activo ? "var(--accent)" : "var(--line)"}`, background: activo ? "var(--accent-soft)" : "var(--card)",
    color: activo ? "var(--accent-ink)" : "var(--text)", fontWeight: activo ? 600 : 400, fontFamily: "inherit",
  });
  return (
    <div>
      <div style={labelStyle}>¿Dónde firmó?</div>
      <div role="radiogroup" aria-label="Dónde firmó el supervisor" style={{ display: "flex", gap: 8 }}>
        <button type="button" role="radio" aria-checked={!enPapel} onClick={() => onCambio(false)} style={opcion(!enPapel)}>
          En la pantalla
          <div style={{ fontSize: 11.5, fontWeight: 400, color: "var(--muted2)" }}>firma con el dedo</div>
        </button>
        <button type="button" role="radio" aria-checked={enPapel} onClick={() => onCambio(true)} style={opcion(enPapel)}>
          En el papel
          <div style={{ fontSize: 11.5, fontWeight: 400, color: "var(--muted2)" }}>se sube la foto</div>
        </button>
      </div>
    </div>
  );
}

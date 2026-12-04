import { useState } from "react";
import { inputStyle, labelStyle, primaryBtn, secondaryBtn } from "../styles/shared";
import { fechaCortaDMA, soloDigitos } from "../utils/edad";
import type { ExcepcionEdad } from "../hooks/useExcepcionesEdad";

// EXCEPCIÓN DE EDAD (D-099, 4-dic-2026): el aviso amarillo que deja el rastro (quién autorizó,
// cuándo y por qué) y la ventana con la que el administrador principal autoriza una cédula.

/** «{texto}: autorizó FREDY MORA el 04/12/2026. Motivo: «…»». Va en el registro, el panel, la
 *  ficha, el asistente de contrato y la cesión: en todos dice lo mismo. */
export function AvisoExcepcionEdad({ texto, excepcion }: { texto: string; excepcion: ExcepcionEdad }) {
  const quien = excepcion.autorizada_por_nombre ? excepcion.autorizada_por_nombre.toUpperCase() : "el administrador principal";
  return (
    <div style={{ marginTop: 4, padding: "8px 12px", borderRadius: 8, background: "var(--warn-soft)", color: "var(--warn-ink)", fontSize: 12, lineHeight: 1.4, minWidth: 0, overflowWrap: "anywhere" }}>
      ⚠️ {texto}: autorizó <b>{quien}</b> el {fechaCortaDMA(excepcion.created_at)}. Motivo: «{excepcion.motivo}»
    </div>
  );
}

/** El botón de Clientes que abre la ventana. Solo se pinta para el ADMIN_PRINCIPAL. */
export function BotonAutorizarMenor22({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} style={{ background: "var(--warn-soft)", color: "var(--warn-ink)", border: "1px solid var(--warn-ink)", borderRadius: 8, padding: "8px 12px", fontSize: 13, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" }}>
      🔓 Autorizar menor de 22
    </button>
  );
}

type Props = {
  onCerrar: () => void;
  onAutorizar: (datos: { cedula: string; nombre: string; motivo: string }) => Promise<{ error: string | null }>;
  yaAutorizada: (cedula: string) => ExcepcionEdad | null;
};

/** Solo la abre el ADMIN_PRINCIPAL (la base tampoco deja a nadie más). */
export function ModalAutorizarMenor22({ onCerrar, onAutorizar, yaAutorizada }: Props) {
  const [cedula, setCedula] = useState("");
  const [nombre, setNombre] = useState("");
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [procesando, setProcesando] = useState(false);
  const [listo, setListo] = useState<string | null>(null);

  const previa = soloDigitos(cedula).length >= 5 ? yaAutorizada(cedula) : null;

  async function autorizar() {
    if (procesando) return;
    if (soloDigitos(cedula).length < 5) { setError("Escriba la cédula (solo números)."); return; }
    if (!nombre.trim()) { setError("Escriba el nombre de la persona."); return; }
    if (!motivo.trim()) { setError("Escriba el motivo: queda anotado junto con su nombre."); return; }
    if (previa) { setError("Esa cédula ya tiene autorización."); return; }
    setProcesando(true);
    try {
      const { error: err } = await onAutorizar({ cedula, nombre, motivo });
      if (err) { setError(err); return; }
      setListo(nombre.trim().toUpperCase());
    } finally {
      setProcesando(false);
    }
  }

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 70 }} onClick={onCerrar}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 480, background: "var(--card)", borderRadius: 16, padding: 24, boxSizing: "border-box", maxHeight: "90vh", overflowY: "auto" }}>
        <h3 style={{ margin: 0, fontSize: 18, color: "var(--text)" }}>Autorizar menor de 22</h3>
        <div style={{ marginTop: 4, fontSize: 13, color: "var(--muted)" }}>
          Entra con 18 a 21 años. Con 17 o menos, nunca. Después la secretaria lo registra normal.
        </div>

        {listo ? (
          <>
            <div style={{ marginTop: 16, padding: 12, borderRadius: 8, background: "var(--ok-soft)", color: "var(--ok-ink)", fontSize: 13, fontWeight: 600 }}>
              ✓ {listo} quedó autorizado. Ya lo pueden registrar.
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 20 }}>
              <button onClick={onCerrar} style={secondaryBtn}>Cerrar</button>
            </div>
          </>
        ) : (
          <>
            <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
              <div>
                <div style={labelStyle}>Cédula</div>
                <input style={inputStyle} inputMode="numeric" value={cedula} onChange={(e) => { setCedula(e.target.value); setError(null); }} />
                {previa && (
                  <div style={{ marginTop: 4, fontSize: 12, color: "var(--warn-ink)" }}>
                    Ya está autorizada: {previa.nombre}, el {fechaCortaDMA(previa.created_at)}.
                  </div>
                )}
              </div>
              <div>
                <div style={labelStyle}>Nombre</div>
                <input style={{ ...inputStyle, textTransform: "uppercase" }} value={nombre} onChange={(e) => { setNombre(e.target.value.toUpperCase()); setError(null); }} />
              </div>
              <div>
                <div style={labelStyle}>Motivo (obligatorio)</div>
                <textarea style={{ ...inputStyle, minHeight: 80, resize: "vertical" }} value={motivo} onChange={(e) => { setMotivo(e.target.value); setError(null); }} />
              </div>
            </div>
            {error && <div style={{ marginTop: 12, fontSize: 13, fontWeight: 600, color: "var(--bad-ink)" }}>⛔ {error}</div>}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 20, flexWrap: "wrap" }}>
              <button onClick={onCerrar} style={secondaryBtn}>Cancelar</button>
              <button onClick={autorizar} disabled={procesando} style={{ ...primaryBtn, opacity: procesando ? 0.6 : 1 }}>
                {procesando ? "Autorizando..." : "Autorizar"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

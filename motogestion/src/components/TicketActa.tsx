import type { CSSProperties } from "react";
import type { tiqueteDelActa } from "../utils/actaVehiculo";

// El tiquete de 80 mm del acta de entrega y recibo (D-066): la copia del cliente en papel. Mismo molde
// que `TicketTermico` (negro puro, monoespaciado, guiones, la placa enmarcada) para que salga nítido en
// la térmica; va sin plata porque el acta no es un recibo de pago. Oculto en pantalla: es lo único que
// se imprime (ver `.ticket-termico` en index.css).

const guion: CSSProperties = { borderTop: "1px dashed #000", margin: "6px 0" };
const fila: CSSProperties = { display: "flex", justifyContent: "space-between", gap: 8, fontSize: 13, lineHeight: 1.45, color: "#000" };

export default function TicketActa({ datos }: { datos: ReturnType<typeof tiqueteDelActa> }) {
  return (
    <div className="ticket-termico" style={{ fontFamily: "'Courier New', ui-monospace, monospace", color: "#000" }}>
      <div style={{ textAlign: "center", marginBottom: 4 }}>
        <div style={{ fontSize: 17, fontWeight: 700, letterSpacing: 1 }}>CLUB MOTEROS CARTAGENA</div>
        {datos.grupo && <div style={{ fontSize: 12, fontWeight: 700 }}>{datos.grupo}</div>}
        <div style={{ fontSize: 12, fontWeight: 700, marginTop: 2 }}>{datos.titulo}</div>
        <div style={{ fontSize: 11 }}>{datos.subtitulo}</div>
      </div>

      <div style={{ textAlign: "center", margin: "6px 0 2px" }}>
        <div style={{
          display: "inline-block", border: "2px solid #000", borderRadius: 4,
          padding: "3px 14px", fontSize: 30, fontWeight: 700, letterSpacing: 3, lineHeight: 1.15,
        }}>
          {datos.placa}
        </div>
      </div>

      <div style={guion} />

      <div style={{ display: "grid", gap: 2 }}>
        {datos.lineas.map(l => (
          <div key={l.label} style={fila}>
            <span>{l.label}</span>
            <span style={{ fontWeight: 700, textAlign: "right" }}>{l.valor}</span>
          </div>
        ))}
      </div>

      <div style={guion} />

      <div style={{ textAlign: "center", margin: "2px 0" }}>
        <div style={{ fontSize: 11, fontWeight: 700 }}>CÓDIGO DE VERIFICACIÓN</div>
        <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: 2 }}>{datos.codigo}</div>
      </div>

      <div style={guion} />

      <div style={{ textAlign: "center", fontSize: 11 }}>{datos.pie}</div>
    </div>
  );
}

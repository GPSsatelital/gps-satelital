import type { CSSProperties, ReactElement } from "react";
import { Badge } from "./atomos";
import { MOTIVO_PARADA } from "../utils/portalSocio";
import { prestamoActivoDelContrato, prestamoActivoDePrestada, prestamoActivoDeOriginal } from "../utils/prestamoReemplazo";

// La marca de «anda en una moto prestada» (3-dic-2026). Mientras dura un préstamo de reemplazo el
// contrato apunta a la moto prestada, y sin esta marca la pantalla la mostraba como si fuera la del
// cliente. Celeste (tono de información): el amarillo ya es «día de gracia», el naranja «retenida»
// y el índigo la etiqueta del supervisor.

export type PrestamoMin = {
  contrato_id: string; estado: string; moto_prestada_id: string; moto_original_id: string | null;
  fecha_inicio: string; fecha_fin: string | null; tarifa_dia: number;
};
export type MotoMin = { id: string; placa: string; estado: string };

export const fmt = (n: number) => n.toLocaleString("es-CO");
const badgeLargo: CSSProperties = { whiteSpace: "normal", lineHeight: 1.35 };
export const recuadro: CSSProperties = {
  fontSize: 12, lineHeight: 1.5, color: "var(--text)", background: "var(--accent-soft3)",
  border: "1px solid var(--accent-line)", borderRadius: 10, padding: "8px 12px",
  display: "grid", gap: 4, minWidth: 0, boxSizing: "border-box", textAlign: "left",
};
export const donde = (m: MotoMin | null | undefined) => (m ? MOTIVO_PARADA[m.estado] ?? null : null);

/**
 * La etiqueta de las listas de clientes y contratos. Devuelve null si el contrato no anda en una
 * prestada, para que la fila no reserve espacio vacío.
 */
export function etiquetaPrestada(
  contratoId: string | null | undefined, prestamos: PrestamoMin[], motos: MotoMin[],
): ReactElement | null {
  if (!contratoId) return null;
  const p = prestamoActivoDelContrato(contratoId, prestamos);
  if (!p) return null;
  const propia = p.moto_original_id ? motos.find(m => m.id === p.moto_original_id) : null;
  return (
    <Badge tone="accent" style={badgeLargo}>
      🔄 PRESTADA{propia && <> · su moto: <b>{propia.placa}</b></>}
    </Badge>
  );
}

/**
 * El aviso en una moto que está en un préstamo, de cualquiera de los dos lados: la prestada (a quién
 * se le prestó) o la propia que quedó guardada (de quién es: NO está libre). `compacto` = etiqueta
 * para listas; sin él, recuadro para el detalle. Null si la moto no está en ningún préstamo activo.
 */
export function avisoMotoPrestamo({ motoId, prestamos, contratos, clientes, motos, compacto }: {
  motoId: string;
  prestamos: PrestamoMin[];
  contratos: { id: string; cliente_id: string | null }[];
  clientes: { id: string; nombre: string }[];
  motos: MotoMin[];
  compacto?: boolean;
}): ReactElement | null {
  const comoPrestada = prestamoActivoDePrestada(motoId, prestamos);
  const p = comoPrestada ?? prestamoActivoDeOriginal(motoId, prestamos);
  if (!p) return null;
  const contrato = contratos.find(c => c.id === p.contrato_id);
  const nombre = clientes.find(c => c.id === contrato?.cliente_id)?.nombre ?? "su cliente";
  const quien = <span style={{ textTransform: "uppercase" }}>{nombre}</span>;
  const texto = comoPrestada
    ? (() => {
        const propia = p.moto_original_id ? motos.find(m => m.id === p.moto_original_id) : null;
        const dondeEsta = donde(propia);
        return <>🔄 Prestada a {quien}{propia && <> mientras su moto <b>{propia.placa}</b>{dondeEsta ? ` está ${dondeEsta}` : " está guardada"}</>}</>;
      })()
    : (() => {
        const prestada = motos.find(m => m.id === p.moto_prestada_id);
        return <>🔧 Moto de {quien}{prestada && <>, que anda en la <b>{prestada.placa}</b></>}. <b>NO está libre.</b></>;
      })();
  if (compacto) return <Badge tone="accent" style={badgeLargo}>{texto}</Badge>;
  return <div style={recuadro}><div>{texto}</div></div>;
}

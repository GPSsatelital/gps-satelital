import { fmtFechaCorta, hoyISO } from "../utils/fecha";
import { cuentaAlquiler, prestamoActivoDelContrato, type PagoDeAlquiler } from "../utils/prestamoReemplazo";
import { fmt, recuadro, donde, type PrestamoMin, type MotoMin } from "./marcasPrestamo";

// El recuadro de «anda en una moto prestada» del detalle del contrato y de la ficha del cliente.
// La etiqueta de las listas y el aviso de las motos están en `marcasPrestamo.tsx`.

/** El recuadro del detalle del contrato y de la ficha del cliente: desde cuándo, cuál es su moto y cómo va el alquiler. */
export function RecuadroPrestada({ contratoId, prestamos, motos, pagos, marginTop = 0 }: {
  contratoId: string | null | undefined;
  prestamos: PrestamoMin[];
  motos: MotoMin[];
  pagos: PagoDeAlquiler[];
  /** Va en el propio recuadro y no en un envoltorio: sin préstamo no se dibuja nada, ni el espacio. */
  marginTop?: number;
}) {
  if (!contratoId) return null;
  const p = prestamoActivoDelContrato(contratoId, prestamos);
  if (!p) return null;
  const prestada = motos.find(m => m.id === p.moto_prestada_id);
  const propia = p.moto_original_id ? motos.find(m => m.id === p.moto_original_id) : null;
  const cta = cuentaAlquiler(p, pagos, hoyISO());
  const dondeEsta = donde(propia);
  return (
    <div style={{ ...recuadro, marginTop }}>
      <div style={{ fontWeight: 700, color: "var(--accent-ink)" }}>🔄 Anda en una moto PRESTADA</div>
      <div>
        La <b>{prestada?.placa ?? "—"}</b> es de reemplazo desde el {fmtFechaCorta(p.fecha_inicio)} ({cta.dias} día{cta.dias !== 1 ? "s" : ""}).
        {propia
          ? <> Su moto es la <b>{propia.placa}</b>{dondeEsta ? ` (${dondeEsta})` : ""}.</>
          : " No quedó registrada cuál es su moto."}
      </div>
      <div>
        Alquiler de la prestada, aparte de su cuota: lleva <b>${fmt(cta.generado)}</b> · pagado <b>${fmt(cta.pagado)}</b> · le falta <b>${fmt(cta.saldo)}</b>
      </div>
    </div>
  );
}

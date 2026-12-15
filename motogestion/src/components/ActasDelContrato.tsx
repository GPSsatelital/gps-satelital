import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { abrirDocumento, descargarDocumento } from "../lib/storagePrivado";
import { ListBox, ItemLista } from "./ListaEstandar";
import { COLUMNAS_ACTA, armarYSubirPdfActa, type ActaGuardada } from "../hooks/useActaVehiculo";
import { MOTIVO_ACTA_LABEL, etiquetaFirmaActa, fechaCortaActa, horaActa, numeroActaTexto } from "../utils/actaVehiculo";

// LAS ACTAS DE ENTREGA Y RECIBO DE UN CONTRATO (D-066, 15-dic). Es donde la oficina encuentra el papel
// de cada vez que la moto cambió de manos. Vive en dos puertas con el mismo componente: Contratos →
// «📎 Documentos del contrato» y la ficha del cliente → Documentos. Las anuladas siguen a la vista.
// Lo que cada quien ve lo pone la base (mig 216): el SUBADMIN solo las de sus motos.

const TONO: Record<"ok" | "warn" | "bad" | "neutro", { color: string; fondo: string }> = {
  ok: { color: "var(--ok-ink)", fondo: "var(--ok-soft)" },
  warn: { color: "var(--warn-ink)", fondo: "var(--warn-soft)" },
  bad: { color: "var(--bad-ink)", fondo: "var(--bad-soft)" },
  neutro: { color: "var(--muted2)", fondo: "var(--soft)" },
};

const enlace = { fontSize: 12, fontWeight: 700, background: "none", border: "none", padding: 0, cursor: "pointer" } as const;

export default function ActasDelContrato({ contratoId, isMobile }: { contratoId: string; isMobile: boolean }) {
  const [actas, setActas] = useState<ActaGuardada[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  // El id del acta a la que se le está armando el PDF: una a la vez, y el botón no se repite.
  const [generando, setGenerando] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ id: string; texto: string } | null>(null);

  useEffect(() => {
    let vivo = true;
    setError(null);
    supabase.from("actas_vehiculo").select(COLUMNAS_ACTA)
      .eq("contrato_id", contratoId).order("created_at", { ascending: false })
      .then(({ data, error: e }) => {
        if (!vivo) return;
        if (e) { setError(e.message); return; }
        setActas((data ?? []) as unknown as ActaGuardada[]);
      });
    return () => { vivo = false; };
  }, [contratoId, intento]);

  const generarPdf = useCallback(async (acta: ActaGuardada) => {
    if (generando) return;
    setGenerando(acta.id);
    setAviso(null);
    try {
      const r = await armarYSubirPdfActa(acta, null);
      setActas(prev => prev?.map(a => a.id === acta.id ? r.acta : a) ?? prev);
      if (r.aviso) setAviso({ id: acta.id, texto: r.aviso });
    } catch (e) {
      setAviso({ id: acta.id, texto: `El PDF no se armó: ${e instanceof Error && e.message ? e.message : "falló al armarlo"}.` });
    } finally {
      setGenerando(null);
    }
  }, [generando]);

  if (error) {
    return (
      <div style={{ display: "grid", gap: 8, textAlign: "left" }}>
        <div role="alert" style={{ fontSize: 12, fontWeight: 600, color: "var(--bad-ink)" }}>No se pudieron traer las actas: {error}</div>
        <button type="button" onClick={() => setIntento(n => n + 1)} style={{ ...enlace, color: "var(--accent)", justifySelf: "start" }}>Volver a intentar</button>
      </div>
    );
  }
  if (!actas) return <div role="status" style={{ fontSize: 12, color: "var(--muted)", textAlign: "left" }}>Buscando las actas...</div>;
  if (actas.length === 0) {
    return (
      <div style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.5, textAlign: "left" }}>
        Este contrato todavía no tiene actas. Salen solas cada vez que la moto se recoge, se recibe, se presta o se le devuelve al cliente.
      </div>
    );
  }

  // La ventana que la contiene puede venir centrada: la lista siempre va a la izquierda.
  return (
    <div style={{ textAlign: "left" }}>
    <ListBox isMobile={isMobile} maxHeightVh={50}>
      {actas.map(a => {
        const firma = etiquetaFirmaActa(a);
        const tono = TONO[firma.tono];
        const cuando = a.created_at ? `${fechaCortaActa({ fecha: a.created_at, soloFecha: false })}, ${horaActa(a.created_at)}` : "";
        return (
          <ItemLista
            key={a.id}
            placa={a.detalle.moto.placa}
            grupo={a.detalle.moto.grupo}
            titulo={a.numero != null ? `Acta N.º ${numeroActaTexto(a.numero)}` : "Acta"}
            subtitulo={<>{MOTIVO_ACTA_LABEL[a.motivo]}<br />{cuando}</>}
            rielColor={a.anulada_at ? "var(--bad)" : undefined}
            marca={a.anulada_at && (
              <div style={{ fontSize: 11.5, color: "var(--bad-ink)", lineHeight: 1.4 }}>
                Ya no vale. Motivo: {a.motivo_anulacion}
              </div>
            )}
            extra={
              <div style={{ display: "grid", gap: 6 }}>
                {/* La firma va en este renglón y no a la derecha: a 375 px le quitaba el ancho al motivo. */}
                <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: tono.color, background: tono.fondo, borderRadius: 999, padding: "2px 8px", whiteSpace: "nowrap" }}>
                    {firma.texto}
                  </span>
                  {a.pdf_url ? (<>
                    <button type="button" onClick={() => abrirDocumento(a.pdf_url)} style={{ ...enlace, color: "var(--accent)" }}>👁 Ver</button>
                    <button type="button" onClick={() => descargarDocumento(a.pdf_url)} style={{ ...enlace, color: "var(--ok-ink)" }}>⬇ Descargar</button>
                  </>) : (
                    <button type="button" onClick={() => generarPdf(a)} disabled={!!generando}
                      style={{ ...enlace, color: "var(--accent)", opacity: generando ? 0.6 : 1 }}>
                      {generando === a.id ? "Armando el PDF..." : "📄 Generar el PDF"}
                    </button>
                  )}
                </div>
                {aviso?.id === a.id && <div role="alert" style={{ fontSize: 11.5, color: "var(--warn-ink)" }}>{aviso.texto}</div>}
              </div>
            }
          />
        );
      })}
    </ListBox>
    </div>
  );
}

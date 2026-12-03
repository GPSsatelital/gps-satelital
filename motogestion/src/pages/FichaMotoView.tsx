import { useEffect, useMemo, useState } from "react";
import type { ViewKey } from "../App";
import { useMotos } from "../hooks/useMotos";
import { useContratos, ahorroTotal } from "../hooks/useContratos";
import { useClientes } from "../hooks/useClientes";
import { useTaller } from "../hooks/useTaller";
import { usePagos, esPagoDeCaja } from "../hooks/usePagos";
import { usePrestamos } from "../hooks/usePrestamos";
import AvisoPrestamosMoto from "../components/AvisoPrestamosMoto";
import { avisoMotoPrestamo } from "../components/marcasPrestamo";
import LineaTiempo from "../components/LineaTiempo";
import { useGestiones } from "../hooks/useGestiones";
import { useDeudas } from "../hooks/useDeudas";
import { useConvenios } from "../hooks/useConvenios";
import { useVisitas } from "../hooks/useVisitas";
import { useUbicaciones } from "../hooks/useUbicaciones";
import ImgPrivada from "../components/ImgPrivada";
import { usePrestamosDoc } from "../hooks/usePrestamosDoc";
import { useCesiones } from "../hooks/useCesiones";
import { formatDiaPago } from "../utils/cicloPago";
import { useGrupos } from "../hooks/useGrupos";

function fmt(n: number) { return Math.round(n).toLocaleString("es-CO"); }
function fmtFecha(s: string | null | undefined) {
  if (!s) return "—";
  return new Date(s.length === 10 ? s + "T00:00:00" : s).toLocaleDateString("es-CO", { day: "2-digit", month: "short", year: "numeric" });
}
function diasRestantes(fecha: string | null | undefined): number | null {
  if (!fecha) return null;
  return Math.ceil((new Date(fecha + "T00:00:00").getTime() - Date.now()) / 86400000);
}

const ESTADO_MOTO_COLORS: Record<string, { bg: string; color: string; border: string }> = {
  Disponible:  { bg: "var(--ok-soft)", color: "var(--ok-ink)", border: "var(--ok)" },
  Reservada:   { bg: "var(--accent-soft)", color: "var(--accent-ink)", border: "#0ea5e9" },
  Asignada:    { bg: "var(--accent-soft3)", color: "var(--accent-ink)", border: "#3b82f6" },
  Mantenimiento:{ bg: "var(--warn-soft)", color: "var(--warn-ink)", border: "var(--warn2)" },
  Recuperada:  { bg: "var(--accent-soft)", color: "var(--accent-ink)", border: "#0ea5e9" },
  Fiscalia:    { bg: "var(--bad-soft)", color: "var(--bad-ink)", border: "var(--bad)" },
  Transito:    { bg: "var(--bad-soft)", color: "var(--bad)", border: "#f43f5e" },
  Garantia:    { bg: "var(--soft)", color: "var(--muted2)", border: "var(--faint)" },
  Vendida:     { bg: "var(--soft)", color: "var(--muted2)", border: "var(--line2)" },
  // legacy display names
  "En taller": { bg: "var(--warn-soft)", color: "var(--warn-ink)", border: "var(--warn2)" },
  Suspendida:  { bg: "var(--indigo-soft)", color: "var(--violet)", border: "var(--violet)" },
  Fiscalía:    { bg: "var(--bad-soft)", color: "var(--bad-ink)", border: "var(--bad)" },
  Tránsito:    { bg: "var(--bad-soft)", color: "var(--bad)", border: "#f43f5e" },
  Garantía:    { bg: "var(--soft)", color: "var(--muted2)", border: "var(--faint)" },
};

const ESTADO_C: Record<string, { bg: string; color: string }> = {
  Activo:       { bg: "var(--ok-soft)", color: "var(--ok-ink)" },
  "En proceso": { bg: "var(--accent-soft3)", color: "var(--accent-ink)" },
  Finalizado:   { bg: "var(--line)", color: "var(--muted2)" },
  Cancelado:    { bg: "var(--bad-soft)", color: "var(--bad-ink)" },
  Suspendido:   { bg: "var(--warn-soft)", color: "var(--warn-ink)" },
};

const TALLER_COLORS: Record<string, { bg: string; color: string }> = {
  Pendiente:          { bg: "var(--warn-soft)", color: "var(--warn-ink)" },
  "En diagnóstico":   { bg: "var(--accent-soft3)", color: "var(--accent-ink)" },
  "En reparación":    { bg: "var(--bad-soft)", color: "var(--bad-ink)" },
  "Listo para salida":{ bg: "var(--ok-soft)", color: "var(--ok-ink)" },
  Finalizado:         { bg: "var(--line)", color: "var(--muted2)" },
};

type Tab = "info" | "contrato" | "historial" | "taller" | "recepciones";

const MOTIVO_RECEPCION: Record<string, string> = {
  retencion_mora: "Recolectada por mora",
  entrega_voluntaria: "Entrega voluntaria del cliente",
  liquidacion: "Recibida para liquidar",
  nuevo_registro: "Registro de la moto",
  otro: "Otro motivo",
};

const CONDICION_RECEPCION: Record<string, { txt: string; bg: string; color: string }> = {
  buena:   { txt: "Buena",   bg: "var(--ok-soft)",   color: "var(--ok-ink)" },
  regular: { txt: "Regular", bg: "var(--warn-soft)", color: "var(--warn-ink)" },
  mala:    { txt: "Mala",    bg: "var(--bad-soft)",  color: "var(--bad-ink)" },
};

function Badge({ children, bg, color }: { children: React.ReactNode; bg: string; color: string }) {
  return (
    <span style={{ padding: "4px 12px", borderRadius: 999, fontSize: 12, fontWeight: 700, background: bg, color, whiteSpace: "nowrap" }}>
      {children}
    </span>
  );
}

function InfoRow({ label, value, mono, highlight }: { label: string; value: React.ReactNode; mono?: boolean; highlight?: { bg: string; color: string } }) {
  return (
    <div style={{ display: "flex", gap: 12, fontSize: 13, padding: "7px 0", borderBottom: "1px solid var(--soft)", alignItems: "center" }}>
      <span style={{ color: "var(--muted)", minWidth: 160, flexShrink: 0 }}>{label}</span>
      {highlight ? (
        <span style={{ fontWeight: 700, color: highlight.color, background: highlight.bg, padding: "2px 10px", borderRadius: 999, fontSize: 12 }}>{value}</span>
      ) : (
        <span style={{ fontWeight: 600, color: "var(--text)", fontFamily: mono ? "monospace" : undefined }}>{value ?? "—"}</span>
      )}
    </div>
  );
}

function Card({ children, borderColor }: { children: React.ReactNode; borderColor?: string }) {
  return (
    <div style={{
      background: "var(--card)", borderRadius: 16, padding: "18px 20px",
      boxShadow: "0 2px 8px rgba(15,23,42,0.06)",
      borderLeft: borderColor ? `4px solid ${borderColor}` : undefined,
    }}>
      {children}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text)", marginBottom: 12 }}>
      {children}
    </div>
  );
}

function docColorFn(dias: number | null): { bg: string; color: string } {
  if (dias === null) return { bg: "var(--soft)", color: "var(--faint)" };
  if (dias < 0)  return { bg: "var(--bad-soft)", color: "var(--bad-ink)" };
  if (dias < 15) return { bg: "var(--bad-soft)", color: "var(--bad-ink)" };
  if (dias < 30) return { bg: "var(--warn-soft)", color: "var(--warn-ink)" };
  return { bg: "var(--ok-soft)", color: "var(--ok-ink)" };
}

export default function FichaMotoView({ motoId, onNavigate, volver }: {
  motoId: string;
  onNavigate: (view: ViewKey, filter?: string) => void;
  /** A dónde vuelve el botón de arriba (la pantalla de donde se vino). Sin él, a la lista de motos. */
  volver?: { a: string; ir: () => void };
}) {
  const [tab, setTab] = useState<Tab>("info");
  const [isMobile, setIsMobile] = useState(window.innerWidth < 900);

  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 900);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);

  const { motos } = useMotos();
  const { tonoDe } = useGrupos();
  const { contratos } = useContratos();
  const { clientes } = useClientes();
  const { taller } = useTaller();
  const { pagos } = usePagos();
  const { prestamos } = usePrestamos();
  const { gestiones, cargarHistorialCompleto } = useGestiones();
  // Igual que la ficha del cliente: acá se ve la historia completa, no solo la ventana de 120 días.
  useEffect(() => { cargarHistorialCompleto(); }, [cargarHistorialCompleto]);
  const { deudas } = useDeudas();
  const { convenios } = useConvenios();
  const { visitas } = useVisitas();
  const { recepciones } = useUbicaciones();
  // Cada vez que la moto volvió a manos de la empresa, con las fotos del estado en que llegó.
  // Las 6 fotos se venían exigiendo desde la recolección y NINGUNA pantalla las mostraba: se
  // subían a Storage y ahí se quedaban. Esta pestaña es donde por fin se pueden ver.
  const recepcionesMoto = useMemo(
    () => recepciones.filter(r => r.moto_id === motoId),
    [recepciones, motoId],
  );
  const [fotoAmpliada, setFotoAmpliada] = useState<string | null>(null);
  const { prestamos: prestamosDoc } = usePrestamosDoc();
  const { cesiones } = useCesiones();

  // Préstamos donde esta moto participó (prestada a alguien, o reemplazada por otra).
  const prestamosMoto = useMemo(() =>
    prestamos.filter(p => p.moto_prestada_id === motoId || p.moto_original_id === motoId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [prestamos, motoId]
  );

  const moto = motos.find(m => m.id === motoId);
  const contratosMoto = useMemo(() =>
    contratos.filter(c => c.moto_id === motoId).sort((a, b) => (b.fecha_entrega ?? "").localeCompare(a.fecha_entrega ?? "")),
    [contratos, motoId]
  );
  const contratoActivo = useMemo(() => contratosMoto.find(c => c.estado === "Activo"), [contratosMoto]);
  const historialContratos = useMemo(() => contratosMoto.filter(c => c.estado !== "Activo"), [contratosMoto]);

  const ordenesTodo = useMemo(() =>
    taller.filter(t => t.moto_id === motoId).sort((a, b) => (b.fecha_ingreso ?? "").localeCompare(a.fecha_ingreso ?? "")),
    [taller, motoId]
  );

  if (!moto) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 64, gap: 16 }}>
        <div style={{ width: 64, height: 64, borderRadius: "50%", background: "var(--soft)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28 }}>?</div>
        <div style={{ fontWeight: 700, fontSize: 18, color: "var(--text)" }}>Moto no encontrada</div>
        <button onClick={() => onNavigate("motos", "")} style={{ padding: "10px 24px", borderRadius: 12, border: "none", background: "var(--accent)", color: "var(--card)", fontWeight: 700, cursor: "pointer", fontSize: 14 }}>
          Volver a motos
        </button>
      </div>
    );
  }

  const ec = ESTADO_MOTO_COLORS[moto.estado] ?? { bg: "var(--line)", color: "var(--muted2)", border: "var(--faint)" };
  const tonoGrupo = tonoDe(moto.grupo);
  const gColor = { bg: tonoGrupo.suave, color: tonoGrupo.letra, border: tonoGrupo.solido };
  const diasSoat = diasRestantes(moto.fecha_seguro);
  const diasTecno = diasRestantes(moto.fecha_tecnomecanica);
  const costoTotalTaller = ordenesTodo.reduce((s, t) => s + (t.costo ?? 0), 0);
  const clienteActivo = contratoActivo?.cliente_id ? clientes.find(cl => cl.id === contratoActivo.cliente_id) : null;

  const TABS: Array<{ key: Tab; label: string; count?: number }> = [
    { key: "info",     label: "Información" },
    { key: "contrato", label: "Contrato activo" },
    { key: "historial",label: "Historial",  count: historialContratos.length },
    { key: "taller",   label: "Taller",     count: ordenesTodo.length },
    { key: "recepciones", label: "Recepciones", count: recepcionesMoto.length },
  ];

  return (
    <div style={{ maxWidth: 960, margin: "0 auto", paddingBottom: 40 }}>
      {/* Back */}
      <button
        onClick={() => volver ? volver.ir() : onNavigate("motos", "")}
        style={{ background: "none", border: "none", cursor: "pointer", color: "var(--accent)", fontWeight: 700, fontSize: 14, display: "flex", alignItems: "center", gap: 6, marginBottom: 20, padding: "6px 0" }}
      >
        ← Volver a {volver?.a ?? "motos"}
      </button>

      {/* Hero card */}
      <div style={{ background: "var(--card)", borderRadius: 20, marginBottom: 20, boxShadow: "0 4px 24px rgba(15,23,42,0.10)", overflow: "hidden" }}>
        <div style={{ height: 5, background: `linear-gradient(90deg, ${ec.border}, ${gColor.border})` }} />
        <div style={{ padding: isMobile ? "18px 16px 20px" : "24px 28px 24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              {/* Placa */}
              <div style={{ fontSize: isMobile ? 28 : 38, fontWeight: 700, color: "var(--text)", letterSpacing: 2, lineHeight: 1, marginBottom: 4, fontFamily: "monospace" }}>
                {moto.placa}
              </div>
              <div style={{ fontSize: isMobile ? 15 : 18, fontWeight: 600, color: "var(--muted2)", marginBottom: 10 }}>
                {moto.marca} {moto.modelo}
                {(moto as { color?: string }).color ? ` · ${(moto as { color?: string }).color}` : ""}
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <Badge bg={ec.bg} color={ec.color}>{moto.estado}</Badge>
                <Badge bg={gColor.bg} color={gColor.color}>{moto.grupo}</Badge>
                <Badge bg={moto.condicion_ingreso === "nueva" ? "var(--ok-soft)" : "var(--soft)"} color={moto.condicion_ingreso === "nueva" ? "var(--ok-ink)" : "var(--muted)"}>
                  {moto.condicion_ingreso === "nueva" ? "Nueva" : "Usada"}
                </Badge>
              </div>
              {moto.propietario && (
                <div style={{ marginTop: 8, fontSize: 13, color: "var(--muted)" }}>
                  Propietario: <strong style={{ color: "var(--text)" }}>{moto.propietario}</strong>
                </div>
              )}
            </div>
            {/* Doc expiry + taller */}
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", flexShrink: 0 }}>
              {diasSoat !== null && (
                <div style={{ textAlign: "center", padding: "12px 14px", borderRadius: 14, background: docColorFn(diasSoat).bg, minWidth: 64 }}>
                  <div style={{ fontSize: isMobile ? 14 : 18, fontWeight: 700, color: docColorFn(diasSoat).color }}>
                    {diasSoat < 0 ? "VENC." : `${diasSoat}d`}
                  </div>
                  <div style={{ fontSize: 10, color: docColorFn(diasSoat).color, fontWeight: 700, marginTop: 2, textTransform: "uppercase" }}>SOAT</div>
                </div>
              )}
              {diasTecno !== null && (
                <div style={{ textAlign: "center", padding: "12px 14px", borderRadius: 14, background: docColorFn(diasTecno).bg, minWidth: 64 }}>
                  <div style={{ fontSize: isMobile ? 14 : 18, fontWeight: 700, color: docColorFn(diasTecno).color }}>
                    {diasTecno < 0 ? "VENC." : `${diasTecno}d`}
                  </div>
                  <div style={{ fontSize: 10, color: docColorFn(diasTecno).color, fontWeight: 700, marginTop: 2, textTransform: "uppercase" }}>Tecno.</div>
                </div>
              )}
              {costoTotalTaller > 0 && (
                <div style={{ textAlign: "center", padding: "12px 14px", borderRadius: 14, background: "var(--warn-soft)", minWidth: 64 }}>
                  <div style={{ fontSize: isMobile ? 13 : 16, fontWeight: 700, color: "var(--warn-ink)" }}>${fmt(costoTotalTaller)}</div>
                  <div style={{ fontSize: 10, color: "var(--warn-ink)", fontWeight: 700, marginTop: 2, textTransform: "uppercase" }}>Taller</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Si está en un préstamo de reemplazo: a quién se le prestó, o de quién es (y que NO está libre). */}
      {avisoMotoPrestamo({ motoId, prestamos, contratos, clientes, motos }) && (
        <div style={{ marginBottom: 12 }}>{avisoMotoPrestamo({ motoId, prestamos, contratos, clientes, motos })}</div>
      )}

      {/* Dónde están los documentos físicos de esta moto (tarjeta / copia de llave) */}
      <div style={{ marginBottom: 20 }}>
        <AvisoPrestamosMoto motoId={motoId} />
      </div>

      {/* Tabs */}
      {/* Tabs — chips que envuelven, igual que la ficha del cliente (sin scroll lateral). */}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16 }}>
        {TABS.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            style={{
              padding: isMobile ? "6px 10px" : "7px 13px",
              borderRadius: 999, cursor: "pointer",
              border: `1px solid ${tab === t.key ? "var(--accent)" : "var(--line)"}`,
              background: tab === t.key ? "var(--accent)" : "var(--soft2)",
              color: tab === t.key ? "var(--card)" : "var(--muted2)",
              fontSize: isMobile ? 12 : 12.5, fontWeight: tab === t.key ? 700 : 600,
              whiteSpace: "nowrap", display: "flex", alignItems: "center", gap: 5,
              transition: "background 0.15s, color 0.15s",
            }}
          >
            {t.label}
            {t.count !== undefined && t.count > 0 && (
              <span style={{
                background: tab === t.key ? "rgba(255,255,255,0.25)" : "var(--line)",
                color: tab === t.key ? "var(--card)" : "var(--muted)",
                borderRadius: 999, padding: "0 6px", fontSize: 10, fontWeight: 700,
              }}>{t.count}</span>
            )}
          </button>
        ))}
      </div>

      {/* ── Tab: Info ── */}
      {tab === "info" && (
        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(2, 1fr)", gap: 16 }}>
          <Card>
            <SectionTitle>Datos técnicos</SectionTitle>
            <InfoRow label="Número de motor" value={moto.numero_motor || "—"} mono />
            <InfoRow label="Número de chasis" value={moto.numero_chasis || "—"} mono />
            <InfoRow label="Cilindraje" value={moto.cilindraje ? `${moto.cilindraje} cc` : "—"} />
            <InfoRow label="Condición de ingreso" value={moto.condicion_ingreso ?? "—"} />
            <InfoRow label="Km inicial" value={(moto as { kilometraje_inicial?: number | null }).kilometraje_inicial ? `${(moto as { kilometraje_inicial?: number | null }).kilometraje_inicial?.toLocaleString("es-CO")} km` : "—"} />
            <InfoRow label="Lugar de matrícula" value={moto.lugar_matricula || "—"} />
          </Card>

          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <Card>
              <SectionTitle>Documentos de circulacion</SectionTitle>
              {[
                { label: "SOAT — vencimiento", fecha: moto.fecha_seguro, dias: diasSoat },
                { label: "Tecnomecánica — vencimiento", fecha: moto.fecha_tecnomecanica, dias: diasTecno },
              ].map(doc => {
                const dc = docColorFn(doc.dias);
                const label = doc.dias === null ? "No registrado" : doc.dias < 0 ? `Vencido hace ${Math.abs(doc.dias)} días` : doc.dias === 0 ? "Vence hoy" : `${doc.dias} días restantes`;
                return (
                  <div key={doc.label} style={{ display: "flex", gap: 12, alignItems: "center", padding: "9px 0", borderBottom: "1px solid var(--soft)" }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 12, color: "var(--muted)" }}>{doc.label}</div>
                      <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text)" }}>{fmtFecha(doc.fecha)}</div>
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 999, background: dc.bg, color: dc.color, whiteSpace: "nowrap" }}>
                      {label}
                    </span>
                  </div>
                );
              })}
            </Card>

            {(moto.observaciones || moto.retencion_fecha) && (
              <Card>
                <SectionTitle>Estado y ubicacion</SectionTitle>
                {moto.retencion_fecha && (
                  <InfoRow label="Fecha retención" value={fmtFecha(moto.retencion_fecha)} highlight={{ bg: "var(--bad-soft)", color: "var(--bad-ink)" }} />
                )}
                {moto.retencion_numero_caso && (
                  <InfoRow label="N° caso retención" value={moto.retencion_numero_caso} mono />
                )}
                {moto.retencion_detalle && (
                  <InfoRow label="Detalle retención" value={moto.retencion_detalle} />
                )}
                {moto.observaciones && (
                  <div style={{ marginTop: 10, padding: "10px 12px", borderRadius: 10, background: "var(--soft2)", fontSize: 13, color: "var(--muted2)" }}>
                    <div style={{ fontWeight: 700, fontSize: 11, color: "var(--faint)", textTransform: "uppercase", marginBottom: 4 }}>Observaciones</div>
                    {moto.observaciones}
                  </div>
                )}
              </Card>
            )}
          </div>
        </div>
      )}

      {/* ── Tab: Contrato activo ── */}
      {tab === "contrato" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {!contratoActivo ? (
            <Card>
              <div style={{ textAlign: "center", padding: "40px 0", color: "var(--muted)" }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>📄</div>
                <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>Sin contrato activo</div>
                <div style={{ fontSize: 13 }}>Esta moto no tiene un contrato vigente en este momento.</div>
              </div>
            </Card>
          ) : (
            <>
              {clienteActivo && (
                <Card borderColor="var(--accent)">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
                    <div>
                      <div style={{ fontSize: 11, color: "var(--faint)", textTransform: "uppercase", fontWeight: 700, marginBottom: 4 }}>Cliente</div>
                      <button
                        onClick={() => onNavigate("ficha_cliente", clienteActivo.id)}
                        style={{ background: "none", border: "none", cursor: "pointer", padding: 0, textAlign: "left" }}
                      >
                        <div style={{ fontSize: isMobile ? 18 : 22, fontWeight: 700, color: "var(--accent)", textTransform: "uppercase", letterSpacing: 0.5, overflowWrap: "anywhere" }}>
                          {clienteActivo.nombre}
                        </div>
                      </button>
                      <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 2 }}>CC {clienteActivo.cedula} · {clienteActivo.telefono}</div>
                      <div style={{ marginTop: 8, display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <Badge bg="var(--ok-soft)" color="var(--ok-ink)">{contratoActivo.estado}</Badge>
                        <Badge bg="var(--accent-soft3)" color="var(--accent-ink)">{contratoActivo.forma_pago}</Badge>
                        {contratoActivo.dia_pago && <Badge bg="var(--soft)" color="var(--muted)">Pago: {formatDiaPago(contratoActivo)}</Badge>}
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      {(() => {
                        // Solo plata que ENTRÓ: el saldo a favor aplicado y la semana adelantada
                        // de la base ya se contaron el día que el cliente entregó esa plata.
                        const totalPagado = pagos.filter(p => p.contrato_id === contratoActivo.id && p.estado === "Confirmado" && esPagoDeCaja(p)).reduce((s, p) => s + p.valor, 0);
                        return (
                          <>
                            <div style={{ fontSize: 20, fontWeight: 700, color: "var(--ok-ink)" }}>${fmt(totalPagado)}</div>
                            <div style={{ fontSize: 11, color: "var(--faint)" }}>total pagado</div>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                </Card>
              )}

              <Card>
                <SectionTitle>Detalles del contrato</SectionTitle>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10, marginBottom: 12 }}>
                  {[
                    { label: "Fecha entrega", val: fmtFecha(contratoActivo.fecha_entrega) },
                    { label: "Valor período", val: contratoActivo.valor_semanal > 0 ? `$${fmt(contratoActivo.valor_semanal)}` : "—" },
                    { label: "Tarifa diaria", val: contratoActivo.tarifa_diaria ? `$${fmt(contratoActivo.tarifa_diaria)}` : "—" },
                    { label: "Ahorro diario", val: contratoActivo.ahorro_diario ? `$${fmt(contratoActivo.ahorro_diario)}` : "—" },
                  ].map(item => (
                    <div key={item.label} style={{ padding: "10px 12px", borderRadius: 10, background: "var(--soft2)" }}>
                      <div style={{ fontSize: 10, color: "var(--faint)", textTransform: "uppercase", fontWeight: 700 }}>{item.label}</div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)", marginTop: 2 }}>{item.val}</div>
                    </div>
                  ))}
                </div>

                {contratoActivo.tipo_ruta === "diario" && (contratoActivo.ahorro_acumulado !== undefined) && (
                  <div style={{ marginTop: 4 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "var(--muted)", marginBottom: 5 }}>
                      <span>Progreso ahorro base inicial</span>
                      <strong style={{ color: ahorroTotal(contratoActivo) >= 510000 ? "var(--ok-ink)" : "var(--text)" }}>
                        ${fmt(ahorroTotal(contratoActivo))} / $510.000
                      </strong>
                    </div>
                    <div style={{ height: 8, borderRadius: 999, background: "var(--line)", overflow: "hidden" }}>
                      <div style={{
                        height: "100%", borderRadius: 999,
                        width: `${Math.min(100, (ahorroTotal(contratoActivo) / 510000) * 100)}%`,
                        background: ahorroTotal(contratoActivo) >= 510000 ? "var(--ok)" : "var(--accent)",
                        transition: "width 0.5s",
                      }} />
                    </div>
                  </div>
                )}
              </Card>
            </>
          )}
        </div>
      )}

      {/* ── Tab: Historial ── */}
      {tab === "historial" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <Card>
            <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)", marginBottom: 4 }}>🕘 Todo lo que ha pasado con esta moto</div>
            <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 14 }}>Entregas, talleres, cobros, recolecciones, tarjeta y llaves — de lo más nuevo a lo más viejo.</div>
            <LineaTiempo
              objetivo={{ motoId }}
              fuentes={{ contratos, pagos, gestiones, deudas, convenios, visitas, taller, prestamosDoc, clientes, motos, cesiones }}
              titulo={moto.placa}
              subtitulo={`${moto.marca} ${moto.modelo}`}
            />
          </Card>
          {prestamosMoto.length > 0 && (
            <Card>
              <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>🔄 Préstamos de reemplazo</div>
              <div style={{ display: "grid", gap: 6 }}>
                {prestamosMoto.map(p => {
                  const comoPrestada = p.moto_prestada_id === motoId;
                  const otra = comoPrestada ? p.moto_original_id : p.moto_prestada_id;
                  const otraMoto = motos.find(m => m.id === otra);
                  const cont = contratos.find(c => c.id === p.contrato_id);
                  const cli = cont ? clientes.find(cl => cl.id === cont.cliente_id) : null;
                  return (
                    <div key={p.id} style={{ fontSize: 12, color: "var(--muted2)", borderLeft: "3px solid #c4b5fd", paddingLeft: 8 }}>
                      {comoPrestada
                        ? <>Prestada a <strong style={{ textTransform: "uppercase" }}>{cli?.nombre ?? "?"}</strong> (su moto {otraMoto?.placa ?? "?"} en taller)</>
                        : <>Reemplazada por <strong>{otraMoto?.placa ?? "?"}</strong> mientras estuvo en taller</>}
                      {" · "}{p.fecha_inicio}{p.fecha_fin ? ` → ${p.fecha_fin}` : " (activo)"} · alquiler ${p.tarifa_dia.toLocaleString("es-CO")}/día
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
          {historialContratos.length === 0 ? (
            <Card><div style={{ textAlign: "center", padding: "32px 0", color: "var(--muted)" }}>Sin historial de contratos.</div></Card>
          ) : historialContratos.map(c => {
            const cliente = clientes.find(cl => cl.id === c.cliente_id);
            const cEc = ESTADO_C[c.estado] ?? { bg: "var(--line)", color: "var(--muted2)" };
            const pagosContrato = pagos.filter(p => p.contrato_id === c.id && p.estado === "Confirmado" && esPagoDeCaja(p)).reduce((s, p) => s + p.valor, 0);
            return (
              <Card key={c.id} borderColor={cEc.color}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
                  <div>
                    {cliente ? (
                      <button
                        onClick={() => onNavigate("ficha_cliente", cliente.id)}
                        style={{ background: "none", border: "none", cursor: "pointer", color: "var(--accent)", fontWeight: 700, fontSize: 15, padding: 0, textTransform: "uppercase", textAlign: "left" }}
                      >
                        {cliente.nombre}
                      </button>
                    ) : (
                      <div style={{ fontWeight: 700, color: "var(--muted)", fontSize: 14 }}>Cliente desconocido</div>
                    )}
                    <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
                      <Badge bg={cEc.bg} color={cEc.color}>{c.estado}</Badge>
                      <Badge bg="var(--soft)" color="var(--muted2)">{c.forma_pago}</Badge>
                    </div>
                    <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 6 }}>
                      {c.fecha_entrega && `Entrega: ${fmtFecha(c.fecha_entrega)}`}
                      {c.valor_semanal > 0 && ` · $${fmt(c.valor_semanal)}`}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 18, fontWeight: 700, color: "var(--ok-ink)" }}>${fmt(pagosContrato)}</div>
                    <div style={{ fontSize: 11, color: "var(--faint)" }}>total pagado</div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* ── Tab: Taller ── */}
      {tab === "recepciones" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {recepcionesMoto.length === 0 ? (
            <Card>
              <div style={{ textAlign: "center", padding: "32px 16px", color: "var(--muted)" }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text)", marginBottom: 4 }}>Sin recepciones registradas</div>
                <div style={{ fontSize: 12.5, lineHeight: 1.5 }}>
                  Aquí aparecen las veces que esta moto volvió a la empresa —recolectada por mora,
                  entregada por el cliente o recibida para liquidar— con las fotos del estado en que llegó.
                </div>
              </div>
            </Card>
          ) : recepcionesMoto.map(r => {
            const cond = CONDICION_RECEPCION[r.condicion_general] ?? { txt: r.condicion_general, bg: "var(--soft)", color: "var(--muted2)" };
            const fotos = Array.isArray(r.fotos) ? r.fotos.filter(Boolean) : [];
            return (
              <Card key={r.id} borderColor={cond.color}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)" }}>
                      {MOTIVO_RECEPCION[r.motivo] ?? r.motivo}
                    </div>
                    <div style={{ fontSize: 12, color: "var(--faint)", marginTop: 2 }}>
                      {new Date(r.created_at).toLocaleDateString("es-CO", { day: "2-digit", month: "long", year: "numeric" })}
                      {r.nombre_entrega ? <> · la entregó <span style={{ textTransform: "uppercase" }}>{r.nombre_entrega}</span></> : null}
                    </div>
                  </div>
                  <Badge bg={cond.bg} color={cond.color}>Condición {cond.txt.toLowerCase()}</Badge>
                </div>

                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: fotos.length > 0 || r.descripcion_danos || r.observaciones ? 10 : 0 }}>
                  {r.kilometros != null && (
                    <span style={{ padding: "3px 10px", borderRadius: 999, background: "var(--soft)", border: "1px solid var(--line)", fontSize: 12, color: "var(--muted2)" }}>
                      {fmt(r.kilometros)} km
                    </span>
                  )}
                  {r.ubicacion_destino && (
                    <span style={{ padding: "3px 10px", borderRadius: 999, background: "var(--soft)", border: "1px solid var(--line)", fontSize: 12, color: "var(--muted2)" }}>
                      Quedó en {r.ubicacion_destino}
                    </span>
                  )}
                </div>

                {r.descripcion_danos && (
                  <div style={{ padding: "9px 12px", borderRadius: 10, background: "var(--bad-soft)", border: "1px solid var(--bad-line)", fontSize: 12.5, color: "var(--bad-ink)", marginBottom: 10, lineHeight: 1.5 }}>
                    <strong>Daños:</strong> {r.descripcion_danos}
                  </div>
                )}
                {r.observaciones && (
                  <div style={{ fontSize: 12.5, color: "var(--muted2)", marginBottom: 10, lineHeight: 1.5 }}>{r.observaciones}</div>
                )}

                {/* Las fotos: la prueba del estado en que llegó. Es lo que sostiene cualquier
                    cobro de daños más adelante, así que se ven grandes al tocarlas. */}
                {fotos.length === 0 ? (
                  <div style={{ fontSize: 12, color: "var(--faint)", fontStyle: "italic" }}>
                    Esta recepción no dejó fotos (se registró antes de que fueran obligatorias).
                  </div>
                ) : (
                  <>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted2)", textTransform: "uppercase", letterSpacing: 0.4, marginBottom: 6 }}>
                      {fotos.length} foto{fotos.length !== 1 ? "s" : ""} del estado en que llegó
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: `repeat(${isMobile ? 3 : 6}, 1fr)`, gap: 6 }}>
                      {fotos.map((url, i) => (
                        <ImgPrivada
                          key={i}
                          src={url}
                          alt={`Foto ${i + 1} de la recepción`}
                          onClick={() => setFotoAmpliada(url)}
                          style={{ width: "100%", aspectRatio: "1", objectFit: "cover", borderRadius: 10, border: "1px solid var(--line)", cursor: "pointer" }}
                        />
                      ))}
                    </div>
                  </>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {fotoAmpliada && (
        <div onClick={() => setFotoAmpliada(null)}
          style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.9)", zIndex: 500, display: "flex", alignItems: "center", justifyContent: "center", padding: 16, cursor: "zoom-out" }}>
          <ImgPrivada src={fotoAmpliada} alt="Foto ampliada" style={{ maxWidth: "100%", maxHeight: "100%", borderRadius: 12 }} />
        </div>
      )}

      {tab === "taller" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {costoTotalTaller > 0 && (
            <div style={{ padding: "12px 16px", borderRadius: 12, background: "var(--warn-soft)", fontSize: 13, fontWeight: 700, color: "var(--warn-ink)", display: "flex", justifyContent: "space-between" }}>
              <span>{ordenesTodo.length} orden{ordenesTodo.length !== 1 ? "es" : ""} de taller</span>
              <span>Costo total: ${fmt(costoTotalTaller)}</span>
            </div>
          )}
          {ordenesTodo.length === 0 ? (
            <Card><div style={{ textAlign: "center", padding: "32px 0", color: "var(--muted)" }}>Sin órdenes de taller registradas.</div></Card>
          ) : ordenesTodo.map(t => {
            const tc = TALLER_COLORS[t.estado_tecnico] ?? { bg: "var(--line)", color: "var(--muted2)" };
            const entrada = t.fecha_ingreso ? new Date(t.fecha_ingreso + "T00:00:00") : null;
            const salida = t.fecha_salida ? new Date(t.fecha_salida + "T00:00:00") : new Date();
            const dias = entrada ? Math.floor((salida.getTime() - entrada.getTime()) / 86400000) : 0;
            return (
              <Card key={t.id} borderColor={tc.color}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap", marginBottom: 10 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
                      <Badge bg={tc.bg} color={tc.color}>{t.estado_tecnico}</Badge>
                      <span style={{ fontSize: 12, color: "var(--faint)", alignSelf: "center" }}>
                        {fmtFecha(t.fecha_ingreso)} → {t.fecha_salida ? fmtFecha(t.fecha_salida) : "En curso"} ({dias}d)
                      </span>
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)" }}>{t.detalle}</div>
                    {t.trabajo_realizado && (
                      <div style={{ marginTop: 6, fontSize: 13, color: "var(--muted2)", whiteSpace: "pre-wrap", lineHeight: 1.5 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "var(--muted)" }}>Qué se le hizo</span>
                        <br />{t.trabajo_realizado}
                      </div>
                    )}
                  </div>
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <div style={{ fontSize: 20, fontWeight: 700, color: "var(--accent)" }}>${fmt(t.costo ?? 0)}</div>
                    <div style={{ fontSize: 11, color: "var(--faint)" }}>costo</div>
                    {t.deuda_id && <div style={{ fontSize: 11, color: "var(--warn-ink)", fontWeight: 700, marginTop: 2 }}>cobrado al cliente</div>}
                  </div>
                </div>
                {t.repuestos && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {t.repuestos.split(",").map((r, i) => (
                      <span key={i} style={{ padding: "3px 10px", borderRadius: 999, background: "var(--soft)", border: "1px solid var(--line)", fontSize: 12, color: "var(--muted2)" }}>
                        {r.trim()}
                      </span>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

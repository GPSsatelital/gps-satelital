// La hoja de daños de una orden de taller (mig 230, D-100). La usan el auxiliar (desde su lista del
// taller) y la oficina (dentro del detalle de la orden). Anotan el auxiliar, ADMIN y ADMIN_PRINCIPAL;
// los demás roles la ven sin botones. La base decide quién anota (`puede_anotar`) y frena todo lo
// demás: aquí solo se explica antes, con los mismos textos.

import { useState } from "react";
import type { CSSProperties } from "react";
import ImgPrivada from "./ImgPrivada";
import MoneyInput from "./MoneyInput";
import Placa from "./Placa";
import { Badge } from "./atomos";
import { inputStyle, labelStyle, primaryBtn, secondaryBtn } from "../styles/shared";
import { pesos } from "../utils/rodadoPorDeuda";
import { hoyISO } from "../utils/fecha";
import { diasEnTaller } from "../utils/taller";
import {
  botonLista, hojaBloqueada, porQueNoAlCliente, textoConfirmarLista, totalesDanos,
  type DanoTaller, type HojaDanos, type PagaDano,
} from "../utils/tallerDanos";
import { subirFotoDano, type ControlHojaDanos } from "../hooks/useHojaDanos";

const fechaHora = (iso: string) =>
  new Date(iso).toLocaleString("es-CO", {
    timeZone: "America/Bogota", day: "2-digit", month: "2-digit", hour: "numeric", minute: "2-digit",
  });

export default function HojaDanosOrden({
  control,
  conEncabezado = false,
  onCambio,
}: {
  control: ControlHojaDanos;
  /** El auxiliar no ve el detalle de la orden: la hoja trae su propio encabezado. */
  conEncabezado?: boolean;
  /** Se llama después de marcar «lista» (cambia el estado, el costo y a veces crea una deuda). */
  onCambio?: () => void;
}) {
  const { hoja, cargando, error } = control;
  const [aviso, setAviso] = useState<string | null>(null);
  const [ampliada, setAmpliada] = useState<string | null>(null);
  const [marcando, setMarcando] = useState(false);

  // La nota vive aquí y no en su recuadro: «Lista» la guarda antes si quedó escrita sin guardar.
  const [nota, setNota] = useState(hoja?.nota ?? "");
  // Al cambiar de orden (o al llegar otra nota guardada) se toma la de la base, y el aviso de la
  // orden anterior ya no aplica.
  const fuente = `${hoja?.id ?? ""}|${hoja?.nota ?? ""}`;
  const [fuenteVista, setFuenteVista] = useState(fuente);
  if (fuente !== fuenteVista) {
    if ((hoja?.id ?? "") !== fuenteVista.split("|")[0]) setAviso(null);
    setFuenteVista(fuente);
    setNota(hoja?.nota ?? "");
  }

  if (!hoja) {
    if (cargando) return <div style={{ fontSize: 13, color: "var(--muted)" }}>Cargando la hoja de daños…</div>;
    if (error) {
      return (
        <div style={cajaError}>
          No se pudo abrir la hoja de daños: {error}
          <button type="button" onClick={() => control.recargar()} style={{ ...secondaryBtn, padding: "6px 12px", fontSize: 12, marginTop: 8 }}>
            Reintentar
          </button>
        </div>
      );
    }
    return null;
  }

  const bloqueada = hojaBloqueada(hoja);
  const editable = hoja.puede_anotar && !bloqueada;
  // Para quien no anota, una hoja vacía es ruido: no se muestra.
  if (!hoja.puede_anotar && hoja.danos.length === 0 && !hoja.nota && !hoja.lista) return null;

  const { alCliente, aLaEmpresa } = totalesDanos(hoja.danos);
  const tipo = botonLista(hoja);

  async function marcar() {
    if (marcando || !hoja) return;
    if (!window.confirm(textoConfirmarLista(hoja, pesos))) return;
    setMarcando(true);
    try {
      if (nota.trim() !== (hoja.nota ?? "").trim()) {
        const n = await control.guardarNota(nota.trim());
        if (n.error) { setAviso(n.error); return; }
      }
      const r = await control.marcarLista(tipo);
      if (r.error) { setAviso(r.error); return; }
      setAviso(null);
      onCambio?.();
    } finally {
      setMarcando(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: 12, minWidth: 0, textAlign: "left" }}>
      {conEncabezado && <Encabezado hoja={hoja} />}

      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text)" }}>🔧 Daños que se encontraron</div>
        {cargando && <span style={{ fontSize: 11, color: "var(--faint)" }}>actualizando…</span>}
      </div>

      {hoja.lista && (
        <div style={cajaOk}>
          ✓ {hoja.lista.tipo === "salir" ? "Lista para salir" : "Lista para liquidar"}
          {hoja.lista.por ? <> · la marcó <span style={{ textTransform: "uppercase" }}>{hoja.lista.por}</span></> : null}
          {" "}el {fechaHora(hoja.lista.en)}
          <div style={{ marginTop: 4 }}>Ya no se cambia nada; si hay un error, lo corrige la oficina.</div>
        </div>
      )}
      {!hoja.lista && hoja.estado_tecnico === "Finalizado" && (
        <div style={cajaNeutra}>La orden ya se cerró: ya no se anotan daños.</div>
      )}

      {hoja.danos.length === 0
        ? <div style={{ fontSize: 13, color: "var(--faint)", fontStyle: "italic" }}>Todavía no hay daños anotados.</div>
        : (
          <div style={{ display: "grid", gap: 8 }}>
            {hoja.danos.map(d => (
              <FilaDano key={d.id} dano={d} editable={editable} onAmpliar={setAmpliada}
                onQuitar={async () => {
                  const r = await control.quitar(d.id);
                  setAviso(r.error);
                }} />
            ))}
          </div>
        )}

      {editable && <FormDano hoja={hoja} control={control} onError={setAviso} />}

      <NotaRevision hoja={hoja} editable={editable} control={control} onError={setAviso} texto={nota} setTexto={setNota} />

      {hoja.danos.length > 0 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", fontSize: 13 }}>
          <div style={cajaTotal}>
            <div style={{ fontSize: 11, color: "var(--muted)" }}>Paga el cliente</div>
            <div style={{ fontWeight: 700, color: "var(--text)" }}>{pesos(alCliente)}</div>
          </div>
          <div style={cajaTotal}>
            <div style={{ fontSize: 11, color: "var(--muted)" }}>Paga la empresa</div>
            <div style={{ fontWeight: 700, color: "var(--text)" }}>{pesos(aLaEmpresa)}</div>
          </div>
        </div>
      )}

      {aviso && <div style={cajaError}>{aviso}</div>}

      {editable && (
        <button type="button" onClick={marcar} disabled={marcando}
          style={{ ...primaryBtn, width: "100%", padding: "12px 16px", fontSize: 15, opacity: marcando ? 0.6 : 1 }}>
          {marcando ? "Guardando..." : tipo === "salir" ? "✓ Lista para salir" : "✓ Lista para liquidar"}
        </button>
      )}

      {ampliada && (
        <div onClick={() => setAmpliada(null)} style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.9)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1300, padding: 16 }}>
          <ImgPrivada src={ampliada} alt="Foto del daño" style={{ maxWidth: "100%", maxHeight: "100%", borderRadius: 12 }} />
        </div>
      )}
    </div>
  );
}

function Encabezado({ hoja }: { hoja: HojaDanos }) {
  const dias = hoja.fecha_ingreso ? diasEnTaller(hoja.fecha_ingreso, null, hoyISO()) : null;
  return (
    <div style={{ display: "grid", gap: 8, minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <Placa placa={hoja.placa} size="lg" grupo={hoja.grupo ?? undefined} />
        {hoja.liquidacion && <Badge tone="indigo">Por liquidación {hoja.liquidacion.numero}</Badge>}
      </div>
      <div style={{ fontSize: 13, color: "var(--muted2)" }}>
        {hoja.cliente
          ? <>Cliente: <b style={{ textTransform: "uppercase", color: "var(--text)" }}>{hoja.cliente}</b></>
          : "Moto de la flota (sin cliente)"}
        {dias !== null && <> · {dias === 0 ? "entró hoy" : `lleva ${dias} día${dias === 1 ? "" : "s"} en el taller`}</>}
      </div>
      {hoja.detalle && (
        <div style={{ fontSize: 13, color: "var(--muted2)", background: "var(--soft2)", borderRadius: 8, padding: "8px 12px" }}>
          <span style={{ fontWeight: 600 }}>Con qué entró:</span> {hoja.detalle}
        </div>
      )}
    </div>
  );
}

function FilaDano({ dano, editable, onAmpliar, onQuitar }: {
  dano: DanoTaller;
  editable: boolean;
  onAmpliar: (url: string) => void;
  onQuitar: () => Promise<void>;
}) {
  const [quitando, setQuitando] = useState(false);
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "flex-start", border: "1px solid var(--line)", borderRadius: 12, padding: 8, background: "var(--card)", minWidth: 0, boxSizing: "border-box" }}>
      {dano.foto_url && (
        <ImgPrivada src={dano.foto_url} ancho={160} alt={dano.descripcion} onClick={() => onAmpliar(dano.foto_url!)}
          style={{ width: 56, height: 56, objectFit: "cover", borderRadius: 8, cursor: "zoom-in", flexShrink: 0 }} />
      )}
      <div style={{ flex: 1, minWidth: 0, display: "grid", gap: 4 }}>
        <div style={{ display: "flex", gap: 8, alignItems: "baseline", minWidth: 0 }}>
          <div style={{ flex: 1, minWidth: 0, fontSize: 13, fontWeight: 600, color: "var(--text)", overflowWrap: "anywhere" }}>{dano.descripcion}</div>
          <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text)", whiteSpace: "nowrap" }}>{pesos(dano.monto)}</div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <Badge tone={dano.paga === "cliente" ? "warn" : "neutral"}>
            {dano.paga === "cliente" ? "Paga el cliente" : "Paga la empresa"}
          </Badge>
          {editable && (
            <button type="button" disabled={quitando}
              onClick={async () => {
                if (quitando || !window.confirm(`¿Quitar «${dano.descripcion}» (${pesos(dano.monto)})?`)) return;
                setQuitando(true);
                try { await onQuitar(); } finally { setQuitando(false); }
              }}
              style={{ marginLeft: "auto", background: "none", border: "none", color: "var(--bad)", fontSize: 12, fontWeight: 600, cursor: "pointer", padding: "4px 0", opacity: quitando ? 0.6 : 1 }}>
              {quitando ? "Quitando..." : "Quitar"}
            </button>
          )}
        </div>
        <div style={{ fontSize: 11, color: "var(--faint)" }}>
          {dano.por ? <span style={{ textTransform: "uppercase" }}>{dano.por}</span> : "—"} · {fechaHora(dano.en)}
        </div>
      </div>
    </div>
  );
}

function FormDano({ hoja, control, onError }: {
  hoja: HojaDanos;
  control: ControlHojaDanos;
  onError: (m: string | null) => void;
}) {
  const noAlCliente = porQueNoAlCliente(hoja);
  const [abierto, setAbierto] = useState(false);
  const [descripcion, setDescripcion] = useState("");
  const [monto, setMonto] = useState("");
  const [paga, setPaga] = useState<PagaDano | null>(null);
  // Si al cliente no se le puede anotar, solo queda la empresa.
  const pagaElegida: PagaDano | null = noAlCliente ? "empresa" : paga;
  const [foto, setFoto] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [falta, setFalta] = useState<string | null>(null);

  function limpiar() {
    setDescripcion(""); setMonto(""); setPaga(null); setFoto(null); setFalta(null);
  }

  function leerFoto(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setFoto(ev.target?.result as string);
    reader.readAsDataURL(file);
  }

  async function guardar() {
    if (guardando) return;
    const desc = descripcion.trim();
    const valor = Number(monto);
    if (desc.length < 2) { setFalta("Escribe qué se dañó."); return; }
    if (!valor || valor <= 0) { setFalta("Escribe cuánto cuesta."); return; }
    if (!pagaElegida) { setFalta("Elige quién paga."); return; }
    setFalta(null);
    setGuardando(true);
    try {
      let url: string | null = null;
      if (foto) {
        const s = await subirFotoDano(hoja.id, foto);
        if (s.error) { onError(`No se pudo subir la foto: ${s.error}`); return; }
        url = s.url;
      }
      const r = await control.anotar(desc, valor, pagaElegida, url);
      if (r.error) { onError(r.error); return; }
      onError(null);
      limpiar();
      setAbierto(false);
    } finally {
      setGuardando(false);
    }
  }

  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)} style={{ ...secondaryBtn, width: "100%", color: "var(--accent-ink)" }}>
        + Agregar daño
      </button>
    );
  }

  return (
    <div style={{ display: "grid", gap: 12, border: "1px solid var(--line2)", borderRadius: 12, padding: 12, background: "var(--soft2)", minWidth: 0, boxSizing: "border-box" }}>
      <div>
        <div style={labelStyle}>¿Qué se dañó?</div>
        <input value={descripcion} maxLength={200} onChange={e => { setDescripcion(e.target.value); setFalta(null); }}
          placeholder="Ej.: manigueta rota" style={inputStyle} />
      </div>

      <MoneyInput label="¿Cuánto cuesta?" value={monto} onChange={v => { setMonto(v); setFalta(null); }} placeholder="$ 0" />

      <div>
        <div style={labelStyle}>¿Quién paga?</div>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" disabled={!!noAlCliente} onClick={() => { setPaga("cliente"); setFalta(null); }}
            style={botonPaga(pagaElegida === "cliente", !!noAlCliente)}>
            Paga el cliente
          </button>
          <button type="button" onClick={() => { setPaga("empresa"); setFalta(null); }} style={botonPaga(pagaElegida === "empresa", false)}>
            Paga la empresa
          </button>
        </div>
        {noAlCliente && <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>{noAlCliente}</div>}
      </div>

      <div>
        <div style={labelStyle}>Foto (si quieres)</div>
        {foto ? (
          <div style={{ position: "relative", width: 96 }}>
            <img src={foto} alt="Foto del daño" style={{ width: 96, height: 72, objectFit: "cover", borderRadius: 8, display: "block" }} />
            <button type="button" title="Quitar la foto" onClick={() => setFoto(null)} style={{
              position: "absolute", top: -6, right: -6, width: 20, height: 20, borderRadius: "50%",
              background: "var(--bad)", border: "none", color: "#fff", fontSize: 11, cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>✕</button>
          </div>
        ) : (
          <div style={{ display: "flex", gap: 8 }}>
            {/* Cámara y galería SEPARADAS: Android no permite las dos en un solo input. */}
            <label style={btnFoto("var(--accent-soft3)", "var(--accent-ink)")}>
              📷 Cámara
              <input type="file" accept="image/*" capture="environment" style={{ display: "none" }}
                onChange={e => { leerFoto(e.target.files); e.target.value = ""; }} />
            </label>
            <label style={btnFoto("var(--card)", "var(--muted2)")}>
              🖼 Galería
              <input type="file" accept="image/*" style={{ display: "none" }}
                onChange={e => { leerFoto(e.target.files); e.target.value = ""; }} />
            </label>
          </div>
        )}
      </div>

      {falta && <div style={{ fontSize: 12, color: "var(--bad)", fontWeight: 600 }}>{falta}</div>}

      <div style={{ display: "flex", gap: 8 }}>
        <button type="button" onClick={() => { limpiar(); setAbierto(false); }} disabled={guardando}
          style={{ ...secondaryBtn, flex: 1, minWidth: 0 }}>
          Cancelar
        </button>
        <button type="button" onClick={guardar} disabled={guardando}
          style={{ ...primaryBtn, flex: 1, minWidth: 0, opacity: guardando ? 0.6 : 1 }}>
          {guardando ? "Guardando..." : "Guardar daño"}
        </button>
      </div>
    </div>
  );
}

function NotaRevision({ hoja, editable, control, onError, texto, setTexto }: {
  hoja: HojaDanos;
  editable: boolean;
  control: ControlHojaDanos;
  onError: (m: string | null) => void;
  texto: string;
  setTexto: (t: string) => void;
}) {
  const [guardando, setGuardando] = useState(false);

  if (!editable) {
    if (!hoja.nota) return null;
    return (
      <div style={{ fontSize: 13, color: "var(--muted2)", background: "var(--soft2)", borderRadius: 8, padding: "8px 12px", whiteSpace: "pre-wrap" }}>
        <span style={{ fontWeight: 600 }}>Qué encontró:</span> {hoja.nota}
      </div>
    );
  }

  const cambio = texto.trim() !== (hoja.nota ?? "").trim();
  return (
    <div>
      <div style={labelStyle}>¿Qué encontró? (si quieres)</div>
      <textarea value={texto} maxLength={1000} rows={3} onChange={e => setTexto(e.target.value)}
        placeholder="Ej.: el freno trasero estaba bien, solo era la manigueta"
        style={{ ...inputStyle, resize: "vertical", fontFamily: "inherit" }} />
      {cambio && (
        <button type="button" disabled={guardando}
          onClick={async () => {
            if (guardando) return;
            setGuardando(true);
            try {
              const r = await control.guardarNota(texto.trim());
              onError(r.error);
            } finally {
              setGuardando(false);
            }
          }}
          style={{ ...secondaryBtn, marginTop: 8, padding: "8px 12px", fontSize: 13, opacity: guardando ? 0.6 : 1 }}>
          {guardando ? "Guardando..." : "Guardar nota"}
        </button>
      )}
    </div>
  );
}

function botonPaga(activo: boolean, apagado: boolean): CSSProperties {
  return {
    flex: 1, minWidth: 0, padding: "10px 8px", borderRadius: 8, fontSize: 13, fontWeight: 600,
    cursor: apagado ? "not-allowed" : "pointer", boxSizing: "border-box",
    border: activo ? "2px solid var(--accent)" : "1px solid var(--line2)",
    background: activo ? "var(--accent-soft3)" : "var(--card)",
    color: activo ? "var(--accent-ink)" : "var(--muted2)",
    opacity: apagado ? 0.5 : 1,
  };
}

function btnFoto(bg: string, color: string): CSSProperties {
  return {
    cursor: "pointer", fontSize: 12, fontWeight: 700, padding: "8px 12px", borderRadius: 8,
    background: bg, color, border: "1px solid var(--line2)", display: "inline-flex", alignItems: "center", gap: 4,
  };
}

const cajaError: CSSProperties = {
  display: "grid", fontSize: 13, color: "var(--bad-ink)", background: "var(--bad-soft)", borderRadius: 8, padding: "8px 12px",
};
const cajaOk: CSSProperties = {
  fontSize: 13, color: "var(--ok-ink)", background: "var(--ok-soft)", borderRadius: 8, padding: "8px 12px",
};
const cajaNeutra: CSSProperties = {
  fontSize: 13, color: "var(--muted2)", background: "var(--soft2)", borderRadius: 8, padding: "8px 12px",
};
const cajaTotal: CSSProperties = {
  flex: 1, minWidth: 0, border: "1px solid var(--line)", borderRadius: 8, padding: "8px 12px", boxSizing: "border-box",
};

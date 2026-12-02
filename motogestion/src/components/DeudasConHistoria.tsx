// LA PESTAÑA DEUDAS — una sola pieza para Cartera y para la Ficha del cliente (dueño, 1-dic-2026),
// para que las dos pantallas no puedan decir cosas distintas de la misma deuda.
//
// Muestra TODAS las deudas, por grupo (por cobrar · dentro del acuerdo · rodadas · pagadas ·
// quitadas), y al tocar una, su historia: solo lo que la base tiene escrito (ver
// `utils/historiaDeudas.ts`). Arriba va UNA sola cifra, la que se cobra hoy; las demás deudas
// dicen su estado con palabras. Nunca «En acuerdo $880.000»: eso es lo que ENTRÓ al acuerdo, no
// lo que debe (regla de las cifras de plata, caso LIBINTO).
//
// Editar y quitar siguen siendo solo para las deudas por cobrar, como antes: la ventana de editar
// la pone quien usa la pieza (`renderEditor`), aquí solo se dibuja en su lugar.

import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import type { Deuda } from "../hooks/useDeudas";
import type { Convenio } from "../hooks/useConvenios";
import { useNotasDeudas, useNombresEquipo } from "../hooks/useNotasDeudas";
import { ListBox, ItemLista } from "./ListaEstandar";
import {
  agruparDeudas, historiaDeDeuda, etiquetaConcepto, fmtDia, fmtDiaHora, textoCambio, yaAbonado,
  type DeudaQuitada, type NotaDeuda, type PasoHistoria,
} from "../utils/historiaDeudas";

const pesos = (n: number) => `$ ${Math.round(n).toLocaleString("es-CO")}`;

const COLOR = {
  porCobrar: "var(--bad)",
  enAcuerdo: "var(--accent)",
  rodadas: "var(--warn)",
  pagadas: "var(--ok)",
  quitadas: "var(--faint)",
};

const ESTABA: Record<string, string> = {
  pendiente: "Estaba por cobrar",
  pagada: "Ya estaba pagada",
  en_convenio: "Estaba dentro de un acuerdo",
  rodada: "Estaba pasada al final del contrato",
};

const etiquetaGrupo: CSSProperties = {
  fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 0.3, margin: "4px 2px 0",
};

export default function DeudasConHistoria({
  deudas, convenios, contratoIds, isMobile, placaDe, filtroNota, puedeEditar, onEditar, editandoId, renderEditor,
  textoVacio = "Sin deudas registradas.",
}: {
  /** Todas las deudas del contrato (o del cliente), en cualquier estado. */
  deudas: Deuda[];
  convenios: Convenio[];
  /** De qué contratos se leen las noticas (cambios a mano y quitadas). */
  contratoIds: string[];
  isMobile: boolean;
  /** La Ficha muestra la placa de cada deuda (el cliente puede tener varios contratos). */
  placaDe?: (contratoId: string) => string | undefined;
  /** La Ficha deja fuera las noticas de cuando el contrato era de otro titular (cesiones). */
  filtroNota?: (n: NotaDeuda) => boolean;
  puedeEditar?: boolean;
  onEditar?: (d: Deuda) => void;
  editandoId?: string | null;
  renderEditor?: (d: Deuda) => ReactNode;
  textoVacio?: string;
}) {
  const recargar = useMemo(
    () => deudas.length + "#" + deudas.map(d => `${d.id}:${d.estado}:${d.monto}:${d.monto_pendiente}:${d.concepto}:${d.descripcion}`).join("|"),
    [deudas],
  );
  const { notas: todasLasNotas } = useNotasDeudas(contratoIds, recargar);
  const notas = useMemo(() => (filtroNota ? todasLasNotas.filter(filtroNota) : todasLasNotas), [todasLasNotas, filtroNota]);
  const nombre = useNombresEquipo([...deudas.map(d => d.registrado_por), ...notas.map(n => n.editado_por)]);
  const g = useMemo(() => agruparDeudas(deudas, notas), [deudas, notas]);
  const [abierta, setAbierta] = useState<string | null>(null);
  const [verCambiosViejos, setVerCambiosViejos] = useState(false);
  const alternar = (id: string) => setAbierta(a => (a === id ? null : id));
  const convenioDe = (id: string | null) => (id ? convenios.find(c => c.id === id) ?? null : null);

  const hayAlgo = deudas.length > 0 || g.quitadas.length > 0;
  const ademas = [
    g.enAcuerdo.length && `${g.enAcuerdo.length} dentro del acuerdo`,
    g.rodadas.length && `${g.rodadas.length} ${g.rodadas.length === 1 ? "pasada" : "pasadas"} al final`,
    g.pagadas.length && `${g.pagadas.length} ${g.pagadas.length === 1 ? "pagada" : "pagadas"}`,
    g.quitadas.length && `${g.quitadas.length} ${g.quitadas.length === 1 ? "quitada" : "quitadas"}`,
  ].filter(Boolean).join(" · ");

  function filaDeuda(d: Deuda, grupo: keyof typeof COLOR) {
    if (editandoId === d.id && renderEditor) return <div key={d.id}>{renderEditor(d)}</div>;
    const cv = convenioDe(d.convenio_id);
    const abonado = yaAbonado(d);
    let right: ReactNode;
    if (grupo === "porCobrar") {
      right = (
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontWeight: 700, fontSize: 15, color: "var(--bad-ink)", whiteSpace: "nowrap" }}>{pesos(d.monto_pendiente)}</div>
            {abonado > 0 && <div style={{ fontSize: 11, color: "var(--faint)", whiteSpace: "nowrap" }}>de {pesos(d.monto)}</div>}
          </div>
          {puedeEditar && onEditar && (
            <button
              aria-label="Editar deuda"
              onClick={e => { e.stopPropagation(); onEditar(d); }}
              style={{ background: "none", border: "none", cursor: "pointer", fontSize: 15, padding: 4 }}
            >✏️</button>
          )}
        </div>
      );
    } else if (grupo === "enAcuerdo") {
      right = (
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--accent-ink)", whiteSpace: "nowrap" }}>
          {cv?.estado === "activo" ? `Va ${cv.cuotas_pagadas} de ${cv.numero_cuotas}` : cv ? `Acuerdo ${cv.estado}` : "En acuerdo"}
        </div>
      );
    } else {
      right = (
        <div style={{ textAlign: "right" }}>
          <div style={{ fontWeight: 600, fontSize: 13, color: grupo === "pagadas" ? "var(--ok-ink)" : "var(--warn-ink)", whiteSpace: "nowrap" }}>{pesos(d.monto)}</div>
          <div style={{ fontSize: 11, color: "var(--faint)" }}>{grupo === "pagadas" ? "pagada" : "al final"}</div>
        </div>
      );
    }
    const sub = [d.descripcion?.trim(), `anotada ${fmtDia(d.created_at)}`].filter(Boolean).join(" · ");
    return (
      <ItemLista
        key={d.id}
        placa={placaDe?.(d.contrato_id)}
        titulo={etiquetaConcepto(d.concepto)}
        subtitulo={sub}
        right={right}
        rielColor={COLOR[grupo]}
        seleccionado={abierta === d.id}
        onClick={() => alternar(d.id)}
        extra={abierta === d.id ? <Historia pasos={historiaDeDeuda(d, { convenio: cv, notas, nombre })} /> : null}
      />
    );
  }

  function filaQuitada(q: DeudaQuitada) {
    const id = "q:" + q.nota.id;
    const quien = nombre(q.nota.editado_por);
    const pasos: PasoHistoria[] = q.concepto
      ? [
          { fecha: null, tipo: "nacio", titulo: q.creadaEl ? `Se había anotado el ${q.creadaEl}` : "Se había anotado", detalle: [etiquetaConcepto(q.concepto), q.descripcion].filter(Boolean).join(" · ") },
          { fecha: null, tipo: "estado", titulo: `Valía ${pesos(q.monto ?? 0)} y le faltaban ${pesos(q.pendiente ?? 0)}`, detalle: q.estaba ? ESTABA[q.estaba] ?? `Estaba ${q.estaba}` : undefined },
          { fecha: q.nota.created_at, tipo: "cambio", titulo: quien ? `La quitó ${quien}` : "Se quitó desde la base, sin usuario de la app" },
        ]
      : [{ fecha: q.nota.created_at, tipo: "cambio", titulo: quien ? `La quitó ${quien}` : "Se quitó", detalle: q.texto }];
    return (
      <ItemLista
        key={id}
        placa={placaDe?.(q.nota.contrato_id)}
        titulo={q.concepto ? etiquetaConcepto(q.concepto) : "Deuda quitada"}
        subtitulo={`Quitada el ${fmtDia(q.nota.created_at)}${quien ? ` por ${quien}` : ""}`}
        right={q.monto != null ? <div style={{ fontSize: 13, color: "var(--faint)", textDecoration: "line-through", whiteSpace: "nowrap" }}>{pesos(q.monto)}</div> : null}
        rielColor={COLOR.quitadas}
        seleccionado={abierta === id}
        onClick={() => alternar(id)}
        extra={abierta === id ? <Historia pasos={pasos} /> : null}
      />
    );
  }

  if (!hayAlgo) return <div style={{ color: "var(--muted)", fontSize: 13, textAlign: "left" }}>{textoVacio}</div>;

  return (
    // textAlign: el panel de Cartera centra el texto y las filas lo heredaban.
    <div style={{ display: "grid", gap: 8, minWidth: 0, textAlign: "left" }}>
      <div style={{
        display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, minWidth: 0,
        padding: "10px 12px", borderRadius: 10, boxSizing: "border-box",
        background: g.totalPorCobrar > 0 ? "var(--bad-soft)" : "var(--soft2)",
        border: `1px solid ${g.totalPorCobrar > 0 ? "var(--bad-line)" : "var(--line)"}`,
      }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: g.totalPorCobrar > 0 ? "var(--bad-ink)" : "var(--muted)" }}>Deudas por cobrar hoy</div>
          <div style={{ fontSize: 11, color: g.totalPorCobrar > 0 ? "var(--bad-ink)" : "var(--faint)" }}>
            {g.porCobrar.length === 0 ? "No tiene deudas sueltas por cobrar" : `${g.porCobrar.length} ${g.porCobrar.length === 1 ? "deuda" : "deudas"}`}
          </div>
        </div>
        <div style={{ fontSize: 18, fontWeight: 700, color: g.totalPorCobrar > 0 ? "var(--bad-ink)" : "var(--muted)", whiteSpace: "nowrap" }}>{pesos(g.totalPorCobrar)}</div>
      </div>
      {ademas && <div style={{ fontSize: 12, color: "var(--muted)", padding: "0 2px" }}>Además: {ademas}</div>}

      <ListBox isMobile={isMobile}>
        <div style={{ display: "grid", gap: 8, minWidth: 0 }}>
          {g.porCobrar.length > 0 && <div style={etiquetaGrupo}>Por cobrar · {g.porCobrar.length}</div>}
          {g.porCobrar.map(d => filaDeuda(d, "porCobrar"))}
          {g.enAcuerdo.length > 0 && <div style={etiquetaGrupo}>Dentro del acuerdo · {g.enAcuerdo.length}</div>}
          {g.enAcuerdo.map(d => filaDeuda(d, "enAcuerdo"))}
          {g.rodadas.length > 0 && <div style={etiquetaGrupo}>Pasadas al final del contrato · {g.rodadas.length}</div>}
          {g.rodadas.map(d => filaDeuda(d, "rodadas"))}
          {g.pagadas.length > 0 && <div style={etiquetaGrupo}>Pagadas · {g.pagadas.length}</div>}
          {g.pagadas.map(d => filaDeuda(d, "pagadas"))}
          {g.quitadas.length > 0 && <div style={etiquetaGrupo}>Quitadas · {g.quitadas.length}</div>}
          {g.quitadas.map(filaQuitada)}
        </div>
      </ListBox>

      {g.cambiosSinDeuda.length > 0 && (
        <div style={{ display: "grid", gap: 6 }}>
          <button
            onClick={() => setVerCambiosViejos(v => !v)}
            style={{ justifySelf: "start", background: "none", border: "none", padding: "4px 2px", cursor: "pointer", fontSize: 12, fontWeight: 600, color: "var(--accent-ink)" }}
          >
            {verCambiosViejos ? "Ocultar" : "Ver"} {g.cambiosSinDeuda.length} {g.cambiosSinDeuda.length === 1 ? "cambio hecho" : "cambios hechos"} a mano antes
          </button>
          {verCambiosViejos && (
            <div style={{ display: "grid", gap: 6, padding: "8px 10px", borderRadius: 10, background: "var(--soft2)", border: "1px solid var(--line)" }}>
              <div style={{ fontSize: 11, color: "var(--faint)" }}>Estas noticas son de antes y no dicen de cuál deuda son.</div>
              {g.cambiosSinDeuda.map(n => {
                const q = nombre(n.editado_por);
                return (
                  <div key={n.id} style={{ fontSize: 12, color: "var(--text)", minWidth: 0 }}>
                    <div style={{ wordBreak: "break-word" }}>{textoCambio(n)}</div>
                    <div style={{ fontSize: 11, color: "var(--faint)" }}>{fmtDiaHora(n.created_at)}{q ? ` · ${q}` : ""}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Historia({ pasos }: { pasos: PasoHistoria[] }) {
  const color: Record<PasoHistoria["tipo"], string> = {
    nacio: "var(--muted)", cambio: "var(--warn)", acuerdo: "var(--accent)", estado: "var(--text)",
  };
  return (
    <div style={{ borderTop: "1px solid var(--line)", paddingTop: 8, display: "grid", gap: 8 }}>
      {pasos.map((p, i) => (
        <div key={i} style={{ display: "flex", gap: 8, minWidth: 0 }}>
          <div style={{ width: 8, height: 8, borderRadius: 4, background: color[p.tipo], marginTop: 5, flexShrink: 0 }} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>{p.titulo}</div>
            {p.detalle && <div style={{ fontSize: 12, color: "var(--muted)", wordBreak: "break-word" }}>{p.detalle}</div>}
            {p.fecha && <div style={{ fontSize: 11, color: "var(--faint)" }}>{fmtDiaHora(p.fecha)}</div>}
          </div>
        </div>
      ))}
    </div>
  );
}

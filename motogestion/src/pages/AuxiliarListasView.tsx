// Las tres listas del auxiliar administrativo (D-095, mig 226): motos, contratos y taller. Salen de
// funciones de la base que devuelven únicamente las columnas aprobadas en el dibujo del 24-nov (sin
// plata, sin totales): el auxiliar no puede leer las tablas. Motos y contratos son solo para mirar.
// En el taller, tocar una moto abre su hoja de daños (D-100, mig 230): ahí anota lo que encontró y
// la marca «lista».
import { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import { ListBox, ItemLista } from "../components/ListaEstandar";
import { Badge } from "../components/atomos";
import HojaDanosOrden from "../components/HojaDanosOrden";
import { useHojaDanos } from "../hooks/useHojaDanos";
import { useBloquearScrollFondo } from "../hooks/useBloquearScrollFondo";
import { useBackGuard } from "../contexts/BackNav";
import { inputStyle } from "../styles/shared";
import { fmtFechaCorta, hoyISO } from "../utils/fecha";
import { diasEnTaller } from "../utils/taller";

export type ListaAuxiliar = "motos" | "contratos" | "taller";

type MotoAux = { placa: string; marca: string | null; modelo: string | null; color: string | null; grupo: string | null; estado: string | null };
type ContratoAux = { placa: string | null; cliente: string; inicio: string | null; fin: string | null };
type TallerAux = {
  id: string; placa: string; grupo: string | null; estado_tecnico: string | null; fecha_ingreso: string | null;
  por_liquidacion: boolean; danos_lista: "salir" | "liquidar" | null;
};

const FUNCION: Record<ListaAuxiliar, string> = { motos: "aux_motos", contratos: "aux_contratos", taller: "aux_taller" };
const BUSCAR: Record<ListaAuxiliar, string> = {
  motos: "Buscar placa, marca o modelo",
  contratos: "Buscar placa o cliente",
  taller: "Buscar placa",
};
const VACIA: Record<ListaAuxiliar, string> = {
  motos: "No hay motos para mostrar.",
  contratos: "No hay contratos activos ni suspendidos.",
  taller: "No hay motos en el taller.",
};

function useIsMobile() {
  const [v, setV] = useState(window.innerWidth < 900);
  useEffect(() => {
    const h = () => setV(window.innerWidth < 900);
    window.addEventListener("resize", h);
    return () => window.removeEventListener("resize", h);
  }, []);
  return v;
}

// Sin tildes, sin mayúsculas y sin espacios: «rlz 95h» encuentra la RLZ95H.
function normal(s: string | null | undefined): string {
  return (s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, "");
}

export default function AuxiliarListasView({ que }: { que: ListaAuxiliar }) {
  const isMobile = useIsMobile();
  const [filas, setFilas] = useState<unknown[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [buscar, setBuscar] = useState("");
  const [ordenAbierta, setOrdenAbierta] = useState<string | null>(null);
  const [recarga, setRecarga] = useState(0);

  const [queVisto, setQueVisto] = useState(que);
  if (que !== queVisto) { setQueVisto(que); setBuscar(""); setOrdenAbierta(null); }

  useEffect(() => {
    let vivo = true;
    setCargando(true); setError(null);
    supabase.rpc(FUNCION[que]).then(({ data, error }) => {
      if (!vivo) return;
      if (error) setError(error.message);
      setFilas((data ?? []) as unknown[]);
      setCargando(false);
    });
    return () => { vivo = false; };
  }, [que, recarga]);

  const q = normal(buscar);
  const hoy = hoyISO();

  const items = useMemo(() => {
    if (que === "motos") {
      return (filas as MotoAux[])
        .filter(m => !q || normal(m.placa).includes(q) || normal(`${m.marca ?? ""}${m.modelo ?? ""}`).includes(q))
        .map(m => (
          <ItemLista
            key={m.placa}
            placa={m.placa}
            grupo={m.grupo}
            titulo={[m.marca, m.modelo].filter(Boolean).join(" ") || "—"}
            subtitulo={[m.color, m.estado].filter(Boolean).join(" · ")}
          />
        ));
    }
    if (que === "contratos") {
      return (filas as ContratoAux[])
        .filter(c => !q || normal(c.placa).includes(q) || normal(c.cliente).includes(q))
        .map((c, i) => (
          <ItemLista
            key={`${c.placa ?? "sin-moto"}-${i}`}
            placa={c.placa ?? undefined}
            titulo={c.cliente}
            subtitulo={`Inicio ${fmtFechaCorta(c.inicio)} · Fin ${fmtFechaCorta(c.fin)}`}
          />
        ));
    }
    return (filas as TallerAux[])
      .filter(t => !q || normal(t.placa).includes(q))
      .map((t, i) => {
        const dias = diasEnTaller(t.fecha_ingreso, null, hoy);
        return (
          <ItemLista
            key={`${t.id ?? t.placa}-${i}`}
            placa={t.placa}
            grupo={t.grupo}
            titulo={t.estado_tecnico ?? "—"}
            subtitulo={t.fecha_ingreso ? `Entró hace ${dias} día${dias !== 1 ? "s" : ""}` : "Sin fecha de entrada"}
            right={(t.por_liquidacion || t.danos_lista) ? (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
                {t.por_liquidacion && <Badge tone="bad">Por liquidación</Badge>}
                {t.danos_lista && <Badge tone="ok">✓ Lista</Badge>}
              </div>
            ) : undefined}
            onClick={t.id ? () => setOrdenAbierta(t.id) : undefined}
          />
        );
      });
  }, [filas, que, q, hoy]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
      <input
        type="search"
        value={buscar}
        onChange={e => setBuscar(e.target.value)}
        placeholder={BUSCAR[que]}
        style={{ ...inputStyle, boxSizing: "border-box", width: "100%" }}
      />
      <ListBox isMobile={isMobile}>
        {cargando ? (
          <div style={{ padding: 24, textAlign: "center", color: "var(--muted)", fontSize: 13 }}>Cargando…</div>
        ) : error ? (
          <div style={{ padding: 16, color: "var(--bad-ink)", fontSize: 13 }}>No se pudo cargar la lista: {error}</div>
        ) : items.length === 0 ? (
          <div style={{ padding: 24, textAlign: "center", color: "var(--muted)", fontSize: 13 }}>
            {q ? "Nada coincide con lo que buscas." : VACIA[que]}
          </div>
        ) : items}
      </ListBox>
      <div style={{ fontSize: 12, color: "var(--muted)" }}>
        {que === "taller" ? "👆 Toca una moto para anotar sus daños" : `👁 Solo para ver${que === "contratos" ? " · sin plata" : ""}`}
      </div>
      {que === "taller" && ordenAbierta && (
        <HojaTallerAux
          tallerId={ordenAbierta}
          isMobile={isMobile}
          onClose={() => setOrdenAbierta(null)}
          onCambio={() => setRecarga(n => n + 1)}
        />
      )}
    </div>
  );
}

function HojaTallerAux({ tallerId, isMobile, onClose, onCambio }: {
  tallerId: string;
  isMobile: boolean;
  onClose: () => void;
  onCambio: () => void;
}) {
  const control = useHojaDanos(tallerId);
  useBloquearScrollFondo();
  useBackGuard(true, onClose);

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, background: "rgba(15,23,42,0.55)", zIndex: 320,
        display: "flex", alignItems: isMobile ? "flex-end" : "center", justifyContent: "center",
        padding: isMobile ? 0 : 16,
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: "100%", maxWidth: 560, maxHeight: "92vh", overflowY: "auto", background: "var(--card)",
          borderRadius: isMobile ? "20px 20px 0 0" : 20, padding: 16, display: "grid", gap: 12, boxSizing: "border-box",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ flex: 1, minWidth: 0, fontSize: 18, fontWeight: 700, color: "var(--text)" }}>Revisión del taller</div>
          <button type="button" onClick={onClose} aria-label="Cerrar"
            style={{ background: "var(--soft2)", border: "none", borderRadius: 8, width: 32, height: 32, fontSize: 15, cursor: "pointer", color: "var(--muted2)" }}>
            ✕
          </button>
        </div>
        <HojaDanosOrden control={control} conEncabezado onCambio={onCambio} />
      </div>
    </div>
  );
}

import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { LoaderCircle } from "lucide-react";
import { cerrarVentanaEnvio, enviosEnCurso, suscribirEnvios } from "../utils/envioEnCurso";
import { secondaryBtn } from "../styles/shared";

// LA VENTANA «ENVIANDO MENSAJE» (pedido del dueño, 7-nov-2026, D-072).
//
// Una sola para toda la app (va en App.tsx). Mientras un mensaje va saliendo tapa la pantalla:
// no se puede tocar nada hasta que termine, y después sale la tarjeta de siempre (AvisoEnvio).
// Va por encima de las ventanas y del aviso de versión nueva; solo la firma en pantalla completa
// queda arriba.

/** Si el canal no contesta en este tiempo, la ventana deja cerrarse a mano: la pantalla no puede quedar trabada. */
const ESPERA_PARA_CERRAR_MS = 30_000;

export default function VentanaEnviandoMensaje() {
  const envios = useSyncExternalStore(suscribirEnvios, enviosEnCurso);
  const visibles = envios.filter(e => !e.descartado);
  const abierta = visibles.length > 0;
  const desde = abierta ? Math.min(...visibles.map(e => e.desde)) : 0;
  const reducir = useReducedMotion();
  const [vencioPara, setVencioPara] = useState<number | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  const botonCerrar = useRef<HTMLButtonElement>(null);
  const tarda = abierta && vencioPara === desde;

  useEffect(() => {
    if (!abierta) return;
    const t = setTimeout(() => setVencioPara(desde), Math.max(0, desde + ESPERA_PARA_CERRAR_MS - Date.now()));
    return () => clearTimeout(t);
  }, [abierta, desde]);

  // El foco entra a la ventana para que un Enter no vuelva a tocar el botón de atrás; al cerrarse
  // vuelve a donde estaba.
  useEffect(() => {
    if (!abierta) return;
    const antes = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    caja.current?.focus();
    return () => { if (antes?.isConnected) antes.focus(); };
  }, [abierta]);

  useEffect(() => {
    if (tarda) botonCerrar.current?.focus();
  }, [tarda]);

  if (!abierta) return null;

  const nombres = [...new Set(visibles.map(e => e.nombre).filter((n): n is string => !!n))];

  function teclas(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Tab") {
      e.preventDefault();
      (tarda ? botonCerrar.current : caja.current)?.focus();
    } else if (e.key === "Escape" && tarda) {
      e.preventDefault();
      cerrarVentanaEnvio();
    }
  }

  return (
    // Aparece un instante después: si el mensaje sale enseguida, no alcanza a parpadear. Mientras
    // tanto el velo ya está puesto (invisible) y frena el segundo toque.
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.15, duration: 0.15 }}
      style={{
        position: "fixed", inset: 0, zIndex: 3100, background: "rgba(15,23,42,0.55)",
        display: "flex", alignItems: "center", justifyContent: "center", padding: 16, boxSizing: "border-box",
        // El segundo toque cae aquí: que no deje una palabra marcada.
        userSelect: "none", WebkitUserSelect: "none",
      }}
    >
      <div
        ref={caja}
        role="dialog"
        aria-modal="true"
        aria-busy="true"
        aria-labelledby="envio-mensaje-titulo"
        aria-describedby="envio-mensaje-detalle"
        tabIndex={-1}
        onKeyDown={teclas}
        style={{
          width: "100%", maxWidth: 320, minWidth: 0, boxSizing: "border-box", outline: "none",
          background: "var(--card)", color: "var(--text)", borderRadius: 16, padding: 20,
          textAlign: "center", boxShadow: "0 6px 24px rgba(0,0,0,.25)",
        }}
      >
        <motion.span
          aria-hidden="true"
          animate={reducir ? undefined : { rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          style={{ display: "inline-flex", color: "var(--accent)" }}
        >
          <LoaderCircle size={32} strokeWidth={2.25} />
        </motion.span>
        <div id="envio-mensaje-titulo" style={{ fontSize: 18, fontWeight: 700, marginTop: 8 }}>
          Enviando mensaje…
        </div>
        <div style={{ fontSize: 15, fontWeight: 600, marginTop: 4 }}>
          {nombres.length === 0 ? "al cliente"
            : nombres.length === 1 ? <>a <span style={{ textTransform: "uppercase" }}>{nombres[0]}</span></>
            : `a ${nombres.length} clientes`}
        </div>
        <div id="envio-mensaje-detalle" style={{ fontSize: 13, color: "var(--muted)", marginTop: 8, lineHeight: 1.5 }}>
          Espera aquí. No se puede tocar nada hasta que termine.
        </div>
        {tarda && (
          <>
            <div role="alert" style={{
              marginTop: 12, padding: 12, borderRadius: 12, textAlign: "left",
              background: "var(--warn-soft)", border: "1px solid var(--warn-line)", color: "var(--warn-ink)",
              fontSize: 13, fontWeight: 600, lineHeight: 1.5,
            }}>
              Está tardando más de lo normal. Si cierras esta ventana, no lo mandes otra vez sin mirar el
              historial del cliente.
            </div>
            <button
              ref={botonCerrar}
              type="button"
              onClick={cerrarVentanaEnvio}
              style={{ ...secondaryBtn, marginTop: 12, width: "100%", minHeight: 44, fontSize: 15 }}
            >
              Cerrar esta ventana
            </button>
          </>
        )}
      </div>
    </motion.div>
  );
}

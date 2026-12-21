import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { estadoPropiaAlDevolver, ordenTallerAbierta, type EstadoPropiaAlDevolver } from "../utils/prestamoReemplazo";
import { fmtFechaCorta } from "../utils/fecha";
import { useUbicaciones } from "../hooks/useUbicaciones";
import { useAuth } from "../contexts/AuthContext";
import { card, secondaryBtn, primaryBtn, inputStyle, labelStyle } from "../styles/shared";
import { ANGULOS_FOTO, GridFotosAngulos, fotosQueFaltan, type AnguloFoto } from "./FotosAngulos";
import { useActaVehiculo, type FotoActa } from "../hooks/useActaVehiculo";
import SeccionActa from "./SeccionActa";
import CopiaActa from "./CopiaActa";

// LA OTRA MITAD DE LA EVIDENCIA (22-sep-2026). Devolver un reemplazo era un botón que cerraba el
// préstamo y ya: ni una foto de cómo volvió la moto, ni kilometraje. Si volvía rayada, chocada o
// con 3.000 km encima, no quedaba dicho en ningún lado — y la moto es de otro socio.
//
// Pide lo mismo que la salida, para poder comparar: las 6 fotos + kilometraje + condición.
// Con el km de salida y el de vuelta, por primera vez se sabe cuánto rodó la prestada.
//
// EL ORDEN: la evidencia se guarda ANTES de cerrar el préstamo. Si falla la subida, el préstamo
// sigue activo y se reintenta — nunca queda cerrado sin constancia.
//
// Desde el 7-nov (D-066) también lleva el ACTA DE ENTREGA Y RECIBO de la prestada. Va al final y se
// guarda aunque el préstamo no haya cerrado: la moto ya volvió. Cerrar el préstamo se reintenta solo,
// sin repetir la recepción.
interface Props {
  prestamoId: string;
  motoPrestadaId: string;
  placaPrestada: string;
  placaOriginal: string;
  /** La moto propia: con ella la ventana mira si todavía está en el taller o retenida (D-119). */
  motoOriginalId?: string | null;
  contratoId: string;
  clienteId?: string | null;
  clienteNombre: string;
  /** Km con el que salió, para comparar acá mismo. null si el préstamo es viejo y no lo tiene. */
  kmSalida?: number | null;
  onClose: () => void;
  /** Cierra el préstamo. Lo hace quien llama (InmovilizacionesView), que además cobra el alquiler. Dice si cerró. */
  onConfirmar: () => Promise<boolean>;
}

export default function ModalDevolverReemplazo({
  prestamoId, motoPrestadaId, placaPrestada, placaOriginal, motoOriginalId = null, contratoId, clienteId = null,
  clienteNombre, kmSalida = null, onClose, onConfirmar,
}: Props) {
  // D-119: si la moto propia no está lista, al devolver se queda en taller o retenida (lo decide
  // `devolverReemplazo` con la misma regla); acá solo se avisa para que nadie diga «recupera su moto».
  const [propia, setPropia] = useState<{ estado: EstadoPropiaAlDevolver; orden: { detalle: string | null; fecha_ingreso: string } | null } | null>(null);
  useEffect(() => {
    if (!motoOriginalId) return;
    let vigente = true;
    (async () => {
      const [{ data: m }, { data: ordenes }] = await Promise.all([
        supabase.from("motos").select("estado").eq("id", motoOriginalId).maybeSingle(),
        supabase.from("taller").select("moto_id, estado_tecnico, fecha_ingreso, detalle")
          .eq("moto_id", motoOriginalId).neq("estado_tecnico", "Finalizado"),
      ]);
      if (!vigente) return;
      const orden = ordenTallerAbierta(motoOriginalId, ordenes ?? []);
      setPropia({ estado: estadoPropiaAlDevolver(m?.estado, !!orden), orden });
    })();
    return () => { vigente = false; };
  }, [motoOriginalId]);
  const propiaNoLista = propia && propia.estado !== "Asignada" ? propia : null;
  // «Recupera su moto» se dice solo cuando ya se revisó que está lista (o si el préstamo no guardó cuál era).
  const propiaLista = !motoOriginalId || (!!propia && !propiaNoLista);
  const nombreCorto = clienteNombre.split(" ")[0];
  const { registrarRecepcion } = useUbicaciones();
  const { profile } = useAuth();
  const [fotos, setFotos] = useState<Partial<Record<AnguloFoto, string>>>({});
  const [kilometros, setKilometros] = useState("");
  const [condicion, setCondicion] = useState<"buena" | "regular" | "mala">("buena");
  const [danos, setDanos] = useState("");
  const [observaciones, setObservaciones] = useState("");
  // La llave de la prestada es de la empresa: el acta dice si la devolvió (15-dic). Solo va al acta;
  // la recepción no la guarda, porque allá «false» quiere decir otra cosa (la copia de la moto propia).
  const [llaveDevuelta, setLlaveDevuelta] = useState<boolean | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const kmNum = kilometros ? Number(kilometros) : null;
  const recorrido = kmSalida != null && kmNum != null ? kmNum - kmSalida : null;

  const acta = useActaVehiculo({ sentido: "recibe", motivo: "prestamo_devolucion", motoId: motoPrestadaId, contratoId, clienteId });
  const faltanFotos = fotosQueFaltan(fotos, acta.sinFotoDePersona).length;
  const [recepcionHecha, setRecepcionHecha] = useState(false);
  // null = todavía no se intentó cerrar el préstamo.
  const [cerrado, setCerrado] = useState<boolean | null>(null);
  // Ya recibida la moto y con el cierre intentado, la ventana muestra solo el resultado y la copia del acta.
  const resultado = recepcionHecha && cerrado !== null;

  async function subirFotos(): Promise<{ urls: string[]; fallidas: number; fotosActa: FotoActa[] }> {
    const urls: string[] = [];
    const fotosActa: FotoActa[] = [];
    let fallidas = 0;
    const stamp = Date.now();
    for (const { key, label } of ANGULOS_FOTO) {
      const dataUrl = fotos[key];
      if (!dataUrl) continue;
      const blob = await (await fetch(dataUrl)).blob();
      const path = `prestamos/${motoPrestadaId}/devolucion_${stamp}_${key}.jpg`;
      const { error: up } = await supabase.storage.from("documentos").upload(path, blob, { contentType: "image/jpeg", upsert: true });
      if (!up) {
        const { data } = supabase.storage.from("documentos").getPublicUrl(path);
        urls.push(data.publicUrl);
        fotosActa.push({ label, url: data.publicUrl, dataUrl });
      } else {
        fallidas++;
      }
    }
    return { urls, fallidas, fotosActa };
  }

  async function cerrarPrestamo() {
    let ok = false;
    try { ok = await onConfirmar(); } catch { ok = false; }
    setCerrado(ok);
  }

  async function reintentarCierre() {
    if (guardando) return;
    setGuardando(true);
    try { await cerrarPrestamo(); } finally { setGuardando(false); }
  }

  async function reintentarActa() {
    if (acta.guardando) return;
    await acta.reintentar();
  }

  async function handleDevolver() {
    if (guardando || !profile) return;
    if (acta.falta) { setError(acta.falta); return; }
    const faltantes = fotosQueFaltan(fotos, acta.sinFotoDePersona);
    if (faltantes.length > 0) { setError(`Falta la foto: ${faltantes.map(a => a.label).join(", ")}.`); return; }
    if (llaveDevuelta == null) { setError("Indica si devolvió la llave de la moto prestada."); return; }
    if (recorrido != null && recorrido < 0 && !confirm(`El kilometraje de vuelta (${kmNum}) es MENOR que el de salida (${kmSalida}).\n\n¿Seguro que está bien escrito?`)) return;
    setGuardando(true); setError(null);
    try {
      // 1. La evidencia PRIMERO
      const { urls, fallidas, fotosActa } = await subirFotos();
      if (fallidas > 0) { setError(`No se pudieron subir ${fallidas} foto(s). Revisa la conexión e intenta de nuevo — la devolución necesita las 6 fotos.`); return; }
      const { error: errRec, id: idRec } = await registrarRecepcion({
        moto_id: motoPrestadaId,
        contrato_id: contratoId,
        cliente_id: clienteId ?? undefined,
        motivo: "prestamo_devolucion",
        condicion_general: condicion,
        descripcion_danos: danos || undefined,
        kilometros: kmNum ?? undefined,
        ubicacion_destino: "bodega",
        quien_recibe: profile.id,
        nombre_entrega: clienteNombre,
        fotos: urls,
        observaciones: `Devolución de la moto PRESTADA ${placaPrestada} (reemplazo de su ${placaOriginal}).${
          recorrido != null ? ` Rodó ${recorrido.toLocaleString("es-CO")} km durante el préstamo (salió con ${kmSalida?.toLocaleString("es-CO")}).` : ""
        }${observaciones ? " " + observaciones : ""}`,
      });
      if (errRec) { setError("No se pudo registrar la evidencia de devolución: " + errRec); return; }
      setRecepcionHecha(true);

      // 2. Recién ahora se cierra el préstamo (y quien llama cobra el alquiler pendiente).
      await cerrarPrestamo();

      // 3. El acta, al final: cuelga de la recepción. Si falla, la devolución ya quedó guardada.
      if (!idRec) { setError("La moto quedó recibida, pero la recepción no devolvió su número y el acta no se pudo hacer."); return; }
      await acta.guardar({
        recepcionId: idRec,
        km: kmNum,
        estado: { condicion, danos: danos.trim() || null, llave: llaveDevuelta, observaciones: observaciones.trim() || null },
        fotos: fotosActa,
      });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <>
      {/* Ya con el resultado, tocar afuera no la cierra: se perdería la pantalla de la copia del cliente. */}
      <div onClick={resultado ? undefined : onClose} style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.55)", zIndex: 400 }} />
      <div style={{ ...card, position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)", width: "min(500px,96vw)", maxHeight: "calc(100dvh - 60px)", overflowY: "auto", zIndex: 401, display: "grid", gap: 12, boxSizing: "border-box" }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 700, color: "var(--text)" }}>↩️ Devolver la moto prestada</div>
          <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 4, textTransform: "uppercase" }}>
            {placaPrestada} · la devuelve {clienteNombre}
          </div>
        </div>

        {!resultado && (<>
        <div style={{ padding: "10px 14px", borderRadius: 12, background: "var(--accent-soft)", fontSize: 12, color: "var(--accent-ink)", lineHeight: 1.5 }}>
          Deja constancia de <strong>cómo vuelve</strong>. Es la moto del grupo dueño de la{" "}
          <strong>{placaPrestada}</strong>: si volvió rayada o chocada, la comparación con las fotos
          de salida es la prueba.{propiaLista && <> Al confirmar, {nombreCorto} recupera su{" "}
          <strong>{placaOriginal}</strong>.</>}
        </div>

        {propiaNoLista && (
          <div role="alert" style={{ padding: "10px 14px", borderRadius: 12, background: "var(--warn-soft)", fontSize: 13, color: "var(--warn-ink)", lineHeight: 1.5 }}>
            {propiaNoLista.estado === "Mantenimiento" ? (<>
              ⚠️ La <strong>{placaOriginal}</strong> todavía está en el taller
              {propiaNoLista.orden && <> (orden «{propiaNoLista.orden.detalle?.trim() || "sin detalle"}», desde el {fmtFechaCorta(propiaNoLista.orden.fecha_ingreso)})</>}.
              Al confirmar se recibe la <strong>{placaPrestada}</strong>, pero la <strong>{placaOriginal}</strong> queda en taller:{" "}
              <span style={{ textTransform: "uppercase" }}>{nombreCorto}</span> se queda sin moto hasta que el taller le dé salida.
              Ahí pasa sola a «con el cliente».
            </>) : (<>
              ⚠️ La <strong>{placaOriginal}</strong> sigue {propiaNoLista.estado === "Fiscalia" ? "en Fiscalía" : propiaNoLista.estado === "Transito" ? "en Tránsito" : "en garantía"}.
              Al confirmar se recibe la <strong>{placaPrestada}</strong>, pero la <strong>{placaOriginal}</strong> se queda así:{" "}
              <span style={{ textTransform: "uppercase" }}>{nombreCorto}</span> se queda sin moto hasta que la liberen.
            </>)}
          </div>
        )}

        <div>
          <label style={{ ...labelStyle, display: "block" }}>
            {acta.sinFotoDePersona ? "Las 5 fotos de cómo vuelve (no había nadie: la de la persona no hace falta)" : "Las 6 fotos de cómo vuelve"}{" "}
            {faltanFotos > 0 && <span style={{ color: "var(--warn-ink)" }}>— faltan {faltanFotos}</span>}
          </label>
          <GridFotosAngulos fotos={fotos} onChange={setFotos} sinPersona={acta.sinFotoDePersona} />
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <div style={{ flex: "1 1 140px", minWidth: 0 }}>
            <label style={{ ...labelStyle, display: "block" }}>Kilometraje de vuelta</label>
            <input value={kilometros} onChange={e => setKilometros(e.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder={kmSalida != null ? `Salió con ${kmSalida}` : "Ej. 18900"} style={{ ...inputStyle, boxSizing: "border-box" }} />
          </div>
          <div style={{ flex: "1 1 140px", minWidth: 0 }}>
            <label style={{ ...labelStyle, display: "block" }}>Condición</label>
            <select value={condicion} onChange={e => setCondicion(e.target.value as "buena" | "regular" | "mala")} style={{ ...inputStyle, boxSizing: "border-box" }}>
              <option value="buena">Buena</option>
              <option value="regular">Regular</option>
              <option value="mala">Mala</option>
            </select>
          </div>
        </div>
        {recorrido != null && (
          <div style={{ fontSize: 12, fontWeight: 700, marginTop: -6, color: recorrido < 0 ? "var(--bad-ink)" : "var(--muted2)" }}>
            {recorrido < 0
              ? `⚠️ Da ${recorrido.toLocaleString("es-CO")} km — el de vuelta no puede ser menor que el de salida (${kmSalida?.toLocaleString("es-CO")}).`
              : `Rodó ${recorrido.toLocaleString("es-CO")} km durante el préstamo.`}
          </div>
        )}
        {kmSalida == null && (
          <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: -6 }}>
            Este préstamo se hizo antes de que se pidiera el kilometraje de salida, así que no hay con qué comparar.
          </div>
        )}

        <div>
          <label style={{ ...labelStyle, display: "block" }}>🔑 ¿Devolvió la llave de la moto prestada?</label>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {([[true, "Sí, la devolvió"], [false, "No la devolvió"]] as const).map(([v, txt]) => (
              <button key={String(v)} type="button" onClick={() => setLlaveDevuelta(v)}
                style={{
                  flex: "1 1 140px", minWidth: 0, textAlign: "left", padding: "10px 12px", borderRadius: 10, cursor: "pointer",
                  fontSize: 13, fontWeight: 700, color: "var(--text)",
                  border: llaveDevuelta === v ? "2px solid var(--accent)" : "1px solid var(--line2)",
                  background: llaveDevuelta === v ? "var(--accent-soft)" : "var(--card)",
                }}>
                {txt}
              </button>
            ))}
          </div>
          {llaveDevuelta == null && (
            <div style={{ fontSize: 11.5, color: "var(--warn-ink)", marginTop: 6 }}>Sin responder — hay que elegir una para guardar.</div>
          )}
        </div>
        <div>
          <label style={{ ...labelStyle, display: "block" }}>Daños que trae (opcional)</label>
          <input value={danos} onChange={e => setDanos(e.target.value)} placeholder="Ej. espejo derecho roto" style={{ ...inputStyle, boxSizing: "border-box" }} />
        </div>
        <div>
          <label style={{ ...labelStyle, display: "block" }}>Observaciones (opcional)</label>
          <input value={observaciones} onChange={e => setObservaciones(e.target.value)} placeholder="Lo que haga falta dejar dicho" style={{ ...inputStyle, boxSizing: "border-box" }} />
        </div>

        <SeccionActa acta={acta} km={kmNum} preguntaQuien="¿Quién estuvo cuando volvió la moto prestada?" />
        </>)}

        {error && <div style={{ color: "var(--bad-ink)", fontWeight: 600, fontSize: 13 }}>{error}</div>}

        {resultado && cerrado && (
          <div style={{ color: "var(--ok-ink)", background: "var(--ok-soft)", padding: "10px 14px", borderRadius: 12, fontWeight: 700, fontSize: 14 }}>
            {propiaNoLista
              ? <>Préstamo cerrado. La <strong>{placaOriginal}</strong> sigue {propiaNoLista.estado === "Mantenimiento" ? "en el taller" : "retenida"}: <span style={{ textTransform: "uppercase" }}>{clienteNombre}</span> la recupera cuando {propiaNoLista.estado === "Mantenimiento" ? "el taller le dé salida" : "la liberen"}.</>
              : <>Préstamo cerrado: <span style={{ textTransform: "uppercase" }}>{clienteNombre}</span> recupera su <strong>{placaOriginal}</strong>.</>}
          </div>
        )}
        {resultado && cerrado === false && (
          <div style={{ display: "grid", gap: 8 }}>
            <div role="alert" style={{ color: "var(--bad-ink)", background: "var(--bad-soft)", padding: "10px 14px", borderRadius: 12, fontSize: 13, fontWeight: 600, lineHeight: 1.5 }}>
              La moto prestada ya quedó recibida: eso no se repite. Lo que no se pudo fue cerrar el préstamo.
            </div>
            <button onClick={reintentarCierre} disabled={guardando} style={{ ...primaryBtn, opacity: guardando ? 0.6 : 1 }}>
              {guardando ? "Cerrando el préstamo..." : "Cerrar el préstamo otra vez"}
            </button>
          </div>
        )}

        {resultado && acta.guardada && <CopiaActa acta={acta} onCerrar={onClose} />}
        {resultado && !acta.guardada && acta.guardando && (
          <div role="status" style={{ fontSize: 13, color: "var(--muted2)" }}>Guardando el acta...</div>
        )}
        {resultado && !acta.guardada && !acta.guardando && (
          <div style={{ display: "grid", gap: 10 }}>
            {acta.errorGuardar && (
              <>
                <div role="alert" style={{ color: "var(--bad-ink)", background: "var(--bad-soft)", padding: "10px 14px", borderRadius: 12, fontSize: 13, fontWeight: 600 }}>
                  La moto quedó recibida, pero el acta no se pudo guardar: {acta.errorGuardar}
                </div>
                <div style={{ fontSize: 12, color: "var(--muted2)" }}>Si cierra esta ventana, la moto queda recibida pero sin acta.</div>
              </>
            )}
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={onClose} style={{ ...secondaryBtn, flex: 1 }}>Cerrar</button>
              {acta.errorGuardar && (
                <button onClick={reintentarActa} disabled={acta.guardando} style={{ ...primaryBtn, flex: 2, opacity: acta.guardando ? 0.6 : 1 }}>
                  {acta.guardando ? "Guardando el acta..." : "Guardar el acta otra vez"}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Lo que le falta al acta, justo encima del botón que no deja tocar. */}
        {!resultado && acta.falta && (
          <div role="status" style={{
            padding: "8px 12px", borderRadius: 10, fontSize: 12, fontWeight: 600,
            background: acta.listo || acta.errorCarga ? "var(--warn-soft)" : "var(--soft2)",
            color: acta.listo || acta.errorCarga ? "var(--warn-ink)" : "var(--muted2)",
          }}>
            {acta.falta}
          </div>
        )}

        {!resultado && (<>
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={onClose} disabled={guardando} style={{ ...secondaryBtn, flex: 1 }}>Cancelar</button>
          <button onClick={handleDevolver} disabled={guardando || faltanFotos > 0 || !!acta.falta} style={{ ...primaryBtn, flex: 2, opacity: (guardando || faltanFotos > 0 || !!acta.falta) ? 0.6 : 1 }}>
            {guardando ? "Guardando..." : "Devolver, cerrar el préstamo y guardar el acta"}
          </button>
        </div>
        <div style={{ fontSize: 11, color: "var(--muted)" }} key={prestamoId}>
          Si quedó alquiler sin pagar, al confirmar se convierte en deuda para hacerle el convenio.
        </div>
        </>)}
      </div>
    </>
  );
}

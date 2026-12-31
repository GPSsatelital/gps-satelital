import { useRef, useState } from "react";
import { supabase } from "../lib/supabase";
import { useUbicaciones, type UbicacionFisica, type CondicionVehiculo } from "../hooks/useUbicaciones";
import { MULTA_RECOLECCION } from "../utils/inmovilizacion";
import PreguntasRecepcion from "./PreguntasRecepcion";
import { useAuth } from "../contexts/AuthContext";
import { idNuevoActa } from "../utils/actaVehiculo";
import { inputStyle, labelStyle, primaryBtn, secondaryBtn } from "../styles/shared";
import MoneyInput from "./MoneyInput";
import { ANGULOS_FOTO, IconoAngulo, fotosQueFaltan, type AnguloFoto } from "./FotosAngulos";
import { useActaVehiculo, type FotoActa } from "../hooks/useActaVehiculo";
import SeccionActa from "./SeccionActa";
import CopiaActa from "./CopiaActa";

// Formulario combinado de recolección por mora: UN solo guardado encadena todo —
// registra la recepción del vehículo (fotos, condición, km, destino), suspende el
// contrato, marca la moto Recuperada (o Mantenimiento si entra directo a taller),
// crea la multa de recolección (ver MULTA_RECOLECCION) y deja la gestión tipo "recoleccion".
// Reemplaza el confirm() simple que hacía todo sin evidencia.
//
// Desde el 31-dic (mig 248, D-124) todo eso es UNA sola operación en la base: queda todo o no queda
// nada. Antes eran pasos sueltos: la DQL71I quedó a medias (recepción y gestión sí; contrato sin
// suspender, sin multa ni lavada) y el candado de la recepción no dejaba terminarla al reintentar.
//
// Desde el 7-nov (D-066) lleva el ACTA DE ENTREGA Y RECIBO: se llena aquí mismo y se guarda al final,
// después de todo lo demás, porque cuelga de la recepción. Si el acta falla, la recolección ya quedó:
// se reintenta solo el acta. La ventana ya no se cierra sola: queda mostrando la copia del cliente.

interface Props {
  contratoId: string;
  clienteId: string;
  clienteNombre: string;
  motoId: string | null;
  placa: string;
  onClose: () => void;
  onDone?: () => void;
}

const DESTINOS: { value: UbicacionFisica; label: string }[] = [
  { value: "bodega", label: "🏬 Bodega" },
  { value: "oficina", label: "🏢 Oficina" },
  { value: "taller", label: "🔧 Directo a taller (necesita ajuste)" },
];

export default function ModalRecoleccion({ contratoId, clienteId, clienteNombre, motoId, placa, onClose, onDone }: Props) {
  const { registrarRecoleccion } = useUbicaciones();
  const { profile } = useAuth();
  // El número de la recepción nace al abrir la ventana y no cambia: si la señal se corta después de
  // guardar y se vuelve a tocar el botón, la base lo reconoce y no repite nada (mig 248).
  const [recepcionId] = useState(idNuevoActa);
  const [yaEstaba, setYaEstaba] = useState(false);
  // Lo que ya se subió no se sube otra vez al reintentar (la DQL71I dejó tres juegos de las mismas fotos).
  const subidas = useRef<Partial<Record<AnguloFoto, { dataUrl: string; url: string }>>>({});

  const [condicion, setCondicion] = useState<CondicionVehiculo>("buena");
  const [danos, setDanos] = useState("");
  const [kilometros, setKilometros] = useState("");
  const [destino, setDestino] = useState<UbicacionFisica>("bodega");
  const [observaciones, setObservaciones] = useState("");
  const [fotosAngulos, setFotosAngulos] = useState<Partial<Record<AnguloFoto, string>>>({});
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState(false);
  // Las dos preguntas nuevas (2-sep): lavada (crea deuda) y cómo llegó la llave (rastro).
  const [lavado, setLavado] = useState(false);
  const [llaveEntregada, setLlaveEntregada] = useState<boolean | null>(null);

  // El acta solo existe si hay moto: sin moto no hay recepción de la que colgarla.
  const acta = useActaVehiculo(motoId ? { sentido: "recibe", motivo: "retencion_mora", motoId, contratoId, clienteId } : null);
  const kmNumero = kilometros ? Number(kilometros) : null;

  async function subirFotos(): Promise<{ urls: string[]; fallidas: number; fotos: FotoActa[] }> {
    const urls: string[] = [];
    const fotos: FotoActa[] = [];
    let fallidas = 0;
    for (const { key, label } of ANGULOS_FOTO) {
      const dataUrl = fotosAngulos[key];
      if (!dataUrl) continue;
      const ya = subidas.current[key];
      if (ya && ya.dataUrl === dataUrl) {
        urls.push(ya.url);
        fotos.push({ label, url: ya.url, dataUrl });
        continue;
      }
      const blob = await (await fetch(dataUrl)).blob();
      const path = `recepciones/${motoId ?? contratoId}/${key}_${Date.now()}.jpg`;
      const { error: up } = await supabase.storage.from("documentos").upload(path, blob, { contentType: "image/jpeg", upsert: true });
      if (!up) {
        const { data } = supabase.storage.from("documentos").getPublicUrl(path);
        subidas.current[key] = { dataUrl, url: data.publicUrl };
        urls.push(data.publicUrl);
        fotos.push({ label, url: data.publicUrl, dataUrl });
      } else {
        fallidas++;
      }
    }
    return { urls, fallidas, fotos };
  }

  // Cerrar después de guardar avisa a la pantalla de atrás (antes lo hacía el cierre automático).
  function cerrar() {
    if (exito) onDone?.();
    onClose();
  }

  async function handleGuardar() {
    if (guardando) return;
    if (!profile) { setError("Sesión no válida."); return; }
    // Sin moto no hay nada que recoger (medido el 31-dic: ningún contrato Activo está sin moto).
    if (!motoId) { setError("Este contrato no tiene moto asignada: no hay moto que recolectar."); return; }
    if (acta.falta) { setError(acta.falta); return; }
    const faltantes = fotosQueFaltan(fotosAngulos, acta.sinFotoDePersona);
    if (faltantes.length > 0) { setError(`Falta la foto: ${faltantes.map(a => a.label).join(", ")}.`); return; }
    // La llave se pregunta SIEMPRE en una recolección: es justo el caso en que el cliente
    // puede no estar y el funcionario llega con la copia. Sin respuesta no se guarda.
    if (llaveEntregada == null) { setError("Indica cómo llegó la llave: ¿la entregó el cliente o hubo que ir con la copia?"); return; }
    setError(null);
    setGuardando(true);
    try {
      const { urls: fotosUrls, fallidas, fotos: fotosActa } = await subirFotos();
      if (fallidas > 0) { setError(`No se pudieron subir ${fallidas} foto(s). Revisa la conexión e intenta de nuevo — la recolección necesita las 6 fotos como respaldo.`); return; }

      // Recepción, gestión (el ancla del reloj de 7 días para liquidar), contrato Suspendido, moto
      // Recuperada (o Mantenimiento si va a taller), multa y lavada: UNA operación en la base.
      const { error: errRec, yaEstaba: yaEstabaGuardada } = await registrarRecoleccion({
        recepcion_id: recepcionId,
        contrato_id: contratoId,
        moto_id: motoId,
        condicion_general: condicion,
        descripcion_danos: danos || null,
        kilometros: kmNumero,
        ubicacion_destino: destino,
        nombre_entrega: clienteNombre,
        fotos: fotosUrls,
        observaciones: observaciones || null,
        lavado,
        llave_entregada: llaveEntregada,
      });
      if (errRec) { setError(errRec); return; }
      setYaEstaba(yaEstabaGuardada);
      setExito(true);

      // El acta, al final: cuelga de la recepción. Si falla, la recolección ya quedó guardada.
      await acta.guardar({
        recepcionId,
        km: kmNumero,
        estado: { condicion, danos: danos.trim() || null, llave: llaveEntregada, observaciones: observaciones.trim() || null },
        fotos: fotosActa,
      });
    } finally {
      setGuardando(false);
    }
  }

  async function reintentarActa() {
    if (acta.guardando) return;
    await acta.reintentar();
  }

  // Ya guardada la recolección (con moto), la ventana muestra solo el resultado y la copia del acta.
  const resultado = exito && !!motoId;

  return (
    <>
      {/* Ya guardada, tocar afuera no la cierra: se perdería la pantalla de la copia del cliente. */}
      <div onClick={exito ? undefined : cerrar} style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.55)", zIndex: 400 }} />
      <div style={{
        position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)",
        width: "min(520px, 96vw)", maxHeight: "calc(100dvh - 60px)", overflowY: "auto",
        background: "var(--card)", borderRadius: 20, padding: 24, zIndex: 401,
        boxShadow: "0 20px 60px rgba(15,23,42,0.22)", display: "grid", gap: 14, boxSizing: "border-box",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 700, color: "var(--text)" }}>🚚 Registrar recolección</div>
            <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 4, textTransform: "uppercase" }}>
              {placa} · {clienteNombre}
            </div>
          </div>
          <button onClick={cerrar} style={{ background: "var(--soft)", border: "none", borderRadius: 999, width: 34, height: 34, cursor: "pointer", fontSize: 16, color: "var(--muted)" }}>✕</button>
        </div>

        {!resultado && (<>
        <div style={{ padding: "10px 14px", borderRadius: 12, background: "var(--warn-soft)", fontSize: 12, color: "var(--warn-ink)", fontWeight: 600 }}>
          Al guardar: el contrato queda Suspendido, la moto Recuperada, y se crea la multa de ${MULTA_RECOLECCION.toLocaleString("es-CO")} — todo en un solo paso.
        </div>

        <div>
          <div style={labelStyle}>¿Dónde queda guardada la moto?</div>
          <select style={inputStyle} value={destino} onChange={e => setDestino(e.target.value as UbicacionFisica)}>
            {DESTINOS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
          </select>
        </div>

        <div>
          <div style={labelStyle}>Condición general del vehículo</div>
          <select style={inputStyle} value={condicion} onChange={e => setCondicion(e.target.value as CondicionVehiculo)}>
            <option value="buena">Buena</option>
            <option value="regular">Regular</option>
            <option value="mala">Mala</option>
          </select>
        </div>

        <div>
          <div style={labelStyle}>Daños visibles (si aplica)</div>
          <textarea style={{ ...inputStyle, resize: "vertical", minHeight: 50 }} value={danos} onChange={e => setDanos(e.target.value)} placeholder="Describe los daños si los hay..." />
        </div>

        <PreguntasRecepcion
          lavado={lavado} onLavado={setLavado}
          llave={llaveEntregada} onLlave={setLlaveEntregada}
          hayAQuienCobrar
        />

        <div>
          <div style={labelStyle}>Kilometraje actual</div>
          <MoneyInput label="" value={kilometros} onChange={setKilometros} unidad="km" />
        </div>

        <div>
          <div style={labelStyle}>{acta.sinFotoDePersona
            ? "Fotos del estado de la moto (5 obligatorias — no había nadie: la de la persona no hace falta)"
            : "Fotos del estado de la moto (6 obligatorias — la última con la persona que entrega)"}</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(90px, 1fr))", gap: 8 }}>
            {ANGULOS_FOTO.map(({ key, label }) => {
              const dataUrl = fotosAngulos[key];
              return (
                <div key={key} style={{ borderRadius: 12, border: `1px solid ${dataUrl ? "var(--ok-line)" : "var(--line)"}`, background: dataUrl ? "var(--ok-soft)" : "var(--soft2)", padding: 8, textAlign: "center" }}>
                  {dataUrl ? (
                    <div style={{ position: "relative" }}>
                      <img src={dataUrl} alt={label} style={{ width: "100%", height: 60, objectFit: "cover", borderRadius: 8 }} />
                      <button type="button" onClick={() => setFotosAngulos(p => { const n = { ...p }; delete n[key]; return n; })} style={{
                        position: "absolute", top: -6, right: -6, width: 18, height: 18, borderRadius: "50%",
                        background: "var(--bad)", border: "none", color: "var(--card)", fontSize: 10, cursor: "pointer",
                        display: "flex", alignItems: "center", justifyContent: "center",
                      }}>✕</button>
                    </div>
                  ) : (
                    <div style={{ display: "flex", justifyContent: "center", marginBottom: 2 }}>
                      <IconoAngulo angulo={key} />
                    </div>
                  )}
                  <div style={{ fontSize: 10, fontWeight: 700, color: "var(--muted2)", marginTop: 4, marginBottom: 6 }}>
                    {label}{acta.sinFotoDePersona && key === "persona" && !dataUrl && <div style={{ fontWeight: 500 }}>(no hace falta)</div>}
                  </div>
                  {!dataUrl && (
                    <div style={{ display: "flex", gap: 4, justifyContent: "center" }}>
                      <label style={{ cursor: "pointer", fontSize: 14, padding: "4px 6px", borderRadius: 6, background: "var(--accent)" }} title="Cámara">
                        📷
                        <input type="file" accept="image/*" capture="environment" style={{ display: "none" }}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const reader = new FileReader();
                            reader.onload = (ev) => setFotosAngulos(p => ({ ...p, [key]: ev.target?.result as string }));
                            reader.readAsDataURL(file);
                            e.target.value = "";
                          }} />
                      </label>
                      <label style={{ cursor: "pointer", fontSize: 14, padding: "4px 6px", borderRadius: 6, background: "var(--accent-soft)" }} title="Galería">
                        🖼
                        <input type="file" accept="image/*" style={{ display: "none" }}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const reader = new FileReader();
                            reader.onload = (ev) => setFotosAngulos(p => ({ ...p, [key]: ev.target?.result as string }));
                            reader.readAsDataURL(file);
                            e.target.value = "";
                          }} />
                      </label>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <div style={labelStyle}>Observaciones</div>
          <textarea style={{ ...inputStyle, resize: "vertical", minHeight: 50 }} value={observaciones} onChange={e => setObservaciones(e.target.value)} />
        </div>

        {motoId && <SeccionActa acta={acta} km={kmNumero} preguntaQuien="¿Quién estuvo cuando se recogió la moto?" />}
        </>)}

        {error && <div style={{ color: "var(--bad-ink)", fontWeight: 600, fontSize: 13 }}>{error}</div>}
        {exito && (
          <div style={{ color: "var(--ok-ink)", background: "var(--ok-soft)", padding: "10px 14px", borderRadius: 12, fontWeight: 700, fontSize: 14 }}>
            Recolección registrada: contrato suspendido y multa creada.
            {yaEstaba && <div style={{ fontWeight: 500, fontSize: 12, marginTop: 4 }}>Ya había quedado guardada en el intento anterior: no se repitió nada.</div>}
          </div>
        )}

        {resultado && acta.guardada && <CopiaActa acta={acta} onCerrar={cerrar} />}
        {resultado && !acta.guardada && acta.guardando && (
          <div role="status" style={{ fontSize: 13, color: "var(--muted2)" }}>Guardando el acta...</div>
        )}
        {resultado && !acta.guardada && !acta.guardando && (
          <div style={{ display: "grid", gap: 10 }}>
            {acta.errorGuardar && (
              <>
                <div role="alert" style={{ color: "var(--bad-ink)", background: "var(--bad-soft)", padding: "10px 14px", borderRadius: 12, fontSize: 13, fontWeight: 600 }}>
                  La recolección quedó guardada, pero el acta no se pudo guardar: {acta.errorGuardar}
                </div>
                <div style={{ fontSize: 12, color: "var(--muted2)" }}>Si cierra esta ventana, la recolección queda guardada pero sin acta.</div>
              </>
            )}
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={cerrar} style={{ ...secondaryBtn, flex: 1 }}>Cerrar</button>
              {acta.errorGuardar && (
                <button onClick={reintentarActa} disabled={acta.guardando} style={{ ...primaryBtn, flex: 2, opacity: acta.guardando ? 0.6 : 1 }}>
                  {acta.guardando ? "Guardando el acta..." : "Guardar el acta otra vez"}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Lo que le falta al acta, justo encima del botón que no deja tocar. */}
        {!exito && motoId && acta.falta && (
          <div role="status" style={{
            padding: "8px 12px", borderRadius: 10, fontSize: 12, fontWeight: 600,
            background: acta.listo || acta.errorCarga ? "var(--warn-soft)" : "var(--soft2)",
            color: acta.listo || acta.errorCarga ? "var(--warn-ink)" : "var(--muted2)",
          }}>
            {acta.falta}
          </div>
        )}

        {!resultado && (
          <div style={{ display: "flex", gap: 10 }}>
            <button onClick={onClose} style={{ ...secondaryBtn, flex: 1 }}>Cancelar</button>
            <button onClick={handleGuardar} disabled={guardando || exito || (!!motoId && !!acta.falta)}
              style={{ ...primaryBtn, flex: 2, opacity: guardando || exito || (!!motoId && !!acta.falta) ? 0.6 : 1 }}>
              {guardando ? "Guardando..." : motoId ? "Confirmar recolección y guardar el acta" : "Confirmar recolección"}
            </button>
          </div>
        )}
      </div>
    </>
  );
}

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useUbicaciones } from "../hooks/useUbicaciones";
import { useContratos } from "../hooks/useContratos";
import { useAuth } from "../contexts/AuthContext";
import { inputStyle, labelStyle, primaryBtn, secondaryBtn } from "../styles/shared";
import MoneyInput from "./MoneyInput";
import { ANGULOS_FOTO, IconoAngulo, type AnguloFoto } from "./FotosAngulos";
import { papelesMoto, textoBloqueo, faltaParaExceptuar, ACCION_PAPELES_VENCIDOS, type RevisionPapeles } from "../utils/papelesMoto";
import { hoyISO } from "../utils/fecha";
import { useActaVehiculo, type FotoActa } from "../hooks/useActaVehiculo";
import SeccionActa from "./SeccionActa";
import CopiaActa from "./CopiaActa";

// Formulario de ENTREGA al devolver una moto retenida ya paga. Documenta el estado de
// la moto igual que la entrega original (6 fotos guiadas, incl. la persona que la recibe
// como respaldo legal) + km + condición. Un solo guardado encadena: sube la evidencia,
// deja constancia de la entrega (recepciones_vehiculo, destino con_cliente) y reactiva
// el contrato (vuelve a Activo, moto a Asignada).
//
// Desde el 7-nov (D-066) también lleva el ACTA DE ENTREGA Y RECIBO. Se guarda al final, con el
// contrato ya reactivado; si falla, la entrega ya quedó hecha y el acta se reintenta sola.

interface Props {
  contratoId: string;
  clienteId: string;
  clienteNombre: string;
  motoId: string | null;
  placa: string;
  onClose: () => void;
  onDone?: () => void;
  /**
   * Al recibirla, el cliente NO entregó su llave y se usó la copia de la empresa (mig 122).
   * Se le quedó una llave: hay que pedírsela ahora. No bloquea la entrega — avisa y deja rastro.
   */
  seFueConCopia?: boolean;
}

export default function ModalEntregaDevolucion({ contratoId, clienteId, clienteNombre, motoId, placa, onClose, onDone, seFueConCopia = false }: Props) {
  const { registrarRecepcion } = useUbicaciones();
  const { reactivarContrato } = useContratos();
  const { profile, puede } = useAuth();

  const [condicion, setCondicion] = useState<"buena" | "regular" | "mala">("buena");
  const [kilometros, setKilometros] = useState("");
  const [observaciones, setObservaciones] = useState("");
  const [fotosAngulos, setFotosAngulos] = useState<Partial<Record<AnguloFoto, string>>>({});
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState(false);
  // ¿Devolvió ahora la llave que se había quedado? Solo se pregunta si `seFueConCopia`.
  const [llaveDevuelta, setLlaveDevuelta] = useState<boolean | null>(null);
  // Papeles vencidos (D-088): solo quien tiene la acción (el ADMIN_PRINCIPAL siempre) ve el recuadro para
  // entregarla igual. A los demás no se les busca nada al abrir: siguen frenados al guardar, como antes.
  const exceptua = puede(ACCION_PAPELES_VENCIDOS);
  const [papelesVencidos, setPapelesVencidos] = useState<RevisionPapeles | null>(null);
  const [motivoExcepcion, setMotivoExcepcion] = useState("");
  const [aceptaExcepcion, setAceptaExcepcion] = useState(false);

  useEffect(() => {
    if (!exceptua || !motoId) return;
    let vigente = true;
    supabase.from("motos").select("fecha_seguro, fecha_tecnomecanica").eq("id", motoId).single()
      .then(({ data }) => {
        if (!vigente || !data) return;
        const r = papelesMoto(data, hoyISO());
        setPapelesVencidos(r.puedeEntregar ? null : r);
      });
    return () => { vigente = false; };
  }, [exceptua, motoId]);

  const acta = useActaVehiculo(motoId ? { sentido: "entrega", motivo: "devolucion_cliente", motoId, contratoId, clienteId } : null);
  const kmNumero = kilometros ? Number(kilometros) : null;

  async function subirFotos(): Promise<{ urls: string[]; fallidas: number; fotosActa: FotoActa[] }> {
    const urls: string[] = [];
    const fotosActa: FotoActa[] = [];
    let fallidas = 0;
    const stamp = Date.now();
    for (const { key, label } of ANGULOS_FOTO) {
      const dataUrl = fotosAngulos[key];
      if (!dataUrl) continue;
      const blob = await (await fetch(dataUrl)).blob();
      const path = `entregas/${contratoId}/devolucion_${stamp}_${key}.jpg`;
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

  // Cerrar después de entregar avisa a la pantalla de atrás (antes lo hacía el cierre automático).
  function cerrar() {
    if (exito) onDone?.();
    onClose();
  }

  async function reintentarActa() {
    if (acta.guardando) return;
    await acta.reintentar();
  }

  async function handleGuardar() {
    if (guardando) return;
    if (!profile) { setError("Sesión no válida."); return; }
    if (motoId && acta.falta) { setError(acta.falta); return; }
    const faltantes = ANGULOS_FOTO.filter(a => !fotosAngulos[a.key]);
    if (faltantes.length > 0) { setError(`Falta la foto: ${faltantes.map(a => a.label).join(", ")}.`); return; }
    setError(null);
    setGuardando(true);
    try {
      // Sin papeles al día no se entrega (28-oct-2026). Se lee la moto de la base: la fecha pudo
      // corregirse o vencerse desde que se abrió la pantalla.
      let excepcion: { papeles: string; motivo: string } | null = null;
      if (motoId) {
        const { data: papelesBD, error: errPapeles } = await supabase.from("motos")
          .select("placa, fecha_seguro, fecha_tecnomecanica").eq("id", motoId).single();
        if (errPapeles || !papelesBD) { setError("No se pudo revisar el SOAT y la tecnomecánica de la moto. Revisa la conexión e intenta de nuevo."); return; }
        const rPapeles = papelesMoto(papelesBD, hoyISO());
        if (!rPapeles.puedeEntregar) {
          if (!exceptua) { setError(textoBloqueo(papelesBD.placa, rPapeles)); return; }
          // Se vencieron después de abrir la ventana: el recuadro todavía no estaba a la vista.
          if (!papelesVencidos) { setPapelesVencidos(rPapeles); setError("Los papeles de la moto están vencidos: llena el recuadro rojo para entregarla como excepción."); return; }
          const falta = faltaParaExceptuar(motivoExcepcion, aceptaExcepcion);
          if (falta) { setError(falta); return; }
          excepcion = { papeles: rPapeles.bloqueos.join(" · "), motivo: motivoExcepcion.trim() };
        }
      }
      // Sin rastro no hay excepción: queda en el historial del contrato antes de soltar la moto. Quien no
      // puede escribir ese historial (el subadmin no edita contratos) deja el rastro en la nota de la
      // entrega, que también se escribe antes de reactivar el contrato.
      if (excepcion && puede("editar_contrato")) {
        const { error: errAud } = await supabase.from("contratos_auditoria").insert({
          contrato_id: contratoId,
          campo: "Entrega con papeles vencidos (excepción)",
          valor_anterior: `${placa}: ${excepcion.papeles}`,
          valor_nuevo: `Autorizada por ${profile.nombre ?? "el administrador principal"}: ${excepcion.motivo}`,
          editado_por: profile.id,
        });
        if (errAud) { setError("No se pudo dejar el rastro de la excepción: " + errAud.message); return; }
      }
      // 0. La llave que se quedó (mig 122): hay que responder, y si NO la devolvió se confirma en
      //    la cara antes de soltar la moto. No bloquea — quien entrega decide, pero queda escrito.
      if (seFueConCopia) {
        if (llaveDevuelta == null) { setError("Responde si el cliente devolvió la llave que se había quedado."); return; }
        if (llaveDevuelta === false && !confirm(`${clienteNombre.toUpperCase()} sigue con una llave de la ${placa}.\n\n¿Entregarle la moto igual? Quedará anotado que la llave sigue pendiente.`)) return;
      }

      // Lo que el acta necesita de la recepción: su id y las fotos (con la foto del teléfono, para el PDF).
      let recepcionId: string | null = null;
      let fotosActa: FotoActa[] = [];

      // 1. Evidencia de la entrega (fotos + km + condición)
      if (motoId) {
        const { urls: fotosUrls, fallidas, fotosActa: fa } = await subirFotos();
        if (fallidas > 0) { setError(`No se pudieron subir ${fallidas} foto(s). Revisa la conexión e intenta de nuevo — la entrega necesita las 6 fotos como respaldo.`); return; }
        fotosActa = fa;
        const { error: errRec, id: idRec } = await registrarRecepcion({
          moto_id: motoId,
          contrato_id: contratoId,
          cliente_id: clienteId,
          motivo: "otro",
          condicion_general: condicion,
          kilometros: kilometros ? Number(kilometros) : undefined,
          ubicacion_destino: "con_cliente",
          quien_recibe: profile.id,
          nombre_entrega: clienteNombre,
          fotos: fotosUrls,
          observaciones: `Entrega de moto al cliente tras pago de recuperación.${
            seFueConCopia ? (llaveDevuelta ? " Llave que se había quedado: DEVUELTA en esta entrega." : " Llave que se había quedado: NO devuelta — sigue pendiente.") : ""
          }${
            excepcion ? ` Entregada con papeles vencidos (${excepcion.papeles}) por excepción de ${profile.nombre ?? "el administrador principal"}: ${excepcion.motivo}.` : ""
          }${observaciones ? " " + observaciones : ""}`,
          // Rastro en la propia fila (mig 122): true = ya no debe llave · false = sigue pendiente.
          llave_entregada: seFueConCopia ? llaveDevuelta : null,
        });
        if (errRec) { setError("Error al registrar la evidencia de entrega: " + errRec); return; }
        recepcionId = idRec;
      }

      // 2. Reactivar el contrato → Activo, moto → Asignada
      const { error: errReact } = await reactivarContrato(contratoId, motoId);
      if (errReact) { setError("Error al reactivar el contrato: " + errReact); return; }

      setExito(true);
      if (!motoId) {
        setTimeout(() => { onDone?.(); onClose(); }, 1200);
        return;
      }

      // 3. El acta, al final: cuelga de la recepción. Si falla, la entrega ya quedó hecha.
      if (!recepcionId) { setError("La moto quedó entregada, pero la recepción no devolvió su número y el acta no se pudo hacer."); return; }
      await acta.guardar({
        recepcionId,
        km: kmNumero,
        estado: { condicion, danos: null, llave: seFueConCopia ? llaveDevuelta : null, observaciones: observaciones.trim() || null },
        fotos: fotosActa,
      });
    } finally {
      setGuardando(false);
    }
  }

  // Ya entregada (con moto), la ventana muestra solo el resultado y la copia del acta.
  const resultado = exito && !!motoId;

  return (
    <>
      {/* Ya entregada, tocar afuera no la cierra: se perdería la pantalla de la copia del cliente. */}
      <div onClick={resultado ? undefined : onClose} style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.55)", zIndex: 400 }} />
      <div style={{
        position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)",
        width: "min(520px, 96vw)", maxHeight: "calc(100dvh - 60px)", overflowY: "auto",
        background: "var(--card)", borderRadius: 20, padding: 24, zIndex: 401,
        boxShadow: "0 20px 60px rgba(15,23,42,0.22)", display: "grid", gap: 14, boxSizing: "border-box",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 700, color: "var(--text)" }}>✓ Entregar moto al cliente</div>
            <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 4, textTransform: "uppercase" }}>
              {placa} · {clienteNombre}
            </div>
          </div>
          <button onClick={resultado ? cerrar : onClose} style={{ background: "var(--soft)", border: "none", borderRadius: 999, width: 34, height: 34, cursor: "pointer", fontSize: 16, color: "var(--muted)" }}>✕</button>
        </div>

        {!resultado && (<>
        <div style={{ padding: "10px 14px", borderRadius: 12, background: "var(--ok-soft)", fontSize: 12, color: "var(--ok-ink)", fontWeight: 600 }}>
          Al guardar: se archiva la evidencia de cómo y a quién se devolvió la moto, y el contrato vuelve a Activo.
        </div>

        {papelesVencidos && (
          <div style={{ padding: "12px 16px", borderRadius: 12, background: "var(--bad-soft)", border: "1px solid var(--bad-line)", display: "grid", gap: 8 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: "var(--bad-ink)" }}>📄 Papeles vencidos</div>
            <div style={{ fontSize: 12, color: "var(--bad-ink)", lineHeight: 1.45 }}>
              {papelesVencidos.bloqueos.join(" · ")}. Se entrega así solo como excepción, con permiso del administrador principal.
            </div>
            <div>
              <div style={{ ...labelStyle, color: "var(--bad-ink)" }}>¿Por qué se entrega así?</div>
              <textarea style={{ ...inputStyle, resize: "vertical", minHeight: 48 }} value={motivoExcepcion}
                onChange={e => setMotivoExcepcion(e.target.value)} placeholder="Ej.: el SOAT se compra el lunes; el cliente ya pagó todo" />
            </div>
            <label style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 12, fontWeight: 600, color: "var(--bad-ink)", cursor: "pointer" }}>
              <input type="checkbox" checked={aceptaExcepcion} onChange={e => setAceptaExcepcion(e.target.checked)} style={{ marginTop: 2, flexShrink: 0 }} />
              <span style={{ minWidth: 0 }}>La entrego con los papeles vencidos bajo mi responsabilidad</span>
            </label>
          </div>
        )}

        {/* La llave que se quedó (mig 122): en rojo y arriba, antes de las fotos — es lo que se
            olvida. Dos botones, respuesta obligatoria, y si dice que no, se confirma al guardar. */}
        {seFueConCopia && (
          <div style={{ padding: "12px 14px", borderRadius: 12, background: "var(--bad-soft)", border: "1px solid var(--bad-line)", display: "grid", gap: 8 }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: "var(--bad-ink)" }}>🔑 Este cliente se quedó con una llave</div>
            <div style={{ fontSize: 12, color: "var(--bad-ink)", lineHeight: 1.45 }}>
              Cuando se recibió la moto <b>no entregó su llave</b> y hubo que ir con la copia de la empresa. Pídesela antes de entregar.
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              {([[true, "✓ Ya me la entregó"], [false, "✕ No la trajo"]] as [boolean, string][]).map(([val, label]) => (
                <button key={String(val)} type="button" onClick={() => setLlaveDevuelta(val)}
                  style={{
                    flex: 1, minWidth: 0, padding: "9px 10px", borderRadius: 10, cursor: "pointer", fontSize: 12.5, fontWeight: 700,
                    border: llaveDevuelta === val ? "2px solid var(--bad-ink)" : "1px solid var(--bad-line)",
                    background: llaveDevuelta === val ? "var(--card)" : "transparent", color: "var(--bad-ink)",
                  }}>
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <div style={labelStyle}>Condición general del vehículo</div>
          <select style={inputStyle} value={condicion} onChange={e => setCondicion(e.target.value as "buena" | "regular" | "mala")}>
            <option value="buena">Buena</option>
            <option value="regular">Regular</option>
            <option value="mala">Mala</option>
          </select>
        </div>

        <div>
          <div style={labelStyle}>Kilometraje actual</div>
          <MoneyInput label="" value={kilometros} onChange={setKilometros} unidad="km" />
        </div>

        <div>
          <div style={labelStyle}>Fotos del estado de la moto (6 obligatorias — la última con la persona que recibe)</div>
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
                  <div style={{ fontSize: 10, fontWeight: 700, color: "var(--muted2)", marginTop: 4, marginBottom: 6 }}>{label}</div>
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

        {motoId && <SeccionActa acta={acta} km={kmNumero} preguntaQuien="¿Quién recibió la moto?" />}
        </>)}

        {error && <div style={{ color: "var(--bad-ink)", fontWeight: 600, fontSize: 13 }}>{error}</div>}
        {exito && (
          <div style={{ color: "var(--ok-ink)", background: "var(--ok-soft)", padding: "10px 14px", borderRadius: 12, fontWeight: 700, fontSize: 14 }}>
            Moto entregada — contrato reactivado.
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
                  La moto quedó entregada, pero el acta no se pudo guardar: {acta.errorGuardar}
                </div>
                <div style={{ fontSize: 12, color: "var(--muted2)" }}>Si cierra esta ventana, la entrega queda guardada pero sin acta.</div>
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
              {guardando ? "Guardando..." : motoId ? "Entregar la moto y guardar el acta" : "Confirmar entrega"}
            </button>
          </div>
        )}
      </div>
    </>
  );
}

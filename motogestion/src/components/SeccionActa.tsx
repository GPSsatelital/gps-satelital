import { useState, type CSSProperties, type ReactNode } from "react";
import { AlertTriangle, ChevronDown, MapPin, RotateCcw } from "lucide-react";
import CanvasFirma from "./CanvasFirma";
import ImgPrivada from "./ImgPrivada";
import { inputStyle, labelStyle, secondaryBtn } from "../styles/shared";
import {
  FUENTE_VEZ_ANTERIOR, LISTA_ACTA, diasDeTenencia, fechaCortaActa, fechaLargaActa, kmRodados, miles,
  opcionesDeFirma, personaDeFirma, preguntaPertenencias, resumenLista, textoActa, textoDias, textoRespuesta,
  type RespuestaLista,
} from "../utils/actaVehiculo";
import type { ActaVentana } from "../hooks/useActaVehiculo";

// La sección del acta de entrega y recibo dentro de la ventana que mueve la moto (D-066, fase 4).
// El dibujo lo aprobó el dueño el 7-nov: arriba lo que el sistema ya sabe (cuánto la tuvo, cuánto
// rodó), después la lista de chequeo, «¿dejó algo suyo?», quién estuvo y la firma. Lo que falta para
// guardar no se dice aquí: lo dice la ventana justo encima del botón, para que se lea al ir a tocarlo.

interface Props {
  acta: ActaVentana;
  /** Los km que se escribieron arriba en la ventana. */
  km: number | null;
  /** La pregunta de quién estuvo, con las palabras de la ventana («cuando se recogió la moto»). */
  preguntaQuien: string;
}

const opcion = (activa: boolean): CSSProperties => ({
  textAlign: "left", padding: "10px 12px", borderRadius: 10, cursor: "pointer", minWidth: 0, width: "100%",
  boxSizing: "border-box",
  border: activa ? "2px solid var(--accent)" : "1px solid var(--line2)",
  background: activa ? "var(--accent-soft)" : "var(--card)",
});

const tituloOpcion: CSSProperties = { fontSize: 13, fontWeight: 600, color: "var(--text)" };
const notaOpcion = (activa: boolean): CSSProperties => ({ fontSize: 12, color: activa ? "var(--accent-ink)" : "var(--muted)", marginTop: 2 });

function Aviso({ children }: { children: ReactNode }) {
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "flex-start", padding: "8px 12px", borderRadius: 10, background: "var(--warn-soft)", color: "var(--warn-ink)", fontSize: 12, fontWeight: 500 }}>
      <AlertTriangle size={16} aria-hidden style={{ flexShrink: 0, marginTop: 1 }} />
      <span style={{ minWidth: 0 }}>{children}</span>
    </div>
  );
}

function Cifra({ label, valor }: { label: string; valor: string }) {
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 0.3 }}>{label}</div>
      <div style={{ fontSize: 18, fontWeight: 700, color: "var(--text)", marginTop: 2 }}>{valor}</div>
    </div>
  );
}

function BotonSiNo({ valor, actual, onElegir, punto }: {
  valor: "si" | "no"; actual: RespuestaLista | undefined; onElegir: (v: "si" | "no") => void; punto: string;
}) {
  const activo = actual === valor;
  const si = valor === "si";
  return (
    <button
      type="button"
      aria-pressed={activo}
      aria-label={`${punto}: ${si ? "Sí" : "No"}`}
      onClick={() => onElegir(valor)}
      style={{
        width: 52, height: 44, borderRadius: 10, cursor: "pointer", fontSize: 13, fontWeight: 700, flexShrink: 0,
        border: activo ? `2px solid ${si ? "var(--ok)" : "var(--bad)"}` : "1px solid var(--line2)",
        background: activo ? (si ? "var(--ok-soft)" : "var(--bad-soft)") : "var(--card)",
        color: activo ? (si ? "var(--ok-ink)" : "var(--bad-ink)") : "var(--muted2)",
      }}
    >
      {si ? "Sí" : "No"}
    </button>
  );
}

export default function SeccionActa({ acta, km, preguntaQuien }: Props) {
  const [leyendo, setLeyendo] = useState(false);
  const { sentido, borrador, vez, cliente, moto, huella, ubicacion } = acta;
  const recibe = sentido === "recibe";

  const encabezado = (
    <div>
      <div id="acta-titulo" style={{ fontSize: 15, fontWeight: 700, color: "var(--text)" }}>Acta de entrega y recibo</div>
      <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>El sistema la arma con lo de arriba. El cliente la lee y firma.</div>
    </div>
  );
  // Alineada a la izquierda a propósito: abierta desde Motos, la ventana hereda un texto centrado de la pantalla de atrás.
  const marco: CSSProperties = { display: "grid", gap: 14, borderTop: "1px solid var(--line)", paddingTop: 14, minWidth: 0, textAlign: "left" };

  if (acta.errorCarga) {
    return (
      <section aria-labelledby="acta-titulo" style={marco}>
        {encabezado}
        <Aviso>{acta.errorCarga}</Aviso>
        <button type="button" onClick={acta.recargar} style={{ ...secondaryBtn, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
          <RotateCcw size={16} aria-hidden /> Volver a cargar
        </button>
      </section>
    );
  }
  if (!acta.listo || !vez || !cliente || !moto) {
    return (
      <section aria-labelledby="acta-titulo" style={marco}>
        {encabezado}
        <div style={{ fontSize: 13, color: "var(--muted)" }}>Cargando los datos del acta...</div>
      </section>
    );
  }

  const antes = vez.antes;
  const ahora = new Date().toISOString();
  const rodados = kmRodados(km, antes?.km ?? null);
  const res = resumenLista(borrador.lista);
  const contestados = res.si + res.no;
  const listaAntes = antes?.lista ?? null;
  const forma = borrador.forma;
  const { persona, firmo } = personaDeFirma(forma ?? "firma");
  const acompanante = cliente.acompanante;
  const firmaElla = forma === "acompanante";
  const texto = textoActa({
    sentido, motivo: acta.motivo, cliente: cliente.nombre, placa: moto.placa, folioContrato: acta.folioContrato,
    persona, firmo, personaNombre: firmaElla ? acompanante?.nombre ?? null : borrador.personaNombre,
    tieneHuella: !!huella.url, dondeEstaba: borrador.dondeEstaba, funcionario: acta.funcionario,
    hora: null, desde: recibe ? (antes ? { fecha: antes.fecha, soloFecha: antes.soloFecha } : null) : undefined,
    valorDiaPrestamo: acta.valorDiaPrestamo,
  });

  const lineaKm = antes?.km != null
    ? km != null
      ? recibe ? ` Salió con ${miles(antes.km)} km y vuelve con ${miles(km)}.` : ` Entró con ${miles(antes.km)} km y sale con ${miles(km)}.`
      : recibe ? ` Salió con ${miles(antes.km)} km.` : ` Entró con ${miles(antes.km)} km.`
    : "";

  const textoUbicacion = ubicacion.estado === "buscando"
    ? "Buscando la ubicación del teléfono..."
    : ubicacion.estado === "lista" && ubicacion.ubicacion
      ? `Ubicación del teléfono: tomada${ubicacion.ubicacion.precision_m ? ` (± ${miles(ubicacion.ubicacion.precision_m)} m)` : ""}.`
      : "El teléfono no dio la ubicación. El acta se guarda igual.";

  const miniHuella: CSSProperties = {
    width: 48, height: 56, objectFit: "contain", background: "#fff", borderRadius: 8,
    border: "1px solid var(--line)", flexShrink: 0, display: "block",
  };

  return (
    <section aria-labelledby="acta-titulo" style={marco}>
      {encabezado}

      {/* 1. Lo que el sistema ya sabe */}
      <div style={{ background: "var(--soft2)", borderRadius: 12, padding: 12, display: "grid", gap: 8, minWidth: 0 }}>
        {recibe ? (
          <>
            <div style={{ display: "flex", gap: 12, minWidth: 0 }}>
              <Cifra label="Tuvo la moto" valor={antes ? textoDias(diasDeTenencia(antes, ahora)) : "Sin registro"} />
              <Cifra label="Rodó" valor={rodados.km != null ? `${miles(rodados.km)} km` : "Sin dato"} />
            </div>
            {antes && (
              <div style={{ fontSize: 12, color: "var(--muted2)", lineHeight: 1.5 }}>
                Desde el {fechaLargaActa(antes)} ({FUENTE_VEZ_ANTERIOR[antes.fuente]}) hasta hoy.{lineaKm}
              </div>
            )}
          </>
        ) : (
          <div style={{ fontSize: 12, color: "var(--muted2)", lineHeight: 1.5 }}>
            {antes
              ? <>Entró a la empresa el {fechaCortaActa(antes)} ({FUENTE_VEZ_ANTERIOR[antes.fuente]}).{lineaKm}</>
              : "El sistema no tiene registro de cuándo entró la moto a la empresa."}
          </div>
        )}
        {recibe && vez.avisoDesde && <Aviso>{vez.avisoDesde}</Aviso>}
        {rodados.aviso && <Aviso>{rodados.aviso}</Aviso>}
      </div>

      {/* 2. La lista de chequeo: se contesta entera (D-069) */}
      <div style={{ minWidth: 0 }}>
        <div style={labelStyle}>Lista de chequeo ({contestados} de {LISTA_ACTA.length} contestados)</div>
        <div style={{ display: "grid", gap: 6 }}>
          {LISTA_ACTA.map(it => {
            const r = borrador.lista[it.clave];
            return (
              <div key={it.clave} role="group" aria-label={it.label} style={{
                display: "flex", alignItems: "center", gap: 8, padding: "6px 6px 6px 12px", borderRadius: 10, minWidth: 0,
                border: `1px solid ${r ? "var(--line)" : "var(--line2)"}`, background: "var(--card)", boxSizing: "border-box",
              }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 500, color: "var(--text)" }}>{it.label}</div>
                  {listaAntes && (
                    <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 1 }}>La vez anterior: {textoRespuesta(listaAntes[it.clave])}</div>
                  )}
                </div>
                <BotonSiNo valor="si" actual={r} punto={it.label} onElegir={v => acta.cambiarLista(it.clave, v)} />
                <BotonSiNo valor="no" actual={r} punto={it.label} onElegir={v => acta.cambiarLista(it.clave, v)} />
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Lo del cliente que quedó en la moto (solo cuando vuelve) */}
      {preguntaPertenencias(sentido) && (
        <div style={{ minWidth: 0 }}>
          <div style={labelStyle}>¿El cliente dejó algo suyo en la moto?</div>
          <div style={{ display: "grid", gap: 8 }}>
            <button type="button" aria-pressed={borrador.pertenencias === "no"} onClick={() => acta.cambiar({ pertenencias: "no" })} style={opcion(borrador.pertenencias === "no")}>
              <div style={tituloOpcion}>No dejó nada</div>
              <div style={notaOpcion(borrador.pertenencias === "no")}>El acta dirá «Nada».</div>
            </button>
            <button type="button" aria-pressed={borrador.pertenencias === "si"} onClick={() => acta.cambiar({ pertenencias: "si" })} style={opcion(borrador.pertenencias === "si")}>
              <div style={tituloOpcion}>Sí, dejó algo</div>
              <div style={notaOpcion(borrador.pertenencias === "si")}>Escriba qué dejó: queda en el acta.</div>
            </button>
          </div>
          {borrador.pertenencias === "si" && (
            <textarea
              aria-label="Qué dejó el cliente en la moto"
              value={borrador.pertenenciasTexto}
              onChange={e => acta.cambiar({ pertenenciasTexto: e.target.value })}
              placeholder="Ejemplo: casco rojo y chaleco"
              style={{ ...inputStyle, resize: "vertical", minHeight: 50, marginTop: 8 }}
            />
          )}
        </div>
      )}

      {/* 4. Quién estuvo y la firma */}
      <div style={{ minWidth: 0 }}>
        <div style={labelStyle}>{preguntaQuien}</div>
        {!recibe && (
          <div style={{ fontSize: 12, color: "var(--muted2)", lineHeight: 1.5, marginBottom: 8 }}>
            {acompanante
              ? "Firma el cliente o su acompañante. Sin una de las dos firmas, la moto no se entrega."
              : "Firma el cliente: no tiene acompañante registrada. Sin su firma, la moto no se entrega."}
          </div>
        )}
        <div style={{ display: "grid", gap: 8 }}>
          {opcionesDeFirma(sentido, acompanante?.nombre).map(o => (
            <button
              key={o.forma}
              type="button"
              aria-pressed={forma === o.forma}
              // Al cambiar de opción se borra la firma hecha: la del cliente no puede quedar como la de la acompañante.
              onClick={() => acta.cambiar(o.forma === forma ? { forma: o.forma } : { forma: o.forma, firma: null })}
              style={opcion(forma === o.forma)}
            >
              <div style={tituloOpcion}>{o.label}</div>
            </button>
          ))}
        </div>
      </div>

      {(forma === "firma" || firmaElla) && (
        <div style={{ display: "grid", gap: 8, minWidth: 0 }}>
          <div>
            <CanvasFirma
              key={forma}
              label={firmaElla ? "Firma de la acompañante" : "Firma del cliente"}
              modal
              opcional={false}
              valorInicial={borrador.firma}
              onChange={d => acta.cambiar({ firma: d })}
            />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
            {huella.estado === "lista" && huella.dataUrl && <img src={huella.dataUrl} alt="Huella del registro" style={miniHuella} />}
            {huella.estado === "no_cargo" && huella.url && <ImgPrivada src={huella.url} alt="Huella del registro" style={miniHuella} />}
            {huella.estado === "cargando" && <div aria-hidden style={{ ...miniHuella, background: "var(--soft2)" }} />}
            <div style={{ minWidth: 0, fontSize: 12, color: "var(--muted2)", lineHeight: 1.5 }}>
              {huella.estado === "cargando" && "Cargando la huella del registro..."}
              {huella.estado === "lista" && (firmaElla
                ? "Huella: la que dejó la acompañante al registrarse. Va impresa al lado de su firma."
                : "Huella: la que dejó al registrarse en la empresa. Va impresa al lado de la firma.")}
              {huella.estado === "sin_huella" && (firmaElla
                ? "La acompañante no tiene huella registrada. El acta lo dice así."
                : "No tiene huella registrada. El acta lo dice así.")}
              {huella.estado === "no_cargo" && "Tiene huella registrada, pero no cargó. El acta se guarda igual y el PDF se arma cuando vuelva la señal."}
            </div>
          </div>
        </div>
      )}

      {forma === "nadie" && (
        <div style={{ minWidth: 0 }}>
          <label htmlFor="acta-donde-estaba" style={{ ...labelStyle, display: "block" }}>¿Dónde encontraron la moto?</label>
          <textarea
            id="acta-donde-estaba"
            value={borrador.dondeEstaba}
            onChange={e => acta.cambiar({ dondeEstaba: e.target.value })}
            placeholder="Ejemplo: parqueada frente a la tienda de la calle 30, sin nadie, con la llave puesta"
            style={{ ...inputStyle, resize: "vertical", minHeight: 50 }}
          />
          <div style={{ fontSize: 12, color: "var(--muted2)", marginTop: 4, lineHeight: 1.5 }}>
            Las fotos: bastan las 5 de la moto. La de «Persona + moto» no hace falta.
          </div>
        </div>
      )}

      {forma === "otra" && (
        <div style={{ minWidth: 0 }}>
          <label htmlFor="acta-otra-persona" style={{ ...labelStyle, display: "block" }}>
            {recibe ? "Nombre de quien entregó la moto" : "Nombre de quien recibe la moto"}
          </label>
          <input
            id="acta-otra-persona"
            autoComplete="off"
            value={borrador.personaNombre}
            onChange={e => acta.cambiar({ personaNombre: e.target.value })}
            style={{ ...inputStyle, textTransform: "uppercase" }}
          />
        </div>
      )}

      {forma && forma !== "firma" && !firmaElla && (
        <div style={{ fontSize: 12, color: "var(--muted2)", background: "var(--soft2)", borderRadius: 10, padding: "8px 12px", lineHeight: 1.5 }}>
          {texto.firmaCliente}
        </div>
      )}

      {/* 5. El texto completo, para que el cliente lo lea antes de firmar */}
      <div style={{ minWidth: 0 }}>
        <button
          type="button"
          aria-expanded={leyendo}
          aria-controls="acta-texto-completo"
          onClick={() => setLeyendo(v => !v)}
          style={{ ...secondaryBtn, width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, color: "var(--text)" }}
        >
          <ChevronDown size={16} aria-hidden style={{ transform: leyendo ? "rotate(180deg)" : undefined, transition: "transform var(--t-fast, 150ms) var(--ease, ease)" }} />
          {leyendo ? "Ocultar el acta" : "Leer el acta completa"}
        </button>
        {leyendo && (
          <div id="acta-texto-completo" style={{
            marginTop: 8, padding: 12, borderRadius: 10, background: "var(--soft2)", border: "1px solid var(--line)",
            maxHeight: 280, overflowY: "auto", fontSize: 13, lineHeight: 1.5, color: "var(--text)", display: "grid", gap: 6,
          }}>
            <div style={{ fontWeight: 700 }}>{texto.titulo}</div>
            <div style={{ color: "var(--muted2)" }}>{texto.subtitulo}</div>
            <p style={{ margin: 0 }}>{texto.queSeHace}</p>
            <p style={{ margin: 0 }}>{texto.quienEstuvo}</p>
            <p style={{ margin: 0 }}>{texto.tenencia}</p>
            {texto.responsabilidad.map((r, i) => <p key={i} style={{ margin: 0 }}>{r}</p>)}
            {texto.custodia && <p style={{ margin: 0 }}>{texto.custodia}</p>}
            <p style={{ margin: 0 }}>{texto.noEsPazYSalvo}</p>
            <p style={{ margin: 0 }}>{texto.firmaCliente}</p>
            <p style={{ margin: 0 }}>{texto.firmaEmpresa}</p>
          </div>
        )}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--muted)" }}>
        <MapPin size={14} aria-hidden style={{ flexShrink: 0 }} />
        <span style={{ minWidth: 0 }}>{textoUbicacion}</span>
      </div>
    </section>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../contexts/AuthContext";
import { urlFirmada } from "../lib/storagePrivado";
import { htmlAPdfBlob, urlADataUrl } from "../utils/pdf";
import { generarHTMLActaVehiculo } from "./useDocumentos";
import { useUbicacionTelefono } from "./useUbicacionTelefono";
import {
  BORRADOR_ACTA_VACIO, contratoDeLaVezAnterior, faltaEnActa, filaNuevaActa, idNuevoActa, ultimaEntradaALaEmpresa, ultimaSalidaHaciaElCliente,
  type ActaPrevia, type BorradorActa, type ClaveLista, type DetalleActa, type FilaActa, type MotivoActa,
  type RecepcionParaActa, type RespuestaLista, type SentidoActa, type VezAnterior,
} from "../utils/actaVehiculo";

// EL ACTA DE ENTREGA Y RECIBO DENTRO DE UNA VENTANA (D-066, fase 4). La ventana que mueve la moto
// (recolección, recepción, devolución, préstamo) llama a este hook y pinta `SeccionActa`; aquí vive
// todo lo que no es pantalla: traer los datos, armar el borrador, guardar la fila y el PDF.
//
// El orden al guardar importa: primero la firma (si la base la pide, tiene que existir), después la
// fila (la base pone número, código y hora), y por último el PDF, que sale de la fila guardada. Si algo
// se corta a la mitad, el reintento usa el MISMO id: no nace otra acta, se encuentra la que quedó.

export type VentanaActa = {
  sentido: SentidoActa;
  motivo: MotivoActa;
  motoId: string;
  contratoId: string | null;
  clienteId: string | null;
  /** Solo en un préstamo: `prestamos_reemplazo.tarifa_dia`. */
  valorDiaPrestamo?: number | null;
};

/** Una foto de la recepción: el enlace guardado y, si se acaba de tomar, la foto en el teléfono. */
export type FotoActa = { label: string; url: string; dataUrl: string | null };

/** Lo que la ventana ya guardó y el acta documenta. */
export type PedidoActa = {
  recepcionId: string;
  km: number | null;
  estado: DetalleActa["estado"];
  fotos: FotoActa[];
};

export type ActaGuardada = FilaActa & { id: string; pdf_url: string | null };

export type EstadoHuella = "cargando" | "lista" | "sin_huella" | "no_cargo";

type ClienteActa = {
  nombre: string;
  cedula: string | null;
  telefono: string | null;
  whatsapp: string | null;
  huellaUrl: string | null;
  /** La acompañante registrada: al entregar la moto puede firmar ella en nombre del cliente (D-115). */
  acompanante: { nombre: string; cedula: string | null; huellaUrl: string | null } | null;
};

type DatosActa = {
  cliente: ClienteActa;
  moto: DetalleActa["moto"];
  kmEntregaContrato: number | null;
  contrato: { moto_id: string | null; fecha_entrega: string | null } | null;
  recepciones: RecepcionParaActa[];
  actas: ActaPrevia[];
};

export const COLUMNAS_ACTA =
  "id, numero, codigo, created_at, sentido, motivo, persona, persona_nombre, firmo, firma_url, huella_url, "
  + "km, km_anterior, tenencia_desde, tenencia_hasta, ubicacion, anulada_at, motivo_anulacion, detalle, pdf_url";

function mensajeDe(e: unknown, siNo: string): string {
  return e instanceof Error && e.message ? e.message : siNo;
}

/** Una foto del teléfono, achicada a lo ancho del acta (mismo tamaño que las del asistente del contrato). */
async function achicarFoto(dataUrl: string, max = 900): Promise<string> {
  const img = new Image();
  await new Promise<void>((ok, mal) => {
    img.onload = () => ok();
    img.onerror = () => mal(new Error("no se pudo leer la foto"));
    img.src = dataUrl;
  });
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.8);
}

/** Una foto ya guardada, pedida liviana (la achica Supabase) y traída como dataURL para el PDF. */
async function fotoGuardada(url: string): Promise<string | null> {
  const liviana = await urlFirmada(url, { ancho: 900 });
  return liviana ? urlADataUrl(liviana) : null;
}

async function subirArchivo(camino: string, blob: Blob, tipo: string): Promise<{ url: string | null; error: string | null }> {
  const { error } = await supabase.storage.from("documentos").upload(camino, blob, { contentType: tipo, upsert: false });
  if (error) return { url: null, error: error.message };
  return { url: supabase.storage.from("documentos").getPublicUrl(camino).data.publicUrl, error: null };
}

/** El acta de esta ventana si ya quedó guardada (por su id o, si no, la vigente de la recepción). */
async function buscarActa(id: string, recepcionId: string | null): Promise<ActaGuardada | null> {
  const porId = await supabase.from("actas_vehiculo").select(COLUMNAS_ACTA).eq("id", id).maybeSingle();
  if (porId.data) return porId.data as unknown as ActaGuardada;
  if (!recepcionId) return null;
  const porRecepcion = await supabase.from("actas_vehiculo").select(COLUMNAS_ACTA)
    .eq("recepcion_id", recepcionId).is("anulada_at", null).maybeSingle();
  return (porRecepcion.data as unknown as ActaGuardada | null) ?? null;
}

/**
 * El PDF sale de la fila guardada, con todas sus imágenes como dataURL (html2canvas pierde las que
 * van por enlace). Si falta una que el acta dice tener (la firma, la huella o una foto), no se arma
 * un PDF a medias: se avisa, y «Generar el PDF» lo vuelve a intentar.
 *
 * Fuera del hook para que la lista de actas (`ActasDelContrato`) arme el PDF de una que quedó sin él.
 * `local` = la firma y las fotos que siguen en el teléfono; `huellaLista` = la huella ya traída.
 */
export async function armarYSubirPdfActa(
  acta: ActaGuardada,
  local: { firma: string | null; fotos: FotoActa[] } | null,
  huellaLista: { url: string | null; dataUrl: string | null } | null = null,
): Promise<{ acta: ActaGuardada; aviso: string | null }> {
  if (acta.pdf_url) return { acta, aviso: null };
  const sinPdf = (motivoTexto: string) => ({ acta, aviso: `El acta quedó guardada, pero el PDF no se armó: ${motivoTexto}` });

  const deQuien = acta.persona === "acompanante" ? "de la acompañante" : "del cliente";
  const firma = acta.firmo
    ? (local?.firma ?? (acta.firma_url ? await urlADataUrl(acta.firma_url) : null))
    : null;
  if (acta.firmo && !firma) return sinPdf(`no cargó la firma ${deQuien}. Toque «Generar el PDF» cuando haya señal.`);

  let huella: string | null = null;
  if (acta.firmo && acta.huella_url) {
    huella = (huellaLista && acta.huella_url === huellaLista.url ? huellaLista.dataUrl : null) ?? await urlADataUrl(acta.huella_url);
    if (!huella) return sinPdf(`no cargó la huella ${deQuien}. Toque «Generar el PDF» cuando haya señal.`);
  }

  const fotos = await Promise.all(acta.detalle.fotos.map(async f => {
    const delTelefono = local?.fotos.find(x => x.url === f.url)?.dataUrl ?? null;
    const dataUrl = delTelefono ? await achicarFoto(delTelefono).catch(() => null) : null;
    return { label: f.label, url: dataUrl ?? await fotoGuardada(f.url) };
  }));
  if (fotos.some(f => !f.url)) return sinPdf("no cargaron todas las fotos. Toque «Generar el PDF» cuando haya señal.");

  const html = generarHTMLActaVehiculo({
    ...acta, firma_url: firma, huella_url: huella,
    detalle: { ...acta.detalle, fotos: fotos as { label: string; url: string }[] },
  });
  const blob = await htmlAPdfBlob(html, { cortesSeguros: true });
  const subida = await subirArchivo(`actas/${acta.id}/${Date.now()}-acta.pdf`, blob, "application/pdf");
  if (!subida.url) return sinPdf(`no se pudo subir (${subida.error}).`);

  const upd = await supabase.from("actas_vehiculo").update({ pdf_url: subida.url }).eq("id", acta.id).select(COLUMNAS_ACTA).single();
  if (upd.error) {
    // «El PDF del acta ya quedó guardado»: otro intento llegó primero. Vale el que quedó.
    const ya = await buscarActa(acta.id, null);
    if (ya?.pdf_url) return { acta: ya, aviso: null };
    return sinPdf(`no quedó amarrado al acta (${upd.error.message}).`);
  }
  return { acta: upd.data as unknown as ActaGuardada, aviso: null };
}

export function useActaVehiculo(ventana: VentanaActa | null) {
  const { profile } = useAuth();
  const activa = !!ventana;
  const sentido: SentidoActa = ventana?.sentido ?? "recibe";
  const motivo: MotivoActa = ventana?.motivo ?? "otro";
  const motoId = ventana?.motoId ?? null;
  const contratoId = ventana?.contratoId ?? null;
  const clienteId = ventana?.clienteId ?? null;
  const valorDiaPrestamo = ventana?.valorDiaPrestamo ?? null;

  // ── Los datos, una sola vez al abrir ─────────────────────────────────────────────────────────
  // Se leen al abrir y no se vuelven a leer: así la recepción que esta misma ventana guarda no
  // aparece como «la vez anterior» (y por si acaso, tampoco cuenta: ver `recepcionActualId`).
  const [datos, setDatos] = useState<DatosActa | null>(null);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [intentoCarga, setIntentoCarga] = useState(0);

  useEffect(() => {
    if (!motoId) return;
    let vivo = true;
    setDatos(null);
    setErrorCarga(null);
    (async () => {
      const sinFila = Promise.resolve({ data: null, error: null });
      const [cli, mot, con, rec, act] = await Promise.all([
        clienteId
          ? supabase.from("clientes")
              .select("nombre, cedula, telefono, whatsapp, autorizacion_datos_huella_url, acompanante_nombre, acompanante_cedula, acompanante_huella_url")
              .eq("id", clienteId).maybeSingle()
          : sinFila,
        supabase.from("motos").select("placa, marca, modelo, color, grupo, kilometraje_inicial").eq("id", motoId).maybeSingle(),
        contratoId ? supabase.from("contratos").select("moto_id, fecha_entrega").eq("id", contratoId).maybeSingle() : sinFila,
        supabase.from("recepciones_vehiculo")
          .select("id, moto_id, ubicacion_destino, created_at, kilometros, condicion_general, descripcion_danos")
          .eq("moto_id", motoId).order("created_at", { ascending: false }).limit(200),
        supabase.from("actas_vehiculo")
          .select("id, recepcion_id, moto_id, sentido, created_at, tenencia_desde, km, anulada_at, detalle")
          .eq("moto_id", motoId).order("created_at", { ascending: false }).limit(200),
      ]);
      if (!vivo) return;
      const fallo = [cli, mot, con, rec, act].find(r => r.error)?.error;
      if (fallo) { setErrorCarga(`No se pudieron traer los datos del acta: ${fallo.message}`); return; }
      const c = cli.data as {
        nombre: string; cedula: string | null; telefono: string | null; whatsapp: string | null; autorizacion_datos_huella_url: string | null;
        acompanante_nombre: string | null; acompanante_cedula: string | null; acompanante_huella_url: string | null;
      } | null;
      const m = mot.data as { placa: string; marca: string | null; modelo: string | null; color: string | null; grupo: string | null; kilometraje_inicial: number | null } | null;
      if (!c) { setErrorCarga("No se encontró el cliente de esta moto. Sin él no se puede hacer el acta."); return; }
      if (!m) { setErrorCarga("No se encontró la moto. Sin ella no se puede hacer el acta."); return; }
      setDatos({
        cliente: {
          nombre: c.nombre, cedula: c.cedula, telefono: c.telefono, whatsapp: c.whatsapp, huellaUrl: c.autorizacion_datos_huella_url,
          acompanante: (c.acompanante_nombre ?? "").trim().length >= 3
            ? { nombre: c.acompanante_nombre!.trim(), cedula: c.acompanante_cedula, huellaUrl: c.acompanante_huella_url }
            : null,
        },
        moto: { placa: m.placa, marca: m.marca, modelo: m.modelo, color: m.color, grupo: m.grupo },
        kmEntregaContrato: m.kilometraje_inicial ?? null,
        contrato: (con.data as DatosActa["contrato"]) ?? null,
        recepciones: (rec.data ?? []) as RecepcionParaActa[],
        actas: (act.data ?? []) as ActaPrevia[],
      });
    })().catch(e => { if (vivo) setErrorCarga(`No se pudieron traer los datos del acta: ${mensajeDe(e, "sin conexión")}`); });
    return () => { vivo = false; };
  }, [motoId, clienteId, contratoId, intentoCarga]);

  const recargar = useCallback(() => setIntentoCarga(n => n + 1), []);

  // ── La vez anterior ──────────────────────────────────────────────────────────────────────────
  const vez = useMemo((): { antes: VezAnterior | null; avisoDesde: string | null } | null => {
    if (!datos || !motoId) return null;
    const entrada = {
      motoId, contrato: contratoDeLaVezAnterior(motivo, datos.contrato), kmEntregaContrato: datos.kmEntregaContrato,
      recepciones: datos.recepciones, actas: datos.actas, recepcionActualId: null,
    };
    if (sentido === "recibe") {
      const r = ultimaSalidaHaciaElCliente(entrada);
      return { antes: r.salida, avisoDesde: r.aviso };
    }
    return { antes: ultimaEntradaALaEmpresa(entrada), avisoDesde: null };
  }, [datos, motoId, sentido, motivo]);

  // ── Lo que llena el funcionario ──────────────────────────────────────────────────────────────
  const [borrador, setBorrador] = useState<BorradorActa>(BORRADOR_ACTA_VACIO);
  const cambiarLista = useCallback((clave: ClaveLista, valor: RespuestaLista) => {
    setBorrador(b => ({ ...b, lista: { ...b.lista, [clave]: valor } }));
  }, []);
  const cambiar = useCallback((parte: Partial<Omit<BorradorActa, "lista">>) => {
    setBorrador(b => ({ ...b, ...parte }));
  }, []);

  // ── La huella del registro de quien firma, como dataURL para el PDF ──────────────────────────
  // Es la del cliente, o la de la acompañante cuando firma ella (D-115).
  const firmaAcompanante = borrador.forma === "acompanante";
  const huellaUrl = (firmaAcompanante ? datos?.cliente.acompanante?.huellaUrl : datos?.cliente.huellaUrl) ?? null;
  const [huellaDataUrl, setHuellaDataUrl] = useState<string | null>(null);
  const [estadoHuella, setEstadoHuella] = useState<EstadoHuella>("cargando");
  useEffect(() => {
    if (!datos) { setEstadoHuella("cargando"); return; }
    if (!huellaUrl) { setHuellaDataUrl(null); setEstadoHuella("sin_huella"); return; }
    let vivo = true;
    setEstadoHuella("cargando");
    urlADataUrl(huellaUrl).then(d => {
      if (!vivo) return;
      setHuellaDataUrl(d);
      setEstadoHuella(d ? "lista" : "no_cargo");
    });
    return () => { vivo = false; };
  }, [datos, huellaUrl]);

  const ubicacion = useUbicacionTelefono(activa);
  const listo = !!datos && !!vez;
  const falta = !activa ? null : errorCarga ?? (!listo ? "Cargando los datos del acta..." : faltaEnActa(sentido, borrador));

  // El id lo pone la app: la firma y el PDF van a la carpeta del acta y un reintento no crea otra.
  const idRef = useRef<string>("");
  if (!idRef.current) idRef.current = idNuevoActa();
  const firmaSubida = useRef<{ dataUrl: string; url: string } | null>(null);
  const ultimoPedido = useRef<PedidoActa | null>(null);
  const ocupado = useRef(false);

  const [guardada, setGuardada] = useState<ActaGuardada | null>(null);
  const [errorGuardar, setErrorGuardar] = useState<string | null>(null);
  const [avisoPdf, setAvisoPdf] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [generandoPdf, setGenerandoPdf] = useState(false);

  // Otra moto, o la ventana se cerró y se volvió a abrir: el acta empieza de cero, porque las
  // respuestas, la firma y el id eran de la anterior. Pasa en Motos, donde el formulario vive con la
  // pantalla, y en el préstamo, cuando se cambia la moto elegida.
  useEffect(() => {
    setBorrador(BORRADOR_ACTA_VACIO);
    setGuardada(null);
    setErrorGuardar(null);
    setAvisoPdf(null);
    idRef.current = idNuevoActa();
    firmaSubida.current = null;
    ultimoPedido.current = null;
  }, [activa, motoId]);

  const folioContrato = contratoId ? contratoId.slice(0, 8).toUpperCase() : null;
  const funcionario = profile?.nombre ?? "";

  const armarYSubirPdf = useCallback(
    (acta: ActaGuardada, local: { firma: string | null; fotos: FotoActa[] } | null) =>
      armarYSubirPdfActa(acta, local, { url: huellaUrl, dataUrl: huellaDataUrl }),
    [huellaUrl, huellaDataUrl]);

  const ejecutar = useCallback(async (p: PedidoActa): Promise<ActaGuardada | null> => {
    if (ocupado.current) return null;
    if (!datos || !vez || !motoId) { setErrorGuardar("Los datos del acta no han cargado."); return null; }
    const faltaAhora = faltaEnActa(sentido, borrador);
    if (faltaAhora) { setErrorGuardar(faltaAhora); return null; }
    ocupado.current = true;
    setGuardando(true);
    setErrorGuardar(null);
    setAvisoPdf(null);
    try {
      const id = idRef.current;

      // 1. La firma, una sola vez por trazo: el reintento reusa la que ya subió.
      let firmaUrl: string | null = null;
      if ((borrador.forma === "firma" || borrador.forma === "acompanante") && borrador.firma) {
        if (firmaSubida.current?.dataUrl === borrador.firma) {
          firmaUrl = firmaSubida.current.url;
        } else {
          const blob = await (await fetch(borrador.firma)).blob();
          const subida = await subirArchivo(`actas/${id}/${Date.now()}-firma.png`, blob, "image/png");
          if (!subida.url) {
            setErrorGuardar(`No se pudo subir la firma ${borrador.forma === "acompanante" ? "de la acompañante" : "del cliente"}: ${subida.error}`);
            return null;
          }
          firmaUrl = subida.url;
          firmaSubida.current = { dataUrl: borrador.firma, url: subida.url };
        }
      }

      // 2. La fila. Si falla, puede ser que un intento anterior sí haya quedado: se busca antes de rendirse.
      const fila = filaNuevaActa({
        id, sentido, motivo, recepcionId: p.recepcionId, motoId, contratoId, clienteId,
        borrador, firmaUrl, huellaRegistroUrl: datos.cliente.huellaUrl, acompanante: datos.cliente.acompanante, km: p.km,
        antes: vez.antes, avisoDesde: vez.avisoDesde, ubicacion: ubicacion.ubicacion,
        cliente: { nombre: datos.cliente.nombre, cedula: datos.cliente.cedula, telefono: datos.cliente.telefono },
        moto: datos.moto, folioContrato, funcionario, estado: p.estado,
        fotos: p.fotos.map(f => ({ label: f.label, url: f.url })), valorDiaPrestamo,
      });
      let acta: ActaGuardada;
      const ins = await supabase.from("actas_vehiculo").insert(fila).select(COLUMNAS_ACTA).single();
      if (ins.error) {
        const ya = await buscarActa(id, p.recepcionId);
        if (!ya) { setErrorGuardar(`No se pudo guardar el acta: ${ins.error.message}`); return null; }
        acta = ya;
      } else {
        acta = ins.data as unknown as ActaGuardada;
      }
      setGuardada(acta);

      // 3. El PDF. Si no sale, el acta ya vale: se avisa y se puede volver a intentar.
      setGenerandoPdf(true);
      try {
        const r = await armarYSubirPdf(acta, { firma: borrador.firma, fotos: p.fotos });
        setGuardada(r.acta);
        setAvisoPdf(r.aviso);
        return r.acta;
      } catch (e) {
        setAvisoPdf(`El acta quedó guardada, pero el PDF no se armó: ${mensajeDe(e, "falló al armarlo")}.`);
        return acta;
      } finally {
        setGenerandoPdf(false);
      }
    } catch (e) {
      setErrorGuardar(`No se pudo guardar el acta: ${mensajeDe(e, "sin conexión")}.`);
      return null;
    } finally {
      ocupado.current = false;
      setGuardando(false);
    }
  }, [datos, vez, motoId, sentido, motivo, borrador, contratoId, clienteId, ubicacion.ubicacion, folioContrato, funcionario, valorDiaPrestamo, armarYSubirPdf]);

  /** Guarda el acta de la recepción que la ventana acaba de registrar. */
  const guardar = useCallback((p: PedidoActa) => {
    ultimoPedido.current = p;
    return ejecutar(p);
  }, [ejecutar]);

  /** Vuelve a intentar con lo mismo, después de un corte. */
  const reintentar = useCallback(() => {
    if (!ultimoPedido.current) return Promise.resolve(null);
    return ejecutar(ultimoPedido.current);
  }, [ejecutar]);

  /** Para cuando el acta quedó guardada sin PDF. */
  const generarPdf = useCallback(async () => {
    if (!guardada || guardada.pdf_url || ocupado.current) return;
    ocupado.current = true;
    setGenerandoPdf(true);
    setAvisoPdf(null);
    try {
      const local = ultimoPedido.current ? { firma: borrador.firma, fotos: ultimoPedido.current.fotos } : null;
      const r = await armarYSubirPdf(guardada, local);
      setGuardada(r.acta);
      setAvisoPdf(r.aviso);
    } catch (e) {
      setAvisoPdf(`El PDF no se armó: ${mensajeDe(e, "falló al armarlo")}.`);
    } finally {
      ocupado.current = false;
      setGenerandoPdf(false);
    }
  }, [guardada, borrador.firma, armarYSubirPdf]);

  return {
    activa, listo, errorCarga, recargar,
    sentido, motivo, valorDiaPrestamo, folioContrato, funcionario,
    cliente: datos?.cliente ?? null,
    moto: datos?.moto ?? null,
    vez,
    huella: { url: huellaUrl, dataUrl: huellaDataUrl, estado: estadoHuella },
    ubicacion,
    borrador, cambiarLista, cambiar,
    /** «No había nadie»: la foto de la persona no hace falta, bastan 5 (D-115). */
    sinFotoDePersona: activa && borrador.forma === "nadie",
    falta,
    guardar, reintentar, generarPdf,
    guardada, errorGuardar, avisoPdf, guardando, generandoPdf,
  };
}

export type ActaVentana = ReturnType<typeof useActaVehiculo>;

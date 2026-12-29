import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase";
import { hoyISO } from "../utils/fecha";
import type { GestionNomina, CierreAnterior } from "../utils/nominaCobradores";

/**
 * Las semanas de nómina YA PAGADAS (mig 120).
 *
 * Por qué existe: la nómina se recalcula cada vez que se abre la pantalla, así que un pago que
 * entre mañana puede mover una semana que ya se pagó. El cierre CONGELA las cifras y guarda la
 * firma del cobrador y la foto del desprendible — es el respaldo de que ese pago se hizo.
 */
export type NominaCierre = {
  id: string;
  semana_lunes: string;
  subadmin_id: string | null;
  cobrador_nombre: string;
  total: number;
  renglones: GestionNomina[];
  totales_grupo: Array<{ grupo: string; total: number }>;
  firma_url: string | null;
  foto_url: string | null;
  /** Firmó el desprendible en papel (mig 246, D-116): la constancia es la foto. */
  firmado_en_papel?: boolean;
  /** Cuánto decía el papel firmado. `total` es la cifra de la app: las dos quedan para comparar. */
  total_papel?: number | null;
  observacion: string | null;
  cerrado_por: string | null;
  created_at: string;
};

/**
 * Sube un dataURL (firma o foto) al bucket `documentos` y devuelve su URL pública.
 *
 * Devuelve el error en vez de tragárselo: un cierre NO se puede editar ni borrar después, así que
 * si la firma no sube y guardáramos igual, ese pago quedaría para siempre sin la constancia de
 * que el cobrador recibió — y sin forma de repararlo.
 */
export async function subir(dataUrl: string, ruta: string): Promise<{ url: string | null; error: string | null }> {
  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const { error } = await supabase.storage.from("documentos").upload(ruta, blob, {
      contentType: blob.type || "image/png",
      upsert: true,
    });
    if (error) return { url: null, error: error.message };
    return { url: supabase.storage.from("documentos").getPublicUrl(ruta).data.publicUrl, error: null };
  } catch (e) {
    return { url: null, error: e instanceof Error ? e.message : "no se pudo subir la imagen" };
  }
}

const SIN_CIERRES: NominaCierre[] = [];

export type CierreCorto = Pick<NominaCierre, "id" | "semana_lunes" | "subadmin_id" | "total" | "created_at">;
const SIN_CORTOS: CierreCorto[] = [];

/** Qué cobradores quedaron pagados en la app en VARIAS semanas (las semanas de cada cobrador, en
 *  Equipo). Solo lo necesario para decir "pagada" o "no registrada": las cifras congeladas de cada
 *  semana las sigue trayendo `useNominaCierres` al abrir esa semana. */
export function useCierresDeSemanas(semanas: string[], activo: boolean, intento = 0) {
  const clave = `${semanas.join(",")}|${intento}`;
  const [traido, setTraido] = useState<{ clave: string; cierres: CierreCorto[]; error: boolean } | null>(null);
  useEffect(() => {
    if (!activo || semanas.length === 0) return;
    let vivo = true;
    void supabase.from("nomina_cierres").select("id, semana_lunes, subadmin_id, total, created_at").in("semana_lunes", semanas)
      .then(({ data, error }) => { if (vivo) setTraido({ clave, cierres: (data ?? []) as CierreCorto[], error: !!error }); });
    return () => { vivo = false; };
  }, [clave, activo]); // eslint-disable-line react-hooks/exhaustive-deps
  const vigente = traido?.clave === clave ? traido : null;
  return { cierres: vigente?.cierres ?? SIN_CORTOS, cargando: activo && semanas.length > 0 && !vigente, error: !!vigente?.error };
}

const SIN_ANTERIORES: CierreAnterior[] = [];

/**
 * Los renglones de las semanas ya cerradas entre `desde` (incluido) y `hasta` (sin incluir), para el
 * CANDADO de la nómina (D-122): una semana que ya se le pagó al supervisor no se le vuelve a pagar.
 * Solo trae la semana y los renglones; cada semana pesa unos 70 KB.
 */
export function useRenglonesCerrados(desde: string, hasta: string, activo: boolean, intento = 0) {
  const clave = `${desde}|${hasta}|${intento}`;
  const [traido, setTraido] = useState<{ clave: string; cierres: CierreAnterior[]; error: boolean } | null>(null);
  const vacio = desde >= hasta;
  useEffect(() => {
    if (!activo || vacio) return;
    let vivo = true;
    void supabase.from("nomina_cierres").select("semana_lunes, renglones").gte("semana_lunes", desde).lt("semana_lunes", hasta)
      .then(({ data, error }) => { if (vivo) setTraido({ clave, cierres: (data ?? []) as CierreAnterior[], error: !!error }); });
    return () => { vivo = false; };
  }, [clave, activo]); // eslint-disable-line react-hooks/exhaustive-deps
  const vigente = traido?.clave === clave ? traido : null;
  return { cierres: vacio ? SIN_ANTERIORES : vigente?.cierres ?? SIN_ANTERIORES, cargando: activo && !vacio && !vigente, error: !vacio && !!vigente?.error };
}

export function useNominaCierres(semanaLunes: string, activo: boolean) {
  // Lo traído se marca con su semana (2-oct). Antes, al pasar de semana se seguían viendo los cierres
  // de la anterior hasta que llegaba la respuesta (salía "Pagado" con el total de otra semana), y si
  // dos respuestas llegaban en desorden la vieja pisaba a la nueva y el error quedaba fijo.
  const [traido, setTraido] = useState<{ semana: string; cierres: NominaCierre[]; error: boolean } | null>(null);
  const pedido = useRef(0);

  const recargar = useCallback(async () => {
    if (!activo) return;
    const mio = ++pedido.current;
    const { data, error } = await supabase
      .from("nomina_cierres").select("*").eq("semana_lunes", semanaLunes);
    if (mio !== pedido.current) return;   // llegó tarde: ya se pidió otra semana
    setTraido({ semana: semanaLunes, cierres: (data ?? []) as NominaCierre[], error: !!error });
  }, [semanaLunes, activo]);

  const vigente = traido?.semana === semanaLunes ? traido : null;
  const cierres = vigente?.cierres ?? SIN_CIERRES;
  const cargando = activo && !vigente;

  useEffect(() => { void recargar(); }, [recargar]);

  /**
   * Cierra la semana de UN cobrador. Congela sus cifras y guarda firma y foto.
   * Devuelve `error` con el mensaje si algo falla — nada de fallar en silencio con plata.
   */
  const cerrarSemana = useCallback(async (opts: {
    semanaLunes: string;
    subadminId: string | null;
    cobradorNombre: string;
    total: number;
    renglones: GestionNomina[];
    totalesGrupo: Array<{ grupo: string; total: number }>;
    firmaDataUrl?: string | null;
    fotoDataUrl?: string | null;
    /** Firmó en papel (D-116): la foto es obligatoria y se guarda cuánto decía el papel. */
    firmadoEnPapel?: boolean;
    totalPapel?: number | null;
    observacion?: string;
    cerradoPor: string | null;
  }): Promise<{ error: string | null }> => {
    if (opts.firmadoEnPapel && (!opts.fotoDataUrl || opts.totalPapel == null)) {
      return { error: "Firmó en papel: falta la foto del papel o cuánto dice." };
    }
    const base = `nomina/${opts.semanaLunes}/${opts.subadminId ?? "sin-cobrador"}`;

    // Primero las imágenes. Si alguna falla, NO se cierra nada: mejor que el funcionario vuelva a
    // firmar hoy, a que quede un pago sin respaldo que ya no se puede corregir.
    let firma_url: string | null = null;
    let foto_url: string | null = null;
    if (opts.firmaDataUrl) {
      const r = await subir(opts.firmaDataUrl, `${base}/firma.png`);
      if (r.error) return { error: `No se pudo guardar la firma (${r.error}). No se cerró la semana — vuelve a intentar.` };
      firma_url = r.url;
    }
    if (opts.fotoDataUrl) {
      const r = await subir(opts.fotoDataUrl, `${base}/desprendible.jpg`);
      if (r.error) return { error: `No se pudo guardar la foto del desprendible (${r.error}). No se cerró la semana — vuelve a intentar.` };
      foto_url = r.url;
    }

    const { error } = await supabase.from("nomina_cierres").insert({
      semana_lunes: opts.semanaLunes,
      subadmin_id: opts.subadminId,
      cobrador_nombre: opts.cobradorNombre,
      total: opts.total,
      renglones: opts.renglones,
      totales_grupo: opts.totalesGrupo,
      firma_url, foto_url,
      // Solo cuando firmó en papel: así el cierre con firma en pantalla guarda lo mismo de siempre.
      ...(opts.firmadoEnPapel ? { firmado_en_papel: true, total_papel: opts.totalPapel } : {}),
      observacion: opts.observacion?.trim() || null,
      cerrado_por: opts.cerradoPor || null,   // "" no es un uuid: reventaría con un error críptico
    });
    if (error) {
      // El candado de la BD: una semana se cierra UNA vez por cobrador.
      if (error.code === "23505") return { error: "Esa semana ya está cerrada para este cobrador." };
      return { error: error.message };
    }
    await recargar();
    return { error: null };
  }, [recargar]);

  /** El cierre de un cobrador en esta semana, si ya está pagada. */
  const cierreDe = useCallback(
    (subadminId: string | null) => cierres.find(c => c.subadmin_id === subadminId && c.semana_lunes === semanaLunes) ?? null,
    [cierres, semanaLunes],
  );

  return { cierres, cargando, error: !!vigente?.error, cerrarSemana, cierreDe, recargar, hoy: hoyISO() };
}

import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import type { HojaDanos, PagaDano } from "../utils/tallerDanos";

/**
 * La hoja de daños de una orden de taller (mig 230, D-100). Todo pasa por funciones de la base:
 * el auxiliar no puede leer ni escribir las tablas, y la base decide quién anota.
 *
 * `version` sirve para volver a pedirla cuando la orden cambió por otro lado (la lista del taller
 * se entera por tiempo real; la hoja, por esta llave).
 */
export function useHojaDanos(tallerId: string | null, version = "") {
  const [hoja, setHoja] = useState<HojaDanos | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const recargar = useCallback(async () => {
    if (!tallerId) { setHoja(null); setError(null); return; }
    setCargando(true);
    const { data, error: err } = await supabase.rpc("taller_hoja_danos", { p_taller: tallerId });
    if (err) { setError(err.message); setHoja(null); }
    else { setError(null); setHoja(data as HojaDanos); }
    setCargando(false);
  }, [tallerId]);

  useEffect(() => { recargar(); }, [recargar, version]);

  async function llamar(fn: string, args: Record<string, unknown>): Promise<{ error: string | null; data?: unknown }> {
    const { data, error: err } = await supabase.rpc(fn, args);
    if (err) return { error: err.message };
    await recargar();
    return { error: null, data };
  }

  return {
    hoja, cargando, error, recargar,
    anotar: (descripcion: string, monto: number, paga: PagaDano, fotoUrl: string | null) =>
      llamar("taller_anotar_dano", { p_taller: tallerId, p_descripcion: descripcion, p_monto: monto, p_paga: paga, p_foto_url: fotoUrl }),
    quitar: (danoId: string) => llamar("taller_quitar_dano", { p_dano: danoId }),
    guardarNota: (nota: string) => llamar("taller_nota_danos", { p_taller: tallerId, p_nota: nota }),
    marcarLista: (tipo: "salir" | "liquidar") =>
      llamar(tipo === "salir" ? "taller_lista_para_salir" : "taller_lista_para_liquidar", { p_taller: tallerId }),
  };
}

export type ControlHojaDanos = ReturnType<typeof useHojaDanos>;

/**
 * Sube la foto de un daño a `taller/<orden>/danos/` (la única carpeta del taller donde el auxiliar
 * puede subir, mig 230). Nombre único y SIN reemplazar: el auxiliar no tiene permiso de cambiar
 * archivos, y así una foto nunca pisa otra.
 */
export async function subirFotoDano(tallerId: string, dataUrl: string): Promise<{ url: string | null; error: string | null }> {
  const blob = await (await fetch(dataUrl)).blob();
  const path = `taller/${tallerId}/danos/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await supabase.storage.from("documentos").upload(path, blob, { contentType: "image/jpeg", upsert: false });
  if (error) return { url: null, error: error.message };
  return { url: supabase.storage.from("documentos").getPublicUrl(path).data.publicUrl, error: null };
}

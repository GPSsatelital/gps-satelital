import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { soloDigitos } from "../utils/edad";

// AUTORIZACIONES DE EDAD (D-099, 4-dic-2026, mig 236). El administrador principal autoriza una
// cédula, con motivo, para que entre alguien de 18 a 21 años. Una por cédula; nadie las edita ni
// las borra (son el rastro de quién dejó entrar a quién y por qué).
//
// Quién las lee: ADMIN_PRINCIPAL, ADMIN y SECRETARIA, los que registran y hacen contratos. Para
// los demás la lista llega vacía, y eso es lo seguro: sin autorización a la vista nadie pasa, y
// la base frena igual. Mientras la mig 236 no esté corrida, también llega vacía y nada cambia.

export type ExcepcionEdad = {
  cedula: string;
  nombre: string;
  motivo: string;
  autorizada_por_nombre: string | null;
  created_at: string;
};

const COLUMNAS = "cedula, nombre, motivo, autorizada_por_nombre, created_at";

async function leerTodas(): Promise<Map<string, ExcepcionEdad>> {
  const { data, error } = await supabase.from("excepciones_edad").select(COLUMNAS);
  const mapa = new Map<string, ExcepcionEdad>();
  if (error) return mapa;
  for (const fila of (data ?? []) as ExcepcionEdad[]) mapa.set(fila.cedula, fila);
  return mapa;
}

export function useExcepcionesEdad() {
  const [porCedula, setPorCedula] = useState<Map<string, ExcepcionEdad>>(new Map());

  useEffect(() => {
    let vivo = true;
    leerTodas().then(m => { if (vivo) setPorCedula(m); });
    return () => { vivo = false; };
  }, []);

  /** Vuelve a leer de la base y devuelve lo fresco: el administrador pudo autorizar hace un momento
   *  desde otro aparato, mientras la secretaria tenía el formulario abierto. */
  const recargar = useCallback(async () => {
    const m = await leerTodas();
    setPorCedula(m);
    return m;
  }, []);

  const de = useCallback(
    (cedula: string | null | undefined) => porCedula.get(soloDigitos(cedula)) ?? null,
    [porCedula],
  );

  async function autorizar(datos: { cedula: string; nombre: string; motivo: string }) {
    const cedula = soloDigitos(datos.cedula);
    const { error } = await supabase.from("excepciones_edad").insert({
      cedula,
      nombre: datos.nombre.trim().toUpperCase(),
      motivo: datos.motivo.trim(),
    });
    if (error) {
      if (error.code === "23505") return { error: "Esa cédula ya tiene autorización." };
      return { error: error.message };
    }
    await recargar();
    return { error: null };
  }

  return { porCedula, de, recargar, autorizar };
}

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import type { NotaDeuda } from "../utils/historiaDeudas";

// Las noticas de las deudas (`contratos_auditoria`, campos «Deuda: …» y «Deuda ELIMINADA») y los
// nombres de quién las escribió, para la pestaña Deudas.
//
// Quién las lee (mig 231, decisión del dueño 1-dic): cada quien las de las deudas que ya ve. Los
// nombres salen de `nombres_equipo()` porque la RLS de `profiles` solo deja leer perfiles ajenos
// al ADMIN y al ADMIN_PRINCIPAL.
//
// Mientras la mig 231 no esté corrida en la base, esto sigue funcionando como antes: sin
// `deuda_id` (todas las noticas viejas van a «cambios de antes») y con los nombres que la RLS deje
// leer. No rompe la pantalla.

const COLUMNAS = "id, contrato_id, campo, valor_anterior, valor_nuevo, created_at, editado_por";

/** `recargar` cambia cada vez que cambian las deudas, para que la notica nueva aparezca al guardar. */
export function useNotasDeudas(contratoIds: string[], recargar: string) {
  const [notas, setNotas] = useState<NotaDeuda[]>([]);
  const [cargando, setCargando] = useState(false);
  const clave = [...contratoIds].sort().join(",");

  useEffect(() => {
    const ids = clave ? clave.split(",") : [];
    if (ids.length === 0) { setNotas([]); return; }
    let vivo = true;
    setCargando(true);
    (async () => {
      const consulta = (columnas: string) => supabase
        .from("contratos_auditoria")
        .select(columnas)
        .in("contrato_id", ids)
        .like("campo", "Deuda%")
        .order("created_at", { ascending: false });

      let filas: NotaDeuda[] = [];
      const conDeuda = await consulta(`${COLUMNAS}, deuda_id`);
      if (!conDeuda.error) {
        filas = (conDeuda.data ?? []) as unknown as NotaDeuda[];
      } else {
        const sin = await consulta(COLUMNAS);
        filas = ((sin.data ?? []) as unknown as Omit<NotaDeuda, "deuda_id">[]).map(n => ({ ...n, deuda_id: null }));
      }
      if (!vivo) return;
      setNotas(filas);
      setCargando(false);
    })();
    return () => { vivo = false; };
  }, [clave, recargar]);

  return { notas, cargando };
}

/** Los nombres de estas personas (quien anotó o cambió). Los que ya están no se vuelven a pedir. */
export function useNombresEquipo(ids: (string | null)[]) {
  const [nombres, setNombres] = useState<Record<string, string>>({});
  const faltan = [...new Set(ids.filter((x): x is string => !!x))].filter(id => !(id in nombres)).sort();
  const clave = faltan.join(",");

  useEffect(() => {
    if (!clave) return;
    let vivo = true;
    const pedir = clave.split(",");
    (async () => {
      let filas: { id: string; nombre: string }[] = [];
      const r = await supabase.rpc("nombres_equipo", { p_ids: pedir });
      if (!r.error) {
        filas = (r.data ?? []) as { id: string; nombre: string }[];
      } else {
        const p = await supabase.from("profiles").select("id, nombre").in("id", pedir);
        filas = (p.data ?? []) as { id: string; nombre: string }[];
      }
      if (!vivo) return;
      setNombres(prev => {
        const sig = { ...prev };
        // Los que no vinieron quedan en "" para no pedirlos otra vez en cada pintada.
        for (const id of pedir) sig[id] = filas.find(f => f.id === id)?.nombre ?? "";
        return sig;
      });
    })();
    return () => { vivo = false; };
  }, [clave]);

  return (id: string | null): string | null => (id && nombres[id] ? nombres[id] : null);
}

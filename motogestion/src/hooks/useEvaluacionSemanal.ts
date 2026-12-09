import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

// La evaluación semanal de los supervisores (migs 224 y 229). Las cuentas las hace la base, desde las
// fotos de cada noche (`cartera_del_dia`); acá solo se piden. Solo ADMIN_PRINCIPAL y ADMIN (D-093):
// la base rechaza a cualquier otro rol. Se trae también la semana anterior, para las flechas.

export type SemanaEvaluacion = { lunes: string; corte: string; completa: boolean };

export type FilaEvaluacion = {
  id: string | null;
  nombre: string;
  rol: string | null;
  asig: number; calle: number; guard: number;
  base: number; comp: number; parc: number; nop: number;
  inmov: number; siguen: number; ant: number; reent: number;
  /** Solo se sabe en la semana en curso: el sistema no anota cuándo se confirma cada pago. */
  pend: number | null;
  liq: number; ref: number; vis: number; term: number;
  plata: number; recoger: number;
  rec_pas: number; rec_rec: number; rec_pag: number; rec_plazo: number; rec_no: number; rec_otro: number;
  rec_plata: number; rec_b1: number; rec_b2: number; rec_b3: number; rec_b4: number;
};

export type Evaluacion = {
  lunes: string; domingo: string; corte: string;
  completa: boolean; en_curso: boolean; meta: number;
  supervisores: FilaEvaluacion[];
  inmovilizadas: Array<{ fecha: string; placa: string; sup: string | null; sigue: boolean }>;
  reentregas: Array<{ fecha: string; placa: string; sup: string | null; debia: number | null; debe: number | null }>;
  liquidaciones: Array<{ numero: string | number; fecha: string; placa: string | null; sup: string | null }>;
  referidos: Array<{ fecha: string; placa: string | null; sup: string | null }>;
  no_recogidas: Array<{ placa: string; sup: string | null; dias_mora: number | null; debe: number | null }>;
};

const NUMEROS = ["asig", "calle", "guard", "base", "comp", "parc", "nop", "inmov", "siguen", "ant", "reent", "liq", "ref", "vis", "term",
  "plata", "recoger", "rec_pas", "rec_rec", "rec_pag", "rec_plazo", "rec_no", "rec_otro", "rec_plata", "rec_b1", "rec_b2", "rec_b3", "rec_b4"] as const;
const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));

function limpiar(r: Evaluacion): Evaluacion {
  return {
    ...r,
    meta: Number(r.meta ?? 90),
    supervisores: (r.supervisores ?? []).map(s => {
      const f = { ...s } as FilaEvaluacion;
      for (const k of NUMEROS) f[k] = Number(s[k] ?? 0);
      f.pend = num(s.pend);
      return f;
    }),
    inmovilizadas: r.inmovilizadas ?? [],
    reentregas: (r.reentregas ?? []).map(x => ({ ...x, debia: num(x.debia), debe: num(x.debe) })),
    liquidaciones: r.liquidaciones ?? [],
    referidos: r.referidos ?? [],
    no_recogidas: (r.no_recogidas ?? []).map(x => ({ ...x, dias_mora: num(x.dias_mora), debe: num(x.debe) })),
  };
}

export const lunesAnterior = (lunes: string) => {
  const d = new Date(lunes + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() - 7);
  return d.toISOString().slice(0, 10);
};

async function traerSemana(lunes: string): Promise<Evaluacion | null | "error"> {
  const { data, error } = await supabase.rpc("evaluacion_semana", { p_lunes: lunes });
  if (error) return "error";
  return data ? limpiar(data as Evaluacion) : null;
}

export function useEvaluacionSemanal(activo: boolean, lunes: string | null) {
  const [semanas, setSemanas] = useState<SemanaEvaluacion[] | null>(null);
  const [errorSemanas, setErrorSemanas] = useState(false);
  const [intento, setIntento] = useState(0);
  // Lo que llega se marca con el lunes que se pidió: al cambiar de semana, lo de la anterior deja de
  // valer en ese instante, en vez de quedarse en pantalla con el título de la nueva.
  const [traido, setTraido] = useState<{ lunes: string; actual: Evaluacion | null; anterior: Evaluacion | null; error: boolean } | null>(null);

  useEffect(() => {
    if (!activo) return;
    let vivo = true;
    setErrorSemanas(false);
    supabase.rpc("evaluacion_semanas").then(({ data, error }) => {
      if (!vivo) return;
      if (error) { setErrorSemanas(true); return; }
      setSemanas(((data ?? []) as SemanaEvaluacion[]).map(s => ({ lunes: String(s.lunes), corte: String(s.corte), completa: !!s.completa })));
    });
    return () => { vivo = false; };
  }, [activo, intento]);

  useEffect(() => {
    if (!activo || !lunes) return;
    let vivo = true;
    const previo = lunesAnterior(lunes);
    const hayPrevio = !!semanas?.some(s => s.lunes === previo);
    Promise.all([traerSemana(lunes), hayPrevio ? traerSemana(previo) : Promise.resolve(null)]).then(([a, b]) => {
      if (!vivo) return;
      setTraido({
        lunes,
        actual: a === "error" ? null : a,
        // Si la anterior falla, la semana se muestra igual, solo sin flechas.
        anterior: b === "error" ? null : b,
        error: a === "error",
      });
    });
    return () => { vivo = false; };
  }, [activo, lunes, semanas, intento]);

  const vigente = !!lunes && traido?.lunes === lunes;
  return {
    semanas,
    actual: vigente ? traido!.actual : null,
    anterior: vigente ? traido!.anterior : null,
    cargando: (!semanas && !errorSemanas) || (!!lunes && !vigente),
    error: errorSemanas || (vigente && traido!.error),
    reintentar: () => setIntento(i => i + 1),
  };
}

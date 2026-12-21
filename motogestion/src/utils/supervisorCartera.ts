// Filtro de Cartera por supervisor (D-118, 21-dic-2026).
// El supervisor de un contrato es el que tiene a cargo SU moto (`motos.subadmin_id`): el mismo ancla
// que usa `useScope()` para mostrarle al SUBADMIN solo lo suyo. Así, el ADMIN que elige a BRANDON ve
// la misma Cartera que ve BRANDON. Contrato sin moto o moto sin supervisor → «Sin supervisor».

export const SIN_SUPERVISOR = "__none__";

type MotoConSupervisor = { subadmin_id?: string | null };

export function supervisorDelContrato(
  motoId: string | null | undefined,
  motoPorId: Map<string, MotoConSupervisor>,
): string {
  const moto = motoId ? motoPorId.get(motoId) : undefined;
  return moto?.subadmin_id || SIN_SUPERVISOR;
}

export type OpcionSupervisor = { id: string; nombre: string; cuenta: number };

/** Las opciones de la lista: solo quien tiene contratos en Cartera, por nombre, con su cuenta, y
 *  «Sin supervisor» al final. Si el filtro puesto no está (llegó desde Reportes con alguien que hoy
 *  no tiene contratos), se agrega con 0 para que la lista no muestre otro nombre del que se ve. */
export function opcionesSupervisor(
  contratos: { moto_id?: string | null }[],
  motoPorId: Map<string, MotoConSupervisor>,
  nombreDe: (id: string) => string | null,
  filtroPuesto: string | null = null,
): OpcionSupervisor[] {
  const cuenta = new Map<string, number>();
  for (const c of contratos) {
    const id = supervisorDelContrato(c.moto_id, motoPorId);
    cuenta.set(id, (cuenta.get(id) ?? 0) + 1);
  }
  if (filtroPuesto && !cuenta.has(filtroPuesto)) cuenta.set(filtroPuesto, 0);
  const conNombre = [...cuenta.entries()]
    .filter(([id]) => id !== SIN_SUPERVISOR)
    .map(([id, n]) => ({ id, nombre: (nombreDe(id) ?? "Supervisor").toUpperCase(), cuenta: n }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  const sinSupervisor = cuenta.get(SIN_SUPERVISOR);
  return sinSupervisor != null
    ? [...conNombre, { id: SIN_SUPERVISOR, nombre: "Sin supervisor", cuenta: sinSupervisor }]
    : conNombre;
}

/** El nombre que se muestra en la franja: en mayúscula, o «Sin supervisor». */
export function nombreDelFiltro(filtro: string, nombreDe: (id: string) => string | null): string {
  if (filtro === SIN_SUPERVISOR) return "Sin supervisor";
  return (nombreDe(filtro) ?? "Supervisor").toUpperCase();
}

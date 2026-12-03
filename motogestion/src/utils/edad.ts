// EDAD DEL CLIENTE (D-098, 3-dic-2026). Regla del dueño: para ingresar, el cliente debe tener
// 22 años o más. Solo el cliente: la acompañante no tiene mínimo ni se le pide la fecha.
//
// La edad NO se guarda: se calcula cada vez desde `clientes.fecha_nacimiento`, así nunca queda
// vieja. Espejo exacto en SQL: `public.edad_en_anios()` y `public.problema_edad_ingreso()`
// (mig 233). Si se toca una cuenta, se toca la otra.
//
// Se trabaja con el texto "AAAA-MM-DD" y no con `new Date("AAAA-MM-DD")`: esa forma se lee como
// medianoche en UTC, que en Colombia es el día anterior a las 7 de la noche.

export const EDAD_MINIMA = 22;
/** Más que esto es un error de dedo (el año 0199 en vez de 1999), no una persona. */
export const EDAD_MAXIMA_CREIBLE = 100;

type Partes = { a: number; m: number; d: number };

function partes(iso: string | null | undefined): Partes | null {
  const t = /^(\d{4})-(\d{2})-(\d{2})$/.exec((iso ?? "").trim());
  if (!t) return null;
  const a = Number(t[1]), m = Number(t[2]), d = Number(t[3]);
  // El 30 de febrero no existe: Date.UTC lo corre al 2 de marzo y así se nota.
  const f = new Date(Date.UTC(a, m - 1, d));
  if (f.getUTCFullYear() !== a || f.getUTCMonth() !== m - 1 || f.getUTCDate() !== d) return null;
  return { a, m, d };
}

const dos = (n: number) => String(n).padStart(2, "0");
const esBisiesto = (a: number) => (a % 4 === 0 && a % 100 !== 0) || a % 400 === 0;

/** Años cumplidos a la fecha `hoy`. El nacido un 29 de febrero cumple el 1 de marzo en los años
 *  que no son bisiestos (igual que la cuenta de la base). */
export function edadEnAnios(nacimiento: string | null | undefined, hoy: string): number | null {
  const n = partes(nacimiento), h = partes(hoy);
  if (!n || !h) return null;
  const yaCumplio = h.m * 100 + h.d >= n.m * 100 + n.d;
  return h.a - n.a - (yaCumplio ? 0 : 1);
}

/** El día en que cumple `anios`, como "AAAA-MM-DD". */
export function fechaEnQueCumple(nacimiento: string, anios: number): string | null {
  const n = partes(nacimiento);
  if (!n) return null;
  const a = n.a + anios;
  if (n.m === 2 && n.d === 29 && !esBisiesto(a)) return `${a}-03-01`;
  return `${a}-${dos(n.m)}-${dos(n.d)}`;
}

/** "AAAA-MM-DD" → "15/03/1997", sin pasar por Date (no se corre de día). */
export function fechaDMA(iso: string): string {
  const n = partes(iso);
  return n ? `${dos(n.d)}/${dos(n.m)}/${n.a}` : iso;
}

/**
 * Qué tiene de malo la fecha de nacimiento, o null si está bien.
 *  - "ingreso": lo que se exige para ENTRAR (registrar, hacer el contrato, recibir una cesión):
 *    obligatoria, creíble y de 22 años o más.
 *  - "dato": editar a un cliente que ya estaba. Puede quedar vacía y no hay mínimo, pero si se
 *    escribe tiene que ser creíble.
 */
export function problemaNacimiento(
  nacimiento: string | null | undefined, hoy: string, modo: "ingreso" | "dato",
): string | null {
  const vacia = !(nacimiento ?? "").trim();
  if (vacia) return modo === "ingreso" ? "Falta la fecha de nacimiento (está en la cédula)." : null;
  const edad = edadEnAnios(nacimiento, hoy);
  if (edad === null) return "La fecha de nacimiento no es válida.";
  if ((nacimiento as string) > hoy) return "La fecha de nacimiento no puede ser después de hoy.";
  if (edad > EDAD_MAXIMA_CREIBLE) return `Revise la fecha de nacimiento: daría ${edad} años.`;
  if (modo === "ingreso" && edad < EDAD_MINIMA) {
    const cumple = fechaEnQueCumple(nacimiento as string, EDAD_MINIMA);
    return `Tiene ${edad} ${edad === 1 ? "año" : "años"}: el mínimo es ${EDAD_MINIMA}.`
      + (cumple ? ` Cumple ${EDAD_MINIMA} el ${fechaDMA(cumple)}.` : "");
  }
  return null;
}

/** Lo que se muestra en el panel y en la ficha: "29 años · nació 15/03/1997" o "Sin dato". */
export function textoEdad(nacimiento: string | null | undefined, hoy: string): string {
  const edad = edadEnAnios(nacimiento, hoy);
  if (edad === null || edad < 0) return "Sin dato";
  return `${edad} ${edad === 1 ? "año" : "años"} · nació ${fechaDMA(nacimiento as string)}`;
}

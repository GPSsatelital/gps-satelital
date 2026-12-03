import { createTableStore } from "./createTableStore";
import type { PrestamoReemplazo } from "./usePrestamos";

// Los préstamos de reemplazo para las pantallas que solo MUESTRAN quién anda en una moto prestada
// (marca en listas y fichas, buscador). Almacén compartido: una sola carga y un solo canal en vivo
// para toda la app, en vez de uno por pantalla. Prestar y devolver siguen en `usePrestamos`.
const store = createTableStore<PrestamoReemplazo>("prestamos_reemplazo");

export function usePrestadas(): PrestamoReemplazo[] {
  return store.useStore().data;
}

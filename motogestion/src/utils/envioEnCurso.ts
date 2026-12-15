// EL CANDADO DE LOS MENSAJES (pedido del dueño, 7-nov-2026, D-072).
//
// Con el canal oficial el mensaje sale por debajo y la pantalla no reacciona mientras tanto: el
// funcionario no ve que pasó algo y vuelve a tocar el botón. Cada toque era otro mensaje al cliente
// y otra gestión anotada.
//
// Vive FUERA de React a propósito: cada pantalla crea su propio `useEnvioMensaje()`, y el candado
// tiene que ser uno solo para toda la app. La ventana «Enviando mensaje»
// (`components/VentanaEnviandoMensaje.tsx`) lee de aquí.

export type EnvioEnCurso = {
  id: number;
  /** El nombre corto del cliente, para que la ventana diga a quién le está saliendo. */
  nombre: string | null;
  /** Cuándo empezó (ms). La ventana deja cerrarse a mano si pasa demasiado tiempo. */
  desde: number;
  /** Lo cerraron a mano: la ventana ya no lo tapa, pero el candado sigue hasta que termine. */
  descartado: boolean;
};

const enVuelo = new Map<string, Promise<unknown>>();
const oyentes = new Set<() => void>();
// Se reemplaza entero en cada cambio: `useSyncExternalStore` compara por referencia.
let envios: readonly EnvioEnCurso[] = [];
let siguienteId = 1;

function cambiar(nuevos: readonly EnvioEnCurso[]) {
  envios = nuevos;
  oyentes.forEach(o => o());
}

export function suscribirEnvios(oyente: () => void): () => void {
  oyentes.add(oyente);
  return () => { oyentes.delete(oyente); };
}

export function enviosEnCurso(): readonly EnvioEnCurso[] {
  return envios;
}

/**
 * Qué hace que dos pedidos sean EL MISMO mensaje: el mismo contrato, el mismo número, la misma
 * plantilla o el mismo texto, los mismos datos y la misma gestión. El orden de los datos no cuenta.
 * El recibo «a los dos números» da dos claves distintas, y por eso le salen los dos.
 */
export function claveDelEnvio(o: {
  contratoId?: string | null;
  telefono: string | null | undefined;
  clave?: string;
  vars?: Record<string, string | number>;
  textoLibre?: string;
  tipoGestion?: string;
  resultado?: string;
}): string {
  const vars = o.vars ? Object.keys(o.vars).sort().map(k => [k, String(o.vars![k])]) : [];
  return JSON.stringify([
    o.contratoId ?? null, (o.telefono ?? "").replace(/\D/g, ""), o.clave ?? null,
    o.textoLibre ?? null, vars, o.tipoGestion ?? null, o.resultado ?? null,
  ]);
}

/**
 * Corre `enviar` con el candado puesto. Si ese mismo mensaje ya va saliendo (el doble toque), NO
 * se manda otra vez: se devuelve la respuesta del primero.
 *
 * `enviar` se llama en el acto, sin esperar nada antes: el respaldo abre WhatsApp con
 * `window.open`, y el navegador lo bloquea si no ocurre dentro del toque.
 */
export function conCandado<T>(clave: string, nombre: string | null, enviar: () => Promise<T>): Promise<T> {
  const yaVa = enVuelo.get(clave);
  if (yaVa) return yaVa as Promise<T>;

  const id = siguienteId++;
  cambiar([...envios, { id, nombre, desde: Date.now(), descartado: false }]);
  const envio = enviar().finally(() => {
    enVuelo.delete(clave);
    cambiar(envios.filter(e => e.id !== id));
  });
  enVuelo.set(clave, envio);
  return envio;
}

/** El botón «Cerrar esta ventana»: deja de tapar la pantalla sin soltar el candado. */
export function cerrarVentanaEnvio(): void {
  if (!envios.some(e => !e.descartado)) return;
  cambiar(envios.map(e => ({ ...e, descartado: true })));
}

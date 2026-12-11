import { describe, it, expect } from "vitest";
import { cerrarVentanaEnvio, claveDelEnvio, conCandado, enviosEnCurso, suscribirEnvios } from "./envioEnCurso";

// El candado de los mensajes (D-072): el doble toque no manda dos veces, y la ventana
// «Enviando mensaje» sabe cuándo taparse y cuándo quitarse.

function diferido<T>() {
  let soltar!: (v: T) => void;
  let fallar!: (e: unknown) => void;
  const promesa = new Promise<T>((res, rej) => { soltar = res; fallar = rej; });
  return { promesa, soltar, fallar };
}

describe("conCandado", () => {
  it("dos toques al mismo botón: el mensaje sale UNA vez y los dos reciben la misma respuesta", async () => {
    const d = diferido<string>();
    let veces = 0;
    const enviar = () => { veces++; return d.promesa; };
    const primero = conCandado("mora-c1", "Jose Alberto", enviar);
    const segundo = conCandado("mora-c1", "Jose Alberto", enviar);
    expect(veces).toBe(1);
    expect(enviosEnCurso()).toHaveLength(1);
    d.soltar("salió");
    expect(await primero).toBe("salió");
    expect(await segundo).toBe("salió");
    expect(enviosEnCurso()).toHaveLength(0);
  });

  it("dos mensajes distintos salen los dos (el recibo a los dos números)", async () => {
    const a = diferido<string>();
    const b = diferido<string>();
    const uno = conCandado("recibo-300", "Jose Alberto", () => a.promesa);
    const dos = conCandado("recibo-301", "Jose Alberto", () => b.promesa);
    expect(enviosEnCurso()).toHaveLength(2);
    a.soltar("uno");
    b.soltar("dos");
    expect([await uno, await dos]).toEqual(["uno", "dos"]);
    expect(enviosEnCurso()).toHaveLength(0);
  });

  it("cuando el primero terminó, el mismo botón vuelve a mandar", async () => {
    let veces = 0;
    await conCandado("dia-pago-c2", null, async () => { veces++; return "ok"; });
    await conCandado("dia-pago-c2", null, async () => { veces++; return "ok"; });
    expect(veces).toBe(2);
  });

  it("si el envío falla, el candado se suelta y la ventana se quita", async () => {
    const d = diferido<string>();
    const envio = conCandado("gabela-c3", "Kevin", () => d.promesa);
    d.fallar(new Error("sin red"));
    await expect(envio).rejects.toThrow("sin red");
    expect(enviosEnCurso()).toHaveLength(0);
    let veces = 0;
    await conCandado("gabela-c3", "Kevin", async () => { veces++; return "ok"; });
    expect(veces).toBe(1);
  });

  it("cerrar la ventana a mano deja de taparla pero NO suelta el candado de ese mensaje", async () => {
    const d = diferido<string>();
    let veces = 0;
    const enviar = () => { veces++; return d.promesa; };
    const primero = conCandado("recoleccion-c4", "Noris", enviar);
    cerrarVentanaEnvio();
    expect(enviosEnCurso().every(e => e.descartado)).toBe(true);
    const otraVez = conCandado("recoleccion-c4", "Noris", enviar);
    expect(veces).toBe(1);
    // Volver a tocar el mismo botón no vuelve a abrir la ventana: el mensaje es el mismo.
    expect(enviosEnCurso().filter(e => !e.descartado)).toHaveLength(0);
    d.soltar("salió tarde");
    expect(await otraVez).toBe("salió tarde");
    await primero;
    expect(enviosEnCurso()).toHaveLength(0);
  });

  it("le avisa a la ventana al empezar y al terminar, con el nombre del cliente", async () => {
    const vistos: string[][] = [];
    const quitar = suscribirEnvios(() => vistos.push(enviosEnCurso().map(e => e.nombre ?? "")));
    const d = diferido<string>();
    const envio = conCandado("cuentas-c5", "Jose Alberto", () => d.promesa);
    d.soltar("ok");
    await envio;
    quitar();
    expect(vistos).toEqual([["Jose Alberto"], []]);
  });
});

describe("claveDelEnvio", () => {
  const base = { contratoId: "c1", telefono: "300 123 4567", clave: "mora", vars: { nombre: "JOSE", placa: "XYZ47H" } };

  it("el mismo mensaje da la misma clave aunque los datos vengan en otro orden", () => {
    expect(claveDelEnvio(base)).toBe(claveDelEnvio({ ...base, vars: { placa: "XYZ47H", nombre: "JOSE" } }));
  });

  it("otro número, otro contrato u otra plantilla es otro mensaje", () => {
    const k = claveDelEnvio(base);
    expect(claveDelEnvio({ ...base, telefono: "3019876543" })).not.toBe(k);
    expect(claveDelEnvio({ ...base, contratoId: "c2" })).not.toBe(k);
    expect(claveDelEnvio({ ...base, clave: "gabela" })).not.toBe(k);
    expect(claveDelEnvio({ ...base, vars: { ...base.vars, placa: "DPU45I" } })).not.toBe(k);
  });
});

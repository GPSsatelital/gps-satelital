import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// La tubería de mensajes con el candado puesto (D-072): lo que hace el funcionario que toca dos
// veces el botón, contado en lo que de verdad importa — cuántas veces se llamó al canal oficial
// y cuántas gestiones quedaron anotadas.

const { invoke, registrarGestion } = vi.hoisted(() => ({ invoke: vi.fn(), registrarGestion: vi.fn() }));

vi.mock("../lib/supabase", () => ({
  supabase: {
    auth: { getSession: async () => ({ data: { session: { access_token: "prueba" } } }) },
    functions: { invoke },
  },
}));
vi.mock("../contexts/AuthContext", () => ({
  useAuth: () => ({ profile: { id: "funcionario-1" }, puede: () => true }),
}));
vi.mock("./useGestiones", () => ({
  useGestiones: () => ({ registrarGestion }),
}));
vi.mock("./useMensajesWhatsapp", () => ({
  useMensajesWhatsapp: () => ({
    render: () => "Hola Jose Alberto, su cuota de la XYZ47H está vencida.",
    meta: () => ({ plantilla_meta: "mora_v1", variables: ["nombre", "placa"], activa: true }),
  }),
}));

import { useEnvioMensaje } from "./useEnvioMensaje";
import { enviosEnCurso } from "../utils/envioEnCurso";

const pedido = {
  contratoId: "contrato-1",
  telefono: "3001234567",
  clave: "mora" as const,
  vars: { nombre: "JOSE ALBERTO DORIA RODRIGUEZ", placa: "XYZ47H" },
};

/** El canal contesta solo cuando la prueba lo dice, como un envío que tarda. */
function canalLento() {
  let contestar!: () => void;
  invoke.mockImplementation(() => new Promise(res => {
    contestar = () => res({ data: { ok: true, id: "msj-1", estado: "enviado" }, error: null });
  }));
  return () => contestar();
}

beforeEach(() => {
  vi.stubEnv("VITE_ZALA_ENVIO", "on");
  invoke.mockReset();
  registrarGestion.mockReset();
  registrarGestion.mockResolvedValue({ error: null });
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe("useEnvioMensaje con el candado", () => {
  it("dos toques seguidos: un solo mensaje al cliente y una sola gestión anotada", async () => {
    const contestar = canalLento();
    const { enviar } = useEnvioMensaje();
    const primero = enviar(pedido);
    const segundo = enviar({ ...pedido, vars: { ...pedido.vars } });
    await vi.waitFor(() => expect(invoke).toHaveBeenCalled());
    contestar();
    const [r1, r2] = await Promise.all([primero, segundo]);
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(registrarGestion).toHaveBeenCalledTimes(1);
    expect(r1.estado).toBe("enviado");
    expect(r2).toBe(r1);
  });

  it("mientras sale, la ventana lo muestra con el nombre corto; al terminar se quita", async () => {
    const contestar = canalLento();
    const { enviar } = useEnvioMensaje();
    const envio = enviar(pedido);
    expect(enviosEnCurso().map(e => e.nombre)).toEqual(["Jose Alberto"]);
    await vi.waitFor(() => expect(invoke).toHaveBeenCalled());
    contestar();
    await envio;
    expect(enviosEnCurso()).toHaveLength(0);
  });

  it("el recibo a los dos números: salen los dos", async () => {
    invoke.mockResolvedValue({ data: { ok: true, id: "msj", estado: "enviado" }, error: null });
    const { enviar } = useEnvioMensaje();
    await Promise.all([enviar(pedido), enviar({ ...pedido, telefono: "3019876543" })]);
    expect(invoke).toHaveBeenCalledTimes(2);
    expect(registrarGestion).toHaveBeenCalledTimes(2);
  });

  it("la tanda masiva no pasa por el candado ni abre la ventana (tiene su propia barra)", async () => {
    invoke.mockResolvedValue({ data: { ok: true, id: "msj", estado: "en_cola" }, error: null });
    const { enviar } = useEnvioMensaje();
    const tanda = [enviar({ ...pedido, origen: "masivo" }), enviar({ ...pedido, origen: "masivo" })];
    expect(enviosEnCurso()).toHaveLength(0);
    await Promise.all(tanda);
    expect(invoke).toHaveBeenCalledTimes(2);
  });

  it("un mensaje al que le falta un dato no sale y no deja la ventana pegada", async () => {
    const { enviar } = useEnvioMensaje();
    const r = await enviar({ ...pedido, vars: { nombre: "JOSE ALBERTO" } });
    expect(r.estado).toBe("sin_plantilla");
    expect(invoke).not.toHaveBeenCalled();
    expect(enviosEnCurso()).toHaveLength(0);
  });
});

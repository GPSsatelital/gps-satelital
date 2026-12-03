import { createTableStore } from "./createTableStore";
import { supabase } from "../lib/supabase";

export type ClienteEstado =
  | "En proceso"
  | "Listo para visita"
  | "Pendiente evaluación"
  | "Aprobado"
  | "Rechazado"
  | "Activo"
  | "En seguimiento"
  | "En riesgo"
  | "En mora"
  | "Retirado"
  | "Egresado"
  | "Lista negra"
  | "Inmovilización documentación incompleta";

export type DocumentoItem = { ok: boolean; file: string | null };

export type DocumentoFlags = {
  cedula: DocumentoItem;
  licencia: DocumentoItem;
  recibo1: DocumentoItem;
  carta: DocumentoItem;
  antecedentes: DocumentoItem;
  hojaVida: DocumentoItem;
};

export function emptyDocs(): DocumentoFlags {
  return {
    cedula: { ok: false, file: null },
    licencia: { ok: false, file: null },
    recibo1: { ok: false, file: null },
    carta: { ok: false, file: null },
    antecedentes: { ok: false, file: null },
    hojaVida: { ok: false, file: null },
  };
}

export type RutaContrato = "diario" | "tiempo_definido";

export type Cliente = {
  id: string;
  nombre: string;
  cedula: string;
  /** "AAAA-MM-DD" (mig 233, D-098). Obligatoria al registrar desde el 3-dic-2026; los clientes de
   *  antes la tienen vacía. La edad no se guarda: se calcula con `utils/edad.ts`. */
  fecha_nacimiento: string | null;
  direccion: string;
  fuente_llegada: string | null;
  telefono: string;
  mismo_whatsapp: boolean;
  whatsapp: string | null;
  acompanante_nombre: string | null;
  acompanante_cedula: string | null;
  acompanante_telefono: string | null;
  mismo_domicilio_acompanante: boolean;
  documentos_cliente: DocumentoFlags;
  documentos_acompanante: DocumentoFlags;
  estado: ClienteEstado;
  excepcion_documental: boolean;
  excepcion_motivo: string | null;
  excepcion_plazo: string | null;
  ruta_contrato: RutaContrato;
  ingreso_inicial: number | null;
  // Recibe un contrato por CESIÓN: no paga base, la hereda del que cede. Sin esta marca
  // el funcionario tendría que teclear un monto inventado, y eso mete plata falsa a la caja.
  ingreso_por_cesion: boolean;
  referido_por_cedula: string | null;
  referido_por_nombre: string | null;
  /** Funcionario del equipo que trajo a este cliente (mig 153). Le paga $30.000 en la nómina. */
  referido_por_funcionario: string | null;
  autorizacion_datos_firma_url: string | null;
  autorizacion_datos_huella_url: string | null;
  acompanante_huella_url: string | null;
  autorizacion_datos_fecha: string | null;
  foto_perfil_url: string | null;
  referidos_confirmados: number;
  premio_referidos_entregado: number;
  lista_negra: boolean;
  motivo_lista_negra: string | null;
  lista_negra_reversible: boolean;
  visita_asignada_a: string | null;
  created_at: string;
  updated_at: string;
};

export type NuevoCliente = {
  nombre: string;
  cedula: string;
  /** "AAAA-MM-DD" (mig 233, D-098). Obligatoria al registrar desde el 3-dic-2026; los clientes de
   *  antes la tienen vacía. La edad no se guarda: se calcula con `utils/edad.ts`. */
  fecha_nacimiento: string | null;
  direccion: string;
  fuente_llegada: string | null;
  telefono: string;
  mismo_whatsapp: boolean;
  whatsapp: string | null;
  acompanante_nombre: string | null;
  acompanante_cedula: string | null;
  acompanante_telefono: string | null;
  mismo_domicilio_acompanante: boolean;
  documentos_cliente: DocumentoFlags;
  documentos_acompanante: DocumentoFlags;
  estado: ClienteEstado;
  ruta_contrato: RutaContrato;
  ingreso_inicial: number | null;
  // Recibe un contrato por CESIÓN: no paga base, la hereda del que cede. Sin esta marca
  // el funcionario tendría que teclear un monto inventado, y eso mete plata falsa a la caja.
  ingreso_por_cesion: boolean;
  referido_por_cedula: string | null;
  referido_por_nombre: string | null;
  /** Funcionario del equipo que trajo a este cliente (mig 153). Le paga $30.000 en la nómina. */
  referido_por_funcionario: string | null;
  autorizacion_datos_firma_url: string | null;
  autorizacion_datos_huella_url: string | null;
  acompanante_huella_url: string | null;
  autorizacion_datos_fecha: string | null;
  foto_perfil_url: string | null;
};

export function documentosListos(doc: DocumentoFlags) {
  // doc puede venir incompleto ({}) en clientes migrados por SQL → clave faltante = no lista.
  return (
    doc.cedula?.ok &&
    doc.recibo1?.ok &&
    doc.carta?.ok &&
    doc.antecedentes?.ok &&
    doc.hojaVida?.ok
  );
}

const clientesStore = createTableStore<Cliente>("clientes");

export function useClientes() {
  const { data: clientes, loading, error } = clientesStore.useStore();

  // Devuelve el id del cliente creado: quien registra su base inicial lo necesita para ligarle
  // el movimiento de plata (mig 091). Sin el id, esa entrada no tendría a quién pertenecer.
  /**
   * La columna `referido_por_funcionario` (mig 153) solo se manda si de verdad hay alguien
   * anotado. Así, mientras esa migración no esté corrida, registrar y editar clientes sigue
   * funcionando exactamente igual que antes en vez de reventar con "column does not exist".
   * Mismo criterio que la firma de la acompañante en el convenio (mig 151).
   */
  function sinCamposNuevos<T extends { referido_por_funcionario?: string | null }>(d: T): T {
    if (d.referido_por_funcionario) return d;
    const { referido_por_funcionario: _omitido, ...resto } = d;
    return resto as T;
  }

  async function crearCliente(nuevo: NuevoCliente) {
    const { data, error } = await supabase.from("clientes").insert(sinCamposNuevos(nuevo)).select("id").single();
    return { error: error?.message ?? null, id: data?.id ?? null };
  }

  // Sube un documento del cliente/acompañante al bucket "documentos" y devuelve la URL pública.
  // carpeta: cédula del cliente (o "sin-cedula"); docKey: cedula/recibo1/etc.
  async function subirDocumento(file: File, carpeta: string, docKey: string): Promise<{ url: string | null; error: string | null }> {
    const ext = file.name.split(".").pop() || "jpg";
    const limpia = (carpeta || "sin-cedula").replace(/[^a-zA-Z0-9_-]/g, "");
    const path = `${limpia}/${docKey}-${Date.now()}.${ext}`;
    const { error: up } = await supabase.storage.from("documentos").upload(path, file, { upsert: true });
    if (up) return { url: null, error: up.message };
    const { data } = supabase.storage.from("documentos").getPublicUrl(path);
    return { url: data.publicUrl, error: null };
  }

  async function actualizarCliente(id: string, cambios: Partial<NuevoCliente>) {
    const { error } = await supabase.from("clientes").update(sinCamposNuevos(cambios)).eq("id", id);
    return { error: error?.message ?? null };
  }

  async function cambiarEstadoCliente(id: string, estado: ClienteEstado) {
    const { error } = await supabase.from("clientes").update({ estado }).eq("id", id);
    return { error: error?.message ?? null };
  }

  async function asignarVisitaCliente(id: string, subadminId: string | null) {
    const { error } = await supabase.from("clientes").update({ visita_asignada_a: subadminId }).eq("id", id);
    return { error: error?.message ?? null };
  }

  async function aplicarExcepcion(id: string, motivo: string, plazo: string) {
    const { error } = await supabase
      .from("clientes")
      .update({
        estado: "Listo para visita",
        excepcion_documental: true,
        excepcion_motivo: motivo,
        excepcion_plazo: plazo,
      })
      .eq("id", id);
    return { error: error?.message ?? null };
  }

  return { clientes, loading, error, crearCliente, actualizarCliente, cambiarEstadoCliente, aplicarExcepcion, subirDocumento, asignarVisitaCliente };
}

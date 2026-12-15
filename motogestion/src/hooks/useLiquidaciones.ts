import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { hoyISO } from "../utils/fecha";
import { estadoMotoTrasLiberar } from "./useMotos";
import { deudasYAcuerdos, conAbonado } from "../utils/cuentaLiquidacion";

export type MotivoLiquidacion = "cumplimiento" | "retiro_voluntario" | "incumplimiento";
export type EstadoLiquidacion = "iniciada" | "en_taller" | "calculada" | "documento_generado" | "firmada" | "cerrada" | "anulada";

/**
 * QUÉ SE ESCRIBE AL FIRMAR UNA LIQUIDACIÓN.
 *
 * 🔴 LA REGLA QUE PROTEGE (24-sep-2026): una liquidación **YA CERRADA no retrocede de estado**.
 * El cierre ya movió plata, contrato y moto; ponerla en 'firmada' dejaría la pantalla diciendo una
 * cosa y la base otra. Cuando el cliente firma después del cierre solo se pega la EVIDENCIA
 * —firma, huella, fecha y el PDF— y nada más.
 *
 * POR QUÉ HACE FALTA: cerrar sin firma es una salida a propósito ("el cliente no va a venir y la
 * moto se necesita"), y para el que llegaba después solo existía la foto del papel — teniendo el
 * lector de huella al lado. Medido el 24-sep: **24 de 44 liquidaciones cerradas sin ninguna firma,
 * $11.276.500 en juego.**
 *
 * Está aparte y exportada para poder probarla: es una decisión de una línea que, si alguien la
 * cambia sin darse cuenta, hace retroceder liquidaciones cerradas. Ver `useLiquidaciones.test.ts`.
 */
export function cambiosDeFirma(p: {
  docUrl: string;
  firmaUrl: string;
  huellaUrl: string | null;
  fechaISO: string;
  yaCerrada: boolean;
}): Record<string, unknown> {
  const cambios: Record<string, unknown> = {
    documento_firmado_url: p.docUrl,
    firma_cliente_url: p.firmaUrl,
    huella_cliente_url: p.huellaUrl,
    fecha_firma: p.fechaISO,
  };
  if (!p.yaCerrada) cambios.estado = "firmada";
  return cambios;
}

/**
 * ¿SE PUEDE REABRIR esta liquidación cerrada? (D-113, mig 243)
 *
 * Regla del dueño (14-dic-2026): «el que ya firmó ya firmó, solo se devuelven las que se cierran sin
 * firma». Sin firma el cliente nunca aceptó la cuenta; se cerró para poder entregarle la moto a otro.
 * Solo el ADMIN_PRINCIPAL.
 *
 * "sin_foto" = cerrada antes de la mig 243: la base no guardó cómo estaba todo antes del cierre y el
 * botón no sabría qué devolver. Se dice en pantalla en vez de esconderlo, para que nadie crea que falta.
 * La base vuelve a revisar todo esto y más (pagos después del cierre, deudas tocadas…): esto solo decide
 * qué se muestra.
 */
export function puedeReabrirse(
  l: Pick<Liquidacion, "estado" | "documento_firmado_url" | "firma_cliente_url" | "contrato_destino_id" | "antes_del_cierre">,
  rol: string,
): "si" | "sin_foto" | "no" {
  if (rol !== "ADMIN_PRINCIPAL") return "no";
  if (l.estado !== "cerrada") return "no";
  if (l.documento_firmado_url || l.firma_cliente_url) return "no";
  if (l.contrato_destino_id) return "no";
  return l.antes_del_cierre ? "si" : "sin_foto";
}

export type DetalleDano = { concepto: string; monto: number };
/**
 * Un renglón de lo que se le descuenta al cliente.
 *
 * `monto` NEGATIVO = crédito a su favor. Suena raro dentro de algo llamado "deudas", pero es que
 * `total_deudas` siempre fue el neto: adentro va lo que rodó sin pagar MENOS su ahorro de esos
 * días MENOS lo que había prepagado. Antes solo se guardaba el neto y el desglose quedaba vacío,
 * así que el documento que el cliente FIRMA mostraba un total que no cuadraba con sus renglones
 * (caso ANTONIO: $108.000 sin explicación). Ahora cada peso del neto tiene su renglón.
 *
 * `auto` = lo puso el sistema al calcular, no una persona. Los formularios lo filtran: si se
 * precargaran, volver a guardar los sumaría dos veces.
 */
export type DetalleDeuda = { concepto: string; monto: number; auto?: boolean };

export type Liquidacion = {
  id: string;
  numero: string;
  contrato_id: string;
  cliente_id: string;
  moto_id: string | null;
  motivo: MotivoLiquidacion;
  /** Rastro de la anulación (mig 155). null en las que nunca se anularon. */
  anulada_por?: string | null;
  anulada_motivo?: string | null;
  anulada_at?: string | null;
  estado: EstadoLiquidacion;
  ahorro_acumulado: number;
  saldo_favor: number;
  total_deudas: number;
  costo_danos: number;
  saldo_final: number;
  detalle_deudas: DetalleDeuda[];
  detalle_danos: DetalleDano[];
  /**
   * Desglose de la plata que ES del cliente (mig 109). Su suma es lo que se le devuelve antes de
   * descuentos. Antes esto era un solo número rotulado "Ahorro acumulado" que traía adentro la
   * base que entregó — y la base NO es ahorro. Vacío = liquidación vieja.
   */
  detalle_favor: DetalleDeuda[];
  observaciones_taller: string | null;
  nombre_responsable: string | null;
  cargo_responsable: string | null;
  documento_firmado_url: string | null;
  firma_cliente_url: string | null;
  huella_cliente_url: string | null;
  fecha_firma: string | null;
  /** Cuánto del saldo quedó DIRECTO como base de la moto nueva al cerrar (mig 114). */
  base_trasladada: number | null;
  /** Parte del saldo reservada A FAVOR para su contrato nuevo (mig 115). */
  saldo_para_nueva: number | null;
  /** El contrato nuevo que ya reclamó ese saldo — lleno = no se reclama dos veces. */
  contrato_destino_id: string | null;
  /** Lo que el cierre cambió, tal como estaba justo antes (mig 243). null = cerrada antes del 14-dic-2026. */
  antes_del_cierre?: Record<string, unknown> | null;
  taller_id: string | null;
  /**
   * Hasta qué día se le cobró: la fecha con la que se CALCULÓ (mig 238, 9-dic). null en las calculadas
   * antes de esa fecha. Al volver a abrir la liquidación se propone esta y no la de las recepciones,
   * y sale impresa en el documento.
   */
  fecha_corte?: string | null;
  iniciada_por: string | null;
  cerrada_por: string | null;
  created_at: string;
  updated_at: string;
};

// El folio lo asigna la BD con una secuencia (mig 068): es atómico y nunca repite. Contarlo
// en el frontend (COUNT(*)+1) fallaba de dos formas: dos personas liquidando a la vez sacaban
// el mismo número, y si se borraba una liquidación el contador retrocedía y reusaba un folio
// ya impreso en un documento legal.
async function generarNumero(): Promise<string> {
  const { data, error } = await supabase.rpc("siguiente_numero_liquidacion");
  if (!error && typeof data === "string") return data;
  // Respaldo mientras la mig 068 no esté corrida: el UNIQUE de `numero` sigue siendo la red.
  const { count } = await supabase.from("liquidaciones").select("*", { count: "exact", head: true });
  return `LIQ-${String((count ?? 0) + 1).padStart(4, "0")}`;
}

export function useLiquidaciones() {
  const [liquidaciones, setLiquidaciones] = useState<Liquidacion[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLiquidaciones = useCallback(async () => {
    const { data } = await supabase
      .from("liquidaciones")
      .select("*")
      .order("created_at", { ascending: false });
    setLiquidaciones((data ?? []) as Liquidacion[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchLiquidaciones();
    const channel = supabase
      .channel(`liquidaciones-realtime-${Math.random()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "liquidaciones" }, fetchLiquidaciones)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [fetchLiquidaciones]);

  async function iniciarLiquidacion(
    contratoId: string,
    clienteId: string,
    motoId: string | null,
    motivo: MotivoLiquidacion,
    iniciadaPor: string,
    ahorroAcumulado: number
  ) {
    // Guarda contra doble-inicio: si ya hay una liquidación abierta (ni cerrada ni anulada) para
    // este contrato, no se crea otra — evitaría una orden de taller duplicada y dos liquidaciones
    // compitiendo por el mismo contrato/moto. El usuario debe continuar la existente.
    // La anulada no cuenta: anular existe justo para destrabar el contrato (mig 155). Sin esto,
    // 11 contratos quedaron sin poder liquidarse de nuevo (IGJ72I, 24-nov).
    const { data: abierta } = await supabase
      .from("liquidaciones")
      .select("id, numero, estado")
      .eq("contrato_id", contratoId)
      .neq("estado", "cerrada")
      .neq("estado", "anulada")
      .limit(1);
    if (abierta && abierta.length > 0) {
      return { error: `Ya existe una liquidación en curso para este contrato (${abierta[0].numero} — ${abierta[0].estado}). Continúala en el módulo de Liquidaciones en vez de iniciar otra.` };
    }

    // PRÉSTAMO DE REEMPLAZO ACTIVO: mientras dura el préstamo, contrato.moto_id apunta a la moto
    // PRESTADA (el préstamo hace el intercambio de placas). Liquidar así se comía la prestada —
    // orden de taller, "Mantenimiento" y hasta el traspaso caían sobre una moto de OTRO
    // portafolio — y la moto propia del cliente quedaba suelta, sin liquidar. La guarda va AQUÍ,
    // en el hook, para que aplique a las tres puertas de entrada (Contratos, Motos e
    // Inmovilizaciones), no solo a la que se acordó de revisar.
    const { data: prestamo } = await supabase
      .from("prestamos_reemplazo")
      .select("id")
      .eq("contrato_id", contratoId)
      .eq("estado", "activo")
      .limit(1);
    if (prestamo && prestamo.length > 0) {
      return { error: "Este contrato tiene un préstamo de reemplazo activo: la moto que anda usando el cliente es PRESTADA, no la suya. Primero devuelve la prestada (Cartera → Préstamos activos) — ahí mismo se resuelve el tiempo de la guardada — y después inicia la liquidación sobre la moto propia." };
    }

    const numero = await generarNumero();

    // Deudas automáticas desde el sistema (solo las pendientes/sin pagar) +
    // saldo restante del convenio activo — el encargado NO las reescribe a mano.
    // Solo deudas 'pendiente': las 'en_convenio' YA entran abajo como "Saldo pendiente de
    // convenio" — incluirlas aquí también las cobraría DOBLE en la liquidación.
    const { data: deudasPend } = await supabase
      .from("deudas")
      .select("concepto, descripcion, monto_pendiente")
      .eq("contrato_id", contratoId)
      .eq("estado", "pendiente");
    const detalleDeudas: DetalleDeuda[] = (deudasPend ?? []).map(d => ({
      concepto: d.descripcion || d.concepto,
      monto: d.monto_pendiente,
    }));
    // El convenio se trae esté 'activo' o 'incumplido'. Antes solo miraba 'activo', y ese era el
    // hueco más caro del módulo: las deudas metidas en un convenio quedan marcadas 'en_convenio'
    // (por eso no entran arriba, para no cobrarlas dos veces). Si el cliente dejaba de pagar, el
    // convenio pasaba a 'incumplido' y DESAPARECÍA de la liquidación — así que sus deudas estaban
    // escondidas dentro del convenio y el convenio escondido por su estado. Resultado: liquidaba
    // con $0 de deuda y se le devolvía TODO el ahorro. Y es justo el caso que más se liquida: la
    // regla dice "3er convenio incumplido → liquidación obligatoria".
    // 'cumplido' y 'renovado' NO entran: el primero ya se pagó, el segundo vive en su reemplazo.
    const { data: convenios } = await supabase
      .from("convenios")
      .select("deuda_total, cuota_por_periodo, cuotas_pagadas, estado, concepto, created_at, monto_deudas, monto_semanas, ahorro_semanas")
      .eq("contrato_id", contratoId)
      .in("estado", ["activo", "incumplido"]);
    // D-046: lo abonado de verdad a cada acuerdo, desde su firma. Antes contaba solo cuotas
    // completas: a BRADER GUZMAN (LIQ-0078) le ignoró los $8.000 que abonó y le cobró el acuerdo entero.
    const { data: pagosConv } = await supabase
      .from("pagos")
      .select("aplicado_convenio, created_at, fecha")
      .eq("contrato_id", contratoId)
      .eq("estado", "Confirmado");
    // La MISMA cuenta que la proyección (`deudasYAcuerdos`). D-023: al que se va antes no se le
    // cobra su convenio de base (el ahorro es suyo y la semana ya la cobran los días que usó).
    detalleDeudas.push(...deudasYAcuerdos([], conAbonado(convenios ?? [], pagosConv ?? []), { seVaAntes: motivo !== "cumplimiento" }));
    // RODADO POR DEUDA (D-044, mig 191): si se va antes, se le cobran las semanas rodadas que todavía
    // no se le exigían, SIN el recargo. Las que ya se le exigían las cobra la cuenta de siempre.
    // Sin la mig 191 la función no existe y no se agrega nada.
    const { data: rodPend } = await supabase.rpc("rodado_pendiente_liquidacion", { p_contrato: contratoId, p_fecha: new Date().toISOString().slice(0, 10) });
    for (const r of (rodPend ?? []) as Array<{ numero: string; semanas: number; monto: number }>) {
      if (Number(r.monto) > 0) detalleDeudas.push({ concepto: `Rodado por deuda ${r.numero}: ${r.semanas} semanas rodadas sin pagar (sin el recargo)`, monto: Number(r.monto) });
    }
    const totalDeudas = detalleDeudas.reduce((acc, d) => acc + d.monto, 0);

    // La revisión de taller es obligatoria en toda liquidación: se crea una orden
    // REAL en el módulo de Taller (la ve el mecánico en su lista de siempre) y se
    // vincula a la liquidación — ya no se escribe el estado inválido "En taller".
    //
    // EXCEPTO si la moto ya la tiene OTRO contrato vivo (11-nov-2026): anda en la calle con otro
    // cliente, así que no hay nada que revisar y mandarla «En taller» la sacaba de su lugar. Fue la
    // YAL65H: se la entregaron a otro el 31-oct, el 6-nov se liquidó el contrato viejo y Cartera la
    // mostró «en el taller» rodando. Esa liquidación va sin revisión de taller (queda 'iniciada').
    let motoConOtroCliente = false;
    if (motoId) {
      const { data: otros, error: errOtros } = await supabase
        .from("contratos")
        .select("id")
        .eq("moto_id", motoId)
        .neq("id", contratoId)
        .in("estado", ["Activo", "En proceso"])
        .limit(1);
      if (errOtros) return { error: `No se pudo revisar si la moto ya tiene otro cliente: ${errOtros.message}` };
      motoConOtroCliente = (otros?.length ?? 0) > 0;
    }
    const conRevision = !!motoId && !motoConOtroCliente;

    let tallerId: string | null = null;
    if (motoId && conRevision) {
      const { data: orden } = await supabase.from("taller").insert({
        moto_id: motoId,
        estado_tecnico: "Pendiente",
        detalle: `Revisión por liquidación ${numero} — evaluar estado y daños para calcular el saldo`,
        costo: 0,
        fecha_ingreso: hoyISO(),
      }).select("id").single();
      tallerId = orden?.id ?? null;
      await supabase.from("motos").update({ estado: "Mantenimiento" }).eq("id", motoId);
    }

    const { error } = await supabase.from("liquidaciones").insert({
      numero,
      contrato_id: contratoId,
      cliente_id: clienteId,
      moto_id: motoId,
      motivo,
      estado: conRevision ? "en_taller" : "iniciada",
      ahorro_acumulado: ahorroAcumulado,
      total_deudas: totalDeudas,
      detalle_deudas: detalleDeudas,
      taller_id: tallerId,
      iniciada_por: iniciadaPor,
    });
    if (error) return { error: error.message };

    return { error: null };
  }

  async function registrarRevisionTaller(
    liquidacionId: string,
    observaciones: string,
    detalleDanos: DetalleDano[],
    costoDanos: number,
    detalleDeudas: DetalleDeuda[],
    totalDeudas: number,
    fechaCorte?: string,
  ) {
    const saldoFinal = 0; // se calcula aparte
    const { error } = await supabase.from("liquidaciones").update({
      ...(fechaCorte ? { fecha_corte: fechaCorte } : {}),
      estado: "calculada",
      observaciones_taller: observaciones,
      detalle_danos: detalleDanos,
      costo_danos: costoDanos,
      detalle_deudas: detalleDeudas,
      total_deudas: totalDeudas,
      saldo_final: saldoFinal,
    }).eq("id", liquidacionId);
    if (!error) await fetchLiquidaciones();
    return { error: error?.message ?? null };
  }

  // El saldo a favor entra en la cuenta igual que el ahorro (regla del dueño, 19-ago): es plata
  // que el cliente YA entregó. Va como parámetro propio y no sumado al ahorro para que la pantalla
  // no llame "ahorro" a un dinero que no lo es (mig 104).
  async function calcularSaldo(
    liquidacionId: string, ahorro: number, deudas: number, danos: number, saldoFavor = 0,
    detalleFavor: DetalleDeuda[] = [],
  ) {
    const saldo = ahorro + saldoFavor - deudas - danos;
    const { error } = await supabase.from("liquidaciones").update({
      ahorro_acumulado: ahorro,
      detalle_favor: detalleFavor,
      saldo_favor: saldoFavor,
      total_deudas: deudas,
      costo_danos: danos,
      saldo_final: saldo,
      estado: "calculada",
    }).eq("id", liquidacionId);
    if (!error) await fetchLiquidaciones();
    return { error: error?.message ?? null, saldo };
  }

  /**
   * Devuelve una liquidación del paso "documento generado" al del cálculo.
   *
   * Solo mientras el cliente NO haya firmado: después de eso el número está en un papel con su
   * firma y no se toca. Sin esto, imprimir el documento era un callejón sin salida — si al
   * revisarlo con el cliente aparecía un error, no había cómo devolverse.
   */
  /**
   * Corrige el motivo de una liquidación que todavía no se firma.
   *
   * El motivo decide TODO lo que pasa al cerrar: si el contrato queda Finalizado o Cancelado, si
   * la moto vuelve a la flota o pasa a ser del cliente, y cómo queda el cliente. Elegirlo mal y no
   * poder corregirlo obligaba a anular la liquidación entera — y anular tampoco existe.
   *
   * Solo hasta 'documento_generado': después el cliente firmó un papel que dice ese motivo.
   */
  // `recalcular`: entrar o salir de "cumplimiento" cambia lo que se le entrega (D-023: el ahorro
  // del que termina pagó la moto). Si ya estaba calculada, vuelve al paso del cálculo; si no, el
  // papel saldría con el saldo del motivo anterior.
  async function cambiarMotivo(liquidacionId: string, motivo: MotivoLiquidacion, recalcular = false) {
    const { error } = await supabase.from("liquidaciones")
      .update(recalcular ? { motivo, estado: "en_taller" } : { motivo })
      .eq("id", liquidacionId)
      .in("estado", ["iniciada", "en_taller", "calculada", "documento_generado"]);
    if (!error) await fetchLiquidaciones();
    return { error: error?.message ?? null };
  }

  async function volverACalcular(liquidacionId: string) {
    const { error } = await supabase.from("liquidaciones")
      .update({ estado: "calculada" })
      .eq("id", liquidacionId)
      .eq("estado", "documento_generado");   // candado: nunca desde 'firmada' ni 'cerrada'
    if (!error) await fetchLiquidaciones();
    return { error: error?.message ?? null };
  }

  async function marcarDocumentoGenerado(liquidacionId: string, nombreResponsable: string, cargoResponsable: string) {
    const { error } = await supabase.from("liquidaciones").update({
      estado: "documento_generado",
      nombre_responsable: nombreResponsable,
      cargo_responsable: cargoResponsable,
    }).eq("id", liquidacionId);
    if (!error) await fetchLiquidaciones();
    return { error: error?.message ?? null };
  }

  /**
   * Adjunta la firma a una liquidación YA CERRADA.
   *
   * Pasa de verdad: hay que cerrar la cuenta un día porque la moto se necesita, y el cliente
   * aparece al siguiente. Antes eso no tenía salida — cerrada quedaba "sin firma del cliente"
   * para siempre, aunque él viniera y firmara. Solo pega el documento: NO devuelve la liquidación
   * a "firmada", porque el cierre ya se aplicó (contrato, moto, deudas) y retroceder el estado
   * dejaría el módulo diciendo una cosa y la base otra.
   */
  async function adjuntarFirmaACerrada(liquidacionId: string, file: File) {
    const ext = file.name.split(".").pop();
    const path = `liquidaciones/${liquidacionId}/firmado.${ext}`;
    const { error: uploadError } = await supabase.storage.from("documentos").upload(path, file, { upsert: true });
    if (uploadError) return { error: uploadError.message };
    const { data } = supabase.storage.from("documentos").getPublicUrl(path);
    const { error } = await supabase.from("liquidaciones")
      .update({ documento_firmado_url: data.publicUrl })
      .eq("id", liquidacionId);
    if (error) return { error: error.message };
    await fetchLiquidaciones();
    return { error: null };
  }

  /**
   * Firma en pantalla: guarda la firma, la huella y el documento FINAL ya armado con las dos
   * incrustadas. Deja la liquidación en 'firmada', igual que subir la foto del papel.
   *
   * Con `opts.yaCerrada` sirve para firmar una liquidación **YA CERRADA** (el cliente que no pudo
   * venir y aparece después): guarda la misma evidencia pero **NO mueve el estado ni una cifra**.
   * Sin ese opts el comportamiento es idéntico al de siempre.
   *
   * El PDF va a `documento_firmado_url`, la misma columna de siempre: todo lo que ya la lee
   * —el botón de descargar, el aviso de "cerrada sin firma", el cierre— sigue funcionando sin
   * enterarse de que ahora puede venir de la pantalla en vez de la cámara.
   *
   * Si el PDF falla (html2canvas es delicado), NO se guarda nada a medias: se devuelve el error
   * y la liquidación se queda donde estaba, para poder reintentar o irse por el papel.
   */
  async function firmarDigital(
    liquidacionId: string,
    firmaDataUrl: string,
    huellaDataUrl: string | null,
    htmlFinal: string,
    opts?: { yaCerrada?: boolean; quien?: string },
  ) {
    const subirDataUrl = async (dataUrl: string, nombre: string) => {
      const blob = await (await fetch(dataUrl)).blob();
      const path = `liquidaciones/${liquidacionId}/${nombre}`;
      const { error } = await supabase.storage.from("documentos").upload(path, blob, { upsert: true, contentType: blob.type || "image/png" });
      if (error) throw new Error(error.message);
      return supabase.storage.from("documentos").getPublicUrl(path).data.publicUrl;
    };

    try {
      const { htmlAPdfBlob } = await import("../utils/pdf");
      const pdf = await htmlAPdfBlob(htmlFinal);

      const firmaUrl = await subirDataUrl(firmaDataUrl, "firma.png");
      const huellaUrl = huellaDataUrl ? await subirDataUrl(huellaDataUrl, "huella.png") : null;

      const pathDoc = `liquidaciones/${liquidacionId}/firmado.pdf`;
      const { error: errDoc } = await supabase.storage.from("documentos")
        .upload(pathDoc, pdf, { upsert: true, contentType: "application/pdf" });
      if (errDoc) return { error: errDoc.message };
      const docUrl = supabase.storage.from("documentos").getPublicUrl(pathDoc).data.publicUrl;

      const cambios = cambiosDeFirma({
        docUrl, firmaUrl, huellaUrl,
        fechaISO: new Date().toISOString(),
        yaCerrada: !!opts?.yaCerrada,
      });

      const { error } = await supabase.from("liquidaciones").update(cambios).eq("id", liquidacionId);
      if (error) return { error: error.message };

      // El rastro de la firma tardía: sin esto, mañana nadie sabría que se firmó después del cierre
      // ni qué día ([[regla-esencia-y-rastro]]).
      if (opts?.yaCerrada) {
        const liq = liquidaciones.find(l => l.id === liquidacionId);
        if (liq?.contrato_id) {
          await supabase.from("contratos_auditoria").insert({
            contrato_id: liq.contrato_id,
            campo: `liquidación ${liq.numero} · firma`,
            valor_anterior: "cerrada sin firma del cliente",
            valor_nuevo: "firmada en pantalla despues del cierre (firma + huella). El estado y las cifras no se tocaron.",
            editado_por: opts.quien ?? null,
          });
        }
      }

      await fetchLiquidaciones();
      return { error: null };
    } catch (e) {
      return { error: e instanceof Error ? e.message : "No se pudo guardar la firma." };
    }
  }

  /**
   * DEVOLVER una liquidación de "firmada" a "pendiente de firma" (11-sep-2026).
   *
   * 🔴 POR QUÉ EXISTE. Subir el documento marca la liquidación como firmada **solo porque alguien
   * subió un archivo** — el sistema no puede mirar adentro del PDF a ver si trae firma. Y justo
   * al lado está "Descargar para enviar", que produce el documento SIN firmar. Pasó de verdad
   * (LIQ-0046, JHEFERSON GARCIA SILVA): se subió el documento en blanco y quedó dada por firmada,
   * sin manera de devolverla. Ni se podía cerrar —porque no estaba firmada de verdad— ni
   * corregir, porque "volver a calcular" tiene candado desde que se firma.
   *
   * La CUENTA no se toca: vuelve al paso anterior, que es donde estaba. Lo que se borra es el
   * archivo equivocado, para que no quede pegado haciéndose pasar por el bueno.
   *
   * 🔴 El candado `estado = 'firmada'`: desde 'cerrada' NO se devuelve. Ahí el cierre ya movió
   * plata, contrato y moto; retroceder el estado dejaría la pantalla diciendo una cosa y la base
   * otra. Esa liquidación se arregla con el botón de adjuntar la firma, no devolviéndola.
   */
  /**
   * ANULAR una liquidación empezada por error (mig 155).
   *
   * 🔴 EL HUECO QUE CIERRA: iniciarla sobre el contrato equivocado lo dejaba BLOQUEADO para
   * siempre — no deja empezar otra mientras haya una en curso, y no había cómo deshacerla.
   *
   * 🔴 SOLO ANTES DEL CIERRE. Cerrar es lo que mueve plata (salda deudas, cierra el convenio, pone
   * el ahorro en 0, crea la deuda del faltante); deshacer eso es otro problema. Antes del cierre
   * la liquidación solo creó su fila y una orden de taller, y las dos se revierten limpio.
   * El `.neq("estado", "cerrada")` es el candado de verdad: aunque alguien llame esta función con
   * una cerrada, la BD no la deja.
   *
   * SE MARCA, NO SE BORRA: una liquidación empezada sobre un cliente real es un hecho que pasó, y
   * el contrato estuvo bloqueado mientras tanto. Queda quién, cuándo y por qué (regla del RASTRO).
   */
  async function anularLiquidacion(liquidacionId: string, quien: string, motivo: string) {
    if (!motivo.trim()) return { error: "Escribe por qué se anula: queda en el historial del contrato." };
    const liq = liquidaciones.find(l => l.id === liquidacionId);
    if (liq?.estado === "cerrada") return { error: "Una liquidación CERRADA no se anula: ahí ya se movió plata, contrato y moto." };

    const { error } = await supabase.from("liquidaciones").update({
      estado: "anulada",
      anulada_por: quien || null,
      anulada_motivo: motivo.trim(),
      anulada_at: new Date().toISOString(),
    }).eq("id", liquidacionId).neq("estado", "cerrada");
    if (error) return { error: error.message };

    // La orden de taller que creó la liquidación deja de tener sentido. Solo se cierra si el
    // mecánico todavía no la trabajó: si ya la tocó, su trabajo es real y se respeta.
    if (liq?.taller_id) {
      await supabase.from("taller")
        .update({ estado_tecnico: "Finalizado", fecha_salida: hoyISO(),
                  detalle: `Liquidación ${liq.numero} ANULADA — ${motivo.trim()}` })
        .eq("id", liq.taller_id).eq("estado_tecnico", "Pendiente");
    }

    // La moto vuelve a donde estaba: 'Asignada' si el contrato sigue activo, 'Disponible' si no.
    // Sin esto quedaría en Mantenimiento sin orden abierta y no la podría usar nadie.
    if (liq?.moto_id) {
      await supabase.from("motos")
        .update({ estado: await estadoMotoTrasLiberar(liq.moto_id) })
        .eq("id", liq.moto_id).eq("estado", "Mantenimiento");
    }

    // El rastro en el contrato: por qué estuvo bloqueado y quién lo liberó.
    if (liq?.contrato_id) {
      await supabase.from("contratos_auditoria").insert({
        contrato_id: liq.contrato_id,
        campo: `liquidación ${liq.numero}`,
        valor_anterior: liq.estado,
        valor_nuevo: `ANULADA — ${motivo.trim()}`,
        editado_por: quien,
      });
    }
    return { error: null };
  }

  /**
   * REABRIR una liquidación CERRADA SIN FIRMA (D-113, mig 243). Solo ADMIN_PRINCIPAL.
   *
   * Todo lo hace la base en una sola función: vuelve la liquidación al paso del cálculo y deja el
   * contrato, el ahorro, las deudas, los acuerdos y el cliente como estaban justo antes del cierre.
   * La moto NO se toca. Si algo cambió después del cierre (un pago, una deuda tocada), la base no
   * reabre y dice qué fue.
   */
  async function reabrirLiquidacion(liquidacionId: string, motivo: string) {
    if (!motivo.trim()) return { error: "Escribe por qué se reabre: queda en el historial del contrato." };
    const { data, error } = await supabase.rpc("reabrir_liquidacion", {
      p_liquidacion_id: liquidacionId,
      p_motivo: motivo.trim(),
    });
    if (error) return { error: error.message };
    await fetchLiquidaciones();
    const r = (data ?? {}) as { faltante_borrado?: number; moto_de_otro?: string | null };
    const avisos: string[] = [];
    if ((r.faltante_borrado ?? 0) > 0) {
      avisos.push(`Se quitó la deuda de $${Math.round(r.faltante_borrado ?? 0).toLocaleString("es-CO")} que había dejado el cierre.`);
    }
    if (r.moto_de_otro) {
      avisos.push(`La moto ${r.moto_de_otro} ya la tiene otro cliente: sigue con él.`);
    }
    return { error: null, aviso: avisos.length > 0 ? avisos.join(" ") : null };
  }

  async function devolverAPendienteDeFirma(liquidacionId: string, quien: string, motivo: string) {
    const liq = liquidaciones.find(l => l.id === liquidacionId);

    const { error } = await supabase.from("liquidaciones").update({
      estado: "documento_generado",
      documento_firmado_url: null,
      firma_cliente_url: null,
      huella_cliente_url: null,
      fecha_firma: null,
    }).eq("id", liquidacionId).eq("estado", "firmada");
    if (error) return { error: error.message };

    // El archivo malo se quita del Storage. Si falla no se frena: lo importante ya pasó — la
    // liquidación dejó de estar marcada como firmada. Un archivo huérfano no engaña a nadie
    // porque ya no está colgado de ninguna liquidación.
    const url = liq?.documento_firmado_url;
    if (url) {
      const i = url.indexOf("/documentos/");
      if (i >= 0) await supabase.storage.from("documentos").remove([url.slice(i + "/documentos/".length)]);
    }

    // Queda el rastro: quién la devolvió y por qué. Sin esto, mañana nadie sabría si el documento
    // nunca existió o si alguien lo quitó.
    if (liq?.contrato_id) {
      await supabase.from("contratos_auditoria").insert({
        contrato_id: liq.contrato_id,
        campo: `liquidación ${liq.numero}`,
        valor_anterior: "firmada",
        valor_nuevo: `pendiente de firma — ${motivo}`,
        editado_por: quien,
      });
    }

    await fetchLiquidaciones();
    return { error: null };
  }

  async function subirDocumentoFirmado(liquidacionId: string, file: File) {
    const ext = file.name.split(".").pop();
    const path = `liquidaciones/${liquidacionId}/firmado.${ext}`;
    const { error: uploadError } = await supabase.storage.from("documentos").upload(path, file, { upsert: true });
    if (uploadError) return { error: uploadError.message };

    const { data } = supabase.storage.from("documentos").getPublicUrl(path);
    const { error } = await supabase.from("liquidaciones").update({
      estado: "firmada",
      documento_firmado_url: data.publicUrl,
    }).eq("id", liquidacionId);
    if (!error) await fetchLiquidaciones();
    return { error: error?.message ?? null };
  }

  /**
   * Cierra la liquidación. TODO en una sola función de la base (mig 105): o pasa todo, o no pasa
   * nada. Antes eran 4 escrituras sueltas desde el navegador y si se caía el internet a la mitad
   * quedaba la liquidación 'cerrada' con el contrato 'Activo' — el cliente que ya entregó la moto
   * seguía en el Panel Hoy con su cuota por cobrar.
   *
   * Además ahora SALDA: las deudas y el convenio que se cruzaron contra el ahorro quedan pagados,
   * el ahorro se pone en cero, y si no alcanzó, el faltante queda como UNA deuda viva para poder
   * cobrársela si vuelve (regla del dueño).
   */
  async function confirmarCierre(liquidacionId: string, cerradaPor: string, sigueConEmpresa = false, baseNueva = 0, saldoParaNueva = 0) {
    const { data, error } = await supabase.rpc("cerrar_liquidacion", {
      p_liquidacion_id: liquidacionId,
      p_cerrada_por: cerradaPor,
      p_sigue_con_empresa: sigueConEmpresa,
      // Cuánto de su saldo queda DIRECTO como base de la moto nueva (mig 114): la BD lo escribe
      // en clientes.ingreso_inicial y el wizard lo precarga solo — sin pasos a mano de por medio.
      p_base_nueva: sigueConEmpresa ? baseNueva : 0,
      // Y cuánto queda A FAVOR para ese contrato nuevo (mig 115): el wizard lo pasa como
      // saldo_favor_apertura al crearlo, con su origen en la auditoría.
      p_saldo_para_nueva: sigueConEmpresa ? saldoParaNueva : 0,
    });
    if (error) return { error: error.message };
    await fetchLiquidaciones();
    const r = (data ?? {}) as { deuda_creada?: boolean; faltante?: number; estado_cliente?: string; lista_negra?: boolean; base_trasladada?: number; saldo_para_nueva?: number };
    const avisos: string[] = [];
    if (r.deuda_creada) {
      avisos.push(`El ahorro no alcanzó: quedaron $${Math.round(r.faltante ?? 0).toLocaleString("es-CO")} como deuda del cliente, para cobrárselos si vuelve.`);
    }
    if (r.estado_cliente === "Aprobado") {
      avisos.push("El cliente quedó listo para su contrato nuevo — ya lo puedes elegir en el wizard.");
    }
    if ((r.base_trasladada ?? 0) > 0) {
      avisos.push(`$${Math.round(r.base_trasladada ?? 0).toLocaleString("es-CO")} quedaron como base de su moto nueva — el wizard la precarga solo.`);
    }
    if ((r.saldo_para_nueva ?? 0) > 0) {
      avisos.push(`$${Math.round(r.saldo_para_nueva ?? 0).toLocaleString("es-CO")} quedaron A FAVOR para su contrato nuevo — entran solos al crearlo, con su origen anotado.`);
    }
    // Si quedó en lista negra pero se marcó que sigue, hay que decirlo: son dos cosas que se
    // contradicen y el funcionario tiene que enterarse ANTES de prometerle una moto.
    if (r.lista_negra && r.estado_cliente === "Aprobado") {
      avisos.push("⚠️ OJO: quedó en LISTA NEGRA por el saldo pendiente. Revísalo antes de entregarle otra moto.");
    }
    return { error: null, avisoDeuda: avisos.length > 0 ? avisos.join(" ") : null };
  }

  return {
    liquidaciones,
    loading,
    iniciarLiquidacion,
    registrarRevisionTaller,
    calcularSaldo,
    marcarDocumentoGenerado,
    volverACalcular,
    cambiarMotivo,
    subirDocumentoFirmado,
    devolverAPendienteDeFirma,
    anularLiquidacion,
    reabrirLiquidacion,
    adjuntarFirmaACerrada,
    firmarDigital,
    confirmarCierre,
  };
}

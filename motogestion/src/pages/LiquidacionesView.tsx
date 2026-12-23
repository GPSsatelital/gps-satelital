import { useEffect, useState } from "react";
import { useLiquidaciones, puedeReabrirse, type Liquidacion, type DetalleDano, type DetalleDeuda, type MotivoLiquidacion } from "../hooks/useLiquidaciones";
import { useUbicaciones } from "../hooks/useUbicaciones";
import { usePagos, saldoAFavorDe, esPagoDeCaja } from "../hooks/usePagos";
import { useClientes } from "../hooks/useClientes";
import { useMotos, type Moto } from "../hooks/useMotos";
import { useContratos } from "../hooks/useContratos";
import { useTaller, type TallerItem } from "../hooks/useTaller";
import { useAuth } from "../contexts/AuthContext";
import { abrirDocumento, descargarDocumento } from "../lib/storagePrivado";
import { useScope } from "../contexts/SubadminScopeContext";
import { imprimirLiquidacion, htmlLiquidacion } from "../utils/generarDocumentoLiquidacion";
import { generarReciboEgresoLiquidacion } from "../utils/generarReciboEgresoLiquidacion";
import ModalFirmaLiquidacion from "../components/ModalFirmaLiquidacion";
import { ajusteSalidaLedger } from "../utils/cicloPago";
import { desgloseDeudas } from "../utils/desgloseLiquidacion";
import { plataQueEsDelCliente, faltaParaCumplimiento, acuerdosEnLaLiquidacion, ahorroDeLosAcuerdos, conAbonado, diasGuardadosRodados, rodadoAlDia, type RodadoPendiente } from "../utils/cuentaLiquidacion";
import { supabase } from "../lib/supabase";
import { useDeudas } from "../hooks/useDeudas";
import { useConvenios } from "../hooks/useConvenios";
import { hoyISO } from "../utils/fecha";
import { generarHTMLPazYSalvo } from "../hooks/useDocumentos";
import { recepcionDelContrato, entradaVigente, diaDeLaRecepcion, esDevolucionAlCliente } from "../utils/recepcionDelContrato";
import MoneyInput from "../components/MoneyInput";

const card: React.CSSProperties = { background: "var(--card)", borderRadius: 16, padding: 16, boxShadow: "0 10px 30px rgba(15,23,42,0.08)" };
const btn = (bg: string, color = "var(--card)"): React.CSSProperties => ({ background: bg, color, border: "none", borderRadius: 12, padding: "10px 16px", fontWeight: 700, cursor: "pointer", fontSize: 13 });
const inputStyle: React.CSSProperties = { width: "100%", padding: "10px 12px", borderRadius: 12, border: "1px solid var(--line2)", fontSize: 13, outline: "none" };
const label: React.CSSProperties = { fontSize: 13, fontWeight: 600, color: "var(--muted2)", marginBottom: 4, display: "block" };

const ESTADO_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  iniciada: { label: "Iniciada", color: "var(--warn-ink)", bg: "var(--warn-soft)" },
  en_taller: { label: "En taller", color: "var(--indigo-ink)", bg: "var(--indigo-soft)" },
  calculada: { label: "Calculada", color: "var(--accent-ink)", bg: "var(--accent-soft)" },
  documento_generado: { label: "Doc. generado", color: "var(--violet)", bg: "var(--indigo-soft)" },
  firmada: { label: "Firmada", color: "var(--ok-ink)", bg: "var(--ok-soft)" },
  cerrada: { label: "Cerrada", color: "var(--muted3)", bg: "var(--soft)" },
  anulada: { label: "Anulada", color: "var(--bad)", bg: "var(--bad-soft)" },
};

const PASOS = ["iniciada", "en_taller", "calculada", "documento_generado", "firmada", "cerrada"];

const MOTIVO_LABEL: Record<MotivoLiquidacion, string> = {
  cumplimiento: "Cumplimiento de contrato",
  retiro_voluntario: "Retiro voluntario",
  incumplimiento: "Incumplimiento",
};

function Badge({ estado }: { estado: string }) {
  const cfg = ESTADO_CONFIG[estado] ?? { label: estado, color: "var(--muted2)", bg: "var(--line)" };
  return <span style={{ display: "inline-block", padding: "4px 10px", borderRadius: 999, background: cfg.bg, color: cfg.color, fontSize: 12, fontWeight: 700 }}>{cfg.label}</span>;
}

function Stepper({ estado }: { estado: string }) {
  const idx = PASOS.indexOf(estado);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap", margin: "12px 0" }}>
      {PASOS.map((p, i) => {
        const cfg = ESTADO_CONFIG[p];
        const activo = i === idx;
        const pasado = i < idx;
        return (
          <div key={p} style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <div style={{
              width: 28, height: 28, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 11, fontWeight: 700,
              background: pasado ? "var(--ok2)" : activo ? cfg.bg : "var(--line)",
              color: pasado ? "var(--card)" : activo ? cfg.color : "var(--faint)",
              border: activo ? `2px solid ${cfg.color}` : "2px solid transparent",
            }}>
              {pasado ? "✓" : i + 1}
            </div>
            <span style={{ fontSize: 10, color: activo ? cfg.color : "var(--faint)", fontWeight: activo ? 700 : 400, display: "none" }}>{cfg.label}</span>
            {i < PASOS.length - 1 && <div style={{ width: 16, height: 2, background: pasado ? "var(--ok2)" : "var(--line)" }} />}
          </div>
        );
      })}
      <span style={{ marginLeft: 8, fontSize: 12, fontWeight: 700, color: ESTADO_CONFIG[estado]?.color }}>{ESTADO_CONFIG[estado]?.label}</span>
    </div>
  );
}

export default function LiquidacionesView() {
  const { profile } = useAuth();
  const role = profile?.role ?? "SECRETARIA";
  // Cerrar sin la firma del cliente: ADMIN, ADMIN_PRINCIPAL y SECRETARIA (ella es quien recibe
  // los documentos cuando el cliente los trae). Se deja como rol y no como permiso por persona
  // para no tocar `_acciones_default()` en SQL, que es delicada; si algún día hay que repartirlo
  // persona por persona, se convierte en una acción del catálogo.
  const puedeCerrarSinFirma = role === "ADMIN" || role === "ADMIN_PRINCIPAL" || role === "SECRETARIA";
  // Devolver una liquidación mal marcada como firmada. Misma gente: la secretaria es la que sube
  // los documentos y la que primero se da cuenta del error (decisión del dueño, 11-sep-2026).
  const puedeDevolverFirma = puedeCerrarSinFirma;
  // SECRETARIA entra con el flujo COMPLETO, cierre incluido (decisión del dueño, 22-ago): ella
  // maneja la plata de oficina, el lector de huella está en su PC, y sin ella el cliente firmado
  // quedaba esperando a que un admin diera el clic del cierre. La RLS ya la dejaba desde la mig
  // 026 — solo esta pantalla la rebotaba (hallazgo de la auditoría del 12-ago).
  const esAdmin = role === "ADMIN" || role === "ADMIN_PRINCIPAL" || role === "SECRETARIA";

  const { filtrarMotos } = useScope();
  const { liquidaciones, loading, registrarRevisionTaller, calcularSaldo, marcarDocumentoGenerado, subirDocumentoFirmado, devolverAPendienteDeFirma, anularLiquidacion, reabrirLiquidacion, adjuntarFirmaACerrada, firmarDigital, volverACalcular, cambiarMotivo, confirmarCierre } = useLiquidaciones();
  const [firmando, setFirmando] = useState(false);
  const { clientes } = useClientes();
  const { motos: todasMotos } = useMotos();
  const { contratos } = useContratos();
  const { taller } = useTaller();
  const { recepciones, acuerdos: acuerdosTiempo } = useUbicaciones();
  const { pagos } = usePagos();
  // Con otro nombre: `deudas` es el formulario de la revisión de taller.
  const { deudas: deudasBD } = useDeudas();
  const { convenios: conveniosBD } = useConvenios();
  const motos = filtrarMotos(todasMotos);

  // Se guarda el ID, NO el objeto. Guardar el objeto era una FOTOCOPIA: al seleccionar se copiaba
  // una vez y esa copia ya no cambiaba nunca. Entonces se le daba a "Registrar revisión y
  // calcular", la base se actualizaba de verdad... y la pantalla seguía mostrando el mismo paso,
  // como congelada. Es lo que reportó el dueño al intentar su primera liquidación.
  // Derivándolo de la lista, cada refresco se ve solo.
  const [selId, setSelId] = useState<string | null>(null);
  const sel = selId ? (liquidaciones.find(l => l.id === selId) ?? null) : null;
  const setSel = (l: Liquidacion | null) => setSelId(l?.id ?? null);

  // Estados formulario taller
  const [obsT, setObsT] = useState("");
  const [danos, setDanos] = useState<DetalleDano[]>([{ concepto: "", monto: 0 }]);
  const [deudas, setDeudas] = useState<DetalleDeuda[]>([{ concepto: "", monto: 0 }]);
  const [nombreResp, setNombreResp] = useState("");
  const [cargoResp, setCargoResp] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  // El aviso lleva su tipo EXPLÍCITO. Antes se pintaba verde salvo que el texto contuviera la
  // palabra "error" — un fallo de red o de la BD salía en verde y el funcionario seguía como si
  // todo hubiera quedado guardado.
  const [msgState, setMsgState] = useState<{ texto: string; esError: boolean } | null>(null);
  const msg = msgState;
  const setMsg = (texto: string | null, esError = false) =>
    setMsgState(texto === null ? null : { texto, esError: esError || /^error|error:/i.test(texto) });
  // A 375px las dos columnas fijas (320px + detalle) partían la pantalla: mismo patrón de
  // isMobile que usan las demás vistas.
  const [isMobile, setIsMobile] = useState(window.innerWidth < 900);
  useEffect(() => {
    const h = () => setIsMobile(window.innerWidth < 900);
    window.addEventListener("resize", h);
    return () => window.removeEventListener("resize", h);
  }, []);

  // EL DÍA EN QUE SE GUARDÓ LA MOTO. Regla del dueño (19-ago): «se liquida hasta el día en que se
  // guardó o se retuvo el vehículo» — regla 9 del libro de cajas. Antes acá iba `hoyDate()`, así
  // que al cliente se le cobraban los días que la moto llevaba en la BODEGA DE LA EMPRESA, y la
  // cifra CAMBIABA según el día en que alguien abriera la pantalla: dos personas revisando la
  // misma liquidación veían números distintos.
  // Caso real (DANIEL DIAZ, RNG53H): contando hasta hoy le salían 8 semanas ($1.560.000) y
  // quedaba debiendo $662.000; contando hasta el día que se guardó, se le DEVUELVEN $313.000.
  const [fechaEntregaMoto, setFechaEntregaMoto] = useState("");
  // Si la persona la cambió a mano, ya no se le vuelve a poner la propuesta encima.
  const [fechaTocada, setFechaTocada] = useState(false);
  // ¿La persona sigue con la empresa? Decide si al cerrar queda "Aprobado" (listo para otra moto)
  // o "Retirado". Se pregunta al cerrar, que es el momento en que se sabe con certeza.
  const [sigueConEmpresa, setSigueConEmpresa] = useState(false);
  const [baseNueva, setBaseNueva] = useState(0);   // cuánto del saldo queda como base de la moto nueva
  const [saldoParaNueva, setSaldoParaNueva] = useState(0);   // y cuánto queda a favor para ese contrato

  // Se precarga con la recepción del vehículo, que es donde SÍ queda esa fecha cuando el
  // funcionario pasó por el formulario de las 6 fotos. Si no hay recepción —hoy 20 de las 44
  // retenidas no la tienen— el campo nace vacío y el ADMIN la escribe. Decisión del dueño:
  // sin fecha NO se deja calcular, porque cualquier otra cosa es adivinar con la plata del cliente.
  // 9-dic (mig 238): lo que se propone es la fecha YA USADA en el cálculo (`fecha_corte`) y, si todavía
  // no se calculó, el día en que la moto ENTRÓ a la empresa (`entradaVigente`: la devolución al cliente
  // no cuenta como «se guardó», y si entró dos veces seguidas cuenta la primera). Se pone una vez por
  // liquidación y NO se pisa si la persona la cambió: antes se volvía a escribir sola cada vez que la
  // app refrescaba los datos, y la LIQ-0142 se dañó así 4 minutos después de corregirla.
  const contratoSel = sel ? (contratos.find(ct => ct.id === sel.contrato_id) ?? null) : null;
  const motosDelContratoSel = contratoSel ? contratos.filter(x => x.moto_id === contratoSel.moto_id) : [];
  const entradaSel = contratoSel ? entradaVigente(recepciones, contratoSel, motosDelContratoSel) : null;
  const fechaPropuesta = sel?.fecha_corte ?? (entradaSel ? diaDeLaRecepcion(entradaSel) : "");
  // Si lo último registrado de la moto es que se la devolvieron, se dice: así se entiende por qué la
  // fecha viene vacía y no se escribe el día de la devolución creyendo que es el de la entrada.
  const ultimaRecSel = contratoSel ? recepcionDelContrato(recepciones, contratoSel, motosDelContratoSel) : null;
  const devueltaEl = !entradaSel && ultimaRecSel && esDevolucionAlCliente(ultimaRecSel) && !(ultimaRecSel.motivo ?? "").startsWith("prestamo_")
    ? diaDeLaRecepcion(ultimaRecSel) : null;
  useEffect(() => { setFechaTocada(false); }, [selId]);
  useEffect(() => {
    if (!sel) { setFechaEntregaMoto(""); return; }
    if (!fechaTocada) setFechaEntregaMoto(fechaPropuesta);
  }, [selId, fechaPropuesta, fechaTocada]);

  // TRAER SOLA LA REVISIÓN DEL MECÁNICO. Antes él la escribía en su orden de Taller y aquí había
  // que RE-TECLEARLA: dos formularios para lo mismo. Nadie sabía que tenía que volver a copiarla,
  // y por eso hay 11 liquidaciones atascadas en "En taller" desde la LIQ-0001.
  // Se trae lo que él escribió (el detalle y los repuestos) y se deja EDITABLE.
  // OJO: el COSTO del taller NO se copia a los daños. Ese es lo que gastó la EMPRESA; los daños
  // son lo que se le cobra AL CLIENTE, y son dos decisiones distintas. Confundirlas sería
  // descontarle del ahorro el aceite y los frenos que la empresa asume.
  // Los daños y las deudas ya guardados se vuelven a cargar en el formulario. Sin esto, volver a
  // calcular arrancaba en blanco y se perdía lo que el funcionario ya había escrito.
  useEffect(() => {
    if (!sel) {
      setDanos([{ concepto: "", monto: 0 }]);
      setDeudas([{ concepto: "", monto: 0 }]);
      return;
    }
    setDanos(sel.detalle_danos?.length ? sel.detalle_danos : [{ concepto: "", monto: 0 }]);
    setDeudas(deudasEditables(sel));
  }, [selId]);

  useEffect(() => {
    if (!sel) { setObsT(""); return; }
    if (sel.observaciones_taller) { setObsT(sel.observaciones_taller); return; }
    const orden = sel.taller_id ? taller.find(t => t.id === sel.taller_id) : null;
    if (orden && orden.estado_tecnico === "Finalizado") {
      const partes = [orden.detalle?.trim(), orden.repuestos?.trim() ? `Repuestos: ${orden.repuestos.trim()}` : ""]
        .filter(Boolean);
      setObsT(partes.join("\n"));
    } else {
      setObsT("");
    }
  }, [sel, taller]);

  /**
   * BUSCADOR (16-sep-2026, pedido del dueño). Busca por número, cliente, cédula y **placa**: *"que
   * también salga la placa que tuvo asignada en ese contrato, para tener relación y poder
   * identificar mejor y más rápido a la hora de buscar a alguien"*. La placa es como la gente
   * reconoce un contrato — más que por el número de la liquidación.
   */
  const coincide = (l: Liquidacion, q: string) => {
    if (!q) return true;
    const cl = clienteDe(l);
    return [l.numero, cl?.nombre, cl?.cedula, motoDe(l)?.placa]
      .filter(Boolean).join(" ").toLowerCase().includes(q);
  };

  // Una ANULADA no es activa —no hay nada que trabajar en ella— pero tampoco se esconde: baja al
  // grupo de las terminadas, como constancia de que ese contrato estuvo bloqueado y por qué.
  const q = busqueda.trim().toLowerCase();
  const activas = liquidaciones.filter((l) => l.estado !== "cerrada" && l.estado !== "anulada" && coincide(l, q));
  const cerradas = liquidaciones.filter((l) => (l.estado === "cerrada" || l.estado === "anulada") && coincide(l, q));

  /** Pagos confirmados del contrato — la base del saldo a favor. */
  function pagosDelContrato(contratoId: string) {
    return pagos.filter(p => p.contrato_id === contratoId && p.estado === "Confirmado");
  }

  // Lo que el cliente pagó DESPUÉS del día en que supuestamente se guardó la moto. Si la moto estaba
  // guardada, casi nunca pasa; si pasa mucho, lo más probable es que se la devolvieron sin registrarlo
  // (LUIS BERMUDEZ, LIQ-0142: 18 pagos, $1.260.000 después del 22-sep, y la cuenta cortaba el 22-sep).
  // No frena nada: avisa. Fuera los internos (base adelantada, saldo a favor) y el alquiler de la
  // prestada, que se paga justamente mientras la suya está guardada.
  const pagosDespuesDelCorte = sel && fechaEntregaMoto
    ? pagosDelContrato(sel.contrato_id).filter(p =>
        (p.fecha ?? "").slice(0, 10) > fechaEntregaMoto && p.valor > 0
        && esPagoDeCaja(p) && p.tipo_registro !== "alquiler_reemplazo")
    : [];
  const plataDespuesDelCorte = pagosDespuesDelCorte.reduce((s, p) => s + p.valor, 0);
  const avisoPagosDespues = pagosDespuesDelCorte.length > 0
    ? `Después del ${new Date(fechaEntregaMoto + "T00:00:00").toLocaleDateString("es-CO", { day: "numeric", month: "long" })} el cliente pagó $${plataDespuesDelCorte.toLocaleString("es-CO")} en ${pagosDespuesDelCorte.length} ${pagosDespuesDelCorte.length === 1 ? "pago" : "pagos"}.`
    : null;

  /** La orden de taller que creó ESTA liquidación (se vincula en `taller_id` al iniciarla). */
  function ordenDe(l: Liquidacion): TallerItem | null {
    return l.taller_id ? (taller.find(t => t.id === l.taller_id) ?? null) : null;
  }

  function seleccionar(l: Liquidacion) {
    setSel(l);
    setMsg(null);
    // Si la liquidación aún no tiene revisión escrita, se PRECARGA con lo que puso el mecánico
    // en su orden de taller. Antes había que reescribir a mano lo mismo que él ya había
    // registrado, y la liquidación se quedaba en "en taller" aunque la orden estuviera
    // Finalizado — nadie entendía por qué. Se precarga, NO se da por hecho: el costo de daños
    // se descuenta del ahorro del cliente, así que alguien lo confirma antes de calcular.
    const orden = ordenDe(l);
    setObsT(l.observaciones_taller ?? (orden ? textoRevisionDe(orden) : ""));
    // Los DAÑOS se dejan en blanco a propósito. NO son lo que gastó el taller: son lo que se
    // le COBRA AL CLIENTE, y eso se le resta del ahorro (saldo = ahorro − deudas − daños).
    // Un cambio de frenos o de aceite lo gasta el taller pero NO se le cobra: es desgaste
    // normal del negocio. Solo se cobra lo que el cliente dañó (farol roto, abolladura).
    // Precargar el costo del taller aquí le habría cobrado al cliente hasta el mantenimiento.
    setDanos(l.detalle_danos.length > 0 ? l.detalle_danos : [{ concepto: "", monto: 0 }]);
    setDeudas(deudasEditables(l));
    setNombreResp(l.nombre_responsable ?? "");
    setCargoResp(l.cargo_responsable ?? "");
  }

  /** Arma el texto de observaciones a partir de lo que registró el mecánico. */
  function textoRevisionDe(o: TallerItem): string {
    const partes = [o.detalle?.trim()];
    if (o.repuestos?.trim()) partes.push(`Repuestos: ${o.repuestos.trim()}`);
    if (o.costo > 0) partes.push(`Costo de taller: $${o.costo.toLocaleString("es-CO")}`);
    return partes.filter(Boolean).join(" · ");
  }

  function clienteDe(liq: Liquidacion) {
    return clientes.find((c) => c.id === liq.cliente_id);
  }

  function motoDe(liq: Liquidacion) {
    return motos.find((m) => m.id === liq.moto_id) ?? null;
  }

  /**
   * Las deudas que el funcionario puede EDITAR: las que escribió una persona.
   *
   * Deja fuera las que pone el sistema al calcular (los días que rodó, su ahorro de esos días,
   * lo prepagado). Si se precargaran en el formulario, al volver a calcular se sumarían encima
   * de las que el cálculo genera de nuevo — se le cobraría dos veces.
   */
  function deudasEditables(l: Liquidacion): DetalleDeuda[] {
    const manuales = (l.detalle_deudas ?? []).filter(d => !d.auto);
    return manuales.length > 0 ? manuales : [{ concepto: "", monto: 0 }];
  }

  // D-120: lo que queda del rodado por deuda, con el valor de la semana de cada rodado (para saber si
  // el renglón guardado lo puso el sistema). Si la base no responde, no se toca nada.
  async function rodadosDelContrato(contratoId: string, fecha: string) {
    const [{ data: pend, error }, { data: rods }] = await Promise.all([
      supabase.rpc("rodado_pendiente_liquidacion", { p_contrato: contratoId, p_fecha: fecha }),
      supabase.from("rodados_por_deuda").select("numero, valor_semana").eq("contrato_id", contratoId),
    ]);
    if (error) return [];
    return ((pend ?? []) as RodadoPendiente[]).map(r => ({
      ...r,
      valor_semana: Number(((rods ?? []) as Array<{ numero: string; valor_semana: number }>).find(x => x.numero === r.numero)?.valor_semana ?? 0),
    }));
  }

  async function handleRegistrarTaller() {
    if (!sel) return;
    // Sin la fecha de entrega no se calcula. Es la decisión del dueño y no tiene atajo: el ajuste
    // de salida ES una función de esa fecha, así que "calcular sin ella" significa inventarla.
    if (!fechaEntregaMoto) {
      setMsg("Falta el día en que se guardó la moto. Sin esa fecha no se puede calcular: es hasta ahí que se le cobra.", true);
      return;
    }
    if (fechaEntregaMoto > hoyISO()) {
      setMsg("El día en que se guardó la moto no puede ser una fecha futura.", true);
      return;
    }
    // Un daño o una deuda con MONTO pero sin nombre antes se descartaba en silencio: el
    // funcionario digitaba $85.000 del farol, se le olvidaba el concepto, y esos $85.000
    // desaparecían de la cuenta sin ningún aviso.
    const sinNombre = [...danos, ...deudas].filter(d => Number(d.monto) > 0 && !d.concepto.trim());
    if (sinNombre.length > 0) {
      setMsg(`Hay ${sinNombre.length === 1 ? "un renglón" : sinNombre.length + " renglones"} con monto pero sin concepto (${sinNombre.map(d => `$${Number(d.monto).toLocaleString("es-CO")}`).join(", ")}). Escríbele qué es, o bórrale el monto — si se deja así, esa plata NO entra a la cuenta.`, true);
      return;
    }
    if (!confirm(`¿Registrar la revisión de taller y calcular el saldo?\n\nSe le va a cobrar hasta el ${new Date(fechaEntregaMoto + "T00:00:00").toLocaleDateString("es-CO", { day: "2-digit", month: "long", year: "numeric" })}, que es el día en que se guardó la moto.${avisoPagosDespues ? `\n\n⚠️ ${avisoPagosDespues} ¿Seguro que la moto estaba guardada desde ese día?` : ""}`)) return;
    setGuardando(true);
    const danosValidos = danos.filter((d) => d.concepto.trim());
    const totalDanos = danosValidos.reduce((s, d) => s + Number(d.monto), 0);
    // D-046: el renglón del acuerdo se pone al día con lo abonado de verdad desde su firma (no solo
    // cuotas completas). Si el funcionario lo cambió a mano, se respeta.
    const seVaAntes = sel.motivo !== "cumplimiento";
    const acuerdosLiq = acuerdosEnLaLiquidacion(
      deudas.filter((d) => d.concepto.trim()),
      conAbonado(conveniosBD.filter(cv => cv.contrato_id === sel.contrato_id), pagosDelContrato(sel.contrato_id)),
      { seVaAntes },
    );
    // D-120: lo mismo con el renglón del rodado por deuda (antes cobraba también las semanas del
    // contrato que ya salen en «Días que rodó y no pagó»).
    const deudasValidas = rodadoAlDia(acuerdosLiq.renglones, await rodadosDelContrato(sel.contrato_id, fechaEntregaMoto));
    // El formulario muestra la misma cifra que se guarda, no la vieja.
    setDeudas(deudasValidas.length > 0 ? deudasValidas : [{ concepto: "", monto: 0 }]);
    // AJUSTE DE SALIDA (libro de cajas, regla 9): se cobra hasta el día en que ENTREGÓ la moto
    // —no hasta hoy— y lo prepagado no consumido se devuelve (porCobrar suma, aFavor resta).
    // D-046: los días en que la moto estuvo guardada y se rodó no se cobran como usados.
    const contratoLiq = contratos.find(ct => ct.id === sel.contrato_id);
    const diasNoUsados = diasGuardadosRodados(acuerdosTiempo.filter(a => a.contrato_id === sel.contrato_id));
    const ajuste = contratoLiq ? ajusteSalidaLedger(contratoLiq, new Date(fechaEntregaMoto + "T12:00:00"), diasNoUsados) : { pagado: 0, consumido: 0, aFavor: 0, porCobrar: 0, ahorroPorCobrar: 0 };
    // El saldo a favor es plata que el cliente YA entregó: se le devuelve igual que el ahorro
    // (regla del dueño). Va en su propio renglón, no sumado al ahorro, para que la pantalla no
    // diga "ahorro" de un dinero que no es ahorro.
    const saldoFavor = contratoLiq ? saldoAFavorDe(contratoLiq, pagosDelContrato(sel.contrato_id)) : 0;
    // El ahorro que le corresponde de los días que se le cobran: de cada $31.000 diarios, $4.000
    // son suyos. Va sumado a lo que se le devuelve, no restado por dentro del cobro.
    const ahorroDeLosDias = ajuste.ahorroPorCobrar;
    // Los días que rodó sin pagar se cobran completos (porCobrar) y su parte de ahorro se le
    // devuelve (ahorroDeLosDias): el efecto neto es que la empresa cobra solo su tarifa.
    // El total y su explicación salen del MISMO sitio (desgloseDeudas), con prueba propia. Antes
    // el total llevaba el ajuste y el detalle no, así que el documento que el cliente FIRMA
    // mostraba renglones que no sumaban — a ANTONIO le faltaban $108.000 sin explicar.
    const desglose = desgloseDeudas({
      manuales: deudasValidas,
      porCobrar: ajuste.porCobrar,
      ahorroDeLosDias,
      prepagadoNoUsado: ajuste.aFavor,
    });
    const deudasAjustadas = desglose.total;
    const { error } = await registrarRevisionTaller(sel.id, obsT, danosValidos, totalDanos, desglose.renglones, deudasAjustadas, fechaEntregaMoto);
    // Lo que le pertenece sale de `plataQueEsDelCliente` — la MISMA función que usa la ventana de
    // proyección. Antes esta pantalla hacía su propia suma aparte, y leía `ahorro_inicial`: un
    // campo revuelto que la migración de COSTA dejó en CERO en 64 contratos (a esos no se les
    // contaba NADA de base) y que en otros no coincide con el arqueo. El bueno es `base_inicial`.
    // El motivo decide si el ahorro se le entrega o ya pagó la moto (D-023).
    // D-046: si se le cobra un acuerdo entero, el ahorro de las semanas que entraron en él es suyo.
    const renglonesFavor = contratoLiq
      ? [...plataQueEsDelCliente(contratoLiq, sel.motivo), ...ahorroDeLosAcuerdos(acuerdosLiq.cobrados, { seVaAntes })]
      : [];
    const ahorroDelCliente = renglonesFavor.reduce((s, r) => s + r.monto, 0);
    await calcularSaldo(sel.id, ahorroDelCliente, deudasAjustadas, totalDanos, saldoFavor, renglonesFavor);
    setGuardando(false);
    if (error) setMsg(error, true);
    else if (ajuste.aFavor > 0 || ajuste.porCobrar > 0) {
      setMsg(`Revisión registrada. Ajuste de salida por cajas: ${ajuste.aFavor > 0 ? `$${ajuste.aFavor.toLocaleString("es-CO")} a favor del cliente (prepagado no consumido)` : ""}${ajuste.porCobrar > 0 ? `$${ajuste.porCobrar.toLocaleString("es-CO")} por cobrar (días consumidos sin pagar)` : ""} — ya incluido en el saldo.`);
    }
    else setMsg("Revisión registrada correctamente.");
  }

  async function handleGenerarDoc() {
    if (!sel || !nombreResp.trim()) { setMsg("Ingresa el nombre del responsable.", true); return; }
    if (!confirm("¿Generar el documento de liquidación con estos datos?")) return;
    setGuardando(true);
    const { error } = await marcarDocumentoGenerado(sel.id, nombreResp, cargoResp);
    setGuardando(false);
    if (error) { setMsg(error, true); return; }
    imprimirLiquidacion(sel, datosCliente(sel), datosMoto(sel));
  }

  // Los mismos datos, armados igual, para el documento / el borrador / el recibo de egreso.
  // Si cada llamada los armara por su lado, el borrador que el cliente lee podría traer un dato
  // distinto del que termina firmando.
  function datosCliente(l: Liquidacion) {
    const c = clienteDe(l);
    return { nombre: c?.nombre ?? "", cedula: (c as any)?.cedula, telefono: c?.telefono };
  }
  function datosMoto(l: Liquidacion) {
    const m = motoDe(l);
    return m ? { marca: (m as any).marca, modelo: (m as any).modelo, placa: m.placa } : null;
  }

  /** Reimprimir. Si ya firmó, sale CON su firma y su huella; si no, sale como borrador. */
  function handleReimprimir(l: Liquidacion) {
    const yaFirmo = !!l.firma_cliente_url;
    // Sin firma sale en modo PARA FIRMAR, no en borrador: este es el papel que el cliente firma.
    // Antes salía atravesado con "BORRADOR" y la frase "no tiene valor" — y era justo el que se le
    // mandaba a firmar al que no podía venir (defecto reportado por el dueño, 9-sep-2026). El
    // borrador con marca de agua sigue existiendo donde tiene sentido: la vista previa del modal
    // de firma en pantalla, que es cuando el cliente lo está LEYENDO antes de aceptar.
    imprimirLiquidacion(l, datosCliente(l), datosMoto(l), {
      paraFirmar: !yaFirmo,
      firmaUrl: l.firma_cliente_url,
      huellaUrl: l.huella_cliente_url,
      fechaFirma: l.fecha_firma,
    });
  }

  /** Baja el documento como PDF, para mandárselo al cliente que no puede venir a la oficina. */
  async function handleDescargarParaFirmar(l: Liquidacion) {
    setGuardando(true);
    try {
      const { htmlAPdfBlob } = await import("../utils/pdf");
      const html = htmlLiquidacion(l, datosCliente(l), datosMoto(l), { paraFirmar: true });
      const blob = await htmlAPdfBlob(html);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Liquidacion-${l.numero}-${datosMoto(l)?.placa ?? "sin-placa"}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setMsg("Documento descargado. Mándaselo, y cuando lo devuelva firmado súbelo aquí mismo.");
    } catch (e) {
      setMsg("No se pudo armar el PDF: " + ((e as Error).message ?? "error inesperado"), true);
    } finally {
      setGuardando(false);
    }
  }

  function handleReciboEgreso(l: Liquidacion) {
    const m = motoDe(l);
    const c = clienteDe(l);
    generarReciboEgresoLiquidacion(
      l,
      { nombre: c?.nombre ?? "", cedula: (c as any)?.cedula },
      m ? { placa: m.placa, grupo: (m as any).grupo } : null,
      profile?.nombre ?? "",
    );
  }

  async function handleSubirFirmado(file: File) {
    if (!sel) return;

    // 🔴 EL AVISO QUE FALTABA (11-sep-2026). Subir un archivo marca la liquidación como FIRMADA, y
    // el sistema no puede mirar adentro del PDF a ver si trae firma. Antes preguntaba "¿subir este
    // documento firmado?", que es fácil de contestar que sí sin pensar. Ahora dice qué archivo es
    // y qué va a pasar.
    //
    // Y hay un candado concreto: "Descargar para enviar" genera el archivo con el nombre
    // `Liquidacion-LIQ-00XX-PLACA.pdf` y SIN firma. Si el que suben se llama así, casi seguro es
    // ese mismo — es exactamente el error de LIQ-0046. Se avisa con nombre propio.
    const esElQueDescargamos = file.name.toLowerCase().startsWith(`liquidacion-${sel.numero.toLowerCase()}`);
    const aviso = esElQueDescargamos
      ? `OJO: «${file.name}» es el nombre del archivo que genera «Descargar para enviar», y ese sale SIN FIRMA.\n\n`
        + "Si es el documento que el cliente ya firmó y volviste a guardar con ese nombre, sigue. Si no, cancela.\n\n"
      : `Archivo: ${file.name}\n\n`;

    if (!confirm(
      aviso
      + "¿Este archivo TIENE la firma del cliente?\n\n"
      + "Al subirlo, la liquidación queda dada por FIRMADA y lista para cerrar. El sistema no "
      + "puede revisar si la firma está: se fía de lo que tú digas acá.")) return;
    setGuardando(true);
    const { error } = await subirDocumentoFirmado(sel.id, file);
    setGuardando(false);
    if (error) setMsg(error, true);
    else setMsg("Documento firmado subido correctamente.");
  }

  async function handleCambiarMotivo(motivo: MotivoLiquidacion) {
    if (!sel || guardando || motivo === sel.motivo) return;
    // Entrar o salir de "cumplimiento" cambia la plata: el ahorro del que termina pagó la moto
    // (D-023). Si ya estaba calculada, hay que volver a calcular antes de imprimir el papel.
    const recalcular = (motivo === "cumplimiento") !== (sel.motivo === "cumplimiento")
      && (sel.estado === "calculada" || sel.estado === "documento_generado");
    if (!confirm(`¿Cambiar el motivo a "${MOTIVO_LABEL[motivo]}"?\n\nEsto define qué pasa al cerrar: el estado del contrato, el destino de la moto y cómo queda el cliente.`
      + (recalcular ? "\n\nTambién cambia cuánto se le entrega de su ahorro: la liquidación vuelve al paso del cálculo y hay que calcularla otra vez. Los daños y las deudas escritos no se pierden." : ""))) return;
    setGuardando(true);
    const { error } = await cambiarMotivo(sel.id, motivo, recalcular);
    setGuardando(false);
    setMsg(error ? "Error: " + error
      : recalcular ? `Motivo cambiado a "${MOTIVO_LABEL[motivo]}". Vuelve a calcular: cambió lo que se le entrega de su ahorro.`
      : `Motivo cambiado a "${MOTIVO_LABEL[motivo]}".`);
  }

  async function handleVolverACalcular() {
    if (!sel || guardando) return;
    if (!confirm("¿Volver al paso del cálculo para corregir la cuenta?\n\nEl documento que ya imprimiste queda sin valor: hay que generarlo de nuevo con las cifras corregidas.")) return;
    setGuardando(true);
    const { error } = await volverACalcular(sel.id);
    setGuardando(false);
    setMsg(error ? "Error: " + error : "Puedes corregir la cuenta. Al terminar, genera el documento otra vez.");
  }

  async function handleFirmaTardia(file: File) {
    if (!sel || guardando) return;
    if (!confirm("¿Adjuntar este documento firmado a la liquidación ya cerrada?")) return;
    setGuardando(true);
    const { error } = await adjuntarFirmaACerrada(sel.id, file);
    setGuardando(false);
    if (error) setMsg("Error al subir el documento: " + error);
    else {
      setMsg("Documento firmado adjuntado. La liquidación queda completa.");
      setSel(liquidaciones.find(l => l.id === sel.id) ?? null);
    }
  }

  // `sinFirma` = el camino de excepción: el cliente no pudo venir, se cierra igual para que la
  // moto no se quede amarrada, y el papel firmado entra después. La base nunca exigió la firma
  // para cerrar (solo rechaza cerrar dos veces); lo que faltaba era la puerta en la pantalla.
  async function handleCerrar(sinFirma = false) {
    if (!sel || !profile) return;
    if (sigueConEmpresa && baseNueva + saldoParaNueva > sel.saldo_final) {
      setMsg("Base + saldo a favor no pueden sumar más de lo que el cliente tiene a favor.", true);
      return;
    }
    const base = sigueConEmpresa ? Math.max(baseNueva, 0) : 0;
    const paraNueva = sigueConEmpresa ? Math.max(saldoParaNueva, 0) : 0;
    if (!confirm(
      (sinFirma
        ? "CERRAR SIN LA FIRMA DEL CLIENTE\n\nLa empresa se queda sin el papel firmado hasta que él lo traiga. La liquidación va a quedar marcada como «pendiente por firmar» y te la van a seguir recordando todos los días hasta que se suba.\n\n"
        : "")
      + "¿Cerrar definitivamente esta liquidación?\n\n"
      + "Se define el saldo final, se cierra el contrato, se saldan sus deudas y su convenio, y se decide el destino de la moto. No se puede deshacer.\n\n"
      + (sigueConEmpresa
          ? `Marcaste que el cliente SIGUE con la empresa: queda listo para su contrato nuevo.${(base > 0 || paraNueva > 0) ? `\nBase moto nueva: $${base.toLocaleString("es-CO")} · a favor del contrato nuevo: $${paraNueva.toLocaleString("es-CO")} · en efectivo: $${(sel.saldo_final - base - paraNueva).toLocaleString("es-CO")}.` : ""}`
          : "El cliente va a quedar Retirado. Si le vas a entregar otra moto, cancela y marca la casilla antes de cerrar.")
    )) return;
    setGuardando(true);
    const { error, avisoDeuda } = await confirmarCierre(sel.id, profile.id, sigueConEmpresa, base, paraNueva);
    setGuardando(false);
    if (error) setMsg(error, true);
    else {
      // Si el ahorro no alcanzó, se dice cuánto quedó debiendo y que esa plata sigue viva. Antes
      // solo decía "Liquidación cerrada" y nadie sabía que el cliente quedaba con una deuda.
      const cola = sinFirma
        ? " Queda PENDIENTE POR FIRMAR: cuando el cliente traiga el papel, súbelo desde esta misma pantalla."
        : "";
      setMsg(avisoDeuda
        ? `Liquidación cerrada. ${avisoDeuda}${cola}`
        : `Liquidación cerrada. Sus deudas y su convenio quedaron saldados.${cola}`);
      setSel(null);
    }
  }

  async function handleDevolverFirma() {
    if (!sel || !profile) return;
    const motivo = prompt(
      "¿Por qué se devuelve esta liquidación?\n\n"
      + "Queda escrito en el historial del contrato. Ejemplo: «se subió el documento sin firmar».");
    if (motivo === null) return;
    if (!motivo.trim()) { setMsg("Hay que decir por qué se devuelve.", true); return; }
    if (!confirm(
      `¿Devolver ${sel.numero} a pendiente de firma?\n\n`
      + "La cuenta NO se toca: vuelve al paso anterior, esperando la firma del cliente. "
      + "El archivo que se había subido se borra, para que no quede haciéndose pasar por el bueno.")) return;
    setGuardando(true);
    const { error } = await devolverAPendienteDeFirma(sel.id, profile.id, motivo.trim());
    setGuardando(false);
    setMsg(error ?? `${sel.numero} volvió a quedar pendiente de firma. El documento anterior se borró.`, !!error);
  }

  /**
   * ANULAR: para la que se empezó sobre el contrato equivocado. Sin esto ese contrato quedaba
   * bloqueado para siempre — el sistema no deja abrir otra mientras haya una en curso.
   */
  async function handleAnular() {
    if (!sel || !profile) return;
    const motivo = prompt(
      `¿Por qué se anula ${sel.numero}?

`
      + "Queda escrito en el historial del contrato. Ejemplo: «se inició sobre el cliente equivocado».");
    if (motivo === null) return;
    if (!motivo.trim()) { setMsg("Hay que decir por qué se anula.", true); return; }
    if (!confirm(
      `¿Anular ${sel.numero}?

`
      + "El contrato queda libre para empezar otra liquidación y la moto vuelve a su estado. "
      + "La liquidación NO se borra: queda marcada como anulada, con tu nombre y el motivo.")) return;
    setGuardando(true);
    const { error } = await anularLiquidacion(sel.id, profile.id, motivo.trim());
    setGuardando(false);
    if (!error) setSel(null);
    setMsg(error ?? `${sel.numero} quedó anulada. El contrato ya está libre.`, !!error);
  }

  /**
   * REABRIR la cerrada SIN FIRMA (D-113): el cliente llega después y no está de acuerdo con la
   * cuenta. Regla del dueño: «el que ya firmó ya firmó, solo se devuelven las que se cierran sin
   * firma». Todo lo hace la base (`reabrir_liquidacion`, mig 243).
   */
  async function handleReabrir() {
    if (!sel || guardando) return;
    const motivo = prompt(
      `¿Por qué se reabre ${sel.numero}?\n\n`
      + "Queda escrito en el historial del contrato. Ejemplo: «el cliente vino y no está de acuerdo con las deudas».");
    if (motivo === null) return;
    if (!motivo.trim()) { setMsg("Hay que decir por qué se reabre.", true); return; }
    if (!confirm(
      `¿Reabrir ${sel.numero}?\n\n`
      + "• Vuelve al paso del cálculo para corregir la cuenta.\n"
      + "• El contrato, el ahorro, las deudas y el cliente quedan como estaban antes del cierre.\n"
      + "• La moto no se toca.\n\n"
      + "Si ya se le entregó plata con esta cuenta, tenlo en cuenta al corregirla: el sistema no lo sabe.")) return;
    setGuardando(true);
    try {
      const { error, aviso } = await reabrirLiquidacion(sel.id, motivo.trim());
      setMsg(error ?? `${sel.numero} quedó reabierta en el paso del cálculo. Corrige la cuenta, genera el documento y que el cliente firme.${aviso ? " " + aviso : ""}`, !!error);
    } finally {
      setGuardando(false);
    }
  }

  // Paz y Salvo — constancia de cumplimiento y transferencia de la moto al cliente.
  function handlePazYSalvo() {
    if (!sel) return;
    // Doble candado con el del render: el papel dice "no debe nada" y tiene que ser verdad.
    if (sel.saldo_final < 0) { setMsg("No se puede imprimir el Paz y Salvo: el cliente quedó debiendo.", true); return; }
    const cliente = clienteDe(sel);
    const contrato = contratos.find(ct => ct.id === sel.contrato_id);
    if (!cliente || !contrato) { setMsg("No se encontró el cliente o el contrato.", true); return; }
    const moto = motoDe(sel);
    const html = generarHTMLPazYSalvo(contrato, cliente, (moto as Moto | null));
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(`<!DOCTYPE html><html><head><title>Paz y Salvo</title><style>@media print{body{margin:0}}</style></head><body>${html}</body></html>`);
    w.document.close();
    w.print();
  }

  if (!esAdmin) {
    return <div style={{ padding: 40, textAlign: "center", color: "var(--muted)" }}>Acceso restringido a administradores.</div>;
  }

  if (loading) return <div style={{ padding: 40, textAlign: "center", color: "var(--muted)" }}>Cargando...</div>;

  return (
    <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : (sel ? "320px 1fr" : "1fr"), gap: 16 }}>
      {/* En el celular no caben las dos columnas: con un detalle abierto se muestra SOLO el
          detalle, con su botón de volver — el mismo patrón lista→detalle del resto de la app. */}
      {isMobile && sel && (
        <button onClick={() => setSel(null)}
          style={{ ...btn("var(--soft2)", "var(--text)"), border: "1px solid var(--line)", textAlign: "left", width: "100%", boxSizing: "border-box" }}>
          ← Volver a la lista
        </button>
      )}
      {/* Lista */}
      {!(isMobile && sel) && (
      <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
        {/* Buscar por nombre, cédula, número o PLACA — la placa es como la gente reconoce un
            contrato. Va antes de las listas para que filtre las dos a la vez. */}
        <input
          value={busqueda}
          onChange={e => setBusqueda(e.target.value)}
          placeholder="Buscar por nombre, cédula, placa o N° de liquidación..."
          style={{ ...inputStyle, marginBottom: 0 }}
        />

        {activas.length === 0 && cerradas.length === 0 && (
          <div style={{ ...card, color: "var(--muted)", textAlign: "center" }}>
            {q ? `Ninguna liquidación coincide con "${busqueda.trim()}".` : "No hay liquidaciones registradas."}
          </div>
        )}

        {activas.length > 0 && (
          <div style={card}>
            <div style={{ fontWeight: 700, marginBottom: 10, fontSize: 14 }}>En proceso ({activas.length})</div>
            {activas.map((l) => {
              const cliente = clienteDe(l);
              return (
                <div key={l.id} onClick={() => seleccionar(l)} style={{ padding: "10px 12px", borderRadius: 12, cursor: "pointer", background: sel?.id === l.id ? "var(--accent-soft4)" : "var(--soft2)", marginBottom: 8, border: sel?.id === l.id ? "2px solid var(--accent)" : "2px solid transparent" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontWeight: 700, fontSize: 13 }}>{l.numero}</span>
                    <Badge estado={l.estado} />
                  </div>
                  <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2, textTransform: "uppercase" }}>{cliente?.nombre ?? "—"} · {MOTIVO_LABEL[l.motivo]}</div>
                  {motoDe(l) && <div style={{ fontSize: 11.5, color: "var(--faint)", marginTop: 1, fontWeight: 700, letterSpacing: 0.5 }}>{motoDe(l)!.placa}</div>}
                </div>
              );
            })}
          </div>
        )}

        {cerradas.length > 0 && (
          <div style={card}>
            <div style={{ fontWeight: 700, marginBottom: 10, fontSize: 14, color: "var(--muted)" }}>Cerradas y anuladas ({cerradas.length})</div>
            {cerradas.map((l) => {
              const cliente = clienteDe(l);
              return (
                <div key={l.id} onClick={() => seleccionar(l)} style={{ padding: "10px 12px", borderRadius: 12, cursor: "pointer", background: sel?.id === l.id ? "var(--soft2)" : "transparent", marginBottom: 6, border: sel?.id === l.id ? "2px solid var(--line)" : "2px solid transparent" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                    <span style={{ fontWeight: 600, fontSize: 13, color: "var(--muted)" }}>{l.numero}</span>
                    <span style={{ display: "flex", gap: 6, alignItems: "center", flexShrink: 0 }}>
                      {/* Cerrada pero sin el papel firmado. Entre veinte cerradas todas iguales,
                          la que le falta el documento se pierde — por eso lleva su propia marca. */}
                      {!l.documento_firmado_url && (
                        <span style={{ fontSize: 10, fontWeight: 700, background: "var(--warn-soft)", color: "var(--warn-ink)", borderRadius: 999, padding: "3px 8px", whiteSpace: "nowrap" }}>
                          Falta firma
                        </span>
                      )}
                      <Badge estado={l.estado} />
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: "var(--faint)", marginTop: 2, textTransform: "uppercase" }}>
                    {cliente?.nombre ?? "—"}{motoDe(l) ? ` · ${motoDe(l)!.placa}` : ""}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      )}

      {/* Detalle */}
      {sel && (() => {
        const cliente = clienteDe(sel);
        // "Cumplimiento" le ENTREGA la moto al cliente: solo se ofrece si el ledger dice que llenó
        // todas sus cajas. Sin ledger (Diario, o migrado v1) no se puede verificar y se deja pasar.
        const ctoSel = contratos.find(ct => ct.id === sel.contrato_id);
        const termino = !ctoSel?.motor_v2 || ctoSel?.total_cajas == null
          || (ctoSel.cajas_pagadas ?? 0) >= ctoSel.total_cajas;
        // D-026: llenar sus semanas no basta si todavía debe. Misma cuenta que ModalIniciarLiquidacion.
        const deudaFuera = faltaParaCumplimiento(
          deudasBD.filter(d => d.contrato_id === sel.contrato_id),
          conveniosBD.filter(cv => cv.contrato_id === sel.contrato_id),
          ctoSel ? saldoAFavorDe(ctoSel, pagosDelContrato(sel.contrato_id)) : 0,
        );
        const puedeCumplimiento = termino && deudaFuera.falta === 0;
        motoDe(sel);
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={card}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 18 }}>{sel.numero}</div>
                  <div style={{ fontSize: 13, color: "var(--muted)", textTransform: "uppercase" }}>{cliente?.nombre ?? "—"}</div>
                  {/* El motivo se puede CORREGIR mientras el cliente no haya firmado. Decide todo
                      lo que pasa al cerrar —si el contrato queda Finalizado o Cancelado, si la moto
                      vuelve a la flota o pasa a ser del cliente, y cómo queda él—, y elegirlo mal
                      obligaba a anular la liquidación entera... que tampoco se puede.
                      "Cumplimiento" solo aparece si terminó de pagar: es el que le entrega la moto. */}
                  {(sel.estado === "iniciada" || sel.estado === "en_taller" || sel.estado === "calculada" || sel.estado === "documento_generado") ? (
                    <div style={{ marginTop: 6 }}>
                      <select value={sel.motivo} onChange={e => handleCambiarMotivo(e.target.value as MotivoLiquidacion)}
                        disabled={guardando}
                        style={{ ...inputStyle, padding: "6px 10px", fontSize: 12.5, width: "auto", minWidth: 210 }}>
                        {(["retiro_voluntario", "incumplimiento", "cumplimiento"] as MotivoLiquidacion[])
                          .filter(mv => mv !== "cumplimiento" || puedeCumplimiento || sel.motivo === "cumplimiento")
                          .map(mv => <option key={mv} value={mv}>{MOTIVO_LABEL[mv]}</option>)}
                      </select>
                      <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 3 }}>
                        {sel.motivo === "cumplimiento"
                          ? "La moto pasa a ser del cliente · Paz y Salvo · queda Egresado"
                          : sel.motivo === "incumplimiento"
                            ? "Contrato Cancelado · la moto vuelve a la flota"
                            : "Contrato Finalizado · la moto vuelve a la flota"}
                      </div>
                      {/* Quedó en cumplimiento de antes, o le cayó una deuda después: se avisa. La base
                          no deja cerrar un cumplimiento con saldo negativo (mig 173). */}
                      {sel.motivo === "cumplimiento" && deudaFuera.falta > 0 && (
                        <div style={{ marginTop: 6, padding: "8px 12px", borderRadius: 10, background: "var(--warn-soft)", border: "1px solid var(--warn-line)", fontSize: 12, color: "var(--warn-ink)", lineHeight: 1.5 }}>
                          🔒 <strong>Todavía debe ${deudaFuera.debe.toLocaleString("es-CO")}</strong>
                          {deudaFuera.aFavor > 0 ? <> y tiene ${deudaFuera.aFavor.toLocaleString("es-CO")} a favor</> : null}
                          {" "}→ le faltan <strong>${deudaFuera.falta.toLocaleString("es-CO")}</strong>. No se puede cerrar por
                          cumplimiento hasta que quede en $0: sigue pagando su semana normal.
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{ fontSize: 13, color: "var(--muted)", textTransform: "uppercase" }}>{MOTIVO_LABEL[sel.motivo]}</div>
                  )}
                </div>
                <button onClick={() => setSel(null)} style={btn("var(--line)", "var(--muted2)")}>✕</button>
              </div>
              {sel.estado !== "anulada" && <Stepper estado={sel.estado} />}

              {/* Resumen financiero */}
              <div style={{ background: "var(--soft2)", borderRadius: 12, padding: 12, marginTop: 8, fontSize: 13 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}><span style={{ color: "var(--muted)" }}>Ahorro acumulado</span><span style={{ fontWeight: 600, color: "var(--ok)" }}>${sel.ahorro_acumulado.toLocaleString("es-CO")}</span></div>
                {/* Renglón propio, no sumado al ahorro: es plata del cliente pero NO es su ahorro,
                    y una cifra correcta con la etiqueta equivocada ya nos costó caro antes. */}
                {(sel.saldo_favor ?? 0) > 0 && (
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span style={{ color: "var(--muted)" }}>Saldo a favor</span>
                    <span style={{ fontWeight: 600, color: "var(--ok)" }}>+ ${(sel.saldo_favor ?? 0).toLocaleString("es-CO")}</span>
                  </div>
                )}
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}><span style={{ color: "var(--muted)" }}>Total deudas</span><span style={{ fontWeight: 600, color: "var(--bad)" }}>- ${sel.total_deudas.toLocaleString("es-CO")}</span></div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}><span style={{ color: "var(--muted)" }}>Costo daños</span><span style={{ fontWeight: 600, color: "var(--bad)" }}>- ${sel.costo_danos.toLocaleString("es-CO")}</span></div>
                <div style={{ borderTop: "1px solid var(--line)", paddingTop: 8, display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontWeight: 700 }}>Saldo final</span>
                  <span style={{ fontWeight: 700, fontSize: 16, color: sel.saldo_final >= 0 ? "var(--ok)" : "var(--bad)" }}>
                    {sel.saldo_final >= 0 ? `$${sel.saldo_final.toLocaleString("es-CO")} a favor` : `$${Math.abs(sel.saldo_final).toLocaleString("es-CO")} pendiente`}
                  </span>
                </div>
              </div>
            </div>

            {msg && <div style={{ ...card, background: msg.esError ? "var(--bad-soft)" : "var(--ok-soft)", color: msg.esError ? "var(--bad)" : "var(--ok)", fontSize: 13 }}>{msg.esError ? "⚠️ " : ""}{msg.texto}</div>}

            {/* Paso: registrar revisión taller */}
            {/* La cuenta se puede rehacer mientras el cliente NO haya firmado. Antes, apenas se
                calculaba una vez, el formulario desaparecía y no había forma de corregir: ni si el
                mecánico encontraba algo más, ni si el funcionario se equivocó en un daño. Después
                de "firmada" ya no se toca — ahí el cliente firmó un número. */}
            {(sel.estado === "iniciada" || sel.estado === "en_taller" || sel.estado === "calculada") && (
              <div style={card}>
                {/* PRIMERO la fecha: es lo que decide toda la cuenta. Va arriba de la revisión
                    porque si se pone abajo, el funcionario llena los daños y se estrella al final. */}
                <div style={{ marginBottom: 16, padding: "12px 14px", borderRadius: 12, background: fechaEntregaMoto ? "var(--accent-soft4)" : "var(--warn-soft)", border: `1px solid ${fechaEntregaMoto ? "var(--accent-line)" : "var(--warn-line)"}` }}>
                  <label style={{ ...label, color: fechaEntregaMoto ? "var(--accent-ink)" : "var(--warn-ink)" }}>
                    ¿Qué día se guardó la moto?
                  </label>
                  <input type="date" value={fechaEntregaMoto} max={hoyISO()}
                    onChange={e => { setFechaEntregaMoto(e.target.value); setFechaTocada(true); }}
                    style={{ ...inputStyle, marginBottom: 6, boxSizing: "border-box" }} />
                  <div style={{ fontSize: 12, color: fechaEntregaMoto ? "var(--accent-ink)" : "var(--warn-ink)", lineHeight: 1.5 }}>
                    {fechaEntregaMoto
                      ? <>Se le cobra <strong>hasta ese día</strong>. Los días que la moto lleva en la bodega no se le cobran.</>
                      : devueltaEl
                        ? <>Lo último registrado de esta moto es que <strong>se le devolvió al cliente el {new Date(devueltaEl + "T00:00:00").toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" })}</strong>, y después no hay registro de que volviera. <strong>Escribe el día en que volvió a la empresa</strong>: sin esa fecha no se puede calcular.</>
                        : <>No hay recepción registrada para esta moto, así que <strong>hay que escribir la fecha</strong>. Sin ella no se puede calcular: es hasta ahí que se le cobra.</>}
                  </div>
                  {avisoPagosDespues && (
                    <div style={{ marginTop: 8, padding: "8px 12px", borderRadius: 8, background: "var(--warn-soft)", color: "var(--warn-ink)", border: "1px solid var(--warn-line)", fontSize: 12, lineHeight: 1.5 }}>
                      ⚠️ <strong>{avisoPagosDespues}</strong> Si la moto de verdad estaba guardada desde ese día, sigue. Si se la devolvieron y no quedó registrado, la fecha es otra.
                    </div>
                  )}
                </div>

                <div style={{ fontWeight: 700, marginBottom: 12 }}>Revisión de taller</div>

                {/* Estado REAL de la orden del mecánico. Sin esto, la liquidación decía
                    "En taller" aunque él ya hubiera terminado, y nadie sabía qué faltaba. */}
                {(() => {
                  const o = ordenDe(sel);
                  if (!o) return (
                    <div style={{ fontSize: 12.5, background: "var(--soft)", color: "var(--muted2)", borderRadius: 10, padding: "9px 11px", marginBottom: 12 }}>
                      Esta liquidación no tiene orden de taller vinculada. Escribe abajo lo que se revisó.
                    </div>
                  );
                  const listo = o.estado_tecnico === "Finalizado";
                  return (
                    <div style={{ fontSize: 12.5, borderRadius: 10, padding: "9px 11px", marginBottom: 12,
                      background: listo ? "var(--ok-soft)" : "var(--warn-soft)",
                      color: listo ? "var(--ok-ink)" : "var(--warn-ink)" }}>
                      {listo ? (
                        <>✓ <strong>El mecánico ya terminó la revisión.</strong> Lo que él escribió ya está abajo — revísalo y complétalo si hace falta.</>
                      ) : (
                        <>⏳ <strong>El mecánico aún no termina</strong> (va en «{o.estado_tecnico}»).
                        Puedes esperar a que cierre su orden en Taller, o escribir la revisión aquí si ya la tienes.</>
                      )}
                      {o.costo > 0 && (
                        <div style={{ marginTop: 6, paddingTop: 6, borderTop: "1px solid currentColor", opacity: 0.9 }}>
                          El taller gastó <strong>${o.costo.toLocaleString("es-CO")}</strong>
                          {o.repuestos?.trim() ? ` (${o.repuestos.trim()})` : ""}. Eso es lo que le costó a la
                          empresa — <strong>no</strong> es lo que se le cobra al cliente.
                        </div>
                      )}
                    </div>
                  );
                })()}

                <label style={label}>Observaciones</label>
                <textarea value={obsT} onChange={(e) => setObsT(e.target.value)} rows={3} style={{ ...inputStyle, resize: "vertical", marginBottom: 12 }} placeholder="Estado del vehículo, observaciones..." />

                <div style={{ fontWeight: 600, marginBottom: 2, fontSize: 13 }}>Daños que se le cobran al cliente</div>
                <div style={{ fontSize: 11.5, color: "var(--muted)", marginBottom: 8 }}>
                  Solo lo que el cliente dañó (farol roto, abolladura). El desgaste normal —frenos,
                  aceite, llantas— lo asume la empresa y va aquí en <strong>$0</strong>.
                  Esto <strong>se le resta de su ahorro</strong>.
                </div>
                {danos.map((d, i) => (
                  <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                    <input style={{ ...inputStyle, flex: 2 }} placeholder="Concepto" value={d.concepto} onChange={(e) => setDanos(danos.map((x, j) => j === i ? { ...x, concepto: e.target.value } : x))} />
                    <MoneyInput style={{ flex: 1 }} value={d.monto ? String(d.monto) : ""} onChange={v => setDanos(danos.map((x, j) => j === i ? { ...x, monto: Number(v) || 0 } : x))} />
                    {danos.length > 1 && <button style={btn("var(--bad-soft)", "var(--bad)")} onClick={() => setDanos(danos.filter((_, j) => j !== i))}>✕</button>}
                  </div>
                ))}
                <button style={{ ...btn("var(--soft)", "var(--muted2)"), marginBottom: 14, fontSize: 12 }} onClick={() => setDanos([...danos, { concepto: "", monto: 0 }])}>+ Agregar daño</button>

                <div style={{ fontWeight: 600, marginBottom: 8, fontSize: 13 }}>Deudas pendientes</div>
                {deudas.map((d, i) => (
                  <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                    <input style={{ ...inputStyle, flex: 2 }} placeholder="Concepto" value={d.concepto} onChange={(e) => setDeudas(deudas.map((x, j) => j === i ? { ...x, concepto: e.target.value } : x))} />
                    <MoneyInput style={{ flex: 1 }} value={d.monto ? String(d.monto) : ""} onChange={v => setDeudas(deudas.map((x, j) => j === i ? { ...x, monto: Number(v) || 0 } : x))} />
                    {deudas.length > 1 && <button style={btn("var(--bad-soft)", "var(--bad)")} onClick={() => setDeudas(deudas.filter((_, j) => j !== i))}>✕</button>}
                  </div>
                ))}
                <button style={{ ...btn("var(--soft)", "var(--muted2)"), marginBottom: 14, fontSize: 12 }} onClick={() => setDeudas([...deudas, { concepto: "", monto: 0 }])}>+ Agregar deuda</button>

                {/* Lo que pone el sistema al calcular. Va aparte y sin poder editarse: si el
                    funcionario ve "Total deudas $108.000" con su formulario vacío, la pantalla le
                    está escondiendo de dónde sale la cifra que el cliente va a firmar. */}
                {(() => {
                  const auto = (sel.detalle_deudas ?? []).filter(d => d.auto);
                  if (auto.length === 0) return null;
                  return (
                    <div style={{ padding: "10px 12px", borderRadius: 12, background: "var(--soft2)", border: "1px solid var(--line)", marginBottom: 14 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: "var(--muted2)", marginBottom: 6 }}>
                        Lo que calculó el sistema por los días de la moto
                      </div>
                      {auto.map((d, i) => (
                        <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 12.5, marginBottom: 3 }}>
                          <span style={{ minWidth: 0, color: "var(--muted)" }}>{d.concepto}</span>
                          <span style={{ fontWeight: 700, flexShrink: 0, color: d.monto < 0 ? "var(--ok-ink)" : "var(--text)" }}>
                            {d.monto < 0 ? "+" : "−"} ${Math.abs(d.monto).toLocaleString("es-CO")}
                          </span>
                        </div>
                      ))}
                      <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 6, lineHeight: 1.5 }}>
                        Sale del día que pusiste arriba. Estos renglones no se escriben a mano — se recalculan solos y aparecen en el documento del cliente.
                      </div>
                    </div>
                  );
                })()}

                <button style={btn("var(--accent)")} onClick={handleRegistrarTaller} disabled={guardando}>
                  {guardando ? "Guardando..." : "Registrar revisión y calcular"}
                </button>
              </div>
            )}

            {/* Paso: generar documento */}
            {sel.estado === "calculada" && (
              <div style={card}>
                <div style={{ fontWeight: 700, marginBottom: 12 }}>Generar documento de liquidación</div>
                <label style={label}>Nombre del responsable (empresa)</label>
                <input style={{ ...inputStyle, marginBottom: 10 }} placeholder="Ej: Carlos Martínez" value={nombreResp} onChange={(e) => setNombreResp(e.target.value)} />
                <label style={label}>Cargo</label>
                <input style={{ ...inputStyle, marginBottom: 14 }} placeholder="Ej: Gerente" value={cargoResp} onChange={(e) => setCargoResp(e.target.value)} />
                <button style={btn("var(--violet)")} onClick={handleGenerarDoc} disabled={guardando}>
                  {guardando ? "Generando..." : "Generar e imprimir documento"}
                </button>
              </div>
            )}

            {/* Paso: subir documento firmado */}
            {sel.estado === "documento_generado" && (
              <div style={card}>
                {/* Salida de emergencia: el documento ya se imprimió pero el cliente NO ha firmado.
                    Si al revisarlo con él aparece un error, hay que poder devolverse — antes esto
                    era un callejón sin salida. */}
                <div style={{ marginBottom: 14, padding: "10px 12px", borderRadius: 10, background: "var(--soft2)", border: "1px solid var(--line)", fontSize: 12.5, color: "var(--muted2)", lineHeight: 1.5 }}>
                  ¿Al revisarlo con el cliente encontraste un error en la cuenta?{" "}
                  <button onClick={handleVolverACalcular} disabled={guardando}
                    style={{ background: "none", border: "none", padding: 0, cursor: guardando ? "wait" : "pointer", font: "inherit", fontWeight: 700, color: "var(--accent)", textDecoration: "underline", opacity: guardando ? 0.6 : 1 }}>
                    {guardando ? "Un momento..." : "Corregir la cuenta"}
                  </button>
                  {" "}— vuelve al paso del cálculo. Todavía puedes, porque aún no ha firmado.
                </div>
                <div style={{ fontWeight: 700, marginBottom: 8 }}>Firma del cliente</div>
                <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 12, lineHeight: 1.5 }}>
                  Primero le muestras la cuenta —en pantalla o impresa— y solo cuando esté de acuerdo firma.
                </div>
                <button style={{ ...btn("var(--ok)"), width: "100%", padding: "12px 16px", fontSize: 14 }} onClick={() => setFirmando(true)}>
                  ✍️ Firmar en pantalla (firma + huella)
                </button>

                {/* El papel sigue disponible a propósito: el lector de huella solo trabaja en el PC
                    de la oficina y ya ha fallado antes. Si falla, no se puede quedar trancada una
                    liquidación con el cliente ahí parado. */}
                <div style={{ marginTop: 18, paddingTop: 14, borderTop: "1px dashed var(--line)" }}>
                  <div style={{ fontSize: 12.5, color: "var(--muted)", marginBottom: 10, lineHeight: 1.5 }}>
                    ¿El lector no responde, el cliente prefiere el papel, o <b>no puede venir</b>? Imprime o
                    descarga el documento, que lo firme a mano, y sube la foto o el PDF cuando lo devuelva.
                    Mientras tanto la liquidación queda <b>pendiente por firmar</b> y no se puede cerrar.
                  </div>
                  {sel.documento_firmado_url && (
                    <div style={{ marginBottom: 10 }}>
                      <a href={sel.documento_firmado_url} target="_blank" rel="noopener noreferrer"
                         onClick={e => { e.preventDefault(); abrirDocumento(sel.documento_firmado_url); }}
                         style={{ color: "var(--accent)", fontSize: 13 }}>Ver documento actual</a>
                    </div>
                  )}
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button style={{ ...btn("var(--soft2)", "var(--text)"), border: "1px solid var(--line)" }} onClick={() => handleReimprimir(sel)}>
                      🖨️ Imprimir para firmar
                    </button>
                    <button style={{ ...btn("var(--soft2)", "var(--text)"), border: "1px solid var(--line)", opacity: guardando ? 0.6 : 1 }}
                      disabled={guardando} onClick={() => handleDescargarParaFirmar(sel)}>
                      {guardando ? "Armando PDF..." : "📄 Descargar para enviar"}
                    </button>
                    <label style={{ ...btn("var(--accent)"), display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                      📷 Cámara
                      <input type="file" accept="image/*" capture="environment" style={{ display: "none" }} onChange={(e) => { const f = e.target.files?.[0]; if (f) handleSubirFirmado(f); }} />
                    </label>
                    <label style={{ ...btn("var(--muted3)"), display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                      🖼 Galería / PDF
                      <input type="file" accept="image/*,application/pdf" style={{ display: "none" }} onChange={(e) => { const f = e.target.files?.[0]; if (f) handleSubirFirmado(f); }} />
                    </label>
                  </div>

                  {/* LA SALIDA CUANDO EL CLIENTE NO VA A VENIR (11-sep-2026).
                      Antes esto era un callejón: la liquidación se quedaba trancada acá y la moto
                      amarrada al contrato esperando una firma que a veces no llegaba en semanas.
                      Va ABAJO, en gris y detrás de una línea, a propósito: es la excepción, no una
                      alternativa al mismo nivel que firmar. Y al cerrar así queda un pendiente
                      diario hasta que el papel entre — sin eso, esta puerta sería por donde se
                      escapan los documentos sin que nadie se entere.
                      Quién puede: ADMIN, ADMIN_PRINCIPAL y SECRETARIA (decisión del dueño). */}
                  {puedeCerrarSinFirma && (
                    <div style={{ marginTop: 16, paddingTop: 14, borderTop: "1px dashed var(--line)" }}>
                      <div style={{ fontSize: 12.5, color: "var(--muted)", marginBottom: 10, lineHeight: 1.5 }}>
                        ¿El cliente <b>no va a venir</b> y la moto se necesita? Puedes cerrarla ya y subir
                        el papel firmado cuando aparezca. Queda <b>finalizada, con el documento pendiente
                        por firmar</b>, y el sistema te lo va a recordar hasta que lo subas.
                      </div>
                      <button
                        style={{ ...btn("var(--soft2)", "var(--text)"), border: "1px solid var(--warn-line)", opacity: guardando ? 0.6 : 1 }}
                        disabled={guardando}
                        onClick={() => handleCerrar(true)}>
                        {guardando ? "Cerrando..." : "Cerrar sin firma — el cliente firma después"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Reimprimir y recibo de egreso — disponibles desde que hay cuenta calculada, y
                sobre todo cuando ya está CERRADA: antes una liquidación cerrada no se podía
                volver a imprimir, así que el cliente que perdía su copia se quedaba sin ella. */}
            {sel.estado !== "iniciada" && sel.estado !== "en_taller" && (
              <div style={{ ...card, display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button style={{ ...btn("var(--soft2)", "var(--text)"), border: "1px solid var(--line)" }} onClick={() => handleReimprimir(sel)}>
                  🖨️ {sel.firma_cliente_url ? "Reimprimir documento firmado" : "Imprimir documento"}
                </button>
                {sel.saldo_final > 0 && (
                  <button style={{ ...btn("var(--soft2)", "var(--text)"), border: "1px solid var(--line)" }} onClick={() => handleReciboEgreso(sel)}>
                    🧾 Recibo de egreso ({motoDe(sel)?.grupo ?? "sin portafolio"})
                  </button>
                )}
              </div>
            )}

            {/* Paso: confirmar cierre */}
            {sel.estado === "firmada" && (
              <div style={card}>
                <div style={{ fontWeight: 700, marginBottom: 8 }}>Confirmar cierre de liquidación</div>
                {sel.documento_firmado_url && (
                  <div style={{ marginBottom: 12 }}>
                    <a href={sel.documento_firmado_url} target="_blank" rel="noopener noreferrer"
                       onClick={e => { e.preventDefault(); abrirDocumento(sel.documento_firmado_url); }}
                       style={{ color: "var(--accent)", fontSize: 13 }}>Ver documento firmado</a>
                  </div>
                )}
                <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 14 }}>
                  Al confirmar: el contrato quedará <strong>{sel.motivo === "incumplimiento" ? "Cancelado" : "Finalizado"}</strong>
                  {sel.motivo === "cumplimiento" ? ", la moto pasará a En traspaso (propiedad del cliente) y el cliente quedará Egresado" : ""}
                  {sel.saldo_final < 0 ? " y el cliente será marcado en lista negra por saldo pendiente" : ""}.
                </div>
                {/* Sin esto, el cliente quedaba "Retirado" y el wizard dejaba de ofrecerlo — así
                    que liquidar para pasarlo a otra moto lo dejaba trancado. Regla del dueño: la
                    liquidación ES el camino para cambiar de moto, no un rodeo. */}
                {sel.motivo !== "cumplimiento" && (
                  <>
                  <label style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "12px 14px", borderRadius: 12, marginBottom: 14, cursor: "pointer",
                    background: sigueConEmpresa ? "var(--accent-soft)" : "var(--soft2)",
                    border: `1px solid ${sigueConEmpresa ? "var(--accent-line)" : "var(--line)"}` }}>
    	            <input type="checkbox" checked={sigueConEmpresa}
                      onChange={e => {
                        setSigueConEmpresa(e.target.checked);
                        // Reparto por defecto (regla del dueño): base estándar $510.000 y el
                        // RESTO a favor del contrato nuevo — efectivo solo si él lo pide.
                        const base = e.target.checked && sel.saldo_final > 0 ? Math.min(sel.saldo_final, 510000) : 0;
                        setBaseNueva(base);
                        setSaldoParaNueva(e.target.checked && sel.saldo_final > 0 ? Math.max(sel.saldo_final - base, 0) : 0);
                      }}
                      style={{ width: 18, height: 18, accentColor: "var(--accent)", flexShrink: 0, marginTop: 1 }} />
                    <span style={{ minWidth: 0 }}>
                      <span style={{ fontSize: 13.5, fontWeight: 700, color: "var(--text)", display: "block" }}>
                        Sigue con la empresa — hará cambio a otra moto
                      </span>
                      <span style={{ fontSize: 12, color: sigueConEmpresa ? "var(--accent-ink)" : "var(--muted)", lineHeight: 1.45 }}>
                        Márcalo si se le va a entregar otra moto. Queda listo para su contrato nuevo.
                        Si no lo marcas queda Retirado y el wizard no lo va a ofrecer.
                      </span>
                    </span>
                  </label>
                  {/* El saldo se reparte en TRES destinos (pedido del dueño, 22-ago): la BASE de
                      la moto nueva (el wizard la precarga), el resto A FAVOR para ese contrato
                      nuevo (entra solo al crearlo, con su origen anotado), y lo que decida
                      llevarse en efectivo. */}
                  {sigueConEmpresa && sel.saldo_final > 0 && (() => {
                    const efectivo = sel.saldo_final - baseNueva - saldoParaNueva;
                    return (
                    <div style={{ padding: "12px 14px", borderRadius: 12, marginBottom: 14, background: "var(--accent-soft2)", border: "1px solid var(--accent-line)" }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "var(--accent-ink)", marginBottom: 8 }}>
                        ¿A dónde van sus $ {sel.saldo_final.toLocaleString("es-CO")}?
                      </div>
                      <div style={{ fontSize: 12, fontWeight: 600, color: "var(--accent-ink)", marginBottom: 4 }}>Base de la moto nueva</div>
                      <MoneyInput value={baseNueva > 0 ? String(baseNueva) : ""} onChange={v => {
                        const b = Number(v) || 0;
                        setBaseNueva(b);
                        setSaldoParaNueva(Math.max(sel.saldo_final - b, 0));   // el resto, a favor por defecto
                      }} />
                      <div style={{ fontSize: 12, fontWeight: 600, color: "var(--accent-ink)", margin: "10px 0 4px" }}>Queda A FAVOR para su contrato nuevo</div>
                      <MoneyInput value={saldoParaNueva > 0 ? String(saldoParaNueva) : ""} onChange={v => setSaldoParaNueva(Number(v) || 0)} />
                      <div style={{ fontSize: 12, color: "var(--accent-ink)", marginTop: 8, lineHeight: 1.6 }}>
                        {efectivo < 0
                          ? <b style={{ color: "var(--bad-ink)" }}>Base + a favor no pueden sumar más de lo que tiene ($ {sel.saldo_final.toLocaleString("es-CO")}).</b>
                          : <>Base: <b>$ {baseNueva.toLocaleString("es-CO")}</b> · a favor del nuevo: <b>$ {saldoParaNueva.toLocaleString("es-CO")}</b> · en efectivo: <b>$ {efectivo.toLocaleString("es-CO")}</b>.
                             La base y el saldo entran SOLOS al crear el contrato nuevo, con su origen anotado.</>}
                      </div>
                    </div>
                    );
                  })()}
                  </>
                )}
                <button style={btn(sel.saldo_final < 0 ? "var(--bad)" : "var(--ok)")} onClick={() => handleCerrar(false)} disabled={guardando}>
                  {guardando ? "Cerrando..." : "Confirmar y cerrar liquidación"}
                </button>

                {/* LA MARCHA ATRÁS (11-sep-2026). Subir el documento la marca como firmada solo
                    porque alguien subió un archivo — el sistema no puede mirar adentro del PDF. Y
                    justo al lado está "Descargar para enviar", que produce el documento SIN firmar:
                    subir ese por equivocación es facilísimo. Pasó con LIQ-0046 y no había cómo
                    devolverla. Va abajo y en gris: es deshacer, no un paso del flujo. */}
                {puedeDevolverFirma && (
                  <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px dashed var(--line)" }}>
                    <div style={{ fontSize: 12.5, color: "var(--muted)", marginBottom: 9, lineHeight: 1.5 }}>
                      ¿Se subió el documento <b>sin firmar</b>, o se subió el archivo equivocado?
                      Devuélvela al paso de la firma. La cuenta no se toca.
                    </div>
                    <button
                      style={{ ...btn("var(--soft2)", "var(--text)"), border: "1px solid var(--warn-line)", opacity: guardando ? 0.6 : 1 }}
                      disabled={guardando} onClick={handleDevolverFirma}>
                      {guardando ? "Devolviendo..." : "Se subió por error — devolver a pendiente de firma"}
                    </button>
                  </div>
                )}
              </div>
            )}

            {sel.estado === "cerrada" && (
              <div style={{ ...card, background: sel.documento_firmado_url ? "var(--ok-soft)" : "var(--warn-soft)", color: sel.documento_firmado_url ? "var(--ok-ink)" : "var(--warn-ink)", fontWeight: 700, textAlign: "center" }}>
                {sel.documento_firmado_url ? "Liquidación cerrada" : "Liquidación cerrada — SIN FIRMA del cliente"}
                {sel.documento_firmado_url && (
                  <div style={{ marginTop: 8 }}>
                    <a href={sel.documento_firmado_url} target="_blank" rel="noopener noreferrer"
                       onClick={e => { e.preventDefault(); descargarDocumento(sel.documento_firmado_url); }}
                       style={{ color: "var(--accent)", fontSize: 13, fontWeight: 400 }}>Descargar documento firmado</a>
                  </div>
                )}
                {/* Si se cerró sin firma y el cliente aparece después, aquí se completa. Pasa de
                    verdad: hay que cerrar un día porque la moto se necesita, y él llega al
                    siguiente. Antes no había puerta y quedaba "sin firma" para siempre. */}
                {!sel.documento_firmado_url && (
                  <div style={{ marginTop: 10, fontWeight: 400 }}>
                    <div style={{ fontSize: 12.5, lineHeight: 1.5, marginBottom: 10 }}>
                      El cierre ya se aplicó. Si el cliente aparece y firma, queda completa —
                      el documento es el respaldo de la cuenta que se le hizo.
                    </div>
                    {/* EL CLIENTE ESTÁ AQUÍ: que firme en pantalla, igual que antes de cerrar.
                        Antes solo se podía subir la foto del papel, así que al que venía en persona
                        había que imprimirle el documento y tomarle foto — teniendo el lector al
                        lado. La firma NO mueve el estado ni una cifra: la liquidación sigue cerrada
                        (ver `firmarDigital` con `yaCerrada`). */}
                    <button
                      style={{ ...btn("var(--ok)"), width: "100%", padding: "12px 16px", fontSize: 14, marginBottom: 10 }}
                      onClick={() => setFirmando(true)}>
                      ✍️ Firmar en pantalla
                    </button>
                    <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8, lineHeight: 1.5 }}>
                      ¿El cliente no puede venir? Mándale el documento e <b>sube la foto del papel firmado</b>:
                    </div>
                    <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
                      <label style={{ ...btn("var(--accent)"), display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                        📷 Cámara
                        <input type="file" accept="image/*" capture="environment" style={{ display: "none" }}
                          onChange={e => { const f = e.target.files?.[0]; if (f) handleFirmaTardia(f); }} />
                      </label>
                      <label style={{ ...btn("var(--muted3)"), display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                        🖼 Galería / PDF
                        <input type="file" accept="image/*,application/pdf" style={{ display: "none" }}
                          onChange={e => { const f = e.target.files?.[0]; if (f) handleFirmaTardia(f); }} />
                      </label>
                    </div>
                  </div>
                )}
                {/* El Paz y Salvo dice que el cliente NO debe nada. Si el saldo quedó negativo
                    (debe y quizás hasta en lista negra), imprimirlo sería darle un papel firmado
                    que contradice su propia liquidación. */}
                {sel.motivo === "cumplimiento" && (sel.saldo_final >= 0 ? (
                  <div style={{ marginTop: 10 }}>
                    <button style={btn("var(--accent)")} onClick={handlePazYSalvo}>🖨️ Imprimir Paz y Salvo</button>
                  </div>
                ) : (
                  <div style={{ marginTop: 10, padding: "10px 12px", borderRadius: 10, background: "var(--warn-soft)", color: "var(--warn-ink)", fontSize: 12.5, lineHeight: 1.5 }}>
                    Quedó debiendo ${Math.abs(sel.saldo_final).toLocaleString("es-CO")} — no hay Paz y Salvo hasta que esa deuda se pague. El Paz y Salvo declara que no debe nada, y no es cierto.
                  </div>
                ))}
              </div>
            )}

            {/* REABRIR — la cerrada SIN FIRMA, cuando el cliente llega y no está de acuerdo con la
                cuenta (D-113). Va aparte y en gris, como Anular: es deshacer, no un paso del flujo.
                La firmada no aparece: «el que ya firmó ya firmó». */}
            {puedeReabrirse(sel, role) === "si" && (
              <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px dashed var(--line)" }}>
                <div style={{ fontSize: 12.5, color: "var(--muted)", marginBottom: 9, lineHeight: 1.5 }}>
                  ¿El cliente <b>no está de acuerdo con la cuenta</b>? Como no la firmó, se puede reabrir:
                  vuelve al paso del cálculo, con su ahorro y sus deudas como estaban antes del cierre.
                  La moto no se toca.
                </div>
                <button
                  style={{ ...btn("var(--soft2)", "var(--text)"), border: "1px solid var(--line)", opacity: guardando ? 0.6 : 1 }}
                  disabled={guardando} onClick={handleReabrir}>
                  {guardando ? "Reabriendo..." : "Reabrir para corregir la cuenta"}
                </button>
              </div>
            )}
            {puedeReabrirse(sel, role) === "sin_foto" && (
              <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px dashed var(--line)", fontSize: 12.5, color: "var(--muted)", lineHeight: 1.5 }}>
                Esta se cerró antes del 14-dic-2026, cuando el sistema todavía no guardaba cómo estaba todo
                antes del cierre. Por eso no tiene el botón de reabrir: si hace falta, se reabre a mano.
              </div>
            )}

            {/* ANULAR — para la que se empezó sobre el contrato equivocado. Va de última y en gris:
                es deshacer, no un paso del flujo (mismo criterio que "devolver a pendiente de
                firma"). Una CERRADA no aparece acá: ahí ya se movió plata, contrato y moto. */}
            {esAdmin && sel.estado !== "cerrada" && sel.estado !== "anulada" && (
              <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px dashed var(--line)" }}>
                <div style={{ fontSize: 12.5, color: "var(--muted)", marginBottom: 9, lineHeight: 1.5 }}>
                  ¿Se inició sobre el <b>contrato equivocado</b>? Anúlala: el contrato queda libre
                  para empezar otra y la moto vuelve a su estado. No se borra — queda el rastro.
                </div>
                <button
                  style={{ ...btn("var(--soft2)", "var(--text)"), border: "1px solid var(--bad)", opacity: guardando ? 0.6 : 1 }}
                  disabled={guardando} onClick={handleAnular}>
                  {guardando ? "Anulando..." : "Se inició por error — anular esta liquidación"}
                </button>
              </div>
            )}

            {sel.estado === "anulada" && (
              <div style={{ marginTop: 14, padding: "10px 12px", borderRadius: 10, background: "var(--bad-soft)", color: "var(--bad)", fontSize: 12.5, lineHeight: 1.5 }}>
                <b>Anulada.</b> {sel.anulada_motivo ? `Motivo: ${sel.anulada_motivo}` : ""}
                {sel.anulada_at ? ` · ${new Date(sel.anulada_at).toLocaleDateString("es-CO", { day: "2-digit", month: "short", year: "numeric" })}` : ""}
                <br />El contrato quedó libre. Esta liquidación se conserva solo como constancia.
              </div>
            )}
          </div>
        );
      })()}

      {firmando && sel && (
        <ModalFirmaLiquidacion
          liq={sel}
          cliente={datosCliente(sel)}
          moto={datosMoto(sel)}
          huellaRegistroUrl={clienteDe(sel)?.autorizacion_datos_huella_url ?? null}
          onCerrar={() => setFirmando(false)}
          // Si ya está cerrada, la firma se pega SIN mover el estado ni una cifra. El modal es el
          // mismo: no tiene que saber en qué etapa está la liquidación.
          onFirmar={(firma, huella, html) => firmarDigital(sel.id, firma, huella, html,
            sel.estado === "cerrada" ? { yaCerrada: true, quien: profile?.id } : undefined)}
        />
      )}
    </div>
  );
}

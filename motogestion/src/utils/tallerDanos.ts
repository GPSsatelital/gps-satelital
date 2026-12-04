// La hoja de daños de una orden de taller (mig 230, D-100): lo que devuelve `taller_hoja_danos()`
// y las cuentas que la pantalla hace con eso. Los frenos de verdad viven en la base; aquí se
// repiten solo para que la pantalla explique ANTES de que la base rebote (mismos textos).

export type PagaDano = "cliente" | "empresa";

export type DanoTaller = {
  id: string;
  descripcion: string;
  monto: number;
  paga: PagaDano;
  foto_url: string | null;
  /** Nombre de quien lo anotó. */
  por: string | null;
  en: string;
};

export type HojaDanos = {
  id: string;
  placa: string;
  grupo: string | null;
  /** Con qué entró la moto. */
  detalle: string;
  fecha_ingreso: string | null;
  estado_tecnico: string;
  /** Dueño de la moto (por contrato, préstamo o la liquidación). null = moto de la flota. */
  cliente: string | null;
  tiene_contrato: boolean;
  /** La oficina ya le cobró el arreglo con «Cobrarle a …» (taller.deuda_id). */
  cobrada_por_oficina: boolean;
  liquidacion: { numero: string; estado: string } | null;
  nota: string | null;
  lista: { tipo: "salir" | "liquidar"; por: string | null; en: string } | null;
  /** Lo decide la base por el rol: auxiliar, ADMIN y ADMIN_PRINCIPAL. */
  puede_anotar: boolean;
  danos: DanoTaller[];
};

export function totalesDanos(danos: Pick<DanoTaller, "monto" | "paga">[]): { alCliente: number; aLaEmpresa: number } {
  let alCliente = 0;
  let aLaEmpresa = 0;
  for (const d of danos) {
    if (d.paga === "cliente") alCliente += Number(d.monto) || 0;
    else aLaEmpresa += Number(d.monto) || 0;
  }
  return { alCliente, aLaEmpresa };
}

/** Qué botón cierra la hoja: la orden de una liquidación se marca «para liquidar». */
export function botonLista(hoja: Pick<HojaDanos, "liquidacion">): "salir" | "liquidar" {
  return hoja.liquidacion ? "liquidar" : "salir";
}

/** Ya no se puede anotar ni quitar nada: quedó «lista» o la orden se cerró. */
export function hojaBloqueada(hoja: Pick<HojaDanos, "lista" | "estado_tecnico">): boolean {
  return hoja.lista !== null || hoja.estado_tecnico === "Finalizado";
}

/**
 * Por qué no se le puede anotar un daño AL CLIENTE en esta orden (null = sí se puede).
 * Espejo de los frenos de `taller_anotar_dano()`: mismos casos, mismos textos.
 */
export function porQueNoAlCliente(
  hoja: Pick<HojaDanos, "liquidacion" | "cobrada_por_oficina" | "tiene_contrato">,
): string | null {
  if (hoja.liquidacion) {
    return hoja.liquidacion.estado === "en_taller"
      ? null
      : `La liquidación ${hoja.liquidacion.numero} ya se calculó: los daños que paga el cliente ya no entran. Avísale a la oficina.`;
  }
  if (hoja.cobrada_por_oficina) return "La oficina ya le cobró este arreglo al cliente: no se le anotan más daños a él.";
  if (!hoja.tiene_contrato) return "Esta moto no tiene cliente: solo se anotan daños que paga la empresa.";
  return null;
}

/** Hay daños anotados que todavía no se marcaron «lista»: ni se cobraron ni se sumaron al costo. */
export function danosSinLista(hoja: Pick<HojaDanos, "lista" | "danos"> | null): boolean {
  return !!hoja && hoja.lista === null && hoja.danos.length > 0;
}

/** Hay daños del cliente en la hoja: la oficina no debe cobrar aparte con «Cobrarle a …». */
export function hayDanosDelCliente(hoja: Pick<HojaDanos, "danos"> | null): boolean {
  return !!hoja && hoja.danos.some(d => d.paga === "cliente");
}

/** Lo que dice el «¿Seguro?» antes de marcar la orden: qué va a pasar, en pesos. */
export function textoConfirmarLista(hoja: HojaDanos, pesos: (n: number) => string): string {
  const { alCliente, aLaEmpresa } = totalesDanos(hoja.danos);
  const partes: string[] = [];
  if (botonLista(hoja) === "salir") {
    if (alCliente > 0) partes.push(`Se le crea una deuda de ${pesos(alCliente)} a ${(hoja.cliente ?? "su cliente").toUpperCase()}.`);
    if (aLaEmpresa > 0) partes.push(`Se suman ${pesos(aLaEmpresa)} al costo del taller.`);
    partes.push("La orden queda «Listo para salida».");
  } else {
    const liq = hoja.liquidacion?.numero ?? "la liquidación";
    if (alCliente > 0) partes.push(`Los daños del cliente (${pesos(alCliente)}) pasan a ${liq}.`);
    if (aLaEmpresa > 0) partes.push(`Se suman ${pesos(aLaEmpresa)} al costo del taller.`);
    if (alCliente === 0 && aLaEmpresa === 0) partes.push(`No hay daños anotados: ${liq} no recibe ninguno.`);
  }
  partes.push("Después ya no se puede cambiar nada. ¿Seguro?");
  return partes.join("\n");
}

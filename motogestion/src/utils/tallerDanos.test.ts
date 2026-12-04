import { describe, it, expect } from "vitest";
import {
  totalesDanos, botonLista, hojaBloqueada, porQueNoAlCliente, danosSinLista, hayDanosDelCliente,
  textoConfirmarLista, type HojaDanos,
} from "./tallerDanos";

// El ejemplo del dibujo aprobado (26-nov y 4-dic): RLZ91H, manigueta del cliente y pastillas de la empresa.
const base: HojaDanos = {
  id: "o1", placa: "RLZ91H", grupo: "COSTA", detalle: "No prende, freno trasero", fecha_ingreso: "2026-11-30",
  estado_tecnico: "Pendiente", cliente: "JUAN PEREZ", tiene_contrato: true, cobrada_por_oficina: false,
  liquidacion: null, nota: null, lista: null, puede_anotar: true,
  danos: [
    { id: "d1", descripcion: "Manigueta rota", monto: 18000, paga: "cliente", foto_url: null, por: "JOHAN", en: "2026-12-04T15:00:00Z" },
    { id: "d2", descripcion: "Pastillas freno", monto: 35000, paga: "empresa", foto_url: null, por: "JOHAN", en: "2026-12-04T15:01:00Z" },
  ],
};
const pesos = (n: number) => `$${n.toLocaleString("es-CO")}`;

describe("taller de Johan: las cuentas de la hoja de daños", () => {
  it("separa lo del cliente de lo de la empresa", () => {
    expect(totalesDanos(base.danos)).toEqual({ alCliente: 18000, aLaEmpresa: 35000 });
    expect(totalesDanos([])).toEqual({ alCliente: 0, aLaEmpresa: 0 });
  });

  it("la orden de una liquidación se marca «para liquidar»; la normal, «para salir»", () => {
    expect(botonLista(base)).toBe("salir");
    expect(botonLista({ liquidacion: { numero: "LIQ-0022", estado: "en_taller" } })).toBe("liquidar");
  });

  it("después de «lista», o con la orden cerrada, no se cambia nada", () => {
    expect(hojaBloqueada(base)).toBe(false);
    expect(hojaBloqueada({ ...base, lista: { tipo: "salir", por: "JOHAN", en: "2026-12-04" } })).toBe(true);
    expect(hojaBloqueada({ ...base, estado_tecnico: "Finalizado" })).toBe(true);
  });
});

describe("taller de Johan: los frenos de los daños del cliente (espejo de la base)", () => {
  it("con cliente y sin cobrar, sí se le anota", () => {
    expect(porQueNoAlCliente(base)).toBeNull();
  });
  it("moto sin cliente: solo daños de la empresa", () => {
    expect(porQueNoAlCliente({ ...base, tiene_contrato: false })).toMatch(/^Esta moto no tiene cliente/);
  });
  it("si la oficina ya cobró el arreglo, no se le anota más al cliente", () => {
    expect(porQueNoAlCliente({ ...base, cobrada_por_oficina: true })).toMatch(/^La oficina ya le cobró/);
  });
  it("liquidación en taller: sí; ya calculada: no", () => {
    expect(porQueNoAlCliente({ ...base, liquidacion: { numero: "LIQ-0022", estado: "en_taller" } })).toBeNull();
    expect(porQueNoAlCliente({ ...base, liquidacion: { numero: "LIQ-0022", estado: "calculada" } }))
      .toBe("La liquidación LIQ-0022 ya se calculó: los daños que paga el cliente ya no entran. Avísale a la oficina.");
  });
  it("en una liquidación no importa si la moto tiene contrato vivo (el cliente es el de la liquidación)", () => {
    expect(porQueNoAlCliente({ ...base, tiene_contrato: false, liquidacion: { numero: "LIQ-0022", estado: "en_taller" } })).toBeNull();
  });
});

describe("taller de Johan: lo que avisa la pantalla de la oficina", () => {
  it("«Finalizar» avisa si hay daños sin marcar «lista»", () => {
    expect(danosSinLista(base)).toBe(true);
    expect(danosSinLista({ ...base, danos: [] })).toBe(false);
    expect(danosSinLista({ ...base, lista: { tipo: "salir", por: "JOHAN", en: "2026-12-04" } })).toBe(false);
    expect(danosSinLista(null)).toBe(false);
  });
  it("«Cobrarle a …» se esconde si ya hay daños del cliente en la hoja", () => {
    expect(hayDanosDelCliente(base)).toBe(true);
    expect(hayDanosDelCliente({ danos: base.danos.filter(d => d.paga === "empresa") })).toBe(false);
    expect(hayDanosDelCliente(null)).toBe(false);
  });
});

describe("taller de Johan: el «¿Seguro?» dice lo que va a pasar", () => {
  it("para salir: la deuda al cliente, el costo y el estado", () => {
    const t = textoConfirmarLista(base, pesos);
    expect(t).toContain("deuda de $18.000 a JUAN PEREZ");
    expect(t).toContain("$35.000 al costo del taller");
    expect(t).toContain("«Listo para salida»");
  });
  it("para liquidar: los daños pasan a la liquidación, sin deuda", () => {
    const t = textoConfirmarLista({ ...base, liquidacion: { numero: "LIQ-0022", estado: "en_taller" } }, pesos);
    expect(t).toContain("($18.000) pasan a LIQ-0022");
    expect(t).not.toContain("deuda");
  });
});

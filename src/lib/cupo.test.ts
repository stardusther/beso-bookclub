import { describe, expect, it } from "vitest";
import { cuantosCabenHoy, reparto } from "./cupo";

describe("cuantosCabenHoy", () => {
  it("deja siempre la reserva libre", () => {
    expect(cuantosCabenHoy(0, 300, 40)).toBe(260);
    expect(cuantosCabenHoy(250, 300, 40)).toBe(10);
  });
  it("nunca es negativo, aunque ya se haya pasado del límite", () => {
    expect(cuantosCabenHoy(400, 300, 40)).toBe(0);
  });
});

describe("reparto", () => {
  it("si cabe todo, sale hoy", () => {
    expect(reparto(200, 0, 300, 40)).toEqual({ hoy: 200, resto: 0, diasMas: 0 });
  });
  it("lo que no cabe sale los días siguientes", () => {
    expect(reparto(600, 0, 300, 40)).toEqual({ hoy: 260, resto: 340, diasMas: 2 });
  });
  it("cuenta lo que ya se ha mandado hoy", () => {
    expect(reparto(100, 250, 300, 40)).toEqual({ hoy: 10, resto: 90, diasMas: 1 });
  });
});

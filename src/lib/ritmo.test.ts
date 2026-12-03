import { describe, expect, it } from "vitest";
import { domingosDelMes, ritmoDeLectura } from "./ritmo";

describe("domingosDelMes", () => {
  it("diciembre 2026 tiene 4 domingos", () => {
    expect(domingosDelMes("2026-12-01")).toEqual(["2026-12-06", "2026-12-13", "2026-12-20", "2026-12-27"]);
  });
  it("noviembre 2026 tiene 5 domingos (empieza en domingo)", () => {
    expect(domingosDelMes("2026-11-01")).toHaveLength(5);
  });
});

describe("ritmoDeLectura", () => {
  it("reparte todas las páginas sin huecos ni solapes", () => {
    const t = ritmoDeLectura("2026-12-01", 381, "2026-12-02");
    expect(t[0].desde).toBe(1);
    expect(t.at(-1)!.hasta).toBe(381);
    for (let i = 1; i < t.length; i++) expect(t[i].desde).toBe(t[i - 1].hasta + 1);
  });
  it("marca la semana actual y las pasadas", () => {
    const t = ritmoDeLectura("2026-12-01", 380, "2026-12-14");
    expect(t.map((x) => x.estado)).toEqual(["hecho", "hecho", "ahora", "futuro"]);
  });
  it("el mismo domingo cuenta como la semana actual", () => {
    expect(ritmoDeLectura("2026-12-01", 380, "2026-12-06")[0].estado).toBe("ahora");
  });
  it("si el mes ya pasó, todo está hecho", () => {
    expect(ritmoDeLectura("2026-12-01", 380, "2027-01-05").every((x) => x.estado === "hecho")).toBe(true);
  });
  it("libros cortos: nunca un tramo vacío negativo", () => {
    const t = ritmoDeLectura("2026-11-01", 3, "2026-11-01");
    expect(t.reduce((s, x) => s + (x.hasta - x.desde + 1), 0)).toBe(3);
  });
});

import { isoDesdeLocal, localDesdeIso, mesActual } from "./fechas";
describe("fechas en hora de Granada", () => {
  it("mesActual devuelve YYYY-MM-01", () => {
    expect(mesActual(new Date("2026-12-02T10:00:00Z"))).toBe("2026-12-01");
    expect(mesActual(new Date("2026-11-30T23:30:00Z"))).toBe("2026-12-01"); // ya es diciembre en Granada
  });
  it("ida y vuelta entre hora local e ISO (invierno y verano)", () => {
    expect(isoDesdeLocal("2026-12-20", "18:00")).toBe("2026-12-20T17:00:00.000Z");
    expect(isoDesdeLocal("2027-07-10", "18:00")).toBe("2027-07-10T16:00:00.000Z");
    expect(localDesdeIso("2026-12-20T17:00:00.000Z")).toEqual({ fecha: "2026-12-20", hora: "18:00" });
  });
});

import { describe, expect, it } from "vitest";

import { lerAvaliadorDoHash, marcarAvaliadorNoHash } from "@/lib/share";

describe("Marca de avaliador na URL (abre em nova guia)", () => {
  it("monta #a=<canal>|<avaliador> a partir de uma URL sem marca", () => {
    expect(marcarAvaliadorNoHash("", "Sede", "Sara Rodolfo da Silva"))
      .toBe("#a=Sede%7CSara%20Rodolfo%20da%20Silva");
  });

  it("mantém o snapshot do canal ao anexar o avaliador", () => {
    expect(marcarAvaliadorNoHash("#s=CODE123", "Foods", "Angela Gomes Vieira"))
      .toBe("#s=CODE123&a=Foods%7CAngela%20Gomes%20Vieira");
  });

  it("troca a marca anterior em vez de acumular", () => {
    expect(marcarAvaliadorNoHash("#a=Sede%7CSara", "Melo", "Gabriel Vieira"))
      .toBe("#a=Melo%7CGabriel%20Vieira");
    expect(marcarAvaliadorNoHash("#s=CODE123&a=Sede%7CSara", "Melo", "Gabriel Vieira"))
      .toBe("#s=CODE123&a=Melo%7CGabriel%20Vieira");
  });

  it("lê canal e avaliador de volta", () => {
    expect(lerAvaliadorDoHash("#a=Sede%7CSara%20Rodolfo%20da%20Silva"))
      .toEqual({ canal: "Sede", avaliador: "Sara Rodolfo da Silva" });
    expect(lerAvaliadorDoHash("#s=CODE123&a=Foods%7CAngela%20Gomes%20Vieira"))
      .toEqual({ canal: "Foods", avaliador: "Angela Gomes Vieira" });
  });

  it("não abre avaliador quando a URL não tem a marca", () => {
    expect(lerAvaliadorDoHash("")).toBeNull();
    expect(lerAvaliadorDoHash("#s=CODE123")).toBeNull();
    expect(lerAvaliadorDoHash("#a=%7C")).toBeNull();
  });
});

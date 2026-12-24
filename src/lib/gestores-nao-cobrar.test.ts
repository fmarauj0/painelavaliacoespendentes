import { describe, expect, it } from "vitest";
import { chaveGestorNaoCobrar } from "@/lib/gestores-nao-cobrar";

describe("marcação Não cobrar", () => {
  it("normaliza acentos, caixa e espaços para manter uma única marcação por gestor", () => {
    expect(chaveGestorNaoCobrar(" João  da Silva ")).toBe("JOAO DA SILVA");
    expect(chaveGestorNaoCobrar("JOÃO DA SILVA")).toBe("JOAO DA SILVA");
  });

  it("não gera uma chave para nomes vazios", () => {
    expect(chaveGestorNaoCobrar("   ")).toBe("");
  });
});

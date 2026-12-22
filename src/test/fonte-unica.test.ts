import { describe, expect, it } from "vitest";
import { fonteUnica } from "@/lib/fonte-unica";

describe("Uma planilha por tema", () => {
  it("substitui a anterior pelo último envio mesmo com outro nome", () => {
    expect(fonteUnica([{ nome: "anterior.xlsx" }, { nome: "nova.csv" }]))
      .toEqual([{ nome: "nova.csv" }]);
  });
  it("mantém as bases de avaliações e hierarquias independentes", () => {
    const hierarquias = [{ nome: "equipes.csv" }];
    const avaliacoes = fonteUnica([{ nome: "pendencias.xlsx" }, { nome: "atualizada.xlsx" }]);
    expect(avaliacoes).toEqual([{ nome: "atualizada.xlsx" }]);
    expect(fonteUnica(hierarquias)).toEqual([{ nome: "equipes.csv" }]);
    expect(hierarquias).toEqual([{ nome: "equipes.csv" }]);
  });
  it("mantém apenas a última planilha das bases antigas e permite remover", () => {
    expect(fonteUnica(["primeira", "segunda", "ultima"])).toEqual(["ultima"]);
    expect(fonteUnica([])).toEqual([]);
  });
});
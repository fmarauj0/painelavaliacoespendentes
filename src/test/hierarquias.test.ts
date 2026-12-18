import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import { parseHierarquias } from "@/lib/hierarquias";
import { avaliadoresPorPendencia, deduplicarPendencias } from "@/lib/avaliacoes";

const base = { "Colaborador": "ANA", "Líder": "GESTOR", "Grupo de Filial": "CANAIS", "Filial": "SEDE ADM", "Matrícula": "PJ", "Cargo": "ANALISTA" };

describe("Hierarquias", () => {
  it("preserva os cabeçalhos acentuados no CSV UTF-8", () => {
    const wb = XLSX.read("Matrícula;Colaborador;Grupo de Filial;Filial;Líder;\n123;JOÃO;CANAIS;SEDE ADM;SARA;", { type: "string" });
    const rows = wb.SheetNames.flatMap((nome) => XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[nome]!));
    expect(parseHierarquias(rows)[0]).toMatchObject({ matricula: "123", colaborador: "JOÃO", avaliador: "SARA" });
  });
  it("usa o líder como gestor direto e mantém cargo e matrícula", () => {
    expect(parseHierarquias([base])).toEqual([{ colaborador: "ANA", avaliador: "GESTOR", canal: "Sede", matricula: "PJ", cargo: "ANALISTA" }]);
  });
  it("aceita CANAIS com outras regionais e filiais repetidas ou codificadas", () => {
    expect(parseHierarquias([
      { ...base, "Grupo de Filial": "CANAIS / PR NORTE", "Filial": "SAWADE / SEDE ADM" },
      { ...base, "Filial": "SEDE ADM / SEDE ADM" },
      { ...base, "Filial": "1.03.95 - MUFFATO FOODS" },
    ]).map((p) => p.canal)).toEqual(["Sede", "Sede", "Foods"]);
  });
  it("identifica pessoas sem líder sem descartá-las", () => {
    expect(parseHierarquias([{ ...base, "Líder": "Não informado" }, { ...base, "Líder": "" }]).map((p) => p.avaliador)).toEqual(["(SEM LÍDER)", "(SEM LÍDER)"]);
  });
  it("ordena gestores pelo tamanho da equipe e colaboradores alfabeticamente sem perder PJs", () => {
    const data = deduplicarPendencias(parseHierarquias([
      { ...base, "Colaborador": "ZILDA" }, base, base,
      { ...base, "Líder": "OUTRO", "Colaborador": "CARLOS" },
    ]));
    expect(avaliadoresPorPendencia(data, "Sede").map((g) => [g.nome, g.itens.map((p) => p.colaborador)])).toEqual([
      ["GESTOR", ["ANA", "ZILDA"]], ["OUTRO", ["CARLOS"]],
    ]);
  });
  it("não lê planilha de avaliações como hierarquia", () => {
    expect(() => parseHierarquias([{ "Colaborador": "ANA", "Avaliador": "GESTOR" }])).toThrow("Colaborador e Líder");
  });
  it("ignora linhas sem colaborador e fora de CANAIS", () => {
    expect(parseHierarquias([{ ...base, "Colaborador": "" }, { ...base, "Grupo de Filial": "PR NORTE" }])).toEqual([]);
  });
});
import { describe, expect, it } from "vitest";

import { abasDaLinha, parseRows } from "@/lib/avaliacoes";

describe("Leitura híbrida das planilhas", () => {
  it("mantém a leitura do formato ABSIS sem coluna de status", () => {
    expect(parseRows([{
      "Colaborador": "MARIA SILVA",
      "Matrícula": "123",
      "Cargo ABSIS": "GERENTE",
      "Avaliador": "JOAO SOUZA",
      "Regional ABSIS": "CANAIS",
      "Filial ABSIS": "SEDE ADM",
    }])).toEqual([{
      colaborador: "MARIA SILVA",
      matricula: "123",
      cargo: "GERENTE",
      avaliador: "JOAO SOUZA",
      canal: "Sede",
    }]);
  });

  it("lê os cabeçalhos Avaliado, Grupo de filiais, Filial e Função do novo relatório", () => {
    expect(parseRows([{
      "Avaliado": "MARIA SILVA",
      "Matrícula": "123",
      "Cargo": "",
      "Função": "05.510.1 - GERENTE SUPERMERCADO I",
      "Avaliador": "JOAO SOUZA",
      "Grupo de filiais": "PR NORTE",
      "Filial": "DUQUE",
      "Status da Avaliação": "Pendente",
    }])).toEqual([{
      colaborador: "MARIA SILVA",
      matricula: "123",
      cargo: "05.510.1 - GERENTE SUPERMERCADO I",
      avaliador: "JOAO SOUZA",
      canal: "DUQUE",
    }]);
  });

  it("quando existe Status da Avaliação, aceita somente Pendente", () => {
    const linhas = ["Pendente", "Finalizado", "Cancelado", ""].map((status, indice) => ({
      "Avaliado": `PESSOA ${indice}`,
      "Avaliador": "GESTOR",
      "Grupo de filiais": "CANAIS",
      "Filial": "MELO PEIXOTO",
      "Status da Avaliação": status,
    }));

    expect(parseRows(linhas).map((linha) => linha.colaborador)).toEqual(["PESSOA 0"]);
  });

  it("distribui filiais múltiplas e ignora regionais externas", () => {
    expect(abasDaLinha("CANAIS | SP CAPITAL", "SEDE ADM")).toEqual(["Sede"]);
    expect(abasDaLinha("PR NORTE | OESTE CASCAVEL 2", "SAWADE | MAX TIRADENT")).toEqual(["SAWADE", "MAX TIRADENT"]);
  });

  it("reconhece POSTO ROLAND com código e não classifica regionais ambíguas", () => {
    expect(abasDaLinha("PR NORTE", "5.03.10 POSTO ROLAND")).toEqual(["POSTO ROLAND"]);
    expect(abasDaLinha("CANAIS | PR NORTE", "SEDE ADM | SAWADE")).toEqual([]);
  });

  it("continua ignorando filiais fora dos canais e das abas da Regional Norte", () => {
    expect(parseRows([
      {
        "Avaliado": "FORA CANAIS",
        "Grupo de filiais": "CANAIS",
        "Filial": "MAX TITO",
        "Status da Avaliação": "Pendente",
      },
      {
        "Colaborador": "FORA NORTE",
        "Regional ABSIS": "PR NOROESTE",
        "Filial ABSIS": "CERRO AZUL",
      },
    ])).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";

import { abasDaLinha, deduplicarPendencias, parseRows, type Pendencia } from "@/lib/avaliacoes";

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

describe("Deduplicação de pendências", () => {
  const base: Pendencia = {
    colaborador: "MARIA SILVA",
    matricula: "PJ",
    cargo: "ANALISTA",
    avaliador: "JOAO SOUZA",
    canal: "Sede",
  };

  it("mantém colaboradores diferentes mesmo com matrícula PJ genérica", () => {
    const resultado = deduplicarPendencias([
      base,
      { ...base, colaborador: "ANA SOUZA" },
      { ...base, colaborador: "CARLOS LIMA" },
    ]);

    expect(resultado.map((p) => p.colaborador)).toEqual(["MARIA SILVA", "ANA SOUZA", "CARLOS LIMA"]);
  });

  it("mantém colaboradores diferentes quando a matrícula está vazia", () => {
    const resultado = deduplicarPendencias([
      { ...base, matricula: "" },
      { ...base, colaborador: "ANA SOUZA", matricula: "" },
    ]);

    expect(resultado).toHaveLength(2);
  });

  it("remove somente a repetição exata dos quatro campos, sem diferenciar caixa ou espaços extras", () => {
    const resultado = deduplicarPendencias([
      base,
      { ...base, colaborador: "  maria   silva ", canal: "SEDE", matricula: "PJ", avaliador: "joao souza" },
    ]);

    expect(resultado).toHaveLength(1);
  });

  it("mantém registros do mesmo colaborador quando muda canal, matrícula ou avaliador", () => {
    const resultado = deduplicarPendencias([
      base,
      { ...base, canal: "Foods" },
      { ...base, matricula: "123" },
      { ...base, avaliador: "OUTRO AVALIADOR" },
    ]);

    expect(resultado).toHaveLength(4);
  });
});

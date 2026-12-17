import { describe, expect, it } from "vitest";
import { lerContatosDePlanilha } from "@/lib/teams-contacts-import";
import { mapaContatosTeams, mesclarContatosTeams } from "@/lib/teams-contacts";

describe("importação de contatos do Teams", () => {
  it("lê o CSV exportado com nome e e-mail", () => {
    const { contatos, ignoradas } = lerContatosDePlanilha([
      { "Nome do gestor": "Ana Souza", "E-mail do Teams": "ana@muffato.com.br" },
    ]);

    expect(contatos).toEqual([{ nome: "Ana Souza", email: "ana@muffato.com.br" }]);
    expect(ignoradas).toBe(0);
  });

  it("lê a planilha original com link do Teams", () => {
    const { contatos } = lerContatosDePlanilha([
      { "Nome do gestor": "Bruno Lima", "Link do Teams": "https://teams.microsoft.com/l/chat/0/0?users=bruno%40muffato.com.br" },
    ]);

    expect(contatos).toEqual([{ nome: "Bruno Lima", email: "bruno@muffato.com.br" }]);
  });

  it("usa a última linha quando o mesmo nome aparece com acento ou caixa diferente", () => {
    const { contatos } = lerContatosDePlanilha([
      { Nome: "João  Silva", Email: "antigo@muffato.com.br" },
      { Nome: "joao silva", Email: "novo@muffato.com.br" },
    ]);

    expect(contatos).toEqual([{ nome: "joao silva", email: "novo@muffato.com.br" }]);
  });

  it("ignora linhas incompletas ou com contato inválido", () => {
    const resultado = lerContatosDePlanilha([
      { Nome: "Sem contato" },
      { Nome: "Inválido", Email: "texto sem email" },
      { Nome: "", Email: "" },
    ]);

    expect(resultado.contatos).toEqual([]);
    expect(resultado.ignoradas).toBe(2);
  });
});

describe("lista combinada de contatos", () => {
  it("prioriza a nuvem e mantém local somente quando ainda não existe na nuvem", () => {
    const contatos = mesclarContatosTeams(
      [{ nome: "Ana Souza", email: "nuvem@muffato.com.br" }],
      [
        { nome: "ANA SOUZA", email: "local@muffato.com.br" },
        { nome: "Beto Lima", email: "beto@muffato.com.br" },
      ],
    );

    expect(mapaContatosTeams(contatos).get("ANA SOUZA")).toBe("nuvem@muffato.com.br");
    expect(mapaContatosTeams(contatos).get("BETO LIMA")).toBe("beto@muffato.com.br");
    expect(contatos).toHaveLength(2);
  });
});

import { beforeEach, describe, expect, it } from "vitest";
import { gerarCsvContatosTeams, listarContatosTeams } from "@/lib/teams-contacts-export";

describe("exportação de contatos do Teams", () => {
  beforeEach(() => localStorage.clear());

  it("combina a base fixa com os cadastros manuais", () => {
    localStorage.setItem("teams-manual-v1", JSON.stringify({
      "FULANO MANUAL": "fulano@muffato.com.br",
    }));

    const contatos = listarContatosTeams();
    expect(contatos.some((c) => c.nome === "ABDAO FERREIRA DA SILVA JUNIOR" && c.email === "ajuniorc@muffato.com.br")).toBe(true);
    expect(contatos.some((c) => c.nome === "FULANO MANUAL" && c.email === "fulano@muffato.com.br")).toBe(true);
    expect(contatos.length).toBeGreaterThan(350);
  });

  it("prioriza o e-mail da base fixa quando existe cadastro manual para o mesmo nome", () => {
    localStorage.setItem("teams-manual-v1", JSON.stringify({
      "ABDAO FERREIRA DA SILVA JUNIOR": "outro@muffato.com.br",
    }));

    const contato = listarContatosTeams().find((c) => c.nome === "ABDAO FERREIRA DA SILVA JUNIOR");
    expect(contato?.email).toBe("ajuniorc@muffato.com.br");
  });

  it("gera CSV com BOM, cabeçalho e separador compatível com Excel pt-BR", () => {
    const csv = gerarCsvContatosTeams([
      { nome: 'GESTOR "TESTE"', email: "teste@muffato.com.br" },
    ]);

    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('"Nome do gestor";"E-mail do Teams"');
    expect(csv).toContain('"GESTOR ""TESTE""";"teste@muffato.com.br"');
  });
});

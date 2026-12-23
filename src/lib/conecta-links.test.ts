import { describe, expect, it } from "vitest";
import { buscarLinkConecta, chaveConecta, extrairIdConecta, mapearConectaLinks } from "@/lib/conecta-links";

describe("links do Conecta", () => {
  it("extrai o identificador de uma página individual válida", () => {
    expect(extrairIdConecta("https://conta.conectamuffato.com.br/registry/general/user/236791")).toBe("236791");
    expect(extrairIdConecta("https://conta.conectamuffato.com.br/registry/general/user/236791/")).toBe("236791");
  });

  it("rejeita outros domínios, HTTP e caminhos que não sejam de cadastro individual", () => {
    expect(extrairIdConecta("http://conta.conectamuffato.com.br/registry/general/user/236791")).toBeNull();
    expect(extrairIdConecta("https://example.com/registry/general/user/236791")).toBeNull();
    expect(extrairIdConecta("https://conta.conectamuffato.com.br/registry/general")).toBeNull();
    expect(extrairIdConecta("https://conta.conectamuffato.com.br/registry/general/user/236791?redirect=example.com")).toBeNull();
  });

  it("normaliza nome e matrícula para não depender de caixa ou espaços", () => {
    expect(chaveConecta(" João  da Silva ", " 00123 ")).toBe("JOAO DA SILVA::00123");
  });

  it("prioriza o vínculo específico da matrícula e usa o vínculo geral do nome como fallback", () => {
    const mapa = mapearConectaLinks([
      { nome_normalizado: "JOAO DA SILVA", matricula_normalizada: "", conecta_user_id: "100", updated_at: "" },
      { nome_normalizado: "JOAO DA SILVA", matricula_normalizada: "00123", conecta_user_id: "200", updated_at: "" },
    ]);
    expect(buscarLinkConecta(mapa, "João da Silva", "00123")).toBe("https://conta.conectamuffato.com.br/registry/general/user/200");
    expect(buscarLinkConecta(mapa, "João da Silva", "00999")).toBe("https://conta.conectamuffato.com.br/registry/general/user/100");
  });
});

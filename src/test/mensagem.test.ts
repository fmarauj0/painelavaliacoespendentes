import { describe, expect, it } from "vitest";
import { montarMensagemAvaliador, primeiroNome } from "@/lib/mensagem";

describe("primeiroNome", () => {
  it("mantém só o primeiro nome com a primeira letra maiúscula", () => {
    expect(primeiroNome("SARA RODOLFO DA SILVA")).toBe("Sara");
    expect(primeiroNome("  josé da silva souza")).toBe("José");
    expect(primeiroNome("Ana")).toBe("Ana");
    expect(primeiroNome("")).toBe("");
  });
});

describe("montarMensagemAvaliador", () => {
  it("usa o primeiro nome do avaliador e lista os pendentes direto", () => {
    const { texto } = montarMensagemAvaliador("SARA RODOLFO DA SILVA", [
      { colaborador: "Ana Beatriz" },
      { colaborador: "Carlos Eduardo" },
    ]);
    expect(texto).toContain("Tudo bem, Sara?");
    expect(texto).not.toContain("Sara Rodolfo");
    expect(texto).toContain("prazo já está acabando");
    expect(texto).toContain("01. Ana Beatriz");
    expect(texto).toContain("02. Carlos Eduardo");
  });

  it("não escreve o termo lista de pendências na mensagem", () => {
    const { texto, html } = montarMensagemAvaliador("Maria", [
      { colaborador: "João" },
    ]);
    expect(texto.toLowerCase()).not.toContain("lista de pend");
    expect(html.toLowerCase()).not.toContain("lista de pend");
  });

  it("no HTML o prazo vem em negrito e sem asteriscos", () => {
    const { html } = montarMensagemAvaliador("Maria", [{ colaborador: "João <Silva>" }]);
    expect(html).toContain("<b>prazo já está acabando</b>");
    expect(html).not.toContain("*prazo");
    expect(html).not.toContain("<Silva>");
    expect(html).toContain("Silva");
  });
});

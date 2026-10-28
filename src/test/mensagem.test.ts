import { describe, expect, it } from "vitest";
import { montarMensagemAvaliador } from "@/lib/mensagem";

describe("montarMensagemAvaliador", () => {
  it("substitui o nome do avaliador e inclui a lista de pendências", () => {
    const { texto } = montarMensagemAvaliador("Sara Rodolfo da Silva", [
      { colaborador: "Ana Beatriz" },
      { colaborador: "Carlos Eduardo" },
    ]);
    expect(texto).toContain("Tudo bem, Sara Rodolfo da Silva?");
    expect(texto).toContain("prazo já está acabando");
    expect(texto).toContain("01. Ana Beatriz");
    expect(texto).toContain("02. Carlos Eduardo");
  });

  it("no HTML o prazo vem em negrito e sem asteriscos", () => {
    const { html } = montarMensagemAvaliador("Maria", [{ colaborador: "João <Silva>" }]);
    expect(html).toContain("<b>prazo já está acabando</b>");
    expect(html).not.toContain("*prazo");
    expect(html).not.toContain("<Silva>");
    expect(html).toContain("Silva");
  });
});

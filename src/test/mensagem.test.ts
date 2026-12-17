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

describe("modelo personalizado", () => {
  it("troca {nome}, {total}, {lista} e converte *negrito*", () => {
    const { texto, html } = montarMensagemAvaliador("SARA SILVA", [{ colaborador: "Ana" }, { colaborador: "Bia" }],
      "Oi {nome}, *{total} pendentes*:\n{lista}");
    expect(texto).toBe("Oi Sara, 2 pendentes:\n01. Ana\n02. Bia");
    expect(html).toContain("<b>2 pendentes</b>");
  });
});

import { emailTeams, linkTeams } from "@/lib/mensagem";
describe("linkTeams", () => {
  it("acha o e-mail ignorando caixa, acentos e espaços", () => {
    expect(emailTeams("  abdão ferreira  da silva junior")).toBe("ajuniorc@muffato.com.br");
  });
  it("coloca a mensagem codificada no link", () => {
    expect(linkTeams("ABIEL ISMAEL DUARTE DOS SANTOS", "Oi & tchau")).toBe(
      "https://teams.microsoft.com/l/chat/0/0?users=aisantos%40muffato.com.br&message=Oi%20%26%20tchau");
  });
  it("nome desconhecido não gera link", () => {
    expect(linkTeams("FULANO INEXISTENTE", "x")).toBeNull();
  });
});

import { extrairEmailTeams, salvarLinkManual } from "@/lib/mensagem";
describe("link manual do Teams", () => {
  it("extrai o e-mail de um link colado ou aceita o e-mail direto", () => {
    expect(extrairEmailTeams("https://teams.microsoft.com/l/chat/0/0?users=Fulano@muffato.com.br")).toBe("fulano@muffato.com.br");
    expect(extrairEmailTeams("fulano@muffato.com.br")).toBe("fulano@muffato.com.br");
    expect(extrairEmailTeams("qualquer coisa")).toBeNull();
    expect(extrairEmailTeams("https://teams.microsoft.com/l/chat/0/0?users=%E0%A4%A")).toBeNull();
  });
  it("salva o link e passa a gerar a conversa para aquele avaliador", () => {
    expect(linkTeams("FULANO MANUAL", "x")).toBeNull();
    salvarLinkManual("Fulano Manual", "https://teams.microsoft.com/l/chat/0/0?users=fm@muffato.com.br");
    expect(emailTeams("FULANO MANUAL")).toBe("fm@muffato.com.br");
  });
});

import { normalizarWhatsapp, salvarWhatsapp, whatsappDe, linkWhatsapp } from "@/lib/mensagem";
describe("WhatsApp", () => {
  it("aceita número com DDD e acrescenta 55", () => {
    expect(normalizarWhatsapp("(43) 99999-1234")).toBe("5543999991234");
    expect(normalizarWhatsapp("+55 43 99999-1234")).toBe("5543999991234");
    expect(normalizarWhatsapp("123")).toBeNull();
  });
  it("salva por avaliador e monta link com a mensagem", () => {
    salvarWhatsapp("Ana Souza", "43999991234");
    expect(whatsappDe("ANA SOUZA")).toBe("5543999991234");
    expect(linkWhatsapp("5543999991234", "Oi & tchau")).toBe("https://wa.me/5543999991234?text=Oi%20%26%20tchau");
  });
});

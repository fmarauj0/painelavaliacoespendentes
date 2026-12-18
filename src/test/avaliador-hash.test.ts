import { describe, expect, it } from "vitest";

import { lerAvaliadorDoHash, marcarAvaliadorNoHash, linkParaAvaliador, validarSelecaoAvaliador } from "@/lib/share";

describe('Seleção de avaliador preservada na nova guia', () => {
  it('preserva o gestor e a equipe compartilhada no painel de hierarquias', () => {
    const url = new URL(linkParaAvaliador('https://painelavaliacoespendentes.lovable.app/hierarquias#s=CODE123', 'Sede', 'CELIA MARIA BAZILIO KAUL'));
    expect(url.pathname).toBe('/hierarquias');
    expect(url.hash).toBe('#s=CODE123');
    expect(validarSelecaoAvaliador(Object.fromEntries(url.searchParams))).toEqual({ canal: 'Sede', avaliador: 'CELIA MARIA BAZILIO KAUL' });
  });
  it('abre o canal e avaliador corretos mesmo sem o fragmento da URL', () => {
    const url = new URL(linkParaAvaliador('https://painelavaliacoespendentes.lovable.app/', 'Foods', 'ÂNGELA GOMES VIEIRA'));
    expect(url.hash).toBe('');
    expect(validarSelecaoAvaliador(Object.fromEntries(url.searchParams))).toEqual({ canal: 'Foods', avaliador: 'ÂNGELA GOMES VIEIRA' });
  });

  it('preserva a página Regional Norte e os dados compartilhados', () => {
    const url = new URL(linkParaAvaliador('https://painelavaliacoespendentes.lovable.app/regional-norte#s=CODE123', 'DUQUE', 'GESTOR NORTE'));
    expect(url.pathname).toBe('/regional-norte');
    expect(url.hash).toBe('#s=CODE123');
    expect(validarSelecaoAvaliador(Object.fromEntries(url.searchParams))).toEqual({ canal: 'DUQUE', avaliador: 'GESTOR NORTE' });
  });
});

describe("Marca de avaliador na URL (abre em nova guia)", () => {
  it("monta #a=<canal>|<avaliador> a partir de uma URL sem marca", () => {
    expect(marcarAvaliadorNoHash("", "Sede", "Sara Rodolfo da Silva"))
      .toBe("#a=Sede%7CSara%20Rodolfo%20da%20Silva");
  });

  it("mantém o snapshot do canal ao anexar o avaliador", () => {
    expect(marcarAvaliadorNoHash("#s=CODE123", "Foods", "Angela Gomes Vieira"))
      .toBe("#s=CODE123&a=Foods%7CAngela%20Gomes%20Vieira");
  });

  it("troca a marca anterior em vez de acumular", () => {
    expect(marcarAvaliadorNoHash("#a=Sede%7CSara", "Melo", "Gabriel Vieira"))
      .toBe("#a=Melo%7CGabriel%20Vieira");
    expect(marcarAvaliadorNoHash("#s=CODE123&a=Sede%7CSara", "Melo", "Gabriel Vieira"))
      .toBe("#s=CODE123&a=Melo%7CGabriel%20Vieira");
  });

  it("lê canal e avaliador de volta", () => {
    expect(lerAvaliadorDoHash("#a=Sede%7CSara%20Rodolfo%20da%20Silva"))
      .toEqual({ canal: "Sede", avaliador: "Sara Rodolfo da Silva" });
    expect(lerAvaliadorDoHash("#s=CODE123&a=Foods%7CAngela%20Gomes%20Vieira"))
      .toEqual({ canal: "Foods", avaliador: "Angela Gomes Vieira" });
  });

  it("não abre avaliador quando a URL não tem a marca", () => {
    expect(lerAvaliadorDoHash("")).toBeNull();
    expect(lerAvaliadorDoHash("#s=CODE123")).toBeNull();
    expect(lerAvaliadorDoHash("#a=%7C")).toBeNull();
  });
});

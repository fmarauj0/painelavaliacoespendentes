import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { extrairEmailTeams, MANUAL_KEY, normalizar } from "@/lib/mensagem";

export interface ContatoTeams {
  nome: string;
  email: string;
}

export const CONTATOS_TEAMS_QUERY_KEY = ["teams-contacts"] as const;
const PAGINA = 500;

export const contatosTeamsQueryOptions = queryOptions({
  queryKey: CONTATOS_TEAMS_QUERY_KEY,
  queryFn: buscarContatosTeams,
  staleTime: 15_000,
});

/** Lê toda a lista em páginas para não ficar limitada a 1.000 linhas. */
export async function buscarContatosTeams(): Promise<ContatoTeams[]> {
  const contatos: ContatoTeams[] = [];

  for (let inicio = 0; ; inicio += PAGINA) {
    const { data, error } = await supabase
      .from("teams_contacts")
      .select("nome,email")
      .order("nome_normalizado")
      .order("id")
      .range(inicio, inicio + PAGINA - 1);

    if (error) throw error;
    const linhas = data ?? [];
    contatos.push(...linhas);
    if (linhas.length < PAGINA) break;
  }

  return contatos;
}

/** Insere ou atualiza pelo nome normalizado, em lotes pequenos. */
export async function implantarContatosTeams(contatos: ContatoTeams[]): Promise<number> {
  const unicos = new Map<string, ContatoTeams>();
  for (const contato of contatos) {
    const nome = contato.nome.trim().replace(/\s+/g, " ");
    const email = extrairEmailTeams(contato.email);
    if (nome && email) unicos.set(normalizar(nome), { nome, email });
  }

  const linhas = [...unicos.entries()].map(([nome_normalizado, contato]) => ({
    nome: contato.nome,
    nome_normalizado,
    email: contato.email,
    updated_at: new Date().toISOString(),
  }));

  for (let inicio = 0; inicio < linhas.length; inicio += 200) {
    const lote = linhas.slice(inicio, inicio + 200);
    const { error } = await supabase
      .from("teams_contacts")
      .upsert(lote, { onConflict: "nome_normalizado" });
    if (error) throw error;
  }

  return linhas.length;
}

/** Cadastros antigos deste navegador, usados como reserva e migrados uma vez. */
export function listarContatosTeamsLocais(): ContatoTeams[] {
  if (typeof window === "undefined") return [];
  try {
    const manuais: unknown = JSON.parse(window.localStorage.getItem(MANUAL_KEY) || "{}");
    if (!manuais || typeof manuais !== "object" || Array.isArray(manuais)) return [];
    const contatos: ContatoTeams[] = [];
    for (const [nome, valor] of Object.entries(manuais)) {
      if (typeof valor !== "string") continue;
      const email = extrairEmailTeams(valor);
      if (nome.trim() && email) contatos.push({ nome: nome.trim(), email });
    }
    return contatos;
  } catch {
    return [];
  }
}

/** A versão da nuvem tem prioridade; o local só completa nomes ainda não sincronizados. */
export function mesclarContatosTeams(nuvem: ContatoTeams[], locais: ContatoTeams[]): ContatoTeams[] {
  const contatos = new Map<string, ContatoTeams>();
  for (const contato of nuvem) contatos.set(normalizar(contato.nome), contato);
  for (const contato of locais) {
    const chave = normalizar(contato.nome);
    if (!contatos.has(chave)) contatos.set(chave, contato);
  }
  return [...contatos.values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

export function mapaContatosTeams(contatos: ContatoTeams[]): ReadonlyMap<string, string> {
  return new Map(contatos.map((contato) => [normalizar(contato.nome), contato.email]));
}

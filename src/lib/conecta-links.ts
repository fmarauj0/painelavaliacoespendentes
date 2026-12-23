import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { normalizar } from "@/lib/mensagem";

const CONECTA_BASE_URL = "https://conta.conectamuffato.com.br/registry/general/user/";
const PAGE_SIZE = 500;

export interface ConectaLinkRow {
  nome_normalizado: string;
  matricula_normalizada: string;
  conecta_user_id: string;
  updated_at: string;
}
export interface ConectaLinkInput {
  nome: string;
  matricula?: string | null;
  url: string;
}
export const CONECTA_LINKS_QUERY_KEY = ["conecta-links"] as const;

export function chaveConecta(nome: string, matricula = ""): string {
  return `${normalizar(nome)}::${normalizar(matricula)}`;
}

/** Aceita somente páginas individuais válidas do Conecta Muffato. */
export function extrairIdConecta(entrada: string): string | null {
  try {
    const url = new URL(entrada.trim());
    if (url.protocol !== "https:" || url.hostname !== "conta.conectamuffato.com.br" ||
        url.port || url.username || url.password || url.search || url.hash) return null;
    return url.pathname.match(/^\/registry\/general\/user\/(\d+)\/?$/)?.[1] ?? null;
  } catch {
    return null;
  }
}

export function urlConectaPorId(id: string): string {
  return `${CONECTA_BASE_URL}${id}`;
}

export function mapearConectaLinks(rows: ConectaLinkRow[]): ReadonlyMap<string, string> {
  return new Map(rows.map((row) => [
    chaveConecta(row.nome_normalizado, row.matricula_normalizada),
    urlConectaPorId(row.conecta_user_id),
  ]));
}

/** Prefere o vínculo específico da matrícula; usa o vínculo geral do nome como alternativa. */
export function buscarLinkConecta(mapa: ReadonlyMap<string, string>, nome: string, matricula = ""): string | null {
  return mapa.get(chaveConecta(nome, matricula)) ?? mapa.get(chaveConecta(nome)) ?? null;
}

export const conectaLinksQueryOptions = queryOptions({
  queryKey: CONECTA_LINKS_QUERY_KEY,
  queryFn: buscarConectaLinks,
  staleTime: 30_000,
  refetchOnWindowFocus: true,
  refetchInterval: 60_000,
});

/** Busca toda a base, em páginas, sem o limite padrão de 1.000 linhas. */
export async function buscarConectaLinks(): Promise<ConectaLinkRow[]> {
  const rows: ConectaLinkRow[] = [];
  for (let inicio = 0; ; inicio += PAGE_SIZE) {
    const { data, error } = await supabase.from("conecta_links")
      .select("nome_normalizado,matricula_normalizada,conecta_user_id,updated_at")
      .order("nome_normalizado").order("matricula_normalizada")
      .range(inicio, inicio + PAGE_SIZE - 1);
    if (error) throw error;
    const pagina = data ?? [];
    rows.push(...pagina);
    if (pagina.length < PAGE_SIZE) break;
  }
  return rows;
}

/** Importa em lotes e mescla a planilha com a base compartilhada, sem apagar registros ausentes do arquivo. */
export async function importarConectaLinks(links: ConectaLinkInput[]): Promise<number> {
  const unicos = new Map<string, {
    nome_normalizado: string;
    matricula_normalizada: string;
    conecta_user_id: string;
    updated_at: string;
  }>();

  for (const link of links) {
    const nomeNormalizado = normalizar(link.nome);
    const matriculaNormalizada = normalizar(link.matricula ?? "");
    const conectaUserId = extrairIdConecta(link.url);

    if (!nomeNormalizado) throw new Error("A planilha contém um registro sem nome.");
    if (!conectaUserId) throw new Error(`Link inválido para ${link.nome}. Use uma URL individual do Conecta Muffato.`);

    unicos.set(chaveConecta(nomeNormalizado, matriculaNormalizada), {
      nome_normalizado: nomeNormalizado,
      matricula_normalizada: matriculaNormalizada,
      conecta_user_id: conectaUserId,
      updated_at: new Date().toISOString(),
    });
  }

  const linhas = [...unicos.values()];
  for (let inicio = 0; inicio < linhas.length; inicio += 200) {
    const lote = linhas.slice(inicio, inicio + 200);
    const { error } = await supabase
      .from("conecta_links")
      .upsert(lote, { onConflict: "nome_normalizado,matricula_normalizada" });
    if (error) throw new Error("Não foi possível atualizar a base compartilhada do Conecta. " + error.message);
  }

  return linhas.length;
}

/** Salva no Supabase, compartilhado entre todos os acessos ao painel. */
export async function salvarConectaLink(input: ConectaLinkInput): Promise<string> {
  const nomeNormalizado = normalizar(input.nome);
  const matriculaNormalizada = normalizar(input.matricula ?? "");
  const conectaUserId = extrairIdConecta(input.url);
  if (!nomeNormalizado) throw new Error("O nome da pessoa não pode ficar vazio.");
  if (!conectaUserId) throw new Error("Link inválido. Cole a URL HTTPS da página individual do Conecta Muffato.");

  const { error } = await supabase.from("conecta_links").upsert({
    nome_normalizado: nomeNormalizado,
    matricula_normalizada: matriculaNormalizada,
    conecta_user_id: conectaUserId,
    updated_at: new Date().toISOString(),
  }, { onConflict: "nome_normalizado,matricula_normalizada" });

  if (error) throw new Error("Não foi possível salvar o link no banco compartilhado. " + error.message);
  return urlConectaPorId(conectaUserId);
}

import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { normalizar } from "@/lib/mensagem";

export interface GestorNaoCobrar {
  nome: string;
  nome_normalizado: string;
}

export const GESTORES_NAO_COBRAR_QUERY_KEY = ["gestores-nao-cobrar"] as const;
const PAGE_SIZE = 500;

/** Usa a mesma normalização do restante do painel para evitar marcações duplicadas por acento ou espaços. */
export function chaveGestorNaoCobrar(nome: string): string {
  return normalizar(nome);
}

export const gestoresNaoCobrarQueryOptions = queryOptions({
  queryKey: GESTORES_NAO_COBRAR_QUERY_KEY,
  queryFn: buscarGestoresNaoCobrar,
  staleTime: 15_000,
  refetchOnWindowFocus: true,
  refetchInterval: 60_000,
});

/** Consulta a lista compartilhada em páginas, sem depender do armazenamento do navegador. */
export async function buscarGestoresNaoCobrar(): Promise<GestorNaoCobrar[]> {
  const gestores: GestorNaoCobrar[] = [];

  for (let inicio = 0; ; inicio += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("gestores_nao_cobrar")
      .select("nome,nome_normalizado")
      .order("nome_normalizado")
      .range(inicio, inicio + PAGE_SIZE - 1);

    if (error) throw new Error("Não foi possível carregar a lista Não cobrar. " + error.message);
    const pagina = data ?? [];
    gestores.push(...pagina);
    if (pagina.length < PAGE_SIZE) break;
  }

  return gestores;
}

/** Marca ou desmarca um gestor na tabela compartilhada entre navegadores e dispositivos. */
export async function definirMarcaGestorNaoCobrar(nome: string, marcado: boolean): Promise<void> {
  const nomeLimpo = nome.trim().replace(/\s+/g, " ");
  const nomeNormalizado = chaveGestorNaoCobrar(nomeLimpo);

  if (!nomeNormalizado) throw new Error("Informe o nome de um gestor.");

  if (marcado) {
    const { error } = await supabase.from("gestores_nao_cobrar").upsert(
      {
        nome: nomeLimpo,
        nome_normalizado: nomeNormalizado,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "nome_normalizado" },
    );

    if (error) throw new Error("Não foi possível marcar o gestor como Não cobrar. " + error.message);
    return;
  }

  const { error } = await supabase
    .from("gestores_nao_cobrar")
    .delete()
    .eq("nome_normalizado", nomeNormalizado);

  if (error) throw new Error("Não foi possível remover a marcação Não cobrar. " + error.message);
}

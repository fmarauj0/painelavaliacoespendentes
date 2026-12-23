import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import {
  CONECTA_LINKS_QUERY_KEY,
  conectaLinksQueryOptions,
  mapearConectaLinks,
  salvarConectaLink,
  importarConectaLinks,
  type ConectaLinkInput,
} from "@/lib/conecta-links";

export function useConectaLinks() {
  const queryClient = useQueryClient();
  const query = useQuery(conectaLinksQueryOptions);
  const mutation = useMutation({
    mutationFn: (input: ConectaLinkInput) => salvarConectaLink(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: CONECTA_LINKS_QUERY_KEY });
    },
  });
  const importacao = useMutation({
    mutationFn: (links: ConectaLinkInput[]) => importarConectaLinks(links),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: CONECTA_LINKS_QUERY_KEY });
    },
  });
  const mapa = useMemo(() => mapearConectaLinks(query.data ?? []), [query.data]);

  return {
    mapa,
    salvarLink: mutation.mutateAsync,
    salvando: mutation.isPending,
    importarLinks: importacao.mutateAsync,
    importandoLinks: importacao.isPending,
    carregando: query.isLoading,
    erro: query.error,
  };
}

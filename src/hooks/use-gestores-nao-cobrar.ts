import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import {
  definirMarcaGestorNaoCobrar,
  GESTORES_NAO_COBRAR_QUERY_KEY,
  gestoresNaoCobrarQueryOptions,
} from "@/lib/gestores-nao-cobrar";

export function useGestoresNaoCobrar() {
  const queryClient = useQueryClient();
  const query = useQuery(gestoresNaoCobrarQueryOptions);
  const mutation = useMutation({
    mutationFn: ({ nome, marcado }: { nome: string; marcado: boolean }) =>
      definirMarcaGestorNaoCobrar(nome, marcado),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: GESTORES_NAO_COBRAR_QUERY_KEY });
    },
  });

  const nomesMarcados = useMemo(
    () => new Set((query.data ?? []).map((gestor) => gestor.nome_normalizado)),
    [query.data],
  );

  return {
    gestoresMarcados: query.data ?? [],
    nomesMarcados,
    definirMarca: (nome: string, marcado: boolean) => mutation.mutateAsync({ nome, marcado }),
    salvando: mutation.isPending,
    erro: query.error ?? mutation.error,
  };
}

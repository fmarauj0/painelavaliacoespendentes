import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { normalizar, salvarLinkManual } from "@/lib/mensagem";
import {
  contatosTeamsQueryOptions,
  implantarContatosTeams,
  listarContatosTeamsLocais,
  mapaContatosTeams,
  mesclarContatosTeams,
  type ContatoTeams,
} from "@/lib/teams-contacts";

export function useContatosTeams() {
  const queryClient = useQueryClient();
  const { data: naNuvem } = useSuspenseQuery(contatosTeamsQueryOptions);
  const [locais, setLocais] = useState<ContatoTeams[]>([]);
  const [erroSincronizacao, setErroSincronizacao] = useState(false);
  const sincronizacaoIniciada = useRef(false);

  useEffect(() => {
    setLocais(listarContatosTeamsLocais());
  }, []);

  const finalizarEscrita = async (contatos: ContatoTeams[]) => {
    for (const contato of contatos) salvarLinkManual(contato.nome, contato.email);
    setLocais(listarContatosTeamsLocais());
    setErroSincronizacao(false);
    await queryClient.invalidateQueries({ queryKey: contatosTeamsQueryOptions.queryKey });
  };

  const importacao = useMutation({
    mutationFn: implantarContatosTeams,
    onSuccess: (_total, contatos) => finalizarEscrita(contatos),
    onError: () => setErroSincronizacao(true),
  });
  const salvamento = useMutation({
    mutationFn: (contato: ContatoTeams) => implantarContatosTeams([contato]),
    onSuccess: (_total, contato) => finalizarEscrita([contato]),
    onError: () => setErroSincronizacao(true),
  });

  const importar = importacao.mutate;
  useEffect(() => {
    if (sincronizacaoIniciada.current || locais.length === 0) return;
    sincronizacaoIniciada.current = true;
    const normalizadosNaNuvem = new Set(naNuvem.map((contato) => normalizar(contato.nome)));
    // Mantém a prioridade da base já existente e envia apenas cadastros novos.
    const faltantes = locais.filter((contato) => !normalizadosNaNuvem.has(normalizar(contato.nome)));
    if (faltantes.length > 0) importar(faltantes);
  }, [importar, locais, naNuvem]);

  const contatos = useMemo(() => mesclarContatosTeams(naNuvem, locais), [naNuvem, locais]);
  const mapa = useMemo(() => mapaContatosTeams(contatos), [contatos]);

  return {
    contatos,
    mapa,
    importarContatos: importacao.mutateAsync,
    importandoContatos: importacao.isPending,
    salvarContato: salvamento.mutateAsync,
    salvandoContato: salvamento.isPending,
    erroSincronizacao,
  };
}

import { createFileRoute } from "@tanstack/react-router";
import { Painel } from "@/components/Painel";
import { CANAIS } from "@/lib/avaliacoes";
import { validarSelecaoAvaliador } from "@/lib/share";
import { contatosTeamsQueryOptions } from "@/lib/teams-contacts";
import { ErroRota, PaginaNaoEncontrada } from "@/components/EstadoRota";

export const Route = createFileRoute("/")({
  validateSearch: validarSelecaoAvaliador,
  loader: ({ context }) => {
    context.queryClient.ensureQueryData(contatosTeamsQueryOptions);
  },
  errorComponent: ErroRota,
  notFoundComponent: PaginaNaoEncontrada,
  head: () => ({
    meta: [
      { title: "Painel de Avaliações Pendentes" },
      { name: "description", content: "Acompanhe quais avaliadores ainda precisam avaliar quais colaboradores, por canal." },
      { property: "og:title", content: "Painel de Avaliações Pendentes" },
      { property: "og:description", content: "Pendências de avaliação por canal e avaliador." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <Painel abas={CANAIS} titulo="Canais" outra={{ to: "/hierarquias", label: "Painel de Hierarquias" }} />,
});

import { createFileRoute } from "@tanstack/react-router";
import { Painel } from "@/components/Painel";
import { FILIAIS_NORTE } from "@/lib/avaliacoes";
import { validarSelecaoAvaliador } from "@/lib/share";
import { contatosTeamsQueryOptions } from "@/lib/teams-contacts";
import { ErroRota, PaginaNaoEncontrada } from "@/components/EstadoRota";

export const Route = createFileRoute("/regional-norte")({
  validateSearch: validarSelecaoAvaliador,
  loader: ({ context }) => {
    context.queryClient.ensureQueryData(contatosTeamsQueryOptions);
  },
  errorComponent: ErroRota,
  notFoundComponent: PaginaNaoEncontrada,
  head: () => ({
    meta: [
      { title: "Regional Norte · Avaliações Pendentes" },
      { name: "description", content: "Pendências de avaliação da Regional PR Norte por filial e avaliador." },
      { property: "og:title", content: "Regional Norte · Avaliações Pendentes" },
      { property: "og:description", content: "Pendências da Regional PR Norte por filial e avaliador." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <Painel abas={FILIAIS_NORTE} titulo="Regional Norte" outra={{ to: "/", label: "Canais" }} />,
});

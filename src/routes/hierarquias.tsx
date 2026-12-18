import { createFileRoute } from "@tanstack/react-router";
import { Painel } from "@/components/Painel";
import { CANAIS } from "@/lib/avaliacoes";
import { validarSelecaoAvaliador } from "@/lib/share";
import { contatosTeamsQueryOptions } from "@/lib/teams-contacts";
import { ErroRota, PaginaNaoEncontrada } from "@/components/EstadoRota";

export const Route = createFileRoute("/hierarquias")({
  validateSearch: validarSelecaoAvaliador,
  loader: ({ context }) => context.queryClient.ensureQueryData(contatosTeamsQueryOptions),
  errorComponent: ErroRota,
  notFoundComponent: PaginaNaoEncontrada,
  head: () => ({
    meta: [
      { title: "Painel de Hierarquias" },
      { name: "description", content: "Consulte os colaboradores que respondem a cada gestor, por canal, e entre em contato com sua equipe." },
      { property: "og:title", content: "Painel de Hierarquias" },
      { property: "og:description", content: "Gestores e suas equipes por canal, com mensagens para Teams e WhatsApp." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <Painel abas={CANAIS} titulo="Hierarquias" modo="hierarquias" outra={{ to: "/", label: "Painel de Avaliações" }} />,
});
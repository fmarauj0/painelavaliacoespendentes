import { createFileRoute } from "@tanstack/react-router";
import { Painel } from "@/components/Painel";
import { CANAIS } from "@/lib/avaliacoes";
import { validarSelecaoAvaliador } from "@/lib/share";

export const Route = createFileRoute("/")({
  validateSearch: validarSelecaoAvaliador,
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
  component: () => <Painel abas={CANAIS} titulo="Canais" outra={{ to: "/regional-norte", label: "Regional Norte" }} />,
});

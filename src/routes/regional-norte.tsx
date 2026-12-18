import { createFileRoute, redirect } from "@tanstack/react-router";
import { validarSelecaoAvaliador } from "@/lib/share";

export const Route = createFileRoute("/regional-norte")({
  validateSearch: validarSelecaoAvaliador,
  beforeLoad: ({ search, location }) => {
    throw redirect({ to: "/hierarquias", search, hash: location.hash, statusCode: 301 });
  },
});

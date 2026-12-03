import { Download } from "lucide-react";
import { toast } from "sonner";
import { baixarContatosTeams } from "@/lib/teams-contacts-export";

export function BotaoExportarContatosTeams() {
  function exportar() {
    try {
      const total = baixarContatosTeams();
      toast.success(`Arquivo baixado com ${total} contato(s) do Teams.`);
    } catch {
      toast.error("Não foi possível gerar a lista de contatos do Teams.");
    }
  }

  return (
    <button
      type="button"
      onClick={exportar}
      title="Baixar nomes e e-mails dos gestores cadastrados"
      className="glass glass-btn inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold"
    >
      <Download className="h-4 w-4" />
      Baixar contatos Teams
    </button>
  );
}

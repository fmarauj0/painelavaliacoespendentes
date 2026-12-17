import { useState } from "react";
import { Download, Check } from "lucide-react";
import { baixarContatosTeams } from "@/lib/teams-contacts-export";
import type { ContatoTeams } from "@/lib/teams-contacts";

export function BotaoExportarContatosTeams({ contatos }: { contatos: ContatoTeams[] }) {
  const [baixado, setBaixado] = useState(false);

  function exportar() {
    try {
      baixarContatosTeams(contatos);
      setBaixado(true);
      window.setTimeout(() => setBaixado(false), 2500);
    } catch {
      window.alert("Não foi possível gerar a lista de contatos do Teams.");
    }
  }

  return (
    <button
      type="button"
      onClick={exportar}
      title="Baixar nomes e e-mails dos gestores cadastrados"
      className="glass glass-btn inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold"
    >
      {baixado ? <Check className="h-4 w-4 text-primary" /> : <Download className="h-4 w-4" />}
      {baixado ? "Lista baixada" : "Baixar contatos Teams"}
    </button>
  );
}

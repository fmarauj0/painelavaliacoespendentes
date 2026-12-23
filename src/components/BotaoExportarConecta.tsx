import { useState } from "react";
import * as XLSX from "xlsx";
import { CloudDownload } from "lucide-react";
import { buscarConectaLinks, urlConectaPorId } from "@/lib/conecta-links";

export function BotaoExportarConecta() {
  const [baixando, setBaixando] = useState(false);

  async function exportar() {
    if (baixando) return;
    setBaixando(true);
    try {
      // Busca diretamente do Supabase para exportar a versão central mais recente.
      const links = await buscarConectaLinks();
      if (links.length === 0) {
        window.alert("A base compartilhada do Conecta está vazia.");
        return;
      }

      const linhas = [
        ["Nome", "Matrícula", "ID do cadastro", "Link", "Atualizado em"],
        ...links.map((item) => [
          item.nome_normalizado,
          item.matricula_normalizada,
          item.conecta_user_id,
          urlConectaPorId(item.conecta_user_id),
          item.updated_at,
        ]),
      ];
      const planilha = XLSX.utils.aoa_to_sheet(linhas);
      const csv = XLSX.utils.sheet_to_csv(planilha, { FS: ";" });
      const arquivo = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(arquivo);
      const ancora = document.createElement("a");
      ancora.href = url;
      ancora.download = `base-links-conecta-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(ancora);
      ancora.click();
      ancora.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Não foi possível baixar a base compartilhada do Conecta.");
    } finally {
      setBaixando(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void exportar()}
      disabled={baixando}
      title="Baixar todos os vínculos cadastrados na base compartilhada"
      className="glass glass-btn inline-flex h-11 w-full items-center justify-start gap-2 rounded-xl px-4 text-sm font-semibold disabled:opacity-60 sm:w-auto sm:px-5"
    >
      <CloudDownload className="h-4 w-4" />
      {baixando ? "Baixando base Conecta…" : "Baixar base Conecta"}
    </button>
  );
}

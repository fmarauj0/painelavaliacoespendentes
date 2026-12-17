import { useRef, useState } from "react";
import * as XLSX from "xlsx";
import { Check, CloudUpload } from "lucide-react";
import { lerContatosDePlanilha } from "@/lib/teams-contacts-import";
import type { ContatoTeams } from "@/lib/teams-contacts";

interface Props {
  aoImportar: (contatos: ContatoTeams[]) => Promise<number>;
  importando: boolean;
}

export function BotaoImportarContatosTeams({ aoImportar, importando }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [resultado, setResultado] = useState<string | null>(null);

  async function importar(arquivo: File) {
    try {
      const workbook = XLSX.read(await arquivo.arrayBuffer());
      const linhas = workbook.SheetNames.flatMap((nome) =>
        XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[nome]!, { defval: "" }),
      );
      const { contatos, ignoradas } = lerContatosDePlanilha(linhas);
      if (contatos.length === 0) {
        throw new Error("Nenhum contato válido. Use as colunas Nome do gestor e Link do Teams ou E-mail do Teams.");
      }

      const total = await aoImportar(contatos);
      setResultado(total === 1 ? "1 contato implantado" : `${total} contatos implantados`);
      window.setTimeout(() => setResultado(null), 3500);
      if (ignoradas > 0) {
        window.alert(`${total} contatos foram implantados. ${ignoradas} linha(s) sem nome ou contato válido foram ignoradas.`);
      }
    } catch (error) {
      const mensagem = error instanceof Error ? error.message : "Não foi possível implantar os contatos.";
      window.alert(mensagem);
    }
  }

  return (
    <>
      <button
        type="button"
        disabled={importando}
        onClick={() => inputRef.current?.click()}
        title="Importar nomes e e-mails ou links do Teams para a nuvem"
        className="glass glass-btn inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold disabled:opacity-60"
      >
        {resultado ? <Check className="h-4 w-4 text-primary" /> : <CloudUpload className="h-4 w-4" />}
        {importando ? "Implantando contatos…" : (resultado ?? "Implantar contatos Teams")}
      </button>
      <input
        ref={inputRef}
        type="file"
        aria-label="Arquivo de contatos Teams"
        accept=".xlsx,.xls,.csv"
        className="hidden"
        onChange={(event) => {
          const arquivo = event.target.files?.[0];
          if (arquivo) void importar(arquivo);
          event.target.value = "";
        }}
      />
    </>
  );
}

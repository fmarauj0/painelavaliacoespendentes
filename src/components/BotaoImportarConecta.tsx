import { useRef, useState } from "react";
import * as XLSX from "xlsx";
import { CloudUpload } from "lucide-react";
import { lerLinksConectaDePlanilha } from "@/lib/conecta-links-import";
import type { ConectaLinkInput } from "@/lib/conecta-links";

interface Props {
  aoImportar: (links: ConectaLinkInput[]) => Promise<number>;
  importando: boolean;
}

function detectarSeparadorCsv(texto: string): string {
  const primeiraLinha = texto.split(/\r?\n/, 1)[0] ?? "";
  const candidatos = [";", ",", "\t"];
  return candidatos.reduce((melhor, atual) =>
    primeiraLinha.split(atual).length > primeiraLinha.split(melhor).length ? atual : melhor,
  );
}

export function BotaoImportarConecta({ aoImportar, importando }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [resultado, setResultado] = useState<string | null>(null);

  async function importar(arquivo: File) {
    try {
      const ehCsv = arquivo.name.toLowerCase().endsWith(".csv");
      const workbook = ehCsv
        ? await arquivo.text().then((texto) =>
            XLSX.read(texto, { type: "string", FS: detectarSeparadorCsv(texto) }),
          )
        : XLSX.read(await arquivo.arrayBuffer());
      const linhas = workbook.SheetNames.flatMap((nome) =>
        XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[nome]!, { defval: "", raw: false }),
      );
      const leitura = lerLinksConectaDePlanilha(linhas);

      if (leitura.links.length === 0) {
        throw new Error("Nenhum link válido foi encontrado. Confira se o arquivo contém as colunas Nome e Link ou ID do cadastro.");
      }

      const confirmar = window.confirm(
        `Foram encontrados ${leitura.links.length} links válidos.\n\nA importação atualizará os registros com o mesmo nome e matrícula e manterá os demais links já existentes na nuvem.\n\nDeseja continuar?`,
      );
      if (!confirmar) return;

      const total = await aoImportar(leitura.links);
      const mensagem = total === 1 ? "1 link atualizado na nuvem" : `${total} links atualizados na nuvem`;
      setResultado(mensagem);
      window.setTimeout(() => setResultado(null), 4500);

      if (leitura.ignoradas > 0 || leitura.duplicadas > 0) {
        window.alert(
          `${mensagem}.\n${leitura.ignoradas} linha(s) sem vínculo válido foram ignoradas.\n${leitura.duplicadas} duplicidade(s) foram consolidadas pelo nome e matrícula.\n\nOs demais registros da base foram preservados.`,
        );
      }
    } catch (error) {
      const mensagem = error instanceof Error ? error.message : "Não foi possível importar a base do Conecta.";
      window.alert(mensagem);
    }
  }

  return (
    <>
      <button
        type="button"
        disabled={importando}
        onClick={() => inputRef.current?.click()}
        title="Importar ou atualizar vínculos do Conecta na base compartilhada"
        className="glass glass-btn inline-flex h-11 w-full items-center justify-start gap-2 rounded-xl px-4 text-sm font-semibold disabled:opacity-60 sm:w-auto sm:px-5"
      >
        <CloudUpload className="h-4 w-4" />
        {importando ? "Importando base Conecta…" : (resultado ?? "Importar base Conecta")}
      </button>
      <input
        ref={inputRef}
        type="file"
        aria-label="Arquivo da base de links do Conecta"
        accept=".csv,.xlsx,.xls"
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

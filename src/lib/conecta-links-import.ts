import { normalizar } from "@/lib/mensagem";
import { extrairIdConecta, urlConectaPorId, type ConectaLinkInput } from "@/lib/conecta-links";

const COLUNAS_NOME = new Set([
  "NOME",
  "NOME COMPLETO",
  "NOME DO COLABORADOR",
  "NOME DO AVALIADO",
  "NOME DO GESTOR",
  "COLABORADOR",
  "AVALIADO",
]);
const COLUNAS_MATRICULA = new Set(["MATRICULA", "MATRICULA DO COLABORADOR", "CHAPA"]);
const COLUNAS_LINK = new Set(["LINK", "LINK CONECTA", "LINK DO CONECTA", "URL", "URL CONECTA", "URL DO CONECTA", "LINK DA PAGINA"]);
const COLUNAS_ID = new Set(["ID", "ID DO CADASTRO", "ID CONECTA", "ID DO CONECTA", "IDENTIFICADOR"]);
const COLUNAS_STATUS = new Set(["STATUS", "SITUACAO"]);

function valorDaColuna(linha: Record<string, unknown>, colunas: Set<string>): string {
  for (const [coluna, valor] of Object.entries(linha)) {
    if (colunas.has(normalizar(coluna)) && valor != null) return String(valor).trim();
  }
  return "";
}

function idDoCampo(entrada: string): string | null {
  const valor = entrada.trim();
  if (/^\d+$/.test(valor)) return valor;
  if (/^\d+\.0+$/.test(valor)) return valor.replace(/\.0+$/, "");
  return null;
}

export interface ResultadoLeituraConecta {
  links: ConectaLinkInput[];
  ignoradas: number;
  duplicadas: number;
}

/** Lê tanto o CSV original com ponto e vírgula quanto arquivos Excel/exportações do painel. */
export function lerLinksConectaDePlanilha(linhas: Record<string, unknown>[]): ResultadoLeituraConecta {
  const links = new Map<string, ConectaLinkInput>();
  let ignoradas = 0;
  let duplicadas = 0;

  for (const linha of linhas) {
    const nome = valorDaColuna(linha, COLUNAS_NOME).replace(/\s+/g, " ");
    const matricula = valorDaColuna(linha, COLUNAS_MATRICULA);
    const status = normalizar(valorDaColuna(linha, COLUNAS_STATUS));
    const entradaLink = valorDaColuna(linha, COLUNAS_LINK);
    const entradaId = valorDaColuna(linha, COLUNAS_ID);

    if (status.includes("HOMONIMO") || status.includes("NAO ENCONTRADO") || status === "ERRO") {
      ignoradas += 1;
      continue;
    }

    const id = extrairIdConecta(entradaLink) ?? idDoCampo(entradaId);
    if (!nome || !id) {
      ignoradas += 1;
      continue;
    }

    const chave = `${normalizar(nome)}::${normalizar(matricula)}`;
    if (links.has(chave)) duplicadas += 1;
    links.set(chave, {
      nome,
      matricula,
      url: urlConectaPorId(id),
    });
  }

  return { links: [...links.values()], ignoradas, duplicadas };
}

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

/** Detecta separador CSV sem confundir delimitadores dentro de campos entre aspas. */
export function detectarSeparadorCsv(texto: string): string {
  const primeiraLinha = texto.replace(/^\uFEFF/, "").split(/\r\n|\n|\r/, 1)[0] ?? "";
  const candidatos = [";", ",", "\t"];
  const contagens = new Map(candidatos.map((candidato) => [candidato, 0]));
  let dentroDeAspas = false;

  for (let i = 0; i < primeiraLinha.length; i += 1) {
    const caractere = primeiraLinha[i];
    if (caractere === '"') {
      if (dentroDeAspas && primeiraLinha[i + 1] === '"') {
        i += 1;
      } else {
        dentroDeAspas = !dentroDeAspas;
      }
    } else if (!dentroDeAspas && contagens.has(caractere)) {
      contagens.set(caractere, (contagens.get(caractere) ?? 0) + 1);
    }
  }

  return candidatos.reduce((melhor, atual) =>
    (contagens.get(atual) ?? 0) > (contagens.get(melhor) ?? 0) ? atual : melhor,
  );
}

/** Reconhece o layout específico exportado pela API do Conecta, sem confundi-lo com a planilha de avaliações. */
export function ehFormatoCsvApiConecta(linhas: Record<string, unknown>[]): boolean {
  const primeiraLinha = linhas[0];
  if (!primeiraLinha) return false;

  const cabecalhos = new Set(
    Object.keys(primeiraLinha).map((coluna) => normalizar(coluna.replace(/^\uFEFF/, ""))),
  );

  return (
    cabecalhos.has("NOME") &&
    cabecalhos.has("ID DO CADASTRO") &&
    cabecalhos.has("LINK") &&
    cabecalhos.has("STATUS") &&
    cabecalhos.has("TENTATIVAS")
  );
}

function valorDaColuna(linha: Record<string, unknown>, colunas: Set<string>): string {
  for (const [coluna, valor] of Object.entries(linha)) {
    if (colunas.has(normalizar(coluna.replace(/^\uFEFF/, ""))) && valor != null) return String(valor).trim();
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

/** Lê o CSV original da API, arquivos Excel e exportações geradas pelo painel. */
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

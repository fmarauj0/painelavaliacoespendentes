import { extrairEmailTeams, normalizar } from "@/lib/mensagem";
import type { ContatoTeams } from "@/lib/teams-contacts";

const COLUNAS_NOME = new Set(["NOME DO GESTOR", "NOME", "GESTOR", "AVALIADOR"]);
const COLUNAS_CONTATO = new Set([
  "E-MAIL DO TEAMS",
  "EMAIL DO TEAMS",
  "E-MAIL",
  "EMAIL",
  "LINK DO TEAMS",
  "TEAMS",
  "CONTATO",
]);

function valorDaColuna(linha: Record<string, unknown>, colunas: Set<string>): string {
  for (const [coluna, valor] of Object.entries(linha)) {
    if (colunas.has(normalizar(coluna)) && valor != null) return String(valor).trim();
  }
  return "";
}

export interface ResultadoLeituraContatos {
  contatos: ContatoTeams[];
  ignoradas: number;
}

/** Aceita a planilha original com links e o CSV exportado pelo painel. */
export function lerContatosDePlanilha(linhas: Record<string, unknown>[]): ResultadoLeituraContatos {
  const contatos = new Map<string, ContatoTeams>();
  let ignoradas = 0;

  for (const linha of linhas) {
    const nome = valorDaColuna(linha, COLUNAS_NOME).replace(/\s+/g, " ");
    const contato = valorDaColuna(linha, COLUNAS_CONTATO);
    if (!nome && !contato) continue;
    const email = extrairEmailTeams(contato);
    if (!nome || !email) {
      ignoradas += 1;
      continue;
    }
    // Em repetições do mesmo gestor, a última linha atualiza o cadastro.
    contatos.set(normalizar(nome), { nome, email });
  }

  return { contatos: [...contatos.values()], ignoradas };
}

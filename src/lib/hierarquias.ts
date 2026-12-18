import { canalDaFilial, type Pendencia } from "@/lib/avaliacoes";

const limpar = (valor: unknown) => String(valor ?? "").trim().replace(/\s+/g, " ");

/** Cada registro representa um vínculo direto, não uma avaliação pendente. */
export function parseHierarquias(rows: Record<string, unknown>[]): Pendencia[] {
  if (!rows.some((row) => Object.hasOwn(row, "Líder") && Object.hasOwn(row, "Colaborador"))) {
    throw new Error("Use uma planilha de equipes com as colunas Colaborador e Líder.");
  }
  return rows.flatMap((row) => {
    const colaborador = limpar(row["Colaborador"]);
    if (!colaborador) return [];
    const grupos = limpar(row["Grupo de Filial"]).toUpperCase().split(/\s*[/|]\s*/);
    if (!grupos.includes("CANAIS")) return [];
    const canais = new Set(limpar(row["Filial"]).split(/\s*[/|]\s*/).map(canalDaFilial).filter((canal) => canal !== null));
    const lider = limpar(row["Líder"]);
    return [...canais].map((canal) => ({
      canal,
      colaborador,
      avaliador: !lider || lider.toLocaleLowerCase("pt-BR") === "não informado" ? "(SEM LÍDER)" : lider,
      matricula: limpar(row["Matrícula"]),
      cargo: limpar(row["Cargo"]) || limpar(row["Função"]),
    }));
  });
}
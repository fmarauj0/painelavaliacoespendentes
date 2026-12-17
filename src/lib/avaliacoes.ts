export type Canal = "Sede" | "Foods" | "Cerro Verde" | "Melo";
export const CANAIS: Canal[] = ["Sede", "Foods", "Cerro Verde", "Melo"];

export const FILIAIS_NORTE = [
  "DUQUE", "IBIPORA", "JK LONDRINA", "MADRE LEONIA", "MAX CAMBE", "MAX NORTE", "MAX PIONEIRO",
  "MAX ROLANDIA", "MAX TIRADENT", "POSTO ROLAND", "QUINTINO", "REGIAO SUL", "SAUL", "SAWADE",
] as const;

export interface Pendencia {
  colaborador: string;
  matricula: string;
  cargo: string;
  avaliador: string;
  /** Aba do painel: um canal (Sede, Foods…) ou uma filial da Regional PR Norte. */
  canal: string;
}

export function canalDaFilial(filial: string): Canal | null {
  const f = filial.toUpperCase();
  if (f.includes("SEDE")) return "Sede";
  if (f.includes("FOOD")) return "Foods";
  if (f.includes("CERRO VERDE")) return "Cerro Verde";
  if (f.includes("MELO")) return "Melo";
  return null;
}

const clean = (v: unknown) => String(v ?? "").trim().replace(/\.+$/, "").replace(/\s+/g, " ");
const partes = (v: string) => v.split("|").map((parte) => clean(parte).toUpperCase()).filter(Boolean);

/** Decide as abas de uma linha, inclusive quando regional ou filial têm valores separados por "|". */
export function abasDaLinha(regional: string, filial: string): string[] {
  const regionais = partes(regional);
  const filiais = partes(filial);
  const abas = new Set<string>();

  // Não duplica nem adivinha a regional quando a mesma linha mistura os dois painéis.
  if (regionais.includes("CANAIS") && regionais.includes("PR NORTE")) return [];

  for (const r of regionais.length > 0 ? regionais : ["CANAIS"]) {
    if (r === "PR NORTE") {
      for (const f of filiais) {
        const semCodigo = f.replace(/^\d+(?:\.\d+)*\s+/, "");
        if ((FILIAIS_NORTE as readonly string[]).includes(f)) abas.add(f);
        else if ((FILIAIS_NORTE as readonly string[]).includes(semCodigo)) abas.add(semCodigo);
      }
    } else if (r === "CANAIS") {
      for (const f of filiais) {
        const canal = canalDaFilial(f);
        if (canal) abas.add(canal);
      }
    }
  }
  return [...abas];
}

export function abaDaLinha(regional: string, filial: string): string | null {
  return abasDaLinha(regional, filial)[0] ?? null;
}

function primeiroPreenchido(row: Record<string, unknown>, colunas: readonly string[]): string {
  for (const coluna of colunas) {
    const valor = clean(row[coluna]);
    if (valor) return valor;
  }
  return "";
}

export function parseRows(rows: Record<string, unknown>[]): Pendencia[] {
  const out: Pendencia[] = [];
  const temStatus = rows.some((r) => Object.prototype.hasOwnProperty.call(r, "Status da Avaliação"));

  for (const r of rows) {
    if (temStatus && clean(r["Status da Avaliação"]).toLocaleLowerCase("pt-BR") !== "pendente") continue;

    const regional = primeiroPreenchido(r, ["Regional ABSIS", "Grupo de filiais"]);
    const filial = primeiroPreenchido(r, ["Filial ABSIS", "Filial"]);
    const colaborador = primeiroPreenchido(r, ["Colaborador", "Avaliado"]);
    if (!colaborador) continue;

    const avaliador = clean(r["Avaliador"]);
    const matricula = clean(r["Matrícula"]);
    const cargo = primeiroPreenchido(r, ["Cargo ABSIS", "Cargo", "Função"]);

    for (const canal of abasDaLinha(regional, filial)) {
      out.push({
        colaborador,
        matricula,
        cargo,
        avaliador: avaliador || "(SEM AVALIADOR)",
        canal,
      });
    }
  }
  return out;
}

/**
 * Remove somente registros da mesma pendência para o mesmo avaliador.
 * O nome do colaborador faz parte da identidade, pois matrículas podem ser
 * compartilhadas por prestadores PJ ou estar ausentes no relatório.
 */
export function deduplicarPendencias(data: Pendencia[]): Pendencia[] {
  const seen = new Set<string>();
  return data.filter((p) => {
    const normalizar = (valor: string) => valor.trim().replace(/\s+/g, " ").toLocaleUpperCase("pt-BR");
    const chave = JSON.stringify([
      normalizar(p.canal),
      normalizar(p.colaborador),
      normalizar(p.matricula),
      normalizar(p.avaliador),
    ]);
    if (seen.has(chave)) return false;
    seen.add(chave);
    return true;
  });
}

export function avaliadoresPorPendencia(data: Pendencia[], canal: string) {
  const map = new Map<string, Pendencia[]>();
  for (const p of data) {
    if (p.canal !== canal) continue;
    if (!map.has(p.avaliador)) map.set(p.avaliador, []);
    map.get(p.avaliador)!.push(p);
  }
  return [...map.entries()]
    .map(([nome, itens]) => ({
      nome,
      itens: [...itens].sort((a, b) => a.colaborador.localeCompare(b.colaborador, "pt-BR")),
    }))
    .sort((a, b) => b.itens.length - a.itens.length || a.nome.localeCompare(b.nome, "pt-BR"));
}

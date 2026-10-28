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

/** Decide a aba de uma linha: canais (regional CANAIS) ou filial listada da PR NORTE. */
export function abaDaLinha(regional: string, filial: string): string | null {
  const r = regional.toUpperCase();
  if (r === "PR NORTE") {
    const f = filial.toUpperCase();
    return (FILIAIS_NORTE as readonly string[]).includes(f) ? f : null;
  }
  if (r && r !== "CANAIS") return null;
  return canalDaFilial(filial);
}

const clean = (v: unknown) => String(v ?? "").trim().replace(/\.+$/, "").replace(/\s+/g, " ");

export function parseRows(rows: Record<string, unknown>[]): Pendencia[] {
  const out: Pendencia[] = [];
  for (const r of rows) {
    const canal = abaDaLinha(clean(r["Regional ABSIS"]), clean(r["Filial ABSIS"]));
    const avaliador = clean(r["Avaliador"]);
    const colaborador = clean(r["Colaborador"]);
    if (!canal || !colaborador) continue;
    out.push({
      colaborador,
      matricula: clean(r["Matrícula"]),
      cargo: clean(r["Cargo ABSIS"]),
      avaliador: avaliador || "(SEM AVALIADOR)",
      canal,
    });
  }
  return out;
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

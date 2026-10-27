export type Canal = "Sede" | "Foods" | "Cerro Verde" | "Melo";
export const CANAIS: Canal[] = ["Sede", "Foods", "Cerro Verde", "Melo"];

export interface Pendencia {
  colaborador: string;
  matricula: string;
  cargo: string;
  avaliador: string;
  canal: Canal;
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

export function parseRows(rows: Record<string, unknown>[]): Pendencia[] {
  const out: Pendencia[] = [];
  for (const r of rows) {
    const regional = clean(r["Regional ABSIS"]).toUpperCase();
    const canal = regional && regional !== "CANAIS" ? null : canalDaFilial(clean(r["Filial ABSIS"]));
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

export function avaliadoresPorPendencia(data: Pendencia[], canal: Canal) {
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

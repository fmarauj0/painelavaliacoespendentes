import type { Pendencia } from "./avaliacoes";

const toB64 = (b: Uint8Array) => {
  let s = "";
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]!);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const fromB64 = (s: string) => {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};

export interface Snapshot { canal: string; avaliador: string | null; data: string; linhas: Pendencia[] }

export async function encodeSnapshot(s: Snapshot) {
  const compact = { ...s, linhas: s.linhas.map((p) => [p.colaborador, p.matricula, p.cargo, p.avaliador]) };
  const stream = new Blob([JSON.stringify(compact)]).stream().pipeThrough(new CompressionStream("deflate"));
  return toB64(new Uint8Array(await new Response(stream).arrayBuffer()));
}

export async function decodeSnapshot(code: string): Promise<Snapshot> {
  const stream = new Blob([fromB64(code)]).stream().pipeThrough(new DecompressionStream("deflate"));
  const c = JSON.parse(await new Response(stream).text());
  return {
    ...c,
    linhas: c.linhas.map(([colaborador, matricula, cargo, avaliador]: string[]) => ({
      colaborador, matricula, cargo, avaliador, canal: c.canal,
    })),
  };
}

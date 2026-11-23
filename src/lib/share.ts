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

// Marca na URL qual avaliador está aberto: #a=<canal>|<avaliador>.
// Quando o link já carrega um snapshot (#s=...), a marca é anexada a ele.
export function marcarAvaliadorNoHash(hash: string, canal: string, avaliador: string) {
  const alvo = `a=${encodeURIComponent(`${canal}|${avaliador}`)}`;
  const s = hash.match(/s=([^&]+)/);
  return s ? `#s=${s[1]}&${alvo}` : `#${alvo}`;
}

export function lerAvaliadorDoHash(hash: string): { canal: string; avaliador: string } | null {
  const m = hash.match(/(?:^#|&)a=([^&]+)/);
  if (!m) return null;
  const [canal, avaliador] = decodeURIComponent(m[1]!).split("|");
  if (!canal || !avaliador) return null;
  return { canal, avaliador };
}

export function validarSelecaoAvaliador(search: Record<string, unknown>): { canal?: string; avaliador?: string } {
  return {
    ...(typeof search['canal'] === 'string' ? { canal: search['canal'] } : {}),
    ...(typeof search['avaliador'] === 'string' ? { avaliador: search['avaliador'] } : {}),
  };
}

export function linkParaAvaliador(endereco: string, canal: string, avaliador: string) {
  const url = new URL(endereco);
  url.searchParams.set('canal', canal);
  url.searchParams.set('avaliador', avaliador);
  return url.href;
}

const ENCURTADORES = [
  {
    nome: "is.gd",
    pede: (url: string) => `https://is.gd/create.php?format=json&url=${encodeURIComponent(url)}`,
    extrai: (texto: string): string | null => {
      try { return (JSON.parse(texto) as { shorturl?: string }).shorturl ?? null; } catch { return null; }
    },
  },
  {
    nome: "tinyurl",
    pede: (url: string) => `https://tinyurl.com/api-create.php?url=${encodeURIComponent(url)}`,
    extrai: (texto: string): string | null => {
      const t = texto.trim();
      return /^https?:\/\/\S+$/.test(t) ? t : null;
    },
  },
] as const;

// Tenta encurtar o link em serviços públicos; devolve null se nenhum funcionar
// (o chamador deve usar o link longo nesse caso).
export async function encurtarCom(
  url: string,
  buscar: typeof fetch = fetch,
): Promise<string | null> {
  for (const e of ENCURTADORES) {
    try {
      const r = await buscar(e.pede(url), { signal: AbortSignal.timeout(8000) });
      if (!r.ok) continue;
      const curto = e.extrai(await r.text());
      if (curto) return curto;
    } catch { /* tenta o próximo serviço */ }
  }
  return null;
}

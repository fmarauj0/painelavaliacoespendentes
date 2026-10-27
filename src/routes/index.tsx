import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import { Upload, Users, ChevronLeft, FileSpreadsheet, X } from "lucide-react";
import { CANAIS, avaliadoresPorPendencia, parseRows, type Canal, type Pendencia } from "@/lib/avaliacoes";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Painel de Avaliações Pendentes" },
      { name: "description", content: "Acompanhe quais avaliadores ainda precisam avaliar quais colaboradores, por canal." },
      { property: "og:title", content: "Painel de Avaliações Pendentes" },
      { property: "og:description", content: "Pendências de avaliação por canal e avaliador." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

interface Fonte { nome: string; linhas: Pendencia[]; data: string }
const KEY = "avaliacoes-fontes-v1";

function Index() {
  const [fontes, setFontes] = useState<Fonte[]>([]);
  const [canal, setCanal] = useState<Canal>("Sede");
  const [avaliador, setAvaliador] = useState<string | null>(null);

  useEffect(() => {
    try { const s = localStorage.getItem(KEY); if (s) setFontes(JSON.parse(s)); } catch {}
  }, []);
  const salvar = (f: Fonte[]) => { setFontes(f); localStorage.setItem(KEY, JSON.stringify(f)); setAvaliador(null); };

  async function onFiles(files: FileList | null) {
    if (!files) return;
    let novas = [...fontes];
    for (const file of Array.from(files)) {
      const wb = XLSX.read(await file.arrayBuffer());
      const rows = wb.SheetNames.flatMap((n) => XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[n]!));
      novas = novas.filter((x) => x.nome !== file.name);
      novas.push({ nome: file.name, linhas: parseRows(rows), data: new Date().toLocaleString("pt-BR") });
    }
    salvar(novas);
  }

  const todas = useMemo(() => {
    const seen = new Set<string>();
    return fontes.flatMap((f) => f.linhas).filter((p) => {
      const k = `${p.canal}|${p.matricula}|${p.avaliador}`;
      if (seen.has(k)) return false; seen.add(k); return true;
    });
  }, [fontes]);
  const grupos = useMemo(() => avaliadoresPorPendencia(todas, canal), [todas, canal]);
  const sel = grupos.find((g) => g.nome === avaliador);
  const totalCanal = (c: Canal) => todas.filter((p) => p.canal === c).length;

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Avaliação de desempenho</p>
            <h1 className="font-display text-4xl font-bold">Pendências por avaliador</h1>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm hover:opacity-90">
            <Upload className="h-4 w-4" /> Carregar planilhas
            <input type="file" accept=".xlsx,.xls,.csv" multiple className="hidden"
              onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
          </label>
        </header>

        {fontes.length > 0 && (
          <div className="mb-6 flex flex-wrap gap-2">
            {fontes.map((f) => (
              <span key={f.nome} className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs">
                <FileSpreadsheet className="h-3.5 w-3.5 text-primary" />
                {f.nome} · {f.linhas.length} linhas · {f.data}
                <button aria-label={`Remover ${f.nome}`} onClick={() => salvar(fontes.filter((x) => x.nome !== f.nome))}>
                  <X className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                </button>
              </span>
            ))}
          </div>
        )}

        {fontes.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed bg-card p-12 text-center text-muted-foreground">
            <FileSpreadsheet className="mx-auto mb-3 h-10 w-10 text-primary" />
            Carregue as planilhas (ex.: Sede e Canais). Enviar um arquivo com o mesmo nome substitui o anterior.
          </div>
        ) : (
          <>
            <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-4">
              {CANAIS.map((c) => (
                <button key={c} onClick={() => { setCanal(c); setAvaliador(null); }}
                  className={`rounded-xl border p-4 text-left transition ${canal === c ? "border-primary bg-primary text-primary-foreground shadow-lg" : "bg-card hover:border-primary"}`}>
                  <div className="text-sm font-medium opacity-80">{c}</div>
                  <div className="text-3xl font-bold">{totalCanal(c)}</div>
                  <div className="text-xs opacity-70">pendências</div>
                </button>
              ))}
            </div>

            {sel ? (
              <section>
                <button onClick={() => setAvaliador(null)} className="mb-4 inline-flex items-center gap-1 text-sm text-primary hover:underline">
                  <ChevronLeft className="h-4 w-4" /> Voltar aos avaliadores de {canal}
                </button>
                <h2 className="text-2xl font-bold">{sel.nome}</h2>
                <p className="mb-4 text-muted-foreground">{sel.itens.length} avaliado(s) pendente(s)</p>
                <ol className="divide-y rounded-xl border bg-card">
                  {sel.itens.map((p, i) => (
                    <li key={p.matricula + i} className="flex items-center justify-between gap-4 px-4 py-3">
                      <span><span className="mr-3 text-xs text-muted-foreground">{i + 1}.</span><span className="font-medium">{p.colaborador}</span></span>
                      <span className="text-right text-xs text-muted-foreground">{p.cargo}<br />Mat. {p.matricula}</span>
                    </li>
                  ))}
                </ol>
              </section>
            ) : (
              <section>
                <h2 className="mb-1 text-xl font-bold">{canal}: {grupos.length} avaliador(es) com pendências</h2>
                <p className="mb-4 text-sm text-muted-foreground">Ordenado por quem tem mais avaliações pendentes</p>
                {grupos.length === 0 ? <p className="text-muted-foreground">Nenhuma pendência neste canal 🎉</p> : (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {grupos.map((g) => (
                      <button key={g.nome} onClick={() => setAvaliador(g.nome)}
                        className="flex items-center justify-between gap-3 rounded-xl border bg-card p-4 text-left hover:border-primary hover:shadow-md">
                        <span className="flex items-center gap-2 text-sm font-semibold"><Users className="h-4 w-4 shrink-0 text-primary" />{g.nome}</span>
                        <span className="rounded-full bg-accent px-2.5 py-0.5 text-sm font-bold text-accent-foreground">{g.itens.length}</span>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}

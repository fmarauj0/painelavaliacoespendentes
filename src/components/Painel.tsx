import { Link, useSearch } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import { Upload, ChevronLeft, FileSpreadsheet, X, Link2, Check, ArrowUpRight, MessageSquare, Pencil, Phone, Copy } from "lucide-react";
import { avaliadoresPorPendencia, parseRows, type Pendencia } from "@/lib/avaliacoes";
import { decodeSnapshot, encodeSnapshot, lerAvaliadorDoHash, linkParaAvaliador } from "@/lib/share";
import { encurtarLink } from "@/lib/share.functions";
import { montarMensagemAvaliador, copiarRico, carregarModelo, MODELO_PADRAO, emailTeams, linkTeams, extrairEmailTeams, whatsappDe, salvarWhatsapp, linkWhatsapp } from "@/lib/mensagem";
import { EditorMensagem } from "@/components/EditorMensagem";
import { BotaoExportarContatosTeams } from "@/components/BotaoExportarContatosTeams";
import { BotaoImportarContatosTeams } from "@/components/BotaoImportarContatosTeams";
import { useContatosTeams } from "@/hooks/use-contatos-teams";

interface Fonte { nome: string; linhas: Pendencia[]; data: string }
const KEY = "avaliacoes-fontes-v1";

export function Painel({ abas, titulo, outra }: { abas: readonly string[]; titulo: string; outra: { to: "/" | "/regional-norte"; label: string } }) {
  const [fontes, setFontes] = useState<Fonte[]>([]);
  const [canal, setCanal] = useState<string>(abas[0] ?? "");
  const [avaliador, setAvaliador] = useState<string | null>(null);
  const [shared, setShared] = useState<{ data: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiando, setCopiando] = useState(false);
  const [msgCopiada, setMsgCopiada] = useState(false);
  const [nomeCopiado, setNomeCopiado] = useState<string | null>(null);
  const [modelo, setModelo] = useState(MODELO_PADRAO);
  const [editando, setEditando] = useState(false);
  const [, setVersaoLinks] = useState(0);
  const encurtar = useServerFn(encurtarLink);
  const search = useSearch({ strict: false });
  const {
    contatos: contatosTeams,
    mapa: mapaTeams,
    importarContatos,
    importandoContatos,
    salvarContato,
    salvandoContato,
    erroSincronizacao,
  } = useContatosTeams();

  useEffect(() => {
    setModelo(carregarModelo());
    const alvo = search.canal && search.avaliador
      ? { canal: search.canal, avaliador: search.avaliador }
      : lerAvaliadorDoHash(window.location.hash);
    const m = window.location.hash.match(/s=([^&]+)/);
    const code = m?.[1];
    if (code) {
      decodeSnapshot(code).then((s) => {
        setShared({ data: s.data });
        setFontes([{ nome: "link", linhas: s.linhas, data: s.data }]);
        setCanal(alvo?.canal ?? s.canal);
        setAvaliador(alvo ? alvo.avaliador : s.avaliador);
      }).catch(() => alert("Link inválido ou corrompido."));
      return;
    }
    try { const s = localStorage.getItem(KEY); if (s) setFontes(JSON.parse(s)); } catch {}
    if (alvo) { setCanal(alvo.canal); setAvaliador(alvo.avaliador); }
  }, [search.canal, search.avaliador]);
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
  const totalCanal = (c: string) => todas.filter((p) => p.canal === c).length;
  const canaisVisiveis = shared ? abas.filter((c) => c === canal) : abas;

  function linkAvaliador(nome: string) {
    return linkParaAvaliador(window.location.href, canal, nome);
  }

  async function copiarLink() {
    if (copiando) return;
    setCopiando(true);
    try {
      const code = await encodeSnapshot({
        canal, avaliador, data: new Date().toLocaleString("pt-BR"),
        linhas: todas.filter((p) => p.canal === canal),
      });
      const url = `${window.location.origin}${window.location.pathname}#s=${code}`;
      const { curto } = await encurtar({ data: { url } });
      await navigator.clipboard.writeText(curto ?? url);
      setCopied(true); setTimeout(() => setCopied(false), 2000);
    } finally {
      setCopiando(false);
    }
  }

  async function copiarNome(nome: string) {
    await navigator.clipboard.writeText(nome);
    setNomeCopiado(nome);
    setTimeout(() => setNomeCopiado((n) => (n === nome ? null : n)), 2000);
  }

  async function copiarMensagem() {
    if (!sel) return;
    const { texto, html } = montarMensagemAvaliador(sel.nome, sel.itens, modelo);
    await copiarRico(texto, html);
    setMsgCopiada(true); setTimeout(() => setMsgCopiada(false), 2000);
  }

  function abrirTeams() {
    if (!sel) return;
    const { texto, html } = montarMensagemAvaliador(sel.nome, sel.itens, modelo);
    const link = linkTeams(sel.nome, texto, mapaTeams);
    if (!link) return;
    window.open(link, "_blank", "noopener");
    copiarRico(texto, html).catch(() => {});
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      {editando && <EditorMensagem modelo={modelo} onSalvar={setModelo} onFechar={() => setEditando(false)} />}
      <header className="glass sticky top-0 z-10 border-b border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3">
          <span className="font-display text-sm font-bold tracking-tight">
            <span className="mr-2 inline-block h-2 w-2 rounded-full bg-primary align-middle" />
            Avaliação de destaque · {titulo}
          </span>
          {!shared ? (
            <div className="flex flex-wrap gap-2">
              <BotaoImportarContatosTeams aoImportar={importarContatos} importando={importandoContatos} />
              {todas.length > 0 && (
                <button onClick={copiarLink} disabled={copiando}
                  className="glass glass-btn inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold disabled:opacity-60">
                  {copied ? <Check className="h-4 w-4 text-primary" /> : <Link2 className="h-4 w-4" />}
                  {copiando ? "Encurtando link…" : copied ? "Link copiado" : `Copiar link · ${canal}`}
                </button>
              )}
              <button onClick={() => setEditando(true)} className="glass glass-btn inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold">
                <Pencil className="h-4 w-4" /> Editar mensagem
              </button>
              <BotaoExportarContatosTeams contatos={contatosTeams} />
              <label className="glass-btn inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover">
                <Upload className="h-4 w-4" /> Carregar planilhas
                <input type="file" accept=".xlsx,.xls,.csv" multiple className="hidden"
                  onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
              </label>
              <Link to={outra.to} className="glass glass-btn inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold">
                {outra.label} <ArrowUpRight className="h-4 w-4" />
              </Link>
              {erroSincronizacao && (
                <span role="status" className="self-center text-xs font-medium text-primary">
                  Nuvem indisponível; os contatos locais continuam visíveis.
                </span>
              )}
            </div>
          ) : (
            <span className="text-xs font-medium text-muted-foreground">Versão compartilhada · dados de {shared.data}</span>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-12">
        <h1 className="mb-10 text-4xl font-bold leading-[1.05] md:text-6xl">
          Pendências por <span className="text-primary">avaliador</span>
        </h1>

        {!shared && fontes.length > 0 && (
          <div className="mb-8 flex flex-wrap gap-2">
            {fontes.map((f) => (
              <span key={f.nome} className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-text-secondary">
                <FileSpreadsheet className="h-3.5 w-3.5 text-primary" />
                {f.nome} · {f.linhas.length} linhas · {f.data}
                <button aria-label={`Remover ${f.nome}`} onClick={() => salvar(fontes.filter((x) => x.nome !== f.nome))}>
                  <X className="h-3.5 w-3.5 text-muted-foreground hover:text-primary" />
                </button>
              </span>
            ))}
          </div>
        )}

        {fontes.length === 0 ? (
          <div className="rounded-[22px] border border-dashed border-border-strong bg-card p-14 text-center text-text-secondary">
            <FileSpreadsheet className="mx-auto mb-3 h-10 w-10 text-primary" />
            Carregue as planilhas (ex.: Sede e Canais). Enviar um arquivo com o mesmo nome substitui o anterior.
          </div>
        ) : (
          <>
            <div className="mb-12 grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-5">
              {canaisVisiveis.map((c) => {
                const on = canal === c;
                return (
                  <button key={c} onClick={() => { setCanal(c); setAvaliador(null); }}
                    className={`glass-btn rounded-[14px] border p-5 text-left ${on ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:border-border-strong"}`}>
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wider opacity-70">
                      {c}{on && <span className="h-2 w-2 rounded-full bg-primary" />}
                    </div>
                    <div className="mt-2 font-display text-4xl font-bold">{totalCanal(c)}</div>
                    <div className="text-xs opacity-60">pendências</div>
                  </button>
                );
              })}
            </div>

            {sel ? (
              <section>
                <button onClick={() => setAvaliador(null)} className="mb-5 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                  <ChevronLeft className="h-4 w-4" /> Avaliadores de {canal}
                </button>
                <h2 className="text-3xl font-bold md:text-4xl">{sel.nome}</h2>
                <p className="mb-4 mt-1 text-sm font-medium text-muted-foreground">
                  <span className="font-bold text-primary">{sel.itens.length}</span> avaliado(s) pendente(s)
                </p>
                <div className="mb-6 flex flex-wrap gap-2">
                <button onClick={copiarMensagem}
                  className="glass glass-btn inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold">
                  {msgCopiada ? <Check className="h-4 w-4 text-primary" /> : <MessageSquare className="h-4 w-4" />}
                  {msgCopiada ? "Mensagem copiada" : "Copiar mensagem"}
                </button>
                {emailTeams(sel.nome, mapaTeams) ? (
                  <button onClick={abrirTeams}
                    className="glass-btn inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover">
                    <ArrowUpRight className="h-4 w-4" /> Abrir no Teams
                  </button>
                ) : (
                  <button disabled={salvandoContato} onClick={async () => {
                      const v = window.prompt(`Cole o link do Teams (ou o e-mail) de ${sel.nome}:`);
                      if (v == null) return;
                      const email = extrairEmailTeams(v);
                      if (!email) { alert("Link inválido. Use um link do Teams com users=... ou um e-mail."); return; }
                      try {
                        await salvarContato({ nome: sel.nome, email });
                      } catch {
                        alert("Não foi possível salvar na nuvem. Verifique sua conexão e tente novamente.");
                      }
                    }}
                    className="glass glass-btn inline-flex h-11 items-center gap-2 rounded-xl border border-dashed border-border-strong px-5 text-sm font-semibold text-muted-foreground disabled:opacity-60">
                    <Link2 className="h-4 w-4" /> {salvandoContato ? "Salvando na nuvem…" : "Sem link do Teams · colar link"}
                  </button>
                )}
                {(() => {
                  const num = whatsappDe(sel.nome);
                  const pedir = () => {
                    const v = window.prompt(`Número de WhatsApp de ${sel.nome} (com DDD):`, num ?? "");
                    if (v == null) return null;
                    const n = salvarWhatsapp(sel.nome, v);
                    if (!n) { alert("Número inválido. Use DDD + número, ex.: 43 99999-1234."); return null; }
                    setVersaoLinks((x) => x + 1); return n;
                  };
                  const abrir = (n: string) => {
                    const { texto } = montarMensagemAvaliador(sel.nome, sel.itens, modelo);
                    window.open(linkWhatsapp(n, texto), "_blank", "noopener");
                  };
                  return num ? (<>
                    <button onClick={() => abrir(num)}
                      className="glass glass-btn inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold">
                      <Phone className="h-4 w-4" /> Abrir no WhatsApp
                    </button>
                    <button onClick={pedir} aria-label="Editar número do WhatsApp"
                      className="glass glass-btn inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-muted-foreground">
                      <Pencil className="h-4 w-4" />
                    </button>
                  </>) : (
                    <button onClick={() => { const n = pedir(); if (n) abrir(n); }}
                      className="glass glass-btn inline-flex h-11 items-center gap-2 rounded-xl border border-dashed border-border-strong px-5 text-sm font-semibold text-muted-foreground">
                      <Phone className="h-4 w-4" /> Sem WhatsApp · adicionar número
                    </button>
                  );
                })()}
                </div>
                <ol className="divide-y divide-border overflow-hidden rounded-[14px] border border-border">
                  {sel.itens.map((p, i) => (
                    <li key={p.matricula + i} className="flex items-center justify-between gap-4 bg-background px-5 py-3.5">
                      <span><span className="mr-4 font-display text-xs text-muted-foreground">{String(i + 1).padStart(2, "0")}</span><span className="font-medium">{p.colaborador}</span></span>
                      <span className="text-right text-xs text-muted-foreground">{p.cargo}<br />Mat. {p.matricula}</span>
                    </li>
                  ))}
                </ol>
              </section>
            ) : (
              <section>
                <h2 className="text-3xl font-bold md:text-4xl"><span className="mr-2 text-primary">01 /</span>{canal}</h2>
                <p className="mb-6 mt-1 text-sm font-medium text-muted-foreground">
                  {grupos.length} avaliador(es) com pendências · ordenado por quem tem mais
                </p>
                {grupos.length === 0 ? <p className="text-text-secondary">Nenhuma pendência neste canal.</p> : (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {grupos.map((g) => (
                      <div key={g.nome}
                        className="glass-btn group flex items-center gap-2 rounded-[14px] border border-border bg-background p-4 text-left hover:border-border-strong">
                        <a href={linkAvaliador(g.nome)} target="_blank" rel="noopener"
                          className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground no-underline">
                          {g.nome}
                        </a>
                        <button onClick={() => copiarNome(g.nome)}
                          aria-label={`Copiar nome de ${g.nome}`} title="Copiar nome"
                          className="shrink-0 rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-primary">
                          {nomeCopiado === g.nome ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />}
                        </button>
                        <span className="shrink-0 rounded-full bg-accent px-2.5 py-0.5 font-display text-sm font-bold text-accent-foreground">{g.itens.length}</span>
                        <a href={linkAvaliador(g.nome)} target="_blank" rel="noopener"
                          aria-label={`Abrir ${g.nome}`}
                          className="shrink-0 text-muted-foreground no-underline group-hover:text-primary">
                          <ArrowUpRight className="h-4 w-4" />
                        </a>
                      </div>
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

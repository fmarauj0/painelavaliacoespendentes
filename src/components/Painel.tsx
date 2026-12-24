import { Link, useSearch, useHydrated } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import * as XLSX from "xlsx";
import { Upload, ChevronLeft, FileSpreadsheet, X, Link2, Check, ArrowUpRight, MessageSquare, Pencil, Phone, Copy, Menu } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { avaliadoresPorPendencia, deduplicarPendencias, parseRows, type Pendencia } from "@/lib/avaliacoes";
import { detectarSeparadorCsv, ehFormatoCsvApiConecta, lerLinksConectaDePlanilha } from "@/lib/conecta-links-import";
import { decodeSnapshot, encodeSnapshot, lerAvaliadorDoHash, linkParaAvaliador } from "@/lib/share";
import { encurtarLink } from "@/lib/share.functions";
import { montarMensagemAvaliador, copiarRico, carregarModelo, MODELO_PADRAO, emailTeams, linkTeams, extrairEmailTeams, whatsappDe, salvarWhatsapp, linkWhatsapp, normalizar } from "@/lib/mensagem";
import { EditorMensagem } from "@/components/EditorMensagem";
import { BotaoExportarContatosTeams } from "@/components/BotaoExportarContatosTeams";
import { BotaoImportarContatosTeams } from "@/components/BotaoImportarContatosTeams";
import { BotaoImportarConecta } from "@/components/BotaoImportarConecta";
import { BotaoExportarConecta } from "@/components/BotaoExportarConecta";
import { NaoCobrarDialog } from "@/components/NaoCobrarDialog";
import { useContatosTeams } from "@/hooks/use-contatos-teams";
import { useConectaLinks } from "@/hooks/use-conecta-links";
import { useGestoresNaoCobrar } from "@/hooks/use-gestores-nao-cobrar";
import { buscarLinkConecta } from "@/lib/conecta-links";
import { parseHierarquias } from "@/lib/hierarquias";
import { fonteUnica } from "@/lib/fonte-unica";
import { copiarImagemMensagem, type ImagemMensagem } from "@/lib/mensagem-imagem";

interface Fonte { nome: string; linhas: Pendencia[]; data: string }
const KEY = "avaliacoes-fontes-v1";

export function Painel({ abas, titulo, outra, modo = "avaliacoes" }: { abas: readonly string[]; titulo: string; outra: { to: "/" | "/hierarquias"; label: string }; modo?: "avaliacoes" | "hierarquias" }) {
  const hierarquias = modo === "hierarquias";
  const hydrated = useHydrated();
  const fonteKey = hierarquias ? "hierarquias-fontes-v1" : KEY;
  const [fontes, setFontes] = useState<Fonte[]>([]);
  const [canal, setCanal] = useState<string>(abas[0] ?? "");
  const [avaliador, setAvaliador] = useState<string | null>(null);
  const [shared, setShared] = useState<{ data: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiando, setCopiando] = useState(false);
  const [msgCopiada, setMsgCopiada] = useState(false);
  const [nomeCopiado, setNomeCopiado] = useState<string | null>(null);
  const [modelo, setModelo] = useState(MODELO_PADRAO);
  const [imagemMensagem, setImagemMensagem] = useState<ImagemMensagem | null>(null);
  const [imagemCopiada, setImagemCopiada] = useState(false);
  const [editando, setEditando] = useState(false);
  const [pessoaConecta, setPessoaConecta] = useState<{ nome: string; matricula: string } | null>(null);
  const [urlConecta, setUrlConecta] = useState("");
  const [erroConecta, setErroConecta] = useState<string | null>(null);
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
  const {
    mapa: mapaConecta,
    salvarLink: salvarLinkConecta,
    salvando: salvandoLinkConecta,
    carregando: carregandoLinksConecta,
    erro: erroCarregamentoConecta,
    importarLinks: importarLinksConecta,
    importandoLinks: importandoLinksConecta,
  } = useConectaLinks();
  const {
    gestoresMarcados,
    nomesMarcados,
    definirMarca,
    salvando: salvandoMarcaNaoCobrar,
    erro: erroMarcaNaoCobrar,
  } = useGestoresNaoCobrar();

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
    try {
      const s = localStorage.getItem(fonteKey);
      if (s) {
        const unica = fonteUnica<Fonte>(JSON.parse(s));
        setFontes(unica);
        localStorage.setItem(fonteKey, JSON.stringify(unica));
      }
    } catch {}
    if (alvo) { setCanal(alvo.canal); setAvaliador(alvo.avaliador); }
  }, [search.canal, search.avaliador, fonteKey]);
  const salvar = (f: Fonte[]) => { const unica = fonteUnica(f); setFontes(unica); localStorage.setItem(fonteKey, JSON.stringify(unica)); setAvaliador(null); };

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    if (files.length > 1) { alert("Selecione apenas uma planilha por vez. O novo envio substitui a planilha atual desta tela."); return; }
    try {
      const file = files[0];
      if (!file) return;
      const ehCsv = file.name.toLowerCase().endsWith(".csv");
      const textoCsv = ehCsv ? await file.text() : "";
      const wb = ehCsv
        ? XLSX.read(textoCsv, { type: "string", FS: detectarSeparadorCsv(textoCsv), codepage: 65001 })
        : XLSX.read(await file.arrayBuffer());
      const rows = wb.SheetNames.flatMap((n) =>
        XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[n]!, { defval: "", raw: false }),
      );

      if (!hierarquias && ehCsv && ehFormatoCsvApiConecta(rows)) {
        const leitura = lerLinksConectaDePlanilha(rows);
        if (leitura.links.length === 0) {
          window.alert("O arquivo foi reconhecido como uma exportação da API do Conecta, mas não contém links válidos para importar.");
          return;
        }

        const confirmar = window.confirm(
          `Arquivo da API do Conecta identificado.\n\nForam encontrados ${leitura.links.length} links válidos; ${leitura.ignoradas} linha(s) sem vínculo válido e ${leitura.duplicadas} duplicidade(s).\n\nA base compartilhada será atualizada pelo nome e matrícula. Os registros que não estiverem neste arquivo serão preservados. Este arquivo não substituirá a planilha de avaliações carregada.\n\nDeseja continuar?`,
        );
        if (!confirmar) return;

        const total = await importarLinksConecta(leitura.links);
        window.alert(
          `Importação do Conecta concluída.\n\n${total} links foram atualizados na base compartilhada.\n${leitura.ignoradas} linha(s) foram ignoradas por não terem vínculo válido ou estarem marcadas para revisão.\n${leitura.duplicadas} duplicidade(s) foram consolidadas.\n\nA lista de avaliações não foi alterada.`,
        );
        return;
      }

      salvar([{ nome: file.name, linhas: hierarquias ? parseHierarquias(rows) : parseRows(rows), data: new Date().toLocaleString("pt-BR") }]);
    } catch (erro) {
      alert(erro instanceof Error ? erro.message : "Não foi possível ler a planilha.");
    }
  }

  const todas = useMemo(() => deduplicarPendencias(fontes.flatMap((f) => f.linhas)), [fontes]);
  const grupos = useMemo(() => avaliadoresPorPendencia(todas, canal), [todas, canal]);
  const sel = grupos.find((g) => g.nome === avaliador);
  const totalCanal = (c: string) => todas.filter((p) => p.canal === c).length;
  const canaisVisiveis = shared ? abas.filter((c) => c === canal) : abas;
  const gestoresDisponiveis = useMemo(
    () => [...new Set(todas.map((p) => p.avaliador).filter((nome) => nome && nome !== "(SEM AVALIADOR)"))]
      .sort((a, b) => a.localeCompare(b, "pt-BR")),
    [todas],
  );

  function linkAvaliador(nome: string) {
    return linkParaAvaliador(window.location.href, canal, nome);
  }

  function abrirConecta(nome: string, matricula = "") {
    if (carregandoLinksConecta) return;
    const link = buscarLinkConecta(mapaConecta, nome, matricula);
    if (link) {
      window.open(link, "_blank", "noopener,noreferrer");
      return;
    }
    setPessoaConecta({ nome, matricula });
    setUrlConecta("");
    setErroConecta(null);
  }

  async function salvarLinkPessoaConecta(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pessoaConecta) return;
    try {
      await salvarLinkConecta({ nome: pessoaConecta.nome, matricula: pessoaConecta.matricula, url: urlConecta });
      setPessoaConecta(null);
      setUrlConecta("");
      setErroConecta(null);
    } catch (error) {
      setErroConecta(error instanceof Error ? error.message : "Não foi possível salvar o link no banco de dados.");
    }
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
      {editando && <EditorMensagem modelo={modelo} imagem={imagemMensagem} onSalvar={async (texto, imagem) => { setModelo(texto); setImagemMensagem(imagem); }} onFechar={() => setEditando(false)} />}
      <header className="glass sticky top-0 z-10 border-b border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3">
          <span className="hidden font-display text-sm font-bold tracking-tight md:inline">
            <span className="mr-2 inline-block h-2 w-2 rounded-full bg-primary align-middle" />
            {hierarquias ? "Painel de Hierarquias" : `Avaliação de destaque · ${titulo}`}
          </span>
          {!shared ? (
            <>
              <div className="hidden flex-wrap items-center gap-2 md:flex">
                <BotaoImportarContatosTeams aoImportar={importarContatos} importando={importandoContatos} />
                <BotaoImportarConecta aoImportar={importarLinksConecta} importando={importandoLinksConecta} />
                <BotaoExportarConecta />
                {!hierarquias && !sel && (
                  <NaoCobrarDialog
                    gestores={gestoresDisponiveis}
                    marcados={gestoresMarcados}
                    definirMarca={definirMarca}
                    salvando={salvandoMarcaNaoCobrar}
                    erro={erroMarcaNaoCobrar instanceof Error ? erroMarcaNaoCobrar : null}
                    buttonClassName="glass glass-btn inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold"
                  />
                )}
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
                  <input type="file" accept=".xlsx,.xls,.csv" disabled={!hydrated} aria-label="Arquivos do painel" className="hidden"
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
              <div className="flex w-full items-center justify-between gap-2 md:hidden">
                <Link to={outra.to} className="glass glass-btn inline-flex min-h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold">
                  {outra.label} <ArrowUpRight className="h-4 w-4 shrink-0" />
                </Link>
                <label className="glass-btn inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary-hover">
                  <Upload className="h-4 w-4" /> Carregar
                  <input type="file" accept=".xlsx,.xls,.csv" disabled={!hydrated} aria-label="Arquivos do painel" className="hidden"
                    onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
                </label>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button type="button" aria-label="Abrir ações e ferramentas" className="glass glass-btn inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl">
                      <Menu className="h-5 w-5" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-64 rounded-xl border border-border bg-background p-2 shadow-xl">
                    <div className="flex flex-col gap-2">
                      <BotaoImportarContatosTeams aoImportar={importarContatos} importando={importandoContatos} />
                      <BotaoExportarContatosTeams contatos={contatosTeams} />
                      <BotaoImportarConecta aoImportar={importarLinksConecta} importando={importandoLinksConecta} />
                      <BotaoExportarConecta />
                      {!hierarquias && !sel && (
                        <NaoCobrarDialog
                          gestores={gestoresDisponiveis}
                          marcados={gestoresMarcados}
                          definirMarca={definirMarca}
                          salvando={salvandoMarcaNaoCobrar}
                          erro={erroMarcaNaoCobrar instanceof Error ? erroMarcaNaoCobrar : null}
                          buttonClassName="glass glass-btn inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-left text-sm font-semibold"
                        />
                      )}
                      <button onClick={() => setEditando(true)} className="glass glass-btn inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-left text-sm font-semibold">
                        <Pencil className="h-4 w-4" /> Editar mensagem
                      </button>
                      {todas.length > 0 && (
                        <button onClick={copiarLink} disabled={copiando} className="glass glass-btn inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-left text-sm font-semibold disabled:opacity-60">
                          {copied ? <Check className="h-4 w-4 text-primary" /> : <Link2 className="h-4 w-4" />}
                          {copiando ? "Encurtando link…" : copied ? "Link copiado" : "Copiar link"}
                        </button>
                      )}
                      {erroSincronizacao && <span role="status" className="px-2 text-xs text-primary">Nuvem indisponível; contatos locais visíveis.</span>}
                    </div>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </>
          ) : (
            <span className="text-xs font-medium text-muted-foreground">Versão compartilhada · dados de {shared.data}</span>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-5 md:py-12">
        <h1 className="mb-7 text-3xl font-bold leading-[1.05] sm:text-4xl md:mb-10 md:text-6xl">
          {hierarquias ? "Equipes por " : "Pendências por "}<span className="text-primary">{hierarquias ? "gestor" : "avaliador"}</span>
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
            {hierarquias ? "Carregue a planilha de gerenciamento de equipes (colunas Colaborador e Líder)." : "Carregue a planilha de avaliações pendentes."} Apenas uma planilha por tela. Um novo envio substitui a anterior, mesmo com outro nome, sem alterar a planilha da outra tela.
          </div>
        ) : (
          <>
            <div className="mb-8 -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:mb-12 md:grid md:snap-none md:grid-cols-4 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-5">
              {canaisVisiveis.map((c) => {
                const on = canal === c;
                return (
                  <button key={c} onClick={() => { setCanal(c); setAvaliador(null); }}
                    aria-pressed={on}
                    className={`glass-btn min-h-[104px] min-w-[148px] snap-start rounded-[14px] border p-4 text-left transition-colors md:min-h-0 md:min-w-0 md:p-5 ${on ? "border-foreground border-2 bg-foreground text-background shadow-lg md:border" : "border-border bg-card hover:border-border-strong"}`}>
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wider opacity-70">
                      <span className="truncate">{c}</span>{on && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />}
                    </div>
                    <div className="mt-2 flex items-end justify-between gap-2 md:block">
                      <span className={`rounded-full px-3 py-1 font-display text-2xl font-bold md:hidden ${on ? "bg-background/15 text-background" : "bg-accent text-accent-foreground"}`}>{totalCanal(c)}</span>
                      <span className="hidden font-display text-4xl font-bold md:block">{totalCanal(c)}</span>
                      <span className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide md:hidden ${on ? "bg-background/15 text-background" : "bg-accent text-accent-foreground"}`}>{hierarquias ? "Pessoas" : "Pendências"}</span>
                    </div>
                    <div className="hidden text-xs opacity-60 md:block">{hierarquias ? "colaboradores" : "pendências"}</div>
                  </button>
                );
              })}
            </div>

            {sel ? (
              <section>
                <button onClick={() => setAvaliador(null)} className="mb-5 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                  <ChevronLeft className="h-4 w-4" /> {hierarquias ? "Gestores" : "Avaliadores"} de {canal}
                </button>
                <h2 className="text-3xl font-bold md:text-4xl">
                  {hierarquias ? sel.nome : (
                    <button type="button" onClick={() => abrirConecta(sel.nome)} disabled={carregandoLinksConecta}
                      title={carregandoLinksConecta ? "Carregando links do Conecta…" : "Abrir ou cadastrar link do Conecta"}
                      className="inline-flex items-center gap-2 text-left transition-colors hover:text-primary disabled:cursor-wait disabled:opacity-70">
                      {sel.nome}<Link2 className="h-4 w-4 shrink-0 opacity-60" />
                    </button>
                  )}
                </h2>
                <p className="mb-4 mt-1 text-sm font-medium text-muted-foreground">
                  <span className="font-bold text-primary">{sel.itens.length}</span> {hierarquias ? "colaborador(es) na equipe" : "avaliado(s) pendente(s)"}
                </p>
                <div className="mb-6 flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap">
                <button onClick={copiarMensagem}
                  className="glass glass-btn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold sm:w-auto">
                  {msgCopiada ? <Check className="h-4 w-4 text-primary" /> : <MessageSquare className="h-4 w-4" />}
                  {msgCopiada ? "Mensagem copiada" : "Copiar mensagem"}
                </button>
                {imagemMensagem && <button onClick={async () => {
                  try { await copiarImagemMensagem(imagemMensagem); setImagemCopiada(true); setTimeout(() => setImagemCopiada(false), 2000); }
                  catch { alert("Não foi possível copiar a imagem. Tente no Chrome ou Edge e permita o acesso à área de transferência."); }
                }} className="glass glass-btn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold sm:w-auto">
                  {imagemCopiada ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />} {imagemCopiada ? "Imagem copiada" : "Copiar imagem"}
                </button>}
                {emailTeams(sel.nome, mapaTeams) ? (
                  <button onClick={abrirTeams}
                    className="glass-btn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover sm:w-auto">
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
                    className="glass glass-btn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border-strong px-5 text-sm font-semibold text-muted-foreground disabled:opacity-60 sm:w-auto">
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
                      className="glass glass-btn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold sm:w-auto">
                      <Phone className="h-4 w-4" /> Abrir no WhatsApp
                    </button>
                    <button onClick={pedir} aria-label="Editar número do WhatsApp"
                      className="glass glass-btn inline-flex h-11 w-11 shrink-0 items-center justify-center gap-2 self-end rounded-xl px-4 text-sm font-semibold text-muted-foreground sm:w-auto">
                      <Pencil className="h-4 w-4" />
                    </button>
                  </>) : (
                    <button onClick={() => { const n = pedir(); if (n) abrir(n); }}
                      className="glass glass-btn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border-strong px-5 text-sm font-semibold text-muted-foreground sm:w-auto">
                      <Phone className="h-4 w-4" /> Sem WhatsApp · adicionar número
                    </button>
                  );
                })()}
                </div>
                <ol className="divide-y divide-border overflow-hidden rounded-[14px] border border-border">
                  {sel.itens.map((p, i) => (
                    <li key={p.matricula + p.colaborador + i} className="flex flex-col gap-1.5 bg-background px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5">
                      <span className="min-w-0 font-medium leading-snug"><span className="mr-3 sm:mr-4 font-display text-xs text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>{hierarquias ? p.colaborador : (
                        <button type="button" onClick={() => abrirConecta(p.colaborador, p.matricula)} disabled={carregandoLinksConecta}
                          title={carregandoLinksConecta ? "Carregando links do Conecta…" : `Abrir ou cadastrar link do Conecta para ${p.colaborador}`}
                          className="text-left underline decoration-dotted underline-offset-4 transition-colors hover:text-primary disabled:cursor-wait disabled:opacity-70">
                          {p.colaborador}
                        </button>
                      )}</span>
                      <span className="pl-7 text-left text-xs leading-relaxed text-muted-foreground sm:pl-0 sm:text-right">{p.cargo || "Cargo não informado"}{p.matricula ? <><span className="sm:hidden"> · Mat. {p.matricula}</span><span className="hidden sm:inline"><br />Mat. {p.matricula}</span></> : " · Sem matrícula"}</span>
                    </li>
                  ))}
                </ol>
              </section>
            ) : (
              <section>
                <h2 className="text-3xl font-bold md:text-4xl"><span className="mr-2 text-primary">01 /</span>{canal}</h2>
                <p className="mb-6 mt-1 text-sm font-medium text-muted-foreground">
                  {grupos.length} {hierarquias ? "gestor(es) · ordenado por tamanho da equipe" : "avaliador(es) com pendências · ordenado por quem tem mais"}
                </p>
                {grupos.length === 0 ? <p className="text-text-secondary">{hierarquias ? "Nenhum colaborador neste canal." : "Nenhuma pendência neste canal."}</p> : (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {grupos.map((g) => (
                      <div key={g.nome}
                        className="glass-btn group flex min-h-16 items-center gap-2 rounded-[14px] border border-border bg-background p-3 text-left hover:border-border-strong sm:min-h-0 sm:p-4">
                        <a href={linkAvaliador(g.nome)} target="_blank" rel="noopener"
                          className={`min-w-0 flex-1 truncate text-sm font-semibold ${nomesMarcados.has(normalizar(g.nome)) ? "text-muted-foreground" : "text-foreground"} no-underline`}>
                          {g.nome}
                        </a>
                        <button onClick={() => copiarNome(g.nome)}
                          aria-label={`Copiar nome de ${g.nome}`} title="Copiar nome"
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-accent hover:text-primary sm:h-auto sm:w-auto sm:border-0 sm:bg-transparent sm:p-1.5">
                          {nomeCopiado === g.nome ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />}
                        </button>
                        <span className="shrink-0 rounded-full bg-accent px-2.5 py-0.5 font-display text-sm font-bold text-accent-foreground">{g.itens.length}</span>
                        <a href={linkAvaliador(g.nome)} target="_blank" rel="noopener"
                          aria-label={`Abrir ${g.nome}`}
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground no-underline group-hover:text-primary sm:h-auto sm:w-auto sm:rounded-none">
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
      {!hierarquias && (
        <Dialog open={pessoaConecta !== null} onOpenChange={(open) => {
          if (!open) {
            setPessoaConecta(null);
            setUrlConecta("");
            setErroConecta(null);
          }
        }}>
          <DialogContent className="w-[calc(100vw-1rem)] max-w-md border-border bg-background">
            <DialogHeader>
              <DialogTitle>Adicionar link do Conecta</DialogTitle>
              <DialogDescription>
                {pessoaConecta ? `Não há um link cadastrado para ${pessoaConecta.nome}. Cole o endereço da página individual do Conecta para salvar na base compartilhada.` : "Cadastre o endereço da página individual do Conecta."}
                {pessoaConecta?.matricula ? ` Matrícula: ${pessoaConecta.matricula}.` : ""}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={salvarLinkPessoaConecta} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="conecta-url" className="text-sm font-medium">Link da página no Conecta</label>
                <Input id="conecta-url" type="url" required value={urlConecta}
                  onChange={(event) => { setUrlConecta(event.target.value); setErroConecta(null); }}
                  placeholder="https://conta.conectamuffato.com.br/registry/general/user/123456"
                  className="h-11" />
                <p className="text-xs text-muted-foreground">O endereço será validado e armazenado no banco compartilhado. Assim, ficará disponível nos outros computadores e navegadores.</p>
              </div>
              {erroConecta && <p role="alert" className="text-sm font-medium text-destructive">{erroConecta}</p>}
              {erroCarregamentoConecta && <p role="status" className="text-xs text-muted-foreground">Não foi possível carregar a base de links agora. O salvamento será confirmado pelo banco de dados.</p>}
              <DialogFooter className="gap-2 sm:gap-2">
                <button type="button" onClick={() => setPessoaConecta(null)} className="glass glass-btn inline-flex h-11 items-center justify-center rounded-xl px-4 text-sm font-semibold">Cancelar</button>
                <button type="submit" disabled={salvandoLinkConecta} className="glass-btn inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:cursor-wait disabled:opacity-60">
                  {salvandoLinkConecta ? "Salvando link…" : "Salvar link"}
                </button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </main>
  );
}

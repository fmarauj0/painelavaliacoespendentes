import { useEffect, useState } from "react";
import { X, ImagePlus } from "lucide-react";
import { MODELO_KEY, MODELO_PADRAO, montarMensagemAvaliador } from "@/lib/mensagem";
import { prepararImagemMensagem, type ImagemMensagem } from "@/lib/mensagem-imagem";

const EXEMPLO = [{ colaborador: "ANA BEATRIZ SOUZA" }, { colaborador: "CARLOS EDUARDO LIMA" }];

export function EditorMensagem({ modelo, imagem, onSalvar, onFechar }: { modelo: string; imagem: ImagemMensagem | null; onSalvar: (m: string, imagem: ImagemMensagem | null) => Promise<void>; onFechar: () => void }) {
  const [txt, setTxt] = useState(modelo);
  const [foto, setFoto] = useState(imagem);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  useEffect(() => () => {
    if (foto && foto !== imagem && foto.url.startsWith("blob:")) URL.revokeObjectURL(foto.url);
  }, [foto, imagem]);
  const { html } = montarMensagemAvaliador("SARA RODOLFO DA SILVA", EXEMPLO, txt);
  const salvar = async () => {
    setOcupado(true); setErro("");
    try { await onSalvar(txt, foto); localStorage.setItem(MODELO_KEY, txt); onFechar(); }
    catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível salvar. Tente novamente."); }
    finally { setOcupado(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/40 p-2 sm:items-center sm:p-4" onClick={onFechar}>
      <div className="flex max-h-[94dvh] w-[95vw] max-w-2xl flex-col overflow-y-auto overscroll-contain rounded-t-[22px] border border-border bg-background p-4 shadow-2xl sm:max-h-none sm:w-full sm:overflow-visible sm:overscroll-auto sm:rounded-[22px] sm:p-6 sm:shadow-none" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-2xl font-bold">Editar mensagem</h2>
          <button aria-label="Fechar" onClick={onFechar}><X className="h-5 w-5" /></button>
        </div>
        <p className="mb-3 text-xs text-muted-foreground">
          Use <b>{"{nome}"}</b> (primeiro nome), <b>{"{lista}"}</b> (pessoas pendentes), <b>{"{total}"}</b> (quantidade). Texto entre *asteriscos* fica em negrito.
        </p>
        <textarea aria-label="Texto da mensagem" value={txt} onChange={(e) => setTxt(e.target.value)} rows={7}
          className="w-full rounded-[14px] border border-border bg-card p-3 text-base sm:text-sm" />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label className="glass glass-btn inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-semibold">
            <ImagePlus className="h-4 w-4" /> {foto ? "Trocar imagem" : "Adicionar imagem"}
            <input type="file" aria-label="Imagem da mensagem" accept="image/png,image/jpeg,image/webp" disabled={ocupado} className="hidden" onChange={async (e) => {
              const arquivo = e.target.files?.[0]; e.target.value = "";
              if (!arquivo) return;
              setOcupado(true); setErro("");
              try { setFoto(await prepararImagemMensagem(arquivo)); }
              catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível ler a imagem."); }
              finally { setOcupado(false); }
            }} />
          </label>
          {foto && <button disabled={ocupado} onClick={() => setFoto(null)} className="min-h-11 rounded-xl px-4 text-sm font-semibold text-primary">Remover imagem</button>}
          <span className="text-xs text-muted-foreground">PNG, JPG ou WebP · até 5 MB</span>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">A imagem acompanha a cópia quando o aplicativo aceita esse formato. Se aparecer só o texto, use “Copiar imagem” e cole em seguida. Os links de Teams e WhatsApp preenchem apenas o texto, sem enviar.</p>
        {erro && <p role="alert" className="mt-2 text-sm text-primary">{erro}</p>}
        <div className="mt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Prévia</div>
        <div className="mt-2 max-h-64 overflow-auto rounded-[14px] border border-border bg-card p-3 text-sm">
          <div dangerouslySetInnerHTML={{ __html: html }} />
          {foto && <img src={foto.url} alt="Imagem da mensagem" width={foto.largura} height={foto.altura} className="mt-3 h-auto max-h-48 max-w-full rounded-lg object-contain" />}
        </div>
        <div className="sticky bottom-0 mt-5 flex flex-col-reverse gap-2 border-t border-border bg-background/95 pt-3 pb-[env(safe-area-inset-bottom)] sm:static sm:mt-5 sm:flex-row sm:justify-end sm:border-0 sm:bg-transparent sm:pt-0 sm:pb-0">
          <button disabled={ocupado} onClick={() => { setTxt(MODELO_PADRAO); setFoto(null); }} className="glass glass-btn min-h-11 w-full rounded-xl px-5 text-sm font-semibold disabled:opacity-60 sm:w-auto">Restaurar padrão</button>
          <button disabled={ocupado} onClick={salvar} className="glass-btn min-h-11 w-full rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-60 sm:w-auto">{ocupado ? "Preparando…" : "Salvar"}</button>
        </div>
      </div>
    </div>
  );
}

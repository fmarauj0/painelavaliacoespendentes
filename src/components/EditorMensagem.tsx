import { useState } from "react";
import { X } from "lucide-react";
import { MODELO_KEY, MODELO_PADRAO, montarMensagemAvaliador } from "@/lib/mensagem";

const EXEMPLO = [{ colaborador: "ANA BEATRIZ SOUZA" }, { colaborador: "CARLOS EDUARDO LIMA" }];

export function EditorMensagem({ modelo, onSalvar, onFechar }: { modelo: string; onSalvar: (m: string) => void; onFechar: () => void }) {
  const [txt, setTxt] = useState(modelo);
  const { html } = montarMensagemAvaliador("SARA RODOLFO DA SILVA", EXEMPLO, txt);
  const salvar = () => { localStorage.setItem(MODELO_KEY, txt); onSalvar(txt); onFechar(); };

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
        <textarea value={txt} onChange={(e) => setTxt(e.target.value)} rows={7}
          className="w-full rounded-[14px] border border-border bg-card p-3 text-base sm:text-sm" />
        <div className="mt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Prévia</div>
        <div className="mt-2 max-h-36 overflow-auto rounded-[14px] border border-border bg-card p-3 text-sm sm:max-h-48" dangerouslySetInnerHTML={{ __html: html }} />
        <div className="sticky bottom-0 mt-5 flex flex-col-reverse gap-2 border-t border-border bg-background/95 pt-3 pb-[env(safe-area-inset-bottom)] sm:static sm:mt-5 sm:flex-row sm:justify-end sm:border-0 sm:bg-transparent sm:pt-0 sm:pb-0">
          <button onClick={() => setTxt(MODELO_PADRAO)} className="glass glass-btn min-h-11 w-full rounded-xl px-5 text-sm font-semibold sm:w-auto">Restaurar padrão</button>
          <button onClick={salvar} className="glass-btn min-h-11 w-full rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover sm:w-auto">Salvar</button>
        </div>
      </div>
    </div>
  );
}

import { useState } from "react";
import { X } from "lucide-react";
import { MODELO_KEY, MODELO_PADRAO, montarMensagemAvaliador } from "@/lib/mensagem";

const EXEMPLO = [{ colaborador: "ANA BEATRIZ SOUZA" }, { colaborador: "CARLOS EDUARDO LIMA" }];

export function EditorMensagem({ modelo, onSalvar, onFechar }: { modelo: string; onSalvar: (m: string) => void; onFechar: () => void }) {
  const [txt, setTxt] = useState(modelo);
  const { html } = montarMensagemAvaliador("SARA RODOLFO DA SILVA", EXEMPLO, txt);
  const salvar = () => { localStorage.setItem(MODELO_KEY, txt); onSalvar(txt); onFechar(); };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4" onClick={onFechar}>
      <div className="w-full max-w-2xl rounded-[22px] border border-border bg-background p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-2xl font-bold">Editar mensagem</h2>
          <button aria-label="Fechar" onClick={onFechar}><X className="h-5 w-5" /></button>
        </div>
        <p className="mb-3 text-xs text-muted-foreground">
          Use <b>{"{nome}"}</b> (primeiro nome), <b>{"{lista}"}</b> (pessoas pendentes), <b>{"{total}"}</b> (quantidade). Texto entre *asteriscos* fica em negrito.
        </p>
        <textarea value={txt} onChange={(e) => setTxt(e.target.value)} rows={7}
          className="w-full rounded-[14px] border border-border bg-card p-3 text-sm" />
        <div className="mt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Prévia</div>
        <div className="mt-2 max-h-48 overflow-auto rounded-[14px] border border-border bg-card p-3 text-sm" dangerouslySetInnerHTML={{ __html: html }} />
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={() => setTxt(MODELO_PADRAO)} className="glass glass-btn h-11 rounded-xl px-5 text-sm font-semibold">Restaurar padrão</button>
          <button onClick={salvar} className="glass-btn h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover">Salvar</button>
        </div>
      </div>
    </div>
  );
}

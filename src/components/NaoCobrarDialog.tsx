import { useMemo, useState } from "react";
import { Ban, Check, Plus, Search, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { normalizar } from "@/lib/mensagem";
import type { GestorNaoCobrar } from "@/lib/gestores-nao-cobrar";

interface Props {
  gestores: string[];
  marcados: GestorNaoCobrar[];
  definirMarca: (nome: string, marcado: boolean) => Promise<unknown>;
  salvando: boolean;
  erro?: Error | null;
  buttonClassName?: string;
}

export function NaoCobrarDialog({
  gestores,
  marcados,
  definirMarca,
  salvando,
  erro,
  buttonClassName = "glass glass-btn inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold",
}: Props) {
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");
  const [erroLocal, setErroLocal] = useState<string | null>(null);

  const marcadosPorNome = useMemo(
    () => new Set(marcados.map((gestor) => gestor.nome_normalizado)),
    [marcados],
  );

  const opcoes = useMemo(() => {
    const unicos = new Map<string, string>();
    for (const nome of gestores) {
      const chave = normalizar(nome);
      if (chave) unicos.set(chave, nome.trim().replace(/\s+/g, " "));
    }
    for (const gestor of marcados) {
      if (gestor.nome_normalizado) unicos.set(gestor.nome_normalizado, gestor.nome);
    }
    return [...unicos.values()].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [gestores, marcados]);

  const filtrados = useMemo(() => {
    const termo = normalizar(busca);
    return termo ? opcoes.filter((nome) => normalizar(nome).includes(termo)) : opcoes;
  }, [busca, opcoes]);

  async function alterar(nome: string, marcado: boolean) {
    setErroLocal(null);
    try {
      await definirMarca(nome, marcado);
    } catch (error) {
      setErroLocal(error instanceof Error ? error.message : "Não foi possível atualizar a marcação.");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setBusca("");
          setErroLocal(null);
          setAberto(true);
        }}
        className={buttonClassName}
        title="Selecionar gestores que não devem ser cobrados"
      >
        <Ban className="h-4 w-4" />
        Não cobrar
        {marcados.length > 0 && (
          <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-accent-foreground">
            {marcados.length}
          </span>
        )}
      </button>

      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent className="w-[calc(100vw-1rem)] max-w-xl gap-0 overflow-hidden border-border bg-background p-0">
          <DialogHeader className="px-5 pb-3 pt-5 pr-12 text-left">
            <DialogTitle>Gestores — Não cobrar</DialogTitle>
            <DialogDescription>
              Pesquise pelo nome e selecione um ou mais gestores. Clique novamente em um gestor marcado para remover a marcação. A lista fica salva para todos os acessos ao painel.
            </DialogDescription>
          </DialogHeader>

          <div className="border-y border-border px-5 py-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                autoFocus
                value={busca}
                onChange={(event) => setBusca(event.target.value)}
                placeholder="Buscar gestor pelo nome"
                aria-label="Buscar gestor para marcar ou desmarcar"
                className="h-11 pl-9"
              />
            </div>
          </div>

          <div className="max-h-[52vh] overflow-y-auto px-5 py-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Gestores marcados
              </span>
              <span className="text-xs tabular-nums text-muted-foreground">{marcados.length} selecionado(s)</span>
            </div>

            {marcados.length > 0 ? (
              <div className="mb-5 flex flex-wrap gap-2">
                {marcados.map((gestor) => (
                  <button
                    key={gestor.nome_normalizado}
                    type="button"
                    disabled={salvando}
                    onClick={() => void alterar(gestor.nome, false)}
                    title={`Remover ${gestor.nome} da lista Não cobrar`}
                    className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-border bg-muted/50 px-2.5 py-1.5 text-left text-xs font-medium text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground disabled:opacity-50"
                  >
                    <span className="truncate">{gestor.nome}</span>
                    <X className="h-3.5 w-3.5 shrink-0" />
                  </button>
                ))}
              </div>
            ) : (
              <p className="mb-5 text-sm text-muted-foreground">Nenhum gestor marcado ainda.</p>
            )}

            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {busca.trim() ? `Resultados da pesquisa (${filtrados.length})` : `Gestores disponíveis (${filtrados.length})`}
            </div>

            {filtrados.length > 0 ? (
              <div className="divide-y divide-border rounded-lg border border-border">
                {filtrados.map((nome) => {
                  const chave = normalizar(nome);
                  const estaMarcado = marcadosPorNome.has(chave);
                  return (
                    <button
                      key={chave}
                      type="button"
                      disabled={salvando}
                      onClick={() => void alterar(nome, !estaMarcado)}
                      aria-pressed={estaMarcado}
                      className="flex min-h-12 w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors hover:bg-accent/60 disabled:cursor-wait disabled:opacity-50"
                    >
                      <span className={`min-w-0 flex-1 truncate text-sm font-medium ${estaMarcado ? "text-muted-foreground" : "text-foreground"}`}>
                        {nome}
                      </span>
                      {estaMarcado ? (
                        <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                          <Check className="h-4 w-4" /> Não cobrar
                        </span>
                      ) : (
                        <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-primary">
                          <Plus className="h-4 w-4" /> Marcar
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-sm text-muted-foreground">
                {busca.trim()
                  ? "Nenhum gestor encontrado. Confira a escrita ou carregue uma planilha de avaliações com esse gestor."
                  : "Carregue uma planilha de avaliações para disponibilizar os gestores na pesquisa."}
              </p>
            )}

            {(erroLocal || erro) && (
              <p role="alert" className="mt-3 text-sm text-destructive">
                {erroLocal ?? erro?.message}
              </p>
            )}
          </div>

          <div className="flex justify-end border-t border-border px-5 py-3">
            <button
              type="button"
              onClick={() => setAberto(false)}
              className="glass glass-btn inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-semibold"
            >
              Concluir
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

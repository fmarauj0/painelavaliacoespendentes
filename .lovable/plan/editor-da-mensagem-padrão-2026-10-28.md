# Editor da mensagem padrão

## O que muda para você
- Novo botão **Editar mensagem** no topo do painel (Canais e Regional Norte).
- Abre uma área com uma caixa de texto contendo a mensagem atual e uma prévia ao vivo usando um avaliador de exemplo.
- Você escreve a mensagem usando marcadores que o site troca sozinho antes de copiar:
  - `{nome}` — primeiro nome do avaliador (ex.: "Sara")
  - `{lista}` — nomes numerados das pessoas pendentes daquele avaliador
  - `{total}` — quantidade de pendências
  - Texto entre `*asteriscos*` vira **negrito** ao colar no Teams
- Botões **Salvar** e **Restaurar padrão**.
- O botão **Copiar mensagem** de cada avaliador passa a usar a mensagem salva.

## Limitação
A mensagem fica salva neste navegador (como as planilhas). Em outro computador, volta ao padrão até você salvar de novo.

## Detalhes técnicos
- `src/lib/mensagem.ts`: `montarMensagemAvaliador(nome, itens, modelo?)` aplica placeholders e converte `*x*` em `<b>x</b>` no HTML (removendo asteriscos do texto puro). Modelo padrão = mensagem atual.
- Modelo salvo em localStorage (`mensagem-modelo-v1`); componente `EditorMensagem` em diálogo dentro do `Painel`.
- Atualizar `src/test/mensagem.test.ts` com testes de `{nome}`, `{lista}`, `{total}` e negrito.

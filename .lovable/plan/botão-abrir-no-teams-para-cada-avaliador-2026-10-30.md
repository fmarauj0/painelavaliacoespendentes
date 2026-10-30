# Botão "Abrir no Teams" para cada avaliador

## O que muda para você
- Na tela de pendências de um avaliador, ao lado de **Copiar mensagem**, aparece o botão **Abrir no Teams**.
- Ele abre a conversa com aquele avaliador no Teams, com a mensagem já escrita na caixa de texto. A mensagem **não é enviada**: você revisa e envia.
- A mensagem é a que você salvou em **Editar mensagem**, com o nome e a lista do avaliador.
- Se o avaliador não está na sua planilha de links, o botão aparece apagado com o aviso "Sem link do Teams".
- A sua lista de 365 gestores com links fica dentro do site. Funciona também nos links compartilhados.

## Limitações
- Pelo link, o Teams recebe só texto simples, então o negrito não vai junto. O botão também copia a mensagem formatada: se quiser o negrito, apague o texto e cole com Ctrl+V.
- Listas muito longas podem passar do limite de tamanho do link. Nesses casos, o Teams abre a conversa vazia e você cola a mensagem, que já foi copiada.
- Para atualizar os links mais tarde, é só me enviar a planilha nova.

## Detalhes técnicos
- Converter a planilha em `src/lib/teams-links.ts` (nome normalizado → e-mail, extraído do hiperlink `users=`).
- `linkTeams(nome, texto)` em `src/lib/mensagem.ts` monta `https://teams.microsoft.com/l/chat/0/0?users=EMAIL&message=ENCODED`. A busca pelo nome ignora maiúsculas, acentos e espaços extras.
- Em `Painel.tsx`: copiar o HTML formatado e depois `window.open(link, "_blank")`.
- Testes: a busca encontra o e-mail com nome em caixa ou acentos diferentes, a mensagem vai codificada no link, e um nome desconhecido não gera link.

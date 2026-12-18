<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- O botão "Copiar link" encurta o link via server function (`src/lib/share.functions.ts` → `encurtarCom` em `src/lib/share.ts`, serviços is.gd e TinyURL com fallback para o link longo), porque encurtadores públicos não aceitam chamadas diretas do navegador (CORS).
- Evaluator tabs use validated canal/avaliador search parameters on both dashboard routes; keep snapshot hashes and legacy evaluator hashes readable so direct tab loads retain their selection.
- Teams contacts live in the Cloud `teams_contacts` table and load through TanStack Query on both dashboard routes; localStorage is only a backup and migration source, keyed by normalized manager name to prevent duplicates.
- Hierarchy parsing lives in `src/lib/hierarquias.ts` and reuses `Painel` in hierarchy mode; keep hierarchy sources separate from evaluation sources and share contact/message logic to avoid diverging behavior.

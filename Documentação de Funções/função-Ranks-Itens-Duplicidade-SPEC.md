# função-Ranks-Itens-Duplicidade-SPEC

## 1. Resumo da Solicitação
"Implemente o @[docs]" — Fase 3 (parte 1): CRUD de Ranks e Itens, normalização, similaridade e bloqueio de duplicidade.

## 2. O que foi Implementado
- `TextNormalizer` (trim, minúsculas, remoção de diacríticos FormD→FormC, colapso de espaços, slug).
- `SimilarityCalculator` em C# (máx. de Levenshtein normalizado, Jaccard de tokens, Jaccard de bigramas e contenção; limiar 0,55 e máx. 5 configuráveis).
- Endpoints de Ranks: listagem com filtros (`categorySlug`, `search`, `sort=recent|popular|mostLiked`), `check`, detalhe (com `likedByCurrentUser`), `by-slug`, `POST` (com `initialItems`), `PUT`, `DELETE` (soft-delete; só o criador).
- Endpoints de Itens: listagem (`global|recent`), `check`, `POST`, `PUT`, `DELETE` (só o criador do item; cascata ver função de Rankings Pessoais).
- Duplicata exata (inclusive corrida via `DbUpdateException`/UNIQUE) → `409` com `existingId` e `existingSlug`. Colisão de slug gera sufixo `-2`, `-3`...

## 3. Arquivos e Componentes por Camada
- **Controllers:** `RanksController`, `RankItemsController`.
- **Services:** `RankService`, `RankItemService`.
- **Repositories:** `RankRepository`, `RankItemRepository`.
- **Common:** `TextNormalizer`, `SimilarityCalculator`.
- **Testes:** `Unit/TextNormalizerTests`, `SimilarityCalculatorTests`; `Integration/RankDuplicateTests`.

## 4. Histórico de Atualizações
- Entrega inicial.

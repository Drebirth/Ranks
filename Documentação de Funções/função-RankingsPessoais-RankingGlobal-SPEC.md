# função-RankingsPessoais-RankingGlobal-SPEC

## 1. Resumo da Solicitação
"Implemente o @[docs]" — Fase 3 (parte 2): rankings pessoais, motor bayesiano e cascata de exclusão de item.

## 2. O que foi Implementado
- `GET /api/ranks/{id}/rankings`, `/rankings/{username}`, `GET|PUT|DELETE /my-ranking`.
- `PUT` é upsert idempotente: mínimo 2 itens, sem repetição, itens ativos do próprio Rank, posições contíguas `1..k` (ou ordem do array se nenhuma posição for enviada).
- Motor `RankingEngine`: `s(p,k)=(k-p)/(k-1)`; `GlobalScore=(v·s̄+m·C)/(v+m)` (C=0,5; m=3 configuráveis); desempate `GlobalScore↓, VoteCount↓, AveragePosition↑, CreatedAt↑, Id↑`.
- Recálculo materializado (`GlobalScore`, `AverageRelativeScore`, `AveragePosition`, `VoteCount`, `GlobalPosition`, `ParticipantsCount`) na **mesma transação** ao criar/alterar/remover ranking pessoal ou excluir item.
- Exclusão de item: soft-delete + zera métricas, remove entries, recompacta listas com ≥2 itens ou remove listas com <2, recalcula global. As entries são removidas e reinseridas em dois `SaveChanges` para respeitar os índices UNIQUE de posição.

## 3. Arquivos e Componentes por Camada
- **Controllers:** `UserRankingsController`.
- **Services:** `UserRankingService`, `RankScoringService`, `RankItemService.DeleteAsync`.
- **Repositories:** `UserRankingRepository`.
- **Common:** `RankingEngine`.
- **Testes:** `Unit/RankingEngineTests`; `Integration/OpenPoolAndGlobalRankingTests`.

## 4. Histórico de Atualizações
- Entrega inicial.

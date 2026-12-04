# função-Frontend-Web-SPEC

## 1. Resumo da Solicitação
Criação completa do frontend da plataforma **Ranks** em `src/Ranks.Web` usando **React + Vite + TypeScript + Tailwind CSS v3**, seguindo fielmente o Design System e as 8 telas exportadas do Google Stitch em `docs/stitch_ranks_plataforma_de_rankings_colaborativos/` e integrando com todos os contratos REST do backend em `src/Ranks.Api`.

## 2. O que foi Implementado
- **Design System (`Ranks Editorial Dark`)**: configuração Tailwind v3 com cores em ardósia (`#0E141A` a `#2F353D`), destaque coral (`#FF6154`), esmeralda (`#4EDEA3`), medalhas de pódio (`gold`, `silver`, `bronze`), fontes `Crimson Pro`, `Commissioner` e `Source Code Pro` e ícones `Material Symbols Outlined`.
- **Integração HTTP & Autenticação**:
  - Proxy Vite em desenvolvimento para `/api` e `/uploads` -> `http://localhost:5199` + política CORS `DevFrontend` no backend (`Program.cs`) em `Development`.
  - `apiClient.ts` com envio automático de Bearer JWT, renovação single-flight via `POST /api/auth/refresh` em respostas `401` e parser de `ProblemDetails` (`409` com `existingId`/`existingSlug` e erros de validação).
  - `AuthContext` com bootstrap da sessão (`/api/auth/me`), login, cadastro, logout e sincronização após edição de perfil.
- **Telas Implementadas (8 telas + 404)**:
  1. `HomePage` (`/`): chips das 10 categorias com ícones e contagem de ranks, ordenação (`popular`, `recent`, `mostLiked`), busca desktop/mobile e grid paginado de `RankCard`.
  2. `RankDetailPage` (`/ranks/:rankId` e `/ranks/:categorySlug/:rankSlug`): hero do Rank, curtida idempotente, edição/exclusão pelo criador, Pódio Top 3, Classificação Completa (incluindo itens sem votos), modal de adicionar/editar item com checagem prévia de duplicidade, aba Comunidade (expansível com notas) e aba Comentários (criar, editar e excluir).
  3. `MyRankingBuilderPage` (`/ranks/:rankId/meu-ranking`): construtor em 2 colunas com lista pesquisável de itens + criação rápida de item à esquerda, ranking pessoal ordenável por drag-and-drop e botões subir/descer à direita, notas pessoais (até 280 caracteres) e barra fixa inferior para salvar (`PUT`) ou remover (`DELETE`).
  4. `CreateRankPage` (`/criar-rank`): seleção de categoria, verificação ao vivo de duplicidade/similares (`GET /api/ranks/check`), descrição, upload de capa (`POST /api/uploads`) ou URL e chips de itens iniciais.
  5. `UserProfilePage` (`/u/:username`): estatísticas (Ranks Criados, Participações, Curtidas Recebidas) e abas paginadas.
  6. `EditProfilePage` (`/perfil/editar`): upload/remoção de avatar, nome de exibição, bio (300 caracteres) e username exibido como somente leitura.
  7. `LoginPage` (`/login`) e `RegisterPage` (`/cadastro`): formulários com toggle de visualização de senha e redirecionamento para a rota de origem.

## 3. Arquivos e Componentes por Camada
- **Backend (CORS dev):** `src/Ranks.Api/Program.cs`, `.gitignore`.
- **Configuração Frontend:** `src/Ranks.Web/package.json`, `vite.config.ts`, `tailwind.config.js`, `postcss.config.js`, `tsconfig*.json`, `index.html`, `src/index.css`.
- **Tipos, Utilitários e Serviços:** `src/types/api.ts`, `src/utils/format.ts`, `src/services/apiClient.ts`, `src/services/endpoints.ts`, `src/context/AuthContext.tsx`.
- **Componentes:** `components/common/` (`Icon`, `Avatar`, `ErrorBanner`, `Pagination`, `ConfirmDialog`), `components/layout/` (`AppHeader`, `AppFooter`, `ProtectedRoute`), `components/ranks/` (`RankCard`, `ImageUploaderField`, `AddEditItemModal`, `EditRankModal`).
- **Páginas e Roteamento:** `src/routes.tsx` (`AppRoutes`), `HomePage`, `RankDetailPage`, `MyRankingBuilderPage`, `CreateRankPage`, `UserProfilePage`, `EditProfilePage`, `LoginPage`, `RegisterPage`, `NotFoundPage`, `App.tsx`.
- **Testes:** `src/test/setup.ts`, `src/utils/format.test.ts`, `src/services/apiClient.test.ts`, `src/components/ranks/ImageUploaderField.test.tsx`.

## 4. Histórico de Atualizações
- Entrega inicial do frontend SPA em React + Vite + TypeScript integrado à API `.NET 10`.
- Ajuste de UX e nomenclatura no frontend: substituição de todas as menções visíveis de "pool" por "lista" (`RankDetailPage`, `MyRankingBuilderPage`, `CreateRankPage`, `AddEditItemModal`) e remoção da validação nativa obrigatória de URL em `ImageUploaderField` (trocando `type="url"` por `type="text"` com `inputMode="url"` opcional e ocultando o campo de URL quando há imagem enviada em `/uploads/...`).
- Refatoração de roteamento: extração das rotas para `src/routes.tsx` (`AppRoutes`) e da página `404` para `src/pages/NotFoundPage.tsx`, mantendo `src/App.tsx` focado apenas nos providers globais.

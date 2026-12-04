# função-Fundacao-Persistencia-SPEC

## 1. Resumo da Solicitação
"Implemente o @[docs]" — implementação completa de `docs/SPEC.md` (Fase 1: Fundação & Persistência).

## 2. O que foi Implementado
- Solução `Ranks.slnx` com `src/Ranks.Api` (.NET 10) e `tests/Ranks.Api.Tests` (xUnit).
- Entidades de domínio, `AppDbContext`, Fluent API, soft-delete com query filters e **índices únicos filtrados** (`WHERE "DeletedAt" IS NULL`).
- Seed das 10 categorias fixas (`HasData`) e migration `InitialCreate`; migrations aplicadas na inicialização (`Database.Migrate()`).
- `ProblemDetails` global (`GlobalExceptionHandler` + `UseStatusCodePages`), OpenAPI + Scalar (`/scalar/v1`, somente em Development) com esquema Bearer.
- Configuração tardia de opções (`Jwt`, `Scoring`, `Similarity`, `Uploads`). `Jwt:Key` vem de `appsettings.Development.json` (apenas dev); em produção usar User Secrets / `Jwt__Key`.
- `IUnitOfWork` (SaveChanges + transação explícita).

## 3. Arquivos e Componentes por Camada
- **Entidades:** `Models/Entities/*` (User, RefreshToken, Category, Rank, RankItem, UserRanking, UserRankingEntry, RankLike, RankComment).
- **Data:** `Data/AppDbContext.cs`, `Data/Configurations/EntityConfigurations.cs`, `Data/Migrations/*`.
- **Common:** `AppExceptions`, `GlobalExceptionHandler`, `Options`, `PagedResponse`/`Pagination`, `DbExceptionExtensions`, `ImageUrlAttribute`, `BearerSecuritySchemeTransformer`, `ClaimsPrincipalExtensions`.
- **Repositories:** `UnitOfWork` (em `Repositories/UserRepository.cs`).
- **Program.cs**, `appsettings*.json`, `.gitignore`.

## 4. Histórico de Atualizações
- Entrega inicial.

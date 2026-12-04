# Especificação Técnica — Plataforma de Rankings Comunitários (`Ranks`)

## 1. Visão Geral e Escopo do MVP

O **Ranks** é uma plataforma colaborativa de rankings e listas ordenadas por categoria (Livros, Séries, Games, Filmes, etc.), onde os usuários criam tópicos de ranking (ex.: *"Melhores RPGs"* dentro de **Games**), contribuem com itens em um pool aberto e submetem suas próprias listas ordenadas para compor um **Ranking Global da comunidade**.

### Escopo desta fase
- **Foco exclusivo no Backend**: ASP.NET Core Web API (`.NET 10`), persistência em **SQLite** via **Entity Framework Core**, autenticação **JWT Bearer + Refresh Token**, documentação interativa com **OpenAPI + Scalar** e suíte de testes automatizados (**xUnit**).
- **Frontend**: será desenvolvido em uma etapa posterior consumindo os contratos REST definidos neste documento.
- **Recursos sociais do MVP**: perfis públicos de usuário (rankings criados e participados), busca e exploração por categoria, edição do próprio ranking, curtidas e comentários nos Ranks.

---

## 2. Stack Tecnológica e Arquitetura

| Componente | Escolha Técnica | Observações |
| --- | --- | --- |
| **Runtime & Framework** | `.NET 10` (`ASP.NET Core Web API`) | Controllers REST tradicionais |
| **Banco de Dados** | `SQLite` | Arquivo local (`ranks.db`), zero setup externo |
| **ORM & Migrations** | `Entity Framework Core` | Code-First com Migrations |
| **Autenticação** | `JWT Bearer` + `Refresh Token` próprio | Hash de senha via `PasswordHasher<User>` |
| **Documentação API** | `Microsoft.AspNetCore.OpenApi` + `Scalar.AspNetCore` | Interface interativa em `/scalar/v1` |
| **Erros Padronizados** | `ProblemDetails` (RFC 7807) | Tratamento global de exceções e validações |
| **Testes** | `xUnit` + `WebApplicationFactory` | Testes unitários e de integração com SQLite |

### Estilo Arquitetural
Arquitetura em camadas simples dentro de um único projeto Web API (`Controllers -> Services -> Repositories / AppDbContext`), acompanhada por um projeto de testes dedicado:

```text
Ranks.sln
├── docs/
│   └── SPEC.md
├── src/
│   └── Ranks.Api/
│       ├── Common/             # Normalização, similaridade, paginação, exceções, ProblemDetails
│       ├── Controllers/        # Endpoints REST por recurso
│       ├── Data/               # AppDbContext, Configurations (Fluent API), Migrations, Seeds
│       ├── DTOs/               # Requests e Responses separados por módulo
│       ├── Models/
│       │   └── Entities/       # Entidades de domínio / persistência
│       ├── Repositories/       # Encapsulamento de consultas e persistência com EF Core
│       ├── Services/           # Regras de negócio, cálculo de score, auth, upload
│       ├── wwwroot/
│       │   └── uploads/        # Armazenamento local de imagens enviadas via API
│       ├── appsettings.json
│       └── Program.cs
└── tests/
    └── Ranks.Api.Tests/
        ├── Unit/               # Regras puras (normalização, similaridade, score bayesiano)
        └── Integration/        # Fluxos HTTP ponta a ponta com SQLite de teste
```

---

## 3. Categorias Fixas (Seed Inicial)

No MVP, as categorias são **fixas** (gerenciadas via seed/código no banco de dados, sem endpoints de criação/edição/exclusão pelo usuário):

| Id | Nome | Slug | Ordem |
| --- | --- | --- | --- |
| 1 | Livros | `livros` | 1 |
| 2 | Séries | `series` | 2 |
| 3 | Games | `games` | 3 |
| 4 | Filmes | `filmes` | 4 |
| 5 | Animes | `animes` | 5 |
| 6 | Músicas | `musicas` | 6 |
| 7 | Podcasts | `podcasts` | 7 |
| 8 | HQs/Mangás | `hqs-mangas` | 8 |
| 9 | Esportes | `esportes` | 9 |
| 10 | Comidas | `comidas` | 10 |

---

## 4. Modelo de Domínio e Esquema de Banco de Dados

### Diagrama Entidade-Relacionamento

```mermaid
erDiagram
    USER ||--o{ REFRESH_TOKEN : "possui"
    USER ||--o{ RANK : "cria"
    USER ||--o{ RANK_ITEM : "adiciona"
    USER ||--o{ USER_RANKING : "submete"
    USER ||--o{ RANK_LIKE : "curte"
    USER ||--o{ RANK_COMMENT : "comenta"

    CATEGORY ||--o{ RANK : "agrupa"

    RANK ||--o{ RANK_ITEM : "contem"
    RANK ||--o{ USER_RANKING : "recebe"
    RANK ||--o{ RANK_LIKE : "recebe"
    RANK ||--o{ RANK_COMMENT : "possui"

    USER_RANKING ||--o{ USER_RANKING_ENTRY : "ordena"
    RANK_ITEM ||--o{ USER_RANKING_ENTRY : "referenciado_em"

    USER {
        Guid Id PK
        string Username
        string NormalizedUsername UK
        string Email
        string NormalizedEmail UK
        string PasswordHash
        string DisplayName
        string Bio
        string AvatarUrl
        DateTime CreatedAt
        DateTime UpdatedAt
    }

    REFRESH_TOKEN {
        Guid Id PK
        Guid UserId FK
        string TokenHash UK
        DateTime ExpiresAt
        DateTime RevokedAt
        Guid ReplacedByTokenId
        DateTime CreatedAt
    }

    CATEGORY {
        int Id PK
        string Name
        string Slug UK
        string Description
        int DisplayOrder
    }

    RANK {
        Guid Id PK
        int CategoryId FK
        Guid CreatorId FK
        string Title
        string NormalizedTitle
        string Slug
        string Description
        string CoverImageUrl
        int LikesCount
        int ParticipantsCount
        DateTime CreatedAt
        DateTime UpdatedAt
        DateTime DeletedAt
    }

    RANK_ITEM {
        Guid Id PK
        Guid RankId FK
        Guid CreatorId FK
        string Title
        string NormalizedTitle
        string Description
        string ImageUrl
        double GlobalScore
        double AverageRelativeScore
        double AveragePosition
        int VoteCount
        int GlobalPosition
        DateTime CreatedAt
        DateTime UpdatedAt
        DateTime DeletedAt
    }

    USER_RANKING {
        Guid Id PK
        Guid RankId FK
        Guid UserId FK
        DateTime CreatedAt
        DateTime UpdatedAt
    }

    USER_RANKING_ENTRY {
        Guid Id PK
        Guid UserRankingId FK
        Guid RankItemId FK
        int Position
        string Note
    }

    RANK_LIKE {
        Guid RankId PK
        Guid UserId PK
        DateTime CreatedAt
    }

    RANK_COMMENT {
        Guid Id PK
        Guid RankId FK
        Guid UserId FK
        string Content
        DateTime CreatedAt
        DateTime UpdatedAt
        DateTime DeletedAt
    }
```

### Detalhamento das Tabelas, Tipos e Índices

> **Convenção de Soft-Delete**: `Ranks`, `RankItems` e `RankComments` usam `DeletedAt` (`DateTime?`). Índices únicos em tabelas com soft-delete utilizam **índices filtrados** no SQLite (`WHERE DeletedAt IS NULL`), permitindo recriar um Rank ou Item com o mesmo título após uma exclusão lógica.

#### 1. `Users`
| Coluna | Tipo (.NET / SQLite) | Restrições / Índices |
| --- | --- | --- |
| `Id` | `Guid` (`TEXT`) | PK |
| `Username` | `string` (máx. 32) | Obrigatório (`[a-zA-Z0-9._-]`) |
| `NormalizedUsername` | `string` (máx. 32) | Obrigatório, `UNIQUE` |
| `Email` | `string` (máx. 256) | Obrigatório |
| `NormalizedEmail` | `string` (máx. 256) | Obrigatório, `UNIQUE` |
| `PasswordHash` | `string` | Obrigatório |
| `DisplayName` | `string` (máx. 60) | Obrigatório |
| `Bio` | `string?` (máx. 300) | Opcional |
| `AvatarUrl` | `string?` (máx. 500) | Opcional |
| `CreatedAt` | `DateTime` | UTC |
| `UpdatedAt` | `DateTime` | UTC |

#### 2. `RefreshTokens`
| Coluna | Tipo (.NET / SQLite) | Restrições / Índices |
| --- | --- | --- |
| `Id` | `Guid` (`TEXT`) | PK |
| `UserId` | `Guid` (`TEXT`) | FK -> `Users.Id` (Cascade), Index |
| `TokenHash` | `string` (64 hex) | Obrigatório, `UNIQUE` (SHA-256 do token opaco) |
| `ExpiresAt` | `DateTime` | UTC |
| `RevokedAt` | `DateTime?` | UTC |
| `ReplacedByTokenId` | `Guid?` (`TEXT`) | Opcional |
| `CreatedAt` | `DateTime` | UTC |

#### 3. `Categories`
| Coluna | Tipo (.NET / SQLite) | Restrições / Índices |
| --- | --- | --- |
| `Id` | `int` (`INTEGER`) | PK |
| `Name` | `string` (máx. 50) | Obrigatório |
| `Slug` | `string` (máx. 60) | Obrigatório, `UNIQUE` |
| `Description` | `string?` (máx. 200) | Opcional |
| `DisplayOrder` | `int` | Obrigatório |

#### 4. `Ranks`
| Coluna | Tipo (.NET / SQLite) | Restrições / Índices |
| --- | --- | --- |
| `Id` | `Guid` (`TEXT`) | PK |
| `CategoryId` | `int` | FK -> `Categories.Id` (Restrict) |
| `CreatorId` | `Guid` | FK -> `Users.Id` (Restrict) |
| `Title` | `string` (máx. 120) | Obrigatório |
| `NormalizedTitle` | `string` (máx. 120) | Obrigatório |
| `Slug` | `string` (máx. 140) | Obrigatório |
| `Description` | `string?` (máx. 1000) | Opcional |
| `CoverImageUrl` | `string?` (máx. 500) | Opcional |
| `LikesCount` | `int` | Default `0` (materializado) |
| `ParticipantsCount` | `int` | Default `0` (materializado) |
| `CreatedAt` | `DateTime` | UTC |
| `UpdatedAt` | `DateTime` | UTC |
| `DeletedAt` | `DateTime?` | UTC (soft-delete) |

**Índices em `Ranks`**:
- `UNIQUE (CategoryId, NormalizedTitle) WHERE DeletedAt IS NULL`
- `UNIQUE (CategoryId, Slug) WHERE DeletedAt IS NULL`
- `INDEX (CreatorId, CreatedAt)`

#### 5. `RankItems`
| Coluna | Tipo (.NET / SQLite) | Restrições / Índices |
| --- | --- | --- |
| `Id` | `Guid` (`TEXT`) | PK |
| `RankId` | `Guid` | FK -> `Ranks.Id` (Cascade) |
| `CreatorId` | `Guid` | FK -> `Users.Id` (Restrict) |
| `Title` | `string` (máx. 120) | Obrigatório |
| `NormalizedTitle` | `string` (máx. 120) | Obrigatório |
| `Description` | `string?` (máx. 500) | Opcional |
| `ImageUrl` | `string?` (máx. 500) | Opcional |
| `GlobalScore` | `double` | Default `0.0` (materializado) |
| `AverageRelativeScore` | `double` | Default `0.0` (materializado) |
| `AveragePosition` | `double?` | Null quando `VoteCount == 0` |
| `VoteCount` | `int` | Default `0` (materializado) |
| `GlobalPosition` | `int?` | Null quando `VoteCount == 0` (materializado) |
| `CreatedAt` | `DateTime` | UTC |
| `UpdatedAt` | `DateTime` | UTC |
| `DeletedAt` | `DateTime?` | UTC (soft-delete) |

**Índices em `RankItems`**:
- `UNIQUE (RankId, NormalizedTitle) WHERE DeletedAt IS NULL`
- `INDEX (RankId, GlobalPosition)`

#### 6. `UserRankings`
| Coluna | Tipo (.NET / SQLite) | Restrições / Índices |
| --- | --- | --- |
| `Id` | `Guid` (`TEXT`) | PK |
| `RankId` | `Guid` | FK -> `Ranks.Id` (Cascade) |
| `UserId` | `Guid` | FK -> `Users.Id` (Cascade) |
| `CreatedAt` | `DateTime` | UTC |
| `UpdatedAt` | `DateTime` | UTC |

**Índices em `UserRankings`**:
- `UNIQUE (RankId, UserId)` (1 ranking pessoal por usuário em cada Rank)

#### 7. `UserRankingEntries`
| Coluna | Tipo (.NET / SQLite) | Restrições / Índices |
| --- | --- | --- |
| `Id` | `Guid` (`TEXT`) | PK |
| `UserRankingId` | `Guid` | FK -> `UserRankings.Id` (Cascade) |
| `RankItemId` | `Guid` | FK -> `RankItems.Id` (Cascade) |
| `Position` | `int` | `>= 1` |
| `Note` | `string?` (máx. 280) | Comentário opcional do usuário para o item naquela posição |

**Índices em `UserRankingEntries`**:
- `UNIQUE (UserRankingId, RankItemId)`
- `UNIQUE (UserRankingId, Position)`

#### 8. `RankLikes`
| Coluna | Tipo (.NET / SQLite) | Restrições / Índices |
| --- | --- | --- |
| `RankId` | `Guid` | PK composta, FK -> `Ranks.Id` (Cascade) |
| `UserId` | `Guid` | PK composta, FK -> `Users.Id` (Cascade) |
| `CreatedAt` | `DateTime` | UTC |

#### 9. `RankComments`
| Coluna | Tipo (.NET / SQLite) | Restrições / Índices |
| --- | --- | --- |
| `Id` | `Guid` (`TEXT`) | PK |
| `RankId` | `Guid` | FK -> `Ranks.Id` (Cascade) |
| `UserId` | `Guid` | FK -> `Users.Id` (Restrict) |
| `Content` | `string` (máx. 1000) | Obrigatório |
| `CreatedAt` | `DateTime` | UTC |
| `UpdatedAt` | `DateTime` | UTC |
| `DeletedAt` | `DateTime?` | UTC (soft-delete) |

---

## 5. Regras de Negócio

### 5.1 Validação de Duplicidade e Sugestão de Similares (Ranks e Itens)

1. **Normalização determinística**:
   - Aplicar `Trim()` nas pontas.
   - Converter para minúsculas com `ToLowerInvariant()`.
   - Decompor em `NormalizationForm.FormD`, remover caracteres da categoria `UnicodeCategory.NonSpacingMark` (acentos/diacríticos) e recompor em `FormC`.
   - Colapsar múltiplos espaços em branco consecutivos em um único espaço (`"melhores   rpgs"` -> `"melhores rpgs"`).
   - Para `Slug`: substituir espaços e caracteres não alfanuméricos por hífen (`-`), colapsando hífens repetidos e removendo hífens das extremidades (ex.: `"Melhores RPGs 2026!"` -> `"melhores-rpgs-2026"`).

2. **Verificação prévia (`check`)**:
   - Endpoints dedicados para checagem antes da criação:
     - `GET /api/ranks/check?categoryId={id}&title={titulo}`
     - `GET /api/ranks/{rankId}/items/check?title={titulo}`
   - O retorno informa:
     - `exactMatchExists`: booleano indicando se já existe correspondência exata ativa na mesma categoria (para Ranks) ou no mesmo Rank (para Itens).
     - `exactMatch`: resumo do recurso existente (`id`, `title`, `slug`), quando houver.
     - `similarItems`: lista ordenada (máx. 5) de títulos parecidos na mesma categoria/rank para alertar o usuário antes do envio.
   - **Cálculo de similaridade no SQLite**: como o SQLite não possui extensão nativa de trigramas por padrão, a comparação de similaridade é feita em C# sobre os títulos normalizados ativos da categoria/rank (combinando distância de Levenshtein normalizada, similaridade de Jaccard por tokens/bigramas e contenção de substring acima de um limiar configurável, ex.: `>= 0.55`).

3. **Bloqueio definitivo na escrita (`POST`)**:
   - Tanto o serviço quanto o índice `UNIQUE` no SQLite garantem que dois Ranks ativos na mesma categoria (ou dois Itens ativos no mesmo Rank) não tenham o mesmo `NormalizedTitle`.
   - Em caso de duplicata exata (incluindo corrida concorrente capturada via `DbUpdateException`), a API retorna **`409 Conflict`** com `ProblemDetails` contendo os dados do recurso já existente (`existingId`, `existingSlug`).

---

### 5.2 Pool Aberto de Itens e Ranking Pessoal Livre

1. **Criação de Rank e Pool Aberto**:
   - Qualquer usuário autenticado pode criar um Rank informando `categoryId`, `title`, `description` (opcional), `coverImageUrl` (opcional) e uma lista opcional de `initialItems` (cada item validado contra duplicidade entre si e persistido na mesma transação).
   - Qualquer usuário autenticado pode adicionar novos itens ao pool de um Rank ativo, respeitando a unicidade de `NormalizedTitle` dentro daquele Rank.

2. **Submissão e Edição do Ranking Pessoal**:
   - Cada usuário autenticado pode ter no máximo **1 `UserRanking`** por Rank.
   - O usuário pode ordenar **quantos itens ativos do pool desejar**, sem limite máximo fixo, desde que:
     - Contenha **no mínimo 2 itens** (`items.Count >= 2`).
     - Todos os `rankItemId` pertençam ao `Rank` alvo e não estejam soft-deleted (`DeletedAt == null`).
     - Não haja `rankItemId` duplicado na mesma submissão.
     - As posições enviadas (ou a ordem do array no payload) formem uma sequência contígua `1..k`.
   - O endpoint `PUT /api/ranks/{rankId}/my-ranking` cria o ranking pessoal (caso ainda não exista) ou substitui integralmente a lista ordenada do usuário (**upsert idempotente**).
   - O endpoint `DELETE /api/ranks/{rankId}/my-ranking` remove o ranking pessoal do usuário e dispara o recálculo global.

---

### 5.3 Algoritmo de Pontuação e Ranking Global Materializado

Como o ranking pessoal permite tamanho variável (`k >= 2` itens escolhidos do pool), a pontuação utiliza **posição relativa normalizada** combinada com **média bayesiana ponderada**:

1. **Pontuação posicional relativa na submissão**:
   Para uma lista submetida com $k \ge 2$ itens, o item na posição $p$ ($1 \le p \le k$) recebe:

   $$s(p, k) = \frac{k - p}{k - 1}$$

   - 1º lugar ($p = 1$) sempre vale `1.0`.
   - Último lugar daquela submissão ($p = k$) sempre vale `0.0`.
   - Ex.: em um Top 5 ($k = 5$), as pontuações são `1.00`, `0.75`, `0.50`, `0.25`, `0.00`.

2. **Média Bayesiana Ponderada (fator de popularidade)**:
   Para evitar que um item com apenas 1 voto em 1º lugar (`1.0`) supere um consenso com dezenas de votos bem colocados, calcula-se:

   $$\text{GlobalScore} = \frac{v \cdot \bar{s} + m \cdot C}{v + m}$$

   Onde:
   - $v$ = `VoteCount` (quantidade de rankings pessoais que incluem o item).
   - $\bar{s}$ = `AverageRelativeScore` (média aritmética de $s(p, k)$ recebidos pelo item).
   - $C = 0.5$ (prior neutro, configurável em `appsettings.json`).
   - $m = 3$ (fator de suavização/peso mínimo de votos, configurável em `appsettings.json`).

   > **Observação**: Itens com `VoteCount == 0` permanecem no pool do Rank com `GlobalScore = 0`, `AverageRelativeScore = 0`, `AveragePosition = null` e `GlobalPosition = null` (exibidos após os itens ranqueados ou via filtro).

3. **Critério determinístico de desempate** (para atribuir `GlobalPosition = 1, 2, 3, ...` entre itens com `VoteCount > 0`):
   1. `GlobalScore` decrescente (`DESC`)
   2. `VoteCount` decrescente (`DESC`)
   3. `AveragePosition` crescente (`ASC`)
   4. `CreatedAt` crescente (`ASC`)
   5. `Id` crescente (`ASC`)

4. **Materialização Transacional**:
   - Os campos `GlobalScore`, `AverageRelativeScore`, `AveragePosition`, `VoteCount`, `GlobalPosition` em `RankItems` e `ParticipantsCount` em `Ranks` são **recalculados e persistidos dentro da mesma transação** (`IDbContextTransaction`) sempre que ocorrer:
     - Criação ou atualização de `UserRanking`;
     - Remoção de `UserRanking`;
     - Exclusão (soft-delete) de um `RankItem`.
   - Isso garante leituras do Ranking Global em $O(1)$ de cálculo (apenas `ORDER BY GlobalPosition`), paginação consistente e zero divergência entre votações e placar.

---

### 5.4 Permissões, Controle Total do Criador e Efeitos em Cascata

| Recurso | Leitura | Criação | Edição | Exclusão |
| --- | --- | --- | --- | --- |
| **Categories** | Pública | N/A (seed fixo) | N/A | N/A |
| **Ranks** | Pública | Autenticado | Apenas `CreatorId` do Rank | Apenas `CreatorId` do Rank (soft-delete) |
| **RankItems** | Pública | Autenticado | Apenas `CreatorId` do Item | Apenas `CreatorId` do Item (soft-delete) |
| **UserRankings** | Pública | Autenticado (1 por Rank) | Próprio `UserId` | Próprio `UserId` |
| **RankLikes** | Pública (contagem) | Autenticado (toggle/put) | N/A | Próprio `UserId` |
| **RankComments** | Pública | Autenticado | Próprio `UserId` | Próprio `UserId` **ou** `CreatorId` do Rank |
| **User Profile** | Pública | Registro público | Próprio usuário | N/A no MVP |
| **Uploads** | Pública (estáticos) | Autenticado | N/A | N/A |

#### Regra de Cascata ao Deletar um `Rank`
- O criador pode deletar o Rank a qualquer momento (`DeletedAt = DateTime.UtcNow`).
- O Rank e seus itens/comentários deixam de aparecer em listagens públicas e pesquisas (Query Filter global no EF Core ou filtro explícito `DeletedAt == null`).
- Por usar soft-delete, o índice filtrado `WHERE DeletedAt IS NULL` libera imediatamente o `NormalizedTitle` e `Slug` caso o mesmo tema seja recriado no futuro.

#### Regra de Cascata ao Deletar um `RankItem`
Como o criador de um item tem controle total para excluí-lo a qualquer momento, a exclusão ocorre dentro de uma transação explícita seguindo 4 passos atômicos:
1. Marca o `RankItem` com `DeletedAt = DateTime.UtcNow` e zera suas métricas globais (`GlobalPosition = null`, `VoteCount = 0`, `GlobalScore = 0`, `AverageRelativeScore = 0`, `AveragePosition = null`).
2. Identifica todos os `UserRanking` que contêm uma `UserRankingEntry` apontando para o item excluído e remove essas entries.
3. Para cada `UserRanking` afetado:
   - Se restarem **2 ou mais itens**, recompacta as posições (`1, 2, 3, ...`) preservando a ordem relativa original e atualiza `UpdatedAt`.
   - Se restar **menos de 2 itens** (`0` ou `1`), remove o `UserRanking` (pois viola o mínimo de 2 itens por submissão).
4. Recalcula `Ranks.ParticipantsCount` e o ranking global materializado de todos os itens ativos restantes do Rank.

---

### 5.5 Autenticação e Segurança

- **Access Token (JWT Bearer)**:
  - Curta duração (padrão: `15 minutos`).
  - Claims essenciais: `sub` (`UserId`), `unique_name` (`Username`), `email`, `jti`.
  - Assinatura HMAC-SHA256 com chave configurada via `appsettings` / User Secrets / variável de ambiente.
- **Refresh Token próprio**:
  - Token aleatório criptograficamente seguro (`64 bytes` em Base64Url).
  - Armazenado no banco apenas como hash **SHA-256** (`RefreshTokens.TokenHash`), nunca em texto puro.
  - Validade padrão: `7 dias`.
  - **Rotação automática**: cada chamada a `POST /api/auth/refresh` revoga o token atual (`RevokedAt`, `ReplacedByTokenId`) e emite um novo par Access + Refresh Token.
  - **Detecção de reuso**: se um Refresh Token já revogado for reutilizado, revoga todos os tokens ativos do usuário e retorna `401 Unauthorized`.
  - `POST /api/auth/logout` revoga o Refresh Token informado.
- **Senhas**: hash com `IPasswordHasher<User>` do ASP.NET Core.
- **Rotas**: leitura (`GET`) pública por padrão; toda operação de escrita (`POST`, `PUT`, `PATCH`, `DELETE`) requer `[Authorize]` (exceto `/api/auth/register`, `/api/auth/login`, `/api/auth/refresh`).

---

### 5.6 Imagens e Upload Local

- Os campos `AvatarUrl` (`Users`), `CoverImageUrl` (`Ranks`) e `ImageUrl` (`RankItems`) aceitam:
  - URL externa válida (`http://` ou `https://`), **ou**
  - Caminho relativo interno gerado pelo upload (`/uploads/{yyyy}/{MM}/{guid}.{ext}`).
- Endpoint `POST /api/uploads`:
  - Aceita `multipart/form-data` com campo `file`.
  - Valida extensão **e** assinatura binária (*magic bytes*) para `jpg`/`jpeg`, `png` e `webp`.
  - Limite máximo configurável (padrão: `5 MB`).
  - Gera nome único (`Guid.NewGuid():N`) e salva em `wwwroot/uploads/{yyyy}/{MM}/`.
  - Retorna `201 Created` com `{ "url": "/uploads/2026/12/...", "fileName": "...", "sizeBytes": 12345, "contentType": "image/png" }`.
  - Arquivos servidos estaticamente via `app.UseStaticFiles()`.

---

## 6. Contratos da API REST

### Convenções Gerais
- Prefixo base: `/api`
- Formato de resposta de erro: `application/problem+json` (`ProblemDetails` / `ValidationProblemDetails`).
- Envelope padrão de paginação (`PagedResponse<T>`):
  ```json
  {
    "items": [],
    "page": 1,
    "pageSize": 20,
    "totalCount": 42,
    "totalPages": 3
  }
  ```
- Limites de paginação: `page >= 1` (default `1`), `pageSize` entre `1` e `50` (default `20`).

### Endpoints por Módulo

#### Auth (`/api/auth`)
| Método | Rota | Auth | Descrição | Status Principais |
| --- | --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Pública | Cria conta e retorna Access + Refresh Token | `201`, `400`, `409` |
| `POST` | `/api/auth/login` | Pública | Autentica por email ou username + senha | `200`, `400`, `401` |
| `POST` | `/api/auth/refresh` | Pública | Rotaciona Refresh Token e gera novo JWT | `200`, `401` |
| `POST` | `/api/auth/logout` | Autenticada | Revoga o Refresh Token atual | `204`, `401` |
| `GET` | `/api/auth/me` | Autenticada | Retorna dados do usuário autenticado | `200`, `401` |

#### Users & Perfis (`/api/users`)
| Método | Rota | Auth | Descrição | Status Principais |
| --- | --- | --- | --- | --- |
| `GET` | `/api/users/{username}` | Pública | Perfil público + estatísticas (ranks criados, participações, likes recebidos) | `200`, `404` |
| `GET` | `/api/users/{username}/ranks` | Pública | Ranks criados pelo usuário (paginado) | `200`, `404` |
| `GET` | `/api/users/{username}/participations` | Pública | Ranks onde o usuário submeteu ranking pessoal (paginado) | `200`, `404` |
| `PUT` | `/api/users/me` | Autenticada | Atualiza `displayName`, `bio`, `avatarUrl` do próprio perfil | `200`, `400`, `401` |

#### Categories (`/api/categories`)
| Método | Rota | Auth | Descrição | Status Principais |
| --- | --- | --- | --- | --- |
| `GET` | `/api/categories` | Pública | Lista todas as categorias fixas ordenadas por `DisplayOrder` + contagem de Ranks ativos | `200` |
| `GET` | `/api/categories/{slug}` | Pública | Detalhes de uma categoria por slug | `200`, `404` |

#### Ranks (`/api/ranks`)
| Método | Rota | Auth | Descrição | Status Principais |
| --- | --- | --- | --- | --- |
| `GET` | `/api/ranks` | Pública | Lista/explora Ranks com filtros (`categorySlug`, `search`, `sort=recent\|popular\|mostLiked`, `page`, `pageSize`) | `200` |
| `GET` | `/api/ranks/check` | Pública | Verifica duplicidade exata e retorna Ranks similares na categoria (`categoryId`, `title`) | `200`, `400` |
| `GET` | `/api/ranks/{rankId}` | Pública | Detalhes completos do Rank (inclui categoria, criador, contadores e flag `likedByCurrentUser` se autenticado) | `200`, `404` |
| `GET` | `/api/ranks/by-slug/{categorySlug}/{rankSlug}` | Pública | Busca Rank por categoria + slug | `200`, `404` |
| `POST` | `/api/ranks` | Autenticada | Cria novo Rank (com `initialItems` opcionais), validando duplicidade | `201`, `400`, `401`, `404`, `409` |
| `PUT` | `/api/ranks/{rankId}` | Autenticada (Criador) | Atualiza `title`, `description`, `coverImageUrl` (revalida duplicidade se título mudar) | `200`, `400`, `401`, `403`, `404`, `409` |
| `DELETE` | `/api/ranks/{rankId}` | Autenticada (Criador) | Soft-delete do Rank | `204`, `401`, `403`, `404` |

#### Rank Items — Pool Aberto & Ranking Global (`/api/ranks/{rankId}/items`)
| Método | Rota | Auth | Descrição | Status Principais |
| --- | --- | --- | --- | --- |
| `GET` | `/api/ranks/{rankId}/items` | Pública | Lista itens do Rank ordenados pelo **Ranking Global** (`GlobalPosition` asc; não ranqueados ao final) ou `search` / `sort=global\|recent` (paginado) | `200`, `404` |
| `GET` | `/api/ranks/{rankId}/items/check` | Pública | Verifica duplicidade exata e itens similares no Rank (`title`) | `200`, `400`, `404` |
| `POST` | `/api/ranks/{rankId}/items` | Autenticada | Adiciona novo item ao pool do Rank | `201`, `400`, `401`, `404`, `409` |
| `PUT` | `/api/ranks/{rankId}/items/{itemId}` | Autenticada (Criador do Item) | Edita `title`, `description`, `imageUrl` (revalida duplicidade se título mudar) | `200`, `400`, `401`, `403`, `404`, `409` |
| `DELETE` | `/api/ranks/{rankId}/items/{itemId}` | Autenticada (Criador do Item) | Soft-delete do item + ajuste em cascata das listas pessoais + recálculo global | `204`, `401`, `403`, `404` |

#### User Rankings — Submissões Pessoais (`/api/ranks/{rankId}/rankings`)
| Método | Rota | Auth | Descrição | Status Principais |
| --- | --- | --- | --- | --- |
| `GET` | `/api/ranks/{rankId}/rankings` | Pública | Lista rankings pessoais submetidos para o Rank (paginado) | `200`, `404` |
| `GET` | `/api/ranks/{rankId}/rankings/{username}` | Pública | Consulta o ranking pessoal de um usuário específico naquele Rank | `200`, `404` |
| `GET` | `/api/ranks/{rankId}/my-ranking` | Autenticada | Retorna o ranking pessoal do usuário logado neste Rank | `200`, `401`, `404` |
| `PUT` | `/api/ranks/{rankId}/my-ranking` | Autenticada | Cria ou substitui o ranking pessoal (`items: [{ rankItemId, position, note? }]`, mín. 2) e recalcula o Global | `200`, `400`, `401`, `404` |
| `DELETE` | `/api/ranks/{rankId}/my-ranking` | Autenticada | Remove o ranking pessoal do usuário logado e recalcula o Global | `204`, `401`, `404` |

#### Likes & Comments (`/api/ranks/{rankId}/likes` e `/comments`)
| Método | Rota | Auth | Descrição | Status Principais |
| --- | --- | --- | --- | --- |
| `PUT` | `/api/ranks/{rankId}/likes` | Autenticada | Curte o Rank (idempotente; atualiza `LikesCount`) | `200`, `401`, `404` |
| `DELETE` | `/api/ranks/{rankId}/likes` | Autenticada | Remove curtida do Rank (idempotente; atualiza `LikesCount`) | `200`, `401`, `404` |
| `GET` | `/api/ranks/{rankId}/comments` | Pública | Lista comentários ativos do Rank (paginado) | `200`, `404` |
| `POST` | `/api/ranks/{rankId}/comments` | Autenticada | Publica comentário no Rank | `201`, `400`, `401`, `404` |
| `PUT` | `/api/ranks/{rankId}/comments/{commentId}` | Autenticada (Autor) | Edita o próprio comentário | `200`, `400`, `401`, `403`, `404` |
| `DELETE` | `/api/ranks/{rankId}/comments/{commentId}` | Autenticada (Autor ou Criador do Rank) | Soft-delete do comentário | `204`, `401`, `403`, `404` |

#### Uploads (`/api/uploads`)
| Método | Rota | Auth | Descrição | Status Principais |
| --- | --- | --- | --- | --- |
| `POST` | `/api/uploads` | Autenticada | Faz upload de imagem (`jpg`, `jpeg`, `png`, `webp`, até 5 MB) e retorna URL relativa | `201`, `400`, `401`, `415` |

---

## 7. Estratégia de Testes Automatizados

Projeto `tests/Ranks.Api.Tests` com **xUnit**:

1. **Testes Unitários (`Unit/`)**:
   - **Normalização e Slugs**: acentos, espaços múltiplos, maiúsculas/minúsculas, caracteres especiais.
   - **Detecção de Similaridade**: títulos parecidos vs. distintos, ordenação por relevância, limite máximo de sugestões.
   - **Motor de Pontuação Bayesiana**:
     - Score relativo $s(p, k)$ para listas de tamanhos diferentes ($k = 2$, $k = 5$, $k = 10$).
     - Suavização bayesiana impedindo que item com 1 voto supere consenso com múltiplos votos.
     - Critérios de desempate (`GlobalScore` -> `VoteCount` -> `AveragePosition` -> `CreatedAt` -> `Id`).
     - Recompactação de posições após remoção de item (mantendo ranking se restar $\ge 2$, removendo se restar $< 2$).

2. **Testes de Integração (`Integration/`)**:
   - Baseados em `WebApplicationFactory<Program>` utilizando banco **SQLite** isolado por teste/classe (em arquivo temporário ou conexão `InMemory` persistente para validar constraints `UNIQUE` e transações reais do SQLite).
   - Cenários obrigatórios:
     - Fluxo completo de Auth: registro, login, acesso protegido (`401` sem token), rotação de Refresh Token, bloqueio de reuso de token revogado e logout.
     - Criação de Rank duplicado na mesma categoria retornando `409 Conflict`, e permissão do mesmo título em categorias diferentes (`201 Created`).
     - Endpoint `check` retornando duplicata exata e sugestões similares.
     - Pool aberto: usuário A cria Rank; usuário B adiciona novos itens; A e B submetem listas parciais de tamanhos diferentes; validação do Ranking Global materializado.
     - Controle total do criador: exclusão de item popular disparando recompactação nas listas de outros usuários, remoção de `UserRanking` que caiu abaixo de 2 itens e recálculo correto de `ParticipantsCount` e `GlobalPosition`.
     - Permissões (`403 Forbidden`) ao tentar editar/excluir Rank, Item ou Comentário de outro usuário.
     - Curtidas idempotentes (`LikesCount` consistente), comentários e upload de imagem válido/inválido (extensão/magic bytes).

---

## 8. Roadmap de Implementação

- **Fase 1 — Fundação & Persistência**:
  - Criar `Ranks.sln`, `src/Ranks.Api` e `tests/Ranks.Api.Tests`.
  - Configurar pacotes NuGet (`Microsoft.EntityFrameworkCore.Sqlite`, `Microsoft.EntityFrameworkCore.Design`, `Microsoft.AspNetCore.Authentication.JwtBearer`, `Microsoft.AspNetCore.OpenApi`, `Scalar.AspNetCore`, `xUnit`).
  - Implementar entidades, `AppDbContext`, configurações Fluent API, índices filtrados e seed das 10 categorias fixas.
  - Gerar Migration inicial e configurar `ProblemDetails` global.

- **Fase 2 — Autenticação & Perfis**:
  - Implementar `AuthService`, `JwtTokenService`, `RefreshToken` (hash SHA-256 e rotação) e `UsersController` (perfil público, listagens e edição de perfil).

- **Fase 3 — Core de Rankings (Ranks, Pool de Itens, Duplicidade e Motor Global)**:
  - Implementar `TextNormalizer` e `SimilarityCalculator`.
  - Implementar CRUD de `Ranks` e `RankItems` (incluindo endpoints `/check` e validação `409`).
  - Implementar `UserRankings` (`my-ranking`), cálculo bayesiano transacional e cascata de exclusão de item.

- **Fase 4 — Engajamento Social & Uploads**:
  - Implementar `RankLikes` (com atualização transacional de `LikesCount`), `RankComments` e `UploadsController` (validação por magic bytes + `wwwroot/uploads`).

- **Fase 5 — Documentação & Cobertura de Testes**:
  - Refinar schemas OpenAPI/Scalar (anotações, exemplos e Bearer Auth no Scalar).
  - Completar suíte de testes unitários e de integração e executar `dotnet test` validando todos os cenários.

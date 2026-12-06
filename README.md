# Ranks

**Ranks** é uma plataforma colaborativa de rankings e listas ordenadas por categoria. Os usuários criam tópicos de ranking (ex.: *Melhores jogos*, *Melhores filmes de ficção científica*), contribuem com itens em uma lista aberta e montam seus próprios rankings pessoais — que se combinam automaticamente em um **Ranking Global da comunidade** com pontuação bayesiana ponderada.

## Para que serve

Em vez de listas estáticas feitas por uma única pessoa, o **Ranks** transforma qualquer tema em um placar vivo e participativo:
- Crie tópicos organizados em **10 categorias fixas** (Livros, Séries, Games, Filmes, Animes, Músicas, Podcasts, HQs/Mangás, Esportes e Comidas).
- Permita que qualquer pessoa adicione itens à lista e vote montando sua própria ordem (Top 2, Top 5, Top 10 ou quantos itens quiser).
- Compare o **Pódio da Comunidade** calculado em tempo real com os rankings individuais de cada participante.

---

## Demonstração

### Pódio e Ranking Global
Visualização do tópico com pódio Top 3 (`#1`, `#2`, `#3`), pontuação global, posição média, contagem de votos e classificação completa da lista.

![Pódio e Ranking Global](docs/images/podio-global.jpg)

### Construtor de Ranking Pessoal
Interface em duas colunas para escolher itens da lista, adicionar novos itens e ordenar o próprio ranking via *drag-and-drop*, setas e notas pessoais.

![Construtor de Ranking Pessoal](docs/images/construtor-ranking.png)

### Rankings da Comunidade
Comparação direta das listas enviadas por diferentes usuários dentro do mesmo tópico.

![Rankings da Comunidade](docs/images/rankings-comunidade.jpg)

---

## Principais Funcionalidades

- **Rankings colaborativos com detecção de similares:** verificação prévia de títulos parecidos e bloqueio de duplicatas na mesma categoria ou lista (`409 Conflict`).
- **Pontuação Bayesiana Materializada:** combina posição relativa normalizada e quantidade de votos na mesma transação, evitando que itens com poucos votos dominem o topo.
- **Engajamento social e perfis:** curtidas idempotentes, comentários com edição/moderação e perfil público com estatísticas (ranks criados, participações e curtidas recebidas).
- **Autenticação e uploads:** JWT Bearer + Refresh Token com rotação e detecção de reuso, além de upload de imagens (`jpg`, `png`, `webp`) validado por extensão e *magic bytes*.

---

## Tecnologias e Estrutura

| Camada | Stack |
| --- | --- |
| **Backend** | `.NET 10` (`ASP.NET Core Web API`), `Entity Framework Core` + `SQLite`, `JWT Bearer`, `ProblemDetails` (RFC 7807), `OpenAPI + Scalar` |
| **Frontend** | `React 19`, `Vite`, `TypeScript`, `Tailwind CSS v3`, `React Router` |
| **Testes** | `xUnit` + `WebApplicationFactory` (SQLite real) e `Vitest` + `Testing Library` |

```text
Ranks.slnx
├── docs/
│   ├── SPEC.md                 # Especificação técnica completa (domínio, regras e contratos REST)
│   └── images/                 # Capturas de tela da aplicação
├── Documentação de Funções/    # Registro de funcionalidades entregues
├── src/
│   ├── Ranks.Api/              # API .NET 10 (Controllers -> Services -> Repositories)
│   └── Ranks.Web/              # Frontend SPA (React + Vite + TypeScript)
└── tests/
    └── Ranks.Api.Tests/        # Testes unitários e de integração do backend
```

---

## Como Rodar Localmente

### Pré-requisitos
- [.NET 10 SDK](https://dotnet.microsoft.com/)
- [Node.js 20+](https://nodejs.org/) (com `npm`)

### 1. Subir o Backend (`http://localhost:5199`)
```bash
dotnet run --project src/Ranks.Api
```
- As *migrations* do SQLite são aplicadas automaticamente ao iniciar.
- Documentação interativa da API (Scalar, em `Development`): `http://localhost:5199/scalar/v1`.
- Em produção, configure uma chave segura via variável de ambiente `Jwt__Key` (mínimo 32 caracteres) ou User Secrets.

### 2. Subir o Frontend (`http://localhost:5173`)
```bash
npm install --prefix src/Ranks.Web
npm run dev --prefix src/Ranks.Web
```
- O Vite faz proxy automático de `/api` e `/uploads` para `http://localhost:5199`.

### 3. Executar os Testes
```bash
# Backend (unitários + integração)
dotnet test tests/Ranks.Api.Tests

# Frontend (unitários)
npm test --prefix src/Ranks.Web
```

---

## Deploy com Docker Compose (VPS + Traefik + PostgreSQL)

O repositório inclui [`docker-compose.yml`](docker-compose.yml) com os serviços `db` (`postgres:17-alpine`), `api` (`.NET 10`) e `frontend` (`React` servido por `Nginx` com proxy de `/api/` e `/uploads/` para a API e roteamento via **Traefik**).

### Variáveis de Ambiente
As variáveis são lidas diretamente do ambiente da VPS (sem necessidade de arquivo `.env`, embora um `.env` local também funcione). Consulte a lista completa em [`.env.example`](.env.example).

**Obrigatórias:**
- `POSTGRES_USER`: usuário do PostgreSQL (evite `;` na senha)
- `POSTGRES_PASSWORD`: senha do PostgreSQL
- `JWT_KEY`: chave de assinatura JWT (mínimo 32 caracteres)
- `APP_DOMAIN`: domínio público configurado no Traefik (ex.: `ranks.seudominio.com`)

**Principais opcionais:** `POSTGRES_DB` (`ranks`), `TRAEFIK_NETWORK` (`traefik`), `TRAEFIK_ENTRYPOINT` (`websecure`), `TRAEFIK_CERT_RESOLVER` (`letsencrypt`).

### Subir os Containers
```bash
docker compose up -d --build
```
- As *migrations* específicas de PostgreSQL são aplicadas automaticamente ao iniciar a API.
- Uploads em `/app/wwwroot/uploads` e dados do PostgreSQL ficam persistidos nos volumes `ranks_uploads` e `ranks_pgdata`.

---

## Documentação Adicional
- [Especificação Técnica (docs/SPEC.md)](docs/SPEC.md)
- [Diretrizes de Engenharia (agentes.md)](agentes.md)

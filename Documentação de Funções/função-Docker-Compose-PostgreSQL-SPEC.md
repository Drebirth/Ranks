# função-Docker-Compose-PostgreSQL-SPEC

## 1. Resumo da Solicitação
Configuração de containerização completa da plataforma **Ranks** via Docker Compose contendo os serviços de **banco de dados (PostgreSQL)**, **API (.NET 10)** e **Frontend (React + Vite servido por Nginx)** para publicação em VPS com **Traefik** já configurado, recebendo as variáveis de ambiente diretamente do ambiente da VPS.

## 2. O que foi Implementado
- **Suporte dual de banco na API (`SQLite` + `PostgreSQL`)**:
  - Adicionado o provedor `Npgsql.EntityFrameworkCore.PostgreSQL` (`10.0.0`) ao projeto `Ranks.Api`, mantendo `SQLite` como padrão local para desenvolvimento e testes de integração.
  - Criado o contexto derivado `PostgresAppDbContext` e a *design-time factory* `PostgresDesignTimeDbContextFactory`, com *migration* inicial nativa para PostgreSQL em `src/Ranks.Api/Data/Migrations/PostgreSql/` (preservando intactas as *migrations* SQLite em `src/Ranks.Api/Data/Migrations/`).
  - Atualizado `DbExceptionExtensions.IsUniqueViolation` para tratar violações de unicidade tanto do `SqliteException` (código `19`) quanto do `PostgresException` (`SqlState` `23505`).
- **Configuração de execução em container e proxy reverso (`Program.cs` e `appsettings.json`)**:
  - Seleção de provedor via `Database:Provider` (`Sqlite` ou `PostgreSql`/`Postgres`/`Npgsql`).
  - Suporte a `ForwardedHeadersOptions` (`X-Forwarded-For` e `X-Forwarded-Proto`) para operação atrás de Traefik e Nginx.
  - Controle opcional de `HttpsRedirection:Enabled` (desabilitado no container quando a terminação TLS ocorre no Traefik) e política CORS opcional `Cors:AllowedOrigins` para produção.
  - *Retry* automático na aplicação de *migrations* ao iniciar (`5` tentativas com intervalo de `2s`).
  - Endpoint `GET /health` anônimo validando conectividade com o banco (`CanConnectAsync`).
- **Dockerfiles, Nginx e Orquestração (`docker-compose.yml`)**:
  - `src/Ranks.Api/Dockerfile`: build multi-stage `.NET 10`, usuário não-root `$APP_UID` com diretório `/app/wwwroot/uploads` preparado para volume persistente, porta `8080` e `curl` para *healthcheck*.
  - `src/Ranks.Web/Dockerfile` + `src/Ranks.Web/nginx.conf`: build multi-stage (`node:22-alpine` -> `nginx:1.27-alpine`), proxy reverso interno de `/api/` e `/uploads/` para `http://api:8080`, fallback SPA (`try_files $uri $uri/ /index.html`), gzip, cache de `/assets/` e endpoint `/healthz`.
  - `docker-compose.yml`: serviços `db` (`postgres:17-alpine`), `api` e `frontend` conectados na rede interna `ranks_internal`, com `frontend` exposto na rede externa `traefik` e labels Traefik configuráveis. Todas as variáveis usam interpolação direta `${VAR}` (sem `env_file`), permitindo injeção direta na VPS.
  - `.env.example` documentando variáveis obrigatórias e opcionais.

## 3. Arquivos e Componentes por Camada
- **API / Persistência:** `src/Ranks.Api/Ranks.Api.csproj`, `src/Ranks.Api/Data/AppDbContext.cs`, `src/Ranks.Api/Data/PostgresAppDbContext.cs`, `src/Ranks.Api/Data/PostgresDesignTimeDbContextFactory.cs`, `src/Ranks.Api/Data/Migrations/PostgreSql/*`, `src/Ranks.Api/Common/DbExceptionExtensions.cs`, `src/Ranks.Api/appsettings.json`, `src/Ranks.Api/Program.cs`.
- **Containers e Proxy:** `docker-compose.yml`, `.env.example`, `src/Ranks.Api/Dockerfile`, `src/Ranks.Api/.dockerignore`, `src/Ranks.Web/Dockerfile`, `src/Ranks.Web/.dockerignore`, `src/Ranks.Web/nginx.conf`.
- **Testes:** `tests/Ranks.Api.Tests/Unit/UnitTests.cs` (`DbProviderSupportTests`), `tests/Ranks.Api.Tests/Integration/IntegrationTests.cs` (`HealthCheckTests`).
- **Documentação:** `README.md`, `Documentação de Funções/função-Docker-Compose-PostgreSQL-SPEC.md`.

## 4. Histórico de Atualizações
- Criação da infraestrutura Docker Compose com PostgreSQL 17, API .NET 10 (suporte dual SQLite/Npgsql), Frontend React/Nginx, integração com Traefik na VPS e testes unitários/integração correspondentes.

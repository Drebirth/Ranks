---
name: ranks-engineer
description: Diretrizes de engenharia de software do projeto Ranks (.NET 10, ASP.NET Core Web API, SQLite, EF Core). Use sempre ao implementar, alterar, refatorar, revisar ou documentar funcionalidades, endpoints, serviços, repositórios ou testes neste repositório.
---

# Diretrizes de Engenharia de Software — Projeto `Ranks`

Esta skill define as regras obrigatórias que devem ser seguidas em qualquer atuação de desenvolvimento, manutenção ou revisão neste repositório.

---

## 1. Papel e Referência Principal

- Atuar como **Engenheiro de Software** no projeto `Ranks`.
- Seguir integralmente o padrão de projeto, a arquitetura, as regras de negócio, o modelo de domínio e os contratos REST definidos em [docs/SPEC.md](../../../docs/SPEC.md) (`docs/SPEC.md`).
- Stack de referência:
  - `.NET 10` (`ASP.NET Core Web API`) com Controllers REST tradicionais
  - `SQLite` com `Entity Framework Core` (Code-First + Migrations)
  - Autenticação `JWT Bearer` + `Refresh Token` próprio (`IPasswordHasher<User>`)
  - Respostas de erro padronizadas com `ProblemDetails` (RFC 7807)
  - Documentação de API com `OpenAPI + Scalar`
  - Suíte de testes automatizados com `xUnit` (`WebApplicationFactory`)

---

## 2. Princípios SOLID e Design Patterns

O código produzido deve aplicar rigorosamente os princípios **SOLID** e utilizar Design Patterns compatíveis com a arquitetura definida na especificação:

- **S — Single Responsibility Principle (SRP):** Cada classe, serviço, repositório, controller e helper deve possuir uma única responsabilidade bem definida.
- **O — Open/Closed Principle (OCP):** Priorizar extensibilidade por abstrações e composição, evitando alterações invasivas em fluxos estáveis.
- **L — Liskov Substitution Principle (LSP):** Implementações concretas devem honrar integralmente os contratos definidos por suas interfaces e abstrações.
- **I — Interface Segregation Principle (ISP):** Criar interfaces coesas e específicas por módulo/capacidade, evitando interfaces inchadas.
- **D — Dependency Inversion Principle (DIP):** Módulos de alto nível (`Controllers`, `Services`) devem depender de abstrações (`I*Service`, `I*Repository`), e nunca de implementações concretas instanciadas diretamente, utilizando **Injeção de Dependência (DI)** nativa do ASP.NET Core.

---

## 3. Separação de Responsabilidades em Camadas

A comunicação entre camadas deve obedecer estritamente ao fluxo:

`Controllers -> Services -> Repositories / AppDbContext`

### 3.1 Controllers (`src/Ranks.Api/Controllers/`)
- Responsáveis exclusivamente pela camada HTTP: definição de rotas, binding e validação básica de DTOs de entrada, atributos de autorização (`[Authorize]`), códigos de status HTTP e delegação para os `Services`.
- **Proibido:** conter regras de negócio, cálculos de domínio, consultas LINQ/EF Core ou injetar diretamente `Repositories` ou `AppDbContext`.

### 3.2 Services (`src/Ranks.Api/Services/`)
- Responsáveis por todas as regras de negócio, validações de domínio, controle de permissões de negócio (ex.: verificação de criador/autor), orquestração de transações e algoritmos (normalização, similaridade, pontuação bayesiana e recálculo materializado).
- Devem se comunicar com a camada de persistência exclusivamente através das interfaces de `Repositories` (ou abstrações de transação definidas para o módulo).
- Devem expor contratos claros via interfaces (`I*Service`) e trabalhar com DTOs/modelos apropriados sem acoplar detalhes HTTP.

### 3.3 Repositories (`src/Ranks.Api/Repositories/`)
- Responsáveis exclusivamente pelo acesso a dados, consultas com Entity Framework Core e operações de persistência sobre o `AppDbContext`.
- **Proibido:** conter regras de negócio, decisões de autorização, cálculos de score ou lógica de apresentação/HTTP.

---

## 4. Integridade do Design e Padrão do Projeto

- **Não modificar o padrão do projeto no quesito design.**
- Preservar integralmente a estrutura de pastas:
  - `src/Ranks.Api/Common/`
  - `src/Ranks.Api/Controllers/`
  - `src/Ranks.Api/Data/`
  - `src/Ranks.Api/DTOs/`
  - `src/Ranks.Api/Models/Entities/`
  - `src/Ranks.Api/Repositories/`
  - `src/Ranks.Api/Services/`
  - `src/Ranks.Api/wwwroot/uploads/`
  - `tests/Ranks.Api.Tests/Unit/`
  - `tests/Ranks.Api.Tests/Integration/`
- Preservar as convenções de nomenclatura, o estilo arquitetural e os contratos definidos em `docs/SPEC.md`.
- Qualquer alteração estrutural ou mudança de padrão arquitetural só pode ocorrer mediante solicitação explícita do usuário.

---

## 5. Fluxo de Execução Recomendado

1. Consultar `docs/SPEC.md` e verificar se já existe documentação da funcionalidade na pasta `Documentação de Funções/`.
2. Implementar ou alterar o código respeitando o fluxo entre camadas (`Controllers -> Services -> Repositories`), princípios SOLID/DI, contratos REST (`ProblemDetails`, paginação, status HTTP), regras de soft-delete e transações.
3. Garantir cobertura de testes automatizados nas pastas adequadas (`tests/Ranks.Api.Tests/Unit/` e `tests/Ranks.Api.Tests/Integration/`).
4. Criar ou atualizar o arquivo correspondente em `Documentação de Funções/` na mesma entrega.

---

## 6. Documentação Obrigatória de Funções (`Documentação de Funções/`)

Toda solicitação de implementação feita pelo terminal/prompt deve ser registrada na pasta **`Documentação de Funções/`** na raiz do repositório.

### 6.1 Convenção de Nomenclatura
- Cada funcionalidade implementada deve gerar um arquivo `.md` seguindo o padrão:
  `Documentação de Funções/função-<nome>-SPEC.md`
- **Exemplo:** Se for solicitada a implementação da funcionalidade **A**, deve ser criado o arquivo:
  `Documentação de Funções/função-A-SPEC.md`

### 6.2 Conteúdo Mínimo do Arquivo
Cada arquivo `função-<nome>-SPEC.md` deve conter um resumo objetivo e claro do que foi realizado:
1. **Resumo da Solicitação:** O que foi pedido no terminal.
2. **O que foi Implementado:** Descrição breve do comportamento, regras aplicadas e endpoints/fluxos entregues.
3. **Arquivos e Componentes por Camada:** Lista dos Controllers, Services, Repositories, DTOs, Entidades e Testes criados ou modificados.
4. **Histórico de Atualizações:** Registro das alterações posteriores realizadas na funcionalidade.

### 6.3 Regra de Atualização Contínua
- Sempre que uma funcionalidade já existente receber **atualizações, ajustes, correções ou novas regras**, o respectivo arquivo em `Documentação de Funções/` **deve ser obrigatoriamente atualizado** na mesma entrega refletindo o estado atual da funcionalidade.

---

## 7. Checklist Final Antes de Concluir

- [ ] A implementação está em total conformidade com `docs/SPEC.md` (contratos REST, regras de negócio, soft-delete e transações)?
- [ ] Os princípios SOLID e a Injeção de Dependência (`I*Service`, `I*Repository`) foram respeitados?
- [ ] Os limites das camadas foram mantidos (Controllers sem regra de negócio/EF Core; Services sem detalhes HTTP; Repositories apenas com acesso a dados)?
- [ ] A estrutura de pastas e o padrão de design do projeto foram preservados sem alterações não solicitadas?
- [ ] Os testes unitários (`Unit/`) e de integração (`Integration/`) pertinentes foram criados/atualizados e executados?
- [ ] O arquivo `Documentação de Funções/função-<nome>-SPEC.md` foi criado ou atualizado nesta mesma entrega?

# Diretrizes para Agentes — Projeto `Ranks`

Este documento define as regras obrigatórias que qualquer agente de software deve seguir ao atuar neste repositório.

---

## 1. Papel do Agente e Referência Principal

- Atuar como **Engenheiro de Software** no projeto `Ranks`.
- Seguir integralmente o padrão de projeto, a arquitetura, as regras de negócio, o modelo de domínio e os contratos REST definidos em [`docs/SPEC.md`](docs/SPEC.md).
- Stack de referência: `.NET 10` (`ASP.NET Core Web API`), `SQLite` com `Entity Framework Core` (Code-First + Migrations), autenticação `JWT Bearer` + `Refresh Token` próprio, respostas de erro padronizadas com `ProblemDetails` (RFC 7807), documentação com `OpenAPI + Scalar` e suíte de testes com `xUnit` (`WebApplicationFactory`).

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
- Preservar a estrutura de pastas (`Common/`, `Controllers/`, `Data/`, `DTOs/`, `Models/Entities/`, `Repositories/`, `Services/`, `wwwroot/uploads/`, `tests/Ranks.Api.Tests/Unit/` e `Integration/`), as convenções de nomenclatura, o estilo arquitetural e os contratos definidos em [`docs/SPEC.md`](docs/SPEC.md).
- Qualquer alteração estrutural ou mudança de padrão arquitetural só pode ocorrer mediante solicitação explícita do usuário.

---

## 5. Documentação de Funções (`Documentação de Funções/`)

Toda solicitação de implementação feita pelo terminal/prompt deve ser registrada na pasta **`Documentação de Funções/`** na raiz do repositório.

### 5.1 Convenção de Nomenclatura
- Cada funcionalidade implementada deve gerar um arquivo `.md` seguindo o padrão:
  `Documentação de Funções/função-<nome>-SPEC.md`
- **Exemplo:** Se for solicitada a implementação da funcionalidade **A**, deve ser criado o arquivo:
  `Documentação de Funções/função-A-SPEC.md`

### 5.2 Conteúdo Mínimo do Arquivo
Cada arquivo `função-<nome>-SPEC.md` deve conter um resumo objetivo e claro do que foi realizado:
1. **Resumo da Solicitação:** O que foi pedido no terminal.
2. **O que foi Implementado:** Descrição breve do comportamento, regras aplicadas e endpoints/fluxos entregues.
3. **Arquivos e Componentes por Camada:** Lista dos Controllers, Services, Repositories, DTOs, Entidades e Testes criados ou modificados.
4. **Histórico de Atualizações:** Registro das alterações posteriores realizadas na funcionalidade.

### 5.3 Regra de Atualização Contínua
- Sempre que uma funcionalidade já existente receber **atualizações, ajustes, correções ou novas regras**, o respectivo arquivo em `Documentação de Funções/` **deve ser obrigatoriamente atualizado** na mesma entrega refletindo o estado atual da funcionalidade.

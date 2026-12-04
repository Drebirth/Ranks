# função-Auth-Perfis-Categorias-SPEC

## 1. Resumo da Solicitação
"Implemente o @[docs]" — Fase 2 (Autenticação & Perfis) e categorias fixas.

## 2. O que foi Implementado
- `POST /api/auth/register|login|refresh|logout`, `GET /api/auth/me`.
- JWT HMAC-SHA256 (15 min; claims `sub`, `unique_name`, `email`, `jti`). Refresh token aleatório de 64 bytes (Base64Url), guardado como SHA-256, validade 7 dias, **rotação** a cada refresh e **detecção de reuso** (revoga todos os ativos e retorna 401).
- Login por email ou username; senha com `IPasswordHasher<User>`; duplicidade de username/email retorna 409.
- `GET /api/users/{username}`, `/ranks`, `/participations`, `PUT /api/users/me` (DisplayName nulo mantém; Bio/AvatarUrl substituídos, vazio limpa).
- `GET /api/categories` (com contagem de ranks ativos) e `/{slug}`.

## 3. Arquivos e Componentes por Camada
- **Controllers:** `AuthController`, `UsersController`, `CategoriesController`.
- **Services:** `AuthService`, `JwtTokenService`, `UserService`, `CategoryService`.
- **Repositories:** `UserRepository`, `RefreshTokenRepository`, `CategoryRepository`.
- **DTOs:** `Dtos.cs`, `Mappings.cs`.
- **Testes:** `Integration/AuthFlowTests`, `PermissionsAndEngagementTests.Perfil_Categorias_Busca_ERanksDoUsuario`.

## 4. Histórico de Atualizações
- Entrega inicial.

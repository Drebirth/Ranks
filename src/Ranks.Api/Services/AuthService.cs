using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using Ranks.Api.Common;
using Ranks.Api.DTOs;
using Ranks.Api.Models.Entities;
using Ranks.Api.Repositories;

namespace Ranks.Api.Services;

public sealed record AccessTokenResult(string Token, DateTime ExpiresAt);

public sealed record RefreshTokenResult(string Token, string Hash, DateTime ExpiresAt);

public interface IJwtTokenService
{
    AccessTokenResult CreateAccessToken(User user);
    RefreshTokenResult GenerateRefreshToken();
    string HashToken(string token);
}

public sealed class JwtTokenService(IOptions<JwtOptions> options) : IJwtTokenService
{
    private readonly JwtOptions _options = options.Value;

    public AccessTokenResult CreateAccessToken(User user)
    {
        var expires = DateTime.UtcNow.AddMinutes(_options.AccessTokenMinutes);
        var descriptor = new SecurityTokenDescriptor
        {
            Subject = new ClaimsIdentity(
            [
                new Claim("sub", user.Id.ToString()),
                new Claim("unique_name", user.Username),
                new Claim("email", user.Email),
                new Claim("jti", Guid.NewGuid().ToString())
            ]),
            Issuer = _options.Issuer,
            Audience = _options.Audience,
            Expires = expires,
            SigningCredentials = new SigningCredentials(
                new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_options.Key)), SecurityAlgorithms.HmacSha256)
        };

        return new AccessTokenResult(new JsonWebTokenHandler().CreateToken(descriptor), expires);
    }

    public RefreshTokenResult GenerateRefreshToken()
    {
        var raw = Base64UrlEncoder.Encode(RandomNumberGenerator.GetBytes(64));
        return new RefreshTokenResult(raw, HashToken(raw), DateTime.UtcNow.AddDays(_options.RefreshTokenDays));
    }

    public string HashToken(string token) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token))).ToLowerInvariant();
}

public interface IAuthService
{
    Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken ct = default);
    Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct = default);
    Task<AuthResponse> RefreshAsync(string refreshToken, CancellationToken ct = default);
    Task LogoutAsync(Guid userId, string refreshToken, CancellationToken ct = default);
    Task<UserResponse> GetMeAsync(Guid userId, CancellationToken ct = default);
}

public sealed class AuthService(
    IUserRepository users,
    IRefreshTokenRepository refreshTokens,
    IUnitOfWork uow,
    IJwtTokenService jwt,
    IPasswordHasher<User> hasher) : IAuthService
{
    public async Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken ct = default)
    {
        var username = request.Username.Trim();
        var normalizedUsername = TextNormalizer.NormalizeIdentifier(username);
        var normalizedEmail = TextNormalizer.NormalizeIdentifier(request.Email);

        var (usernameTaken, emailTaken) = await users.CheckTakenAsync(normalizedUsername, normalizedEmail, ct);
        if (usernameTaken) throw new ConflictException("Username já está em uso.");
        if (emailTaken) throw new ConflictException("Email já está em uso.");

        var now = DateTime.UtcNow;
        var user = new User
        {
            Id = Guid.NewGuid(),
            Username = username,
            NormalizedUsername = normalizedUsername,
            Email = request.Email.Trim(),
            NormalizedEmail = normalizedEmail,
            DisplayName = string.IsNullOrWhiteSpace(request.DisplayName) ? username : request.DisplayName.Trim(),
            CreatedAt = now,
            UpdatedAt = now
        };
        user.PasswordHash = hasher.HashPassword(user, request.Password);
        users.Add(user);

        try
        {
            await uow.SaveChangesAsync(ct);
        }
        catch (DbUpdateException ex) when (ex.IsUniqueViolation())
        {
            throw new ConflictException("Username ou email já está em uso.");
        }

        return await IssueTokensAsync(user, ct);
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct = default)
    {
        var user = await users.GetByLoginAsync(TextNormalizer.NormalizeIdentifier(request.Login), ct)
                   ?? throw new UnauthorizedAppException("Credenciais inválidas.");

        var result = hasher.VerifyHashedPassword(user, user.PasswordHash, request.Password);
        if (result == PasswordVerificationResult.Failed)
            throw new UnauthorizedAppException("Credenciais inválidas.");

        return await IssueTokensAsync(user, ct);
    }

    public async Task<AuthResponse> RefreshAsync(string refreshToken, CancellationToken ct = default)
    {
        var current = await refreshTokens.GetByHashAsync(jwt.HashToken(refreshToken), ct)
                      ?? throw new UnauthorizedAppException("Refresh token inválido.");

        var now = DateTime.UtcNow;
        if (current.RevokedAt is not null)
        {
            // Detecção de reuso: revoga todos os tokens ativos do usuário.
            await refreshTokens.RevokeAllActiveAsync(current.UserId, now, ct);
            await uow.SaveChangesAsync(ct);
            throw new UnauthorizedAppException("Refresh token reutilizado. Faça login novamente.");
        }

        if (current.ExpiresAt <= now) throw new UnauthorizedAppException("Refresh token expirado.");

        var user = await users.GetByIdAsync(current.UserId, ct)
                   ?? throw new UnauthorizedAppException("Usuário não encontrado.");

        var next = jwt.GenerateRefreshToken();
        var nextEntity = new RefreshToken
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            TokenHash = next.Hash,
            ExpiresAt = next.ExpiresAt,
            CreatedAt = now
        };
        current.RevokedAt = now;
        current.ReplacedByTokenId = nextEntity.Id;
        refreshTokens.Add(nextEntity);
        await uow.SaveChangesAsync(ct);

        var access = jwt.CreateAccessToken(user);
        return new AuthResponse(access.Token, access.ExpiresAt, next.Token, next.ExpiresAt, user.ToResponse());
    }

    public async Task LogoutAsync(Guid userId, string refreshToken, CancellationToken ct = default)
    {
        var token = await refreshTokens.GetByHashAsync(jwt.HashToken(refreshToken), ct);
        if (token is null || token.UserId != userId || token.RevokedAt is not null) return;

        token.RevokedAt = DateTime.UtcNow;
        await uow.SaveChangesAsync(ct);
    }

    public async Task<UserResponse> GetMeAsync(Guid userId, CancellationToken ct = default)
    {
        var user = await users.GetByIdAsync(userId, ct) ?? throw new UnauthorizedAppException("Usuário não encontrado.");
        return user.ToResponse();
    }

    private async Task<AuthResponse> IssueTokensAsync(User user, CancellationToken ct)
    {
        var refresh = jwt.GenerateRefreshToken();
        refreshTokens.Add(new RefreshToken
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            TokenHash = refresh.Hash,
            ExpiresAt = refresh.ExpiresAt,
            CreatedAt = DateTime.UtcNow
        });
        await uow.SaveChangesAsync(ct);

        var access = jwt.CreateAccessToken(user);
        return new AuthResponse(access.Token, access.ExpiresAt, refresh.Token, refresh.ExpiresAt, user.ToResponse());
    }
}

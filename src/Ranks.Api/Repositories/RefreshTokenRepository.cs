using Microsoft.EntityFrameworkCore;
using Ranks.Api.Data;
using Ranks.Api.Models.Entities;

namespace Ranks.Api.Repositories;

public interface IRefreshTokenRepository
{
    Task<RefreshToken?> GetByHashAsync(string tokenHash, CancellationToken ct = default);
    Task RevokeAllActiveAsync(Guid userId, DateTime now, CancellationToken ct = default);
    void Add(RefreshToken token);
}

public sealed class RefreshTokenRepository(AppDbContext db) : IRefreshTokenRepository
{
    public Task<RefreshToken?> GetByHashAsync(string tokenHash, CancellationToken ct = default) =>
        db.RefreshTokens.FirstOrDefaultAsync(t => t.TokenHash == tokenHash, ct);

    public async Task RevokeAllActiveAsync(Guid userId, DateTime now, CancellationToken ct = default)
    {
        var active = await db.RefreshTokens.Where(t => t.UserId == userId && t.RevokedAt == null).ToListAsync(ct);
        foreach (var token in active) token.RevokedAt = now;
    }

    public void Add(RefreshToken token) => db.RefreshTokens.Add(token);
}

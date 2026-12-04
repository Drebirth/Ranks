using Microsoft.EntityFrameworkCore;
using Ranks.Api.Data;
using Ranks.Api.Models.Entities;

namespace Ranks.Api.Repositories;

public interface IUnitOfWork
{
    Task<int> SaveChangesAsync(CancellationToken ct = default);

    /// <summary>Executa a ação dentro de uma transação explícita (commit/rollback automáticos).</summary>
    Task<T> ExecuteInTransactionAsync<T>(Func<Task<T>> action, CancellationToken ct = default);
}

public sealed class UnitOfWork(AppDbContext db) : IUnitOfWork
{
    public Task<int> SaveChangesAsync(CancellationToken ct = default) => db.SaveChangesAsync(ct);

    public async Task<T> ExecuteInTransactionAsync<T>(Func<Task<T>> action, CancellationToken ct = default)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        try
        {
            var result = await action();
            await tx.CommitAsync(ct);
            return result;
        }
        catch
        {
            await tx.RollbackAsync(CancellationToken.None);
            db.ChangeTracker.Clear();
            throw;
        }
    }
}

public sealed record UserStats(int RanksCreated, int Participations, int LikesReceived);

public interface IUserRepository
{
    Task<User?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<User?> GetByNormalizedUsernameAsync(string normalizedUsername, CancellationToken ct = default);
    Task<User?> GetByLoginAsync(string normalizedLogin, CancellationToken ct = default);
    Task<(bool UsernameTaken, bool EmailTaken)> CheckTakenAsync(string normalizedUsername, string normalizedEmail, CancellationToken ct = default);
    Task<UserStats> GetStatsAsync(Guid userId, CancellationToken ct = default);
    void Add(User user);
}

public sealed class UserRepository(AppDbContext db) : IUserRepository
{
    public Task<User?> GetByIdAsync(Guid id, CancellationToken ct = default) =>
        db.Users.FirstOrDefaultAsync(u => u.Id == id, ct);

    public Task<User?> GetByNormalizedUsernameAsync(string normalizedUsername, CancellationToken ct = default) =>
        db.Users.FirstOrDefaultAsync(u => u.NormalizedUsername == normalizedUsername, ct);

    public Task<User?> GetByLoginAsync(string normalizedLogin, CancellationToken ct = default) =>
        db.Users.FirstOrDefaultAsync(u => u.NormalizedUsername == normalizedLogin || u.NormalizedEmail == normalizedLogin, ct);

    public async Task<(bool UsernameTaken, bool EmailTaken)> CheckTakenAsync(string normalizedUsername, string normalizedEmail, CancellationToken ct = default)
    {
        var usernameTaken = await db.Users.AnyAsync(u => u.NormalizedUsername == normalizedUsername, ct);
        var emailTaken = await db.Users.AnyAsync(u => u.NormalizedEmail == normalizedEmail, ct);
        return (usernameTaken, emailTaken);
    }

    public async Task<UserStats> GetStatsAsync(Guid userId, CancellationToken ct = default)
    {
        var ranksCreated = await db.Ranks.CountAsync(r => r.CreatorId == userId, ct);
        var participations = await db.UserRankings.CountAsync(ur => ur.UserId == userId, ct);
        var likes = await db.Ranks.Where(r => r.CreatorId == userId).SumAsync(r => (int?)r.LikesCount, ct) ?? 0;
        return new UserStats(ranksCreated, participations, likes);
    }

    public void Add(User user) => db.Users.Add(user);
}

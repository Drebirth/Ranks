using Microsoft.EntityFrameworkCore;
using Ranks.Api.Data;
using Ranks.Api.Models.Entities;

namespace Ranks.Api.Repositories;

public interface IUserRankingRepository
{
    /// <summary>Ranking pessoal rastreado (com Entries) para escrita.</summary>
    Task<UserRanking?> GetTrackedAsync(Guid rankId, Guid userId, CancellationToken ct = default);
    Task<UserRanking?> GetDetailedByUserIdAsync(Guid rankId, Guid userId, CancellationToken ct = default);
    Task<UserRanking?> GetDetailedByUsernameAsync(Guid rankId, string normalizedUsername, CancellationToken ct = default);
    Task<(IReadOnlyList<UserRanking> Items, int Total)> ListByRankAsync(Guid rankId, int page, int pageSize, CancellationToken ct = default);
    Task<List<UserRanking>> GetAllByRankAsync(Guid rankId, CancellationToken ct = default);
    Task<List<UserRanking>> GetTrackedContainingItemAsync(Guid itemId, CancellationToken ct = default);
    void Add(UserRanking ranking);
    void Remove(UserRanking ranking);
    void RemoveEntries(IEnumerable<UserRankingEntry> entries);
    void AddEntries(IEnumerable<UserRankingEntry> entries);
}

public sealed class UserRankingRepository(AppDbContext db) : IUserRankingRepository
{
    private IQueryable<UserRanking> Detailed() =>
        db.UserRankings.AsNoTracking().Include(ur => ur.User).Include(ur => ur.Entries).ThenInclude(e => e.RankItem);

    public Task<UserRanking?> GetTrackedAsync(Guid rankId, Guid userId, CancellationToken ct = default) =>
        db.UserRankings.Include(ur => ur.Entries).FirstOrDefaultAsync(ur => ur.RankId == rankId && ur.UserId == userId, ct);

    public Task<UserRanking?> GetDetailedByUserIdAsync(Guid rankId, Guid userId, CancellationToken ct = default) =>
        Detailed().FirstOrDefaultAsync(ur => ur.RankId == rankId && ur.UserId == userId, ct);

    public Task<UserRanking?> GetDetailedByUsernameAsync(Guid rankId, string normalizedUsername, CancellationToken ct = default) =>
        Detailed().FirstOrDefaultAsync(ur => ur.RankId == rankId && ur.User!.NormalizedUsername == normalizedUsername, ct);

    public async Task<(IReadOnlyList<UserRanking> Items, int Total)> ListByRankAsync(Guid rankId, int page, int pageSize, CancellationToken ct = default)
    {
        var query = Detailed().Where(ur => ur.RankId == rankId).OrderByDescending(ur => ur.UpdatedAt);
        var total = await query.CountAsync(ct);
        var items = await query.Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
        return (items, total);
    }

    public Task<List<UserRanking>> GetAllByRankAsync(Guid rankId, CancellationToken ct = default) =>
        db.UserRankings.AsNoTracking().Include(ur => ur.Entries).Where(ur => ur.RankId == rankId).ToListAsync(ct);

    public Task<List<UserRanking>> GetTrackedContainingItemAsync(Guid itemId, CancellationToken ct = default) =>
        db.UserRankings.Include(ur => ur.Entries).Where(ur => ur.Entries.Any(e => e.RankItemId == itemId)).ToListAsync(ct);

    public void Add(UserRanking ranking) => db.UserRankings.Add(ranking);
    public void Remove(UserRanking ranking) => db.UserRankings.Remove(ranking);
    public void RemoveEntries(IEnumerable<UserRankingEntry> entries) => db.UserRankingEntries.RemoveRange(entries);
    public void AddEntries(IEnumerable<UserRankingEntry> entries) => db.UserRankingEntries.AddRange(entries);
}

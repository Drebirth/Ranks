using Microsoft.EntityFrameworkCore;
using Ranks.Api.Common;
using Ranks.Api.Data;
using Ranks.Api.Models.Entities;

namespace Ranks.Api.Repositories;

public enum RankItemSort { Global, Recent }

public interface IRankItemRepository
{
    Task<RankItem?> GetByIdAsync(Guid rankId, Guid itemId, CancellationToken ct = default);
    Task<RankItem?> GetExactAsync(Guid rankId, string normalizedTitle, Guid? excludeId = null, CancellationToken ct = default);
    Task<IReadOnlyList<SimilarityCandidate>> GetCandidatesAsync(Guid rankId, CancellationToken ct = default);
    Task<(IReadOnlyList<RankItem> Items, int Total)> ListAsync(Guid rankId, string? normalizedSearch, RankItemSort sort, int page, int pageSize, CancellationToken ct = default);
    Task<List<RankItem>> GetAllActiveAsync(Guid rankId, CancellationToken ct = default);
    Task<List<RankItem>> GetByIdsAsync(Guid rankId, IReadOnlyCollection<Guid> ids, CancellationToken ct = default);
    void Add(RankItem item);
}

public sealed class RankItemRepository(AppDbContext db) : IRankItemRepository
{
    public Task<RankItem?> GetByIdAsync(Guid rankId, Guid itemId, CancellationToken ct = default) =>
        db.RankItems.Include(i => i.Creator).FirstOrDefaultAsync(i => i.RankId == rankId && i.Id == itemId, ct);

    public Task<RankItem?> GetExactAsync(Guid rankId, string normalizedTitle, Guid? excludeId = null, CancellationToken ct = default) =>
        db.RankItems.AsNoTracking().FirstOrDefaultAsync(
            i => i.RankId == rankId && i.NormalizedTitle == normalizedTitle && (excludeId == null || i.Id != excludeId), ct);

    public async Task<IReadOnlyList<SimilarityCandidate>> GetCandidatesAsync(Guid rankId, CancellationToken ct = default)
    {
        var rows = await db.RankItems.AsNoTracking().Where(i => i.RankId == rankId)
            .Select(i => new { i.Id, i.Title, i.NormalizedTitle }).ToListAsync(ct);
        return rows.Select(i => new SimilarityCandidate(i.Id, i.Title, null, i.NormalizedTitle)).ToList();
    }

    public async Task<(IReadOnlyList<RankItem> Items, int Total)> ListAsync(
        Guid rankId, string? normalizedSearch, RankItemSort sort, int page, int pageSize, CancellationToken ct = default)
    {
        var query = db.RankItems.AsNoTracking().Include(i => i.Creator).Where(i => i.RankId == rankId);
        if (!string.IsNullOrEmpty(normalizedSearch)) query = query.Where(i => i.NormalizedTitle.Contains(normalizedSearch));

        var ordered = sort == RankItemSort.Recent
            ? query.OrderByDescending(i => i.CreatedAt)
            : query.OrderBy(i => i.GlobalPosition == null).ThenBy(i => i.GlobalPosition).ThenBy(i => i.CreatedAt).ThenBy(i => i.Id);

        var total = await ordered.CountAsync(ct);
        var items = await ordered.Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
        return (items, total);
    }

    public Task<List<RankItem>> GetAllActiveAsync(Guid rankId, CancellationToken ct = default) =>
        db.RankItems.Where(i => i.RankId == rankId).ToListAsync(ct);

    public Task<List<RankItem>> GetByIdsAsync(Guid rankId, IReadOnlyCollection<Guid> ids, CancellationToken ct = default) =>
        db.RankItems.AsNoTracking().Where(i => i.RankId == rankId && ids.Contains(i.Id)).ToListAsync(ct);

    public void Add(RankItem item) => db.RankItems.Add(item);
}

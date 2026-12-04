using Microsoft.EntityFrameworkCore;
using Ranks.Api.Common;
using Ranks.Api.Data;
using Ranks.Api.Models.Entities;

namespace Ranks.Api.Repositories;

public sealed record RankListEntry(Rank Rank, int ItemsCount);

public enum RankSort { Recent, Popular, MostLiked }

public interface IRankRepository
{
    Task<Rank?> GetByIdAsync(Guid id, bool track = false, CancellationToken ct = default);
    Task<Rank?> GetBySlugAsync(string categorySlug, string rankSlug, CancellationToken ct = default);
    Task<Rank?> GetExactAsync(int categoryId, string normalizedTitle, Guid? excludeId = null, CancellationToken ct = default);
    Task<bool> SlugExistsAsync(int categoryId, string slug, Guid? excludeId = null, CancellationToken ct = default);
    Task<IReadOnlyList<SimilarityCandidate>> GetCandidatesAsync(int categoryId, CancellationToken ct = default);
    Task<int> CountItemsAsync(Guid rankId, CancellationToken ct = default);
    Task<(IReadOnlyList<RankListEntry> Items, int Total)> SearchAsync(string? categorySlug, string? normalizedSearch, RankSort sort, int page, int pageSize, CancellationToken ct = default);
    Task<(IReadOnlyList<RankListEntry> Items, int Total)> ListByCreatorAsync(Guid userId, int page, int pageSize, CancellationToken ct = default);
    Task<(IReadOnlyList<RankListEntry> Items, int Total)> ListParticipationsAsync(Guid userId, int page, int pageSize, CancellationToken ct = default);
    void Add(Rank rank);
}

public sealed class RankRepository(AppDbContext db) : IRankRepository
{
    public Task<Rank?> GetByIdAsync(Guid id, bool track = false, CancellationToken ct = default)
    {
        var query = db.Ranks.Include(r => r.Category).Include(r => r.Creator).AsQueryable();
        if (!track) query = query.AsNoTracking();
        return query.FirstOrDefaultAsync(r => r.Id == id, ct);
    }

    public Task<Rank?> GetBySlugAsync(string categorySlug, string rankSlug, CancellationToken ct = default) =>
        db.Ranks.AsNoTracking().Include(r => r.Category).Include(r => r.Creator)
            .FirstOrDefaultAsync(r => r.Category!.Slug == categorySlug && r.Slug == rankSlug, ct);

    public Task<Rank?> GetExactAsync(int categoryId, string normalizedTitle, Guid? excludeId = null, CancellationToken ct = default) =>
        db.Ranks.AsNoTracking().FirstOrDefaultAsync(
            r => r.CategoryId == categoryId && r.NormalizedTitle == normalizedTitle && (excludeId == null || r.Id != excludeId), ct);

    public Task<bool> SlugExistsAsync(int categoryId, string slug, Guid? excludeId = null, CancellationToken ct = default) =>
        db.Ranks.AnyAsync(r => r.CategoryId == categoryId && r.Slug == slug && (excludeId == null || r.Id != excludeId), ct);

    public async Task<IReadOnlyList<SimilarityCandidate>> GetCandidatesAsync(int categoryId, CancellationToken ct = default)
    {
        var rows = await db.Ranks.AsNoTracking().Where(r => r.CategoryId == categoryId)
            .Select(r => new { r.Id, r.Title, r.Slug, r.NormalizedTitle }).ToListAsync(ct);
        return rows.Select(r => new SimilarityCandidate(r.Id, r.Title, r.Slug, r.NormalizedTitle)).ToList();
    }

    public Task<int> CountItemsAsync(Guid rankId, CancellationToken ct = default) =>
        db.RankItems.CountAsync(i => i.RankId == rankId, ct);

    public async Task<(IReadOnlyList<RankListEntry> Items, int Total)> SearchAsync(
        string? categorySlug, string? normalizedSearch, RankSort sort, int page, int pageSize, CancellationToken ct = default)
    {
        var query = db.Ranks.AsNoTracking().AsQueryable();
        if (!string.IsNullOrEmpty(categorySlug)) query = query.Where(r => r.Category!.Slug == categorySlug);
        if (!string.IsNullOrEmpty(normalizedSearch)) query = query.Where(r => r.NormalizedTitle.Contains(normalizedSearch));

        query = sort switch
        {
            RankSort.Popular => query.OrderByDescending(r => r.ParticipantsCount).ThenByDescending(r => r.CreatedAt),
            RankSort.MostLiked => query.OrderByDescending(r => r.LikesCount).ThenByDescending(r => r.CreatedAt),
            _ => query.OrderByDescending(r => r.CreatedAt)
        };

        return await ToPageAsync(query, page, pageSize, ct);
    }

    public async Task<(IReadOnlyList<RankListEntry> Items, int Total)> ListByCreatorAsync(Guid userId, int page, int pageSize, CancellationToken ct = default)
    {
        var query = db.Ranks.AsNoTracking().Where(r => r.CreatorId == userId).OrderByDescending(r => r.CreatedAt);
        return await ToPageAsync(query, page, pageSize, ct);
    }

    public async Task<(IReadOnlyList<RankListEntry> Items, int Total)> ListParticipationsAsync(Guid userId, int page, int pageSize, CancellationToken ct = default)
    {
        var query = db.Ranks.AsNoTracking()
            .Where(r => r.UserRankings.Any(ur => ur.UserId == userId))
            .OrderByDescending(r => r.UserRankings.Where(ur => ur.UserId == userId).Max(ur => ur.UpdatedAt));
        return await ToPageAsync(query, page, pageSize, ct);
    }

    public void Add(Rank rank) => db.Ranks.Add(rank);

    private static async Task<(IReadOnlyList<RankListEntry>, int)> ToPageAsync(IQueryable<Rank> ordered, int page, int pageSize, CancellationToken ct)
    {
        var total = await ordered.CountAsync(ct);
        var rows = await ordered
            .Skip((page - 1) * pageSize).Take(pageSize)
            .Include(r => r.Category).Include(r => r.Creator)
            .Select(r => new { Rank = r, ItemsCount = r.Items.Count() })
            .ToListAsync(ct);
        return (rows.Select(x => new RankListEntry(x.Rank, x.ItemsCount)).ToList(), total);
    }
}

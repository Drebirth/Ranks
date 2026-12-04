using Microsoft.EntityFrameworkCore;
using Ranks.Api.Data;
using Ranks.Api.Models.Entities;

namespace Ranks.Api.Repositories;

public sealed record CategoryWithCount(Category Category, int RanksCount);

public interface ICategoryRepository
{
    Task<IReadOnlyList<CategoryWithCount>> ListWithCountsAsync(CancellationToken ct = default);
    Task<CategoryWithCount?> GetBySlugAsync(string slug, CancellationToken ct = default);
    Task<bool> ExistsAsync(int id, CancellationToken ct = default);
}

public sealed class CategoryRepository(AppDbContext db) : ICategoryRepository
{
    public async Task<IReadOnlyList<CategoryWithCount>> ListWithCountsAsync(CancellationToken ct = default)
    {
        var rows = await db.Categories.AsNoTracking()
            .OrderBy(c => c.DisplayOrder)
            .Select(c => new { Category = c, Count = c.Ranks.Count() })
            .ToListAsync(ct);
        return rows.Select(r => new CategoryWithCount(r.Category, r.Count)).ToList();
    }

    public async Task<CategoryWithCount?> GetBySlugAsync(string slug, CancellationToken ct = default)
    {
        var row = await db.Categories.AsNoTracking()
            .Where(c => c.Slug == slug)
            .Select(c => new { Category = c, Count = c.Ranks.Count() })
            .FirstOrDefaultAsync(ct);
        return row is null ? null : new CategoryWithCount(row.Category, row.Count);
    }

    public Task<bool> ExistsAsync(int id, CancellationToken ct = default) =>
        db.Categories.AnyAsync(c => c.Id == id, ct);
}

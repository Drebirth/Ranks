using Microsoft.EntityFrameworkCore;
using Ranks.Api.Data;
using Ranks.Api.Models.Entities;

namespace Ranks.Api.Repositories;

public interface IRankLikeRepository
{
    Task<RankLike?> FindAsync(Guid rankId, Guid userId, CancellationToken ct = default);
    Task<bool> ExistsAsync(Guid rankId, Guid userId, CancellationToken ct = default);
    Task<int> CountAsync(Guid rankId, CancellationToken ct = default);
    void Add(RankLike like);
    void Remove(RankLike like);
}

public sealed class RankLikeRepository(AppDbContext db) : IRankLikeRepository
{
    public Task<RankLike?> FindAsync(Guid rankId, Guid userId, CancellationToken ct = default) =>
        db.RankLikes.FirstOrDefaultAsync(l => l.RankId == rankId && l.UserId == userId, ct);

    public Task<bool> ExistsAsync(Guid rankId, Guid userId, CancellationToken ct = default) =>
        db.RankLikes.AnyAsync(l => l.RankId == rankId && l.UserId == userId, ct);

    public Task<int> CountAsync(Guid rankId, CancellationToken ct = default) =>
        db.RankLikes.CountAsync(l => l.RankId == rankId, ct);

    public void Add(RankLike like) => db.RankLikes.Add(like);
    public void Remove(RankLike like) => db.RankLikes.Remove(like);
}

public interface IRankCommentRepository
{
    Task<RankComment?> GetByIdAsync(Guid rankId, Guid commentId, CancellationToken ct = default);
    Task<(IReadOnlyList<RankComment> Items, int Total)> ListAsync(Guid rankId, int page, int pageSize, CancellationToken ct = default);
    void Add(RankComment comment);
}

public sealed class RankCommentRepository(AppDbContext db) : IRankCommentRepository
{
    public Task<RankComment?> GetByIdAsync(Guid rankId, Guid commentId, CancellationToken ct = default) =>
        db.RankComments.Include(c => c.User).FirstOrDefaultAsync(c => c.RankId == rankId && c.Id == commentId, ct);

    public async Task<(IReadOnlyList<RankComment> Items, int Total)> ListAsync(Guid rankId, int page, int pageSize, CancellationToken ct = default)
    {
        var query = db.RankComments.AsNoTracking().Include(c => c.User)
            .Where(c => c.RankId == rankId).OrderByDescending(c => c.CreatedAt);
        var total = await query.CountAsync(ct);
        var items = await query.Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
        return (items, total);
    }

    public void Add(RankComment comment) => db.RankComments.Add(comment);
}

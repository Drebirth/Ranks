using Microsoft.EntityFrameworkCore;
using Ranks.Api.Common;
using Ranks.Api.DTOs;
using Ranks.Api.Models.Entities;
using Ranks.Api.Repositories;

namespace Ranks.Api.Services;

public interface IRankLikeService
{
    Task<LikeResponse> LikeAsync(Guid userId, Guid rankId, CancellationToken ct = default);
    Task<LikeResponse> UnlikeAsync(Guid userId, Guid rankId, CancellationToken ct = default);
}

public sealed class RankLikeService(IRankRepository ranks, IRankLikeRepository likes, IUnitOfWork uow) : IRankLikeService
{
    public Task<LikeResponse> LikeAsync(Guid userId, Guid rankId, CancellationToken ct = default) =>
        ApplyAsync(userId, rankId, add: true, ct);

    public Task<LikeResponse> UnlikeAsync(Guid userId, Guid rankId, CancellationToken ct = default) =>
        ApplyAsync(userId, rankId, add: false, ct);

    private async Task<LikeResponse> ApplyAsync(Guid userId, Guid rankId, bool add, CancellationToken ct)
    {
        if (await ranks.GetByIdAsync(rankId, false, ct) is null) throw new NotFoundException("Rank não encontrado.");

        try
        {
            await uow.ExecuteInTransactionAsync(async () =>
            {
                var existing = await likes.FindAsync(rankId, userId, ct);
                if (add && existing is null)
                    likes.Add(new RankLike { RankId = rankId, UserId = userId, CreatedAt = DateTime.UtcNow });
                else if (!add && existing is not null)
                    likes.Remove(existing);
                await uow.SaveChangesAsync(ct);

                var rank = await ranks.GetByIdAsync(rankId, true, ct);
                if (rank is not null)
                {
                    rank.LikesCount = await likes.CountAsync(rankId, ct);
                    await uow.SaveChangesAsync(ct);
                }
                return true;
            }, ct);
        }
        catch (DbUpdateException ex) when (ex.IsUniqueViolation())
        {
            // Curtida concorrente já registrada: operação idempotente.
        }

        var refreshed = await ranks.GetByIdAsync(rankId, false, ct) ?? throw new NotFoundException("Rank não encontrado.");
        return new LikeResponse(refreshed.LikesCount, await likes.ExistsAsync(rankId, userId, ct));
    }
}

public interface IRankCommentService
{
    Task<PagedResponse<CommentResponse>> ListAsync(Guid rankId, int? page, int? pageSize, CancellationToken ct = default);
    Task<CommentResponse> CreateAsync(Guid userId, Guid rankId, CommentRequest request, CancellationToken ct = default);
    Task<CommentResponse> UpdateAsync(Guid userId, Guid rankId, Guid commentId, CommentRequest request, CancellationToken ct = default);
    Task DeleteAsync(Guid userId, Guid rankId, Guid commentId, CancellationToken ct = default);
}

public sealed class RankCommentService(IRankRepository ranks, IRankCommentRepository comments, IUserRepository users, IUnitOfWork uow) : IRankCommentService
{
    public async Task<PagedResponse<CommentResponse>> ListAsync(Guid rankId, int? page, int? pageSize, CancellationToken ct = default)
    {
        await EnsureRankAsync(rankId, ct);
        var (p, s) = Pagination.Normalize(page, pageSize);
        var (list, total) = await comments.ListAsync(rankId, p, s, ct);
        return PagedResponse<CommentResponse>.Create(list.Select(c => c.ToResponse()).ToList(), p, s, total);
    }

    public async Task<CommentResponse> CreateAsync(Guid userId, Guid rankId, CommentRequest request, CancellationToken ct = default)
    {
        await EnsureRankAsync(rankId, ct);
        var content = ValidateContent(request.Content);
        var user = await users.GetByIdAsync(userId, ct) ?? throw new UnauthorizedAppException("Usuário não encontrado.");

        var now = DateTime.UtcNow;
        var comment = new RankComment
        {
            Id = Guid.NewGuid(), RankId = rankId, UserId = userId, Content = content, CreatedAt = now, UpdatedAt = now, User = user
        };
        comments.Add(comment);
        await uow.SaveChangesAsync(ct);
        return comment.ToResponse();
    }

    public async Task<CommentResponse> UpdateAsync(Guid userId, Guid rankId, Guid commentId, CommentRequest request, CancellationToken ct = default)
    {
        await EnsureRankAsync(rankId, ct);
        var comment = await comments.GetByIdAsync(rankId, commentId, ct) ?? throw new NotFoundException("Comentário não encontrado.");
        if (comment.UserId != userId) throw new ForbiddenException("Apenas o autor pode editar o comentário.");

        comment.Content = ValidateContent(request.Content);
        comment.UpdatedAt = DateTime.UtcNow;
        await uow.SaveChangesAsync(ct);
        return comment.ToResponse();
    }

    public async Task DeleteAsync(Guid userId, Guid rankId, Guid commentId, CancellationToken ct = default)
    {
        var rank = await ranks.GetByIdAsync(rankId, false, ct) ?? throw new NotFoundException("Rank não encontrado.");
        var comment = await comments.GetByIdAsync(rankId, commentId, ct) ?? throw new NotFoundException("Comentário não encontrado.");
        if (comment.UserId != userId && rank.CreatorId != userId)
            throw new ForbiddenException("Apenas o autor do comentário ou o criador do Rank pode excluí-lo.");

        comment.DeletedAt = DateTime.UtcNow;
        await uow.SaveChangesAsync(ct);
    }

    private static string ValidateContent(string content)
    {
        var trimmed = content?.Trim() ?? string.Empty;
        if (trimmed.Length == 0) throw new AppValidationException("content", "O comentário não pode ser vazio.");
        return trimmed;
    }

    private async Task EnsureRankAsync(Guid rankId, CancellationToken ct)
    {
        if (await ranks.GetByIdAsync(rankId, false, ct) is null) throw new NotFoundException("Rank não encontrado.");
    }
}

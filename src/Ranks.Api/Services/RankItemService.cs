using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Ranks.Api.Common;
using Ranks.Api.DTOs;
using Ranks.Api.Models.Entities;
using Ranks.Api.Repositories;

namespace Ranks.Api.Services;

public interface IRankItemService
{
    Task<PagedResponse<RankItemResponse>> ListAsync(Guid rankId, string? search, string? sort, int? page, int? pageSize, CancellationToken ct = default);
    Task<DuplicateCheckResponse> CheckAsync(Guid rankId, string? title, CancellationToken ct = default);
    Task<RankItemResponse> CreateAsync(Guid userId, Guid rankId, CreateRankItemRequest request, CancellationToken ct = default);
    Task<RankItemResponse> UpdateAsync(Guid userId, Guid rankId, Guid itemId, UpdateRankItemRequest request, CancellationToken ct = default);
    Task DeleteAsync(Guid userId, Guid rankId, Guid itemId, CancellationToken ct = default);
}

public sealed class RankItemService(
    IRankRepository ranks,
    IRankItemRepository items,
    IUserRankingRepository userRankings,
    IRankScoringService scoring,
    IUnitOfWork uow,
    IOptions<SimilarityOptions> similarityOptions) : IRankItemService
{
    private readonly SimilarityOptions _similarity = similarityOptions.Value;

    public async Task<PagedResponse<RankItemResponse>> ListAsync(
        Guid rankId, string? search, string? sort, int? page, int? pageSize, CancellationToken ct = default)
    {
        await EnsureRankAsync(rankId, ct);

        var itemSort = (sort?.Trim().ToLowerInvariant()) switch
        {
            null or "" or "global" => RankItemSort.Global,
            "recent" => RankItemSort.Recent,
            _ => throw new AppValidationException("sort", "Valores válidos: global, recent.")
        };

        var (p, s) = Pagination.Normalize(page, pageSize);
        var normalizedSearch = TextNormalizer.Normalize(search);
        var (list, total) = await items.ListAsync(rankId, normalizedSearch.Length == 0 ? null : normalizedSearch, itemSort, p, s, ct);
        return PagedResponse<RankItemResponse>.Create(list.Select(i => i.ToResponse(i.Creator!)).ToList(), p, s, total);
    }

    public async Task<DuplicateCheckResponse> CheckAsync(Guid rankId, string? title, CancellationToken ct = default)
    {
        await EnsureRankAsync(rankId, ct);
        var normalized = TextNormalizer.Normalize(title);
        if (normalized.Length == 0) throw new AppValidationException("title", "Título é obrigatório.");

        var exact = await items.GetExactAsync(rankId, normalized, null, ct);
        var candidates = await items.GetCandidatesAsync(rankId, ct);
        var similar = SimilarityCalculator.FindSimilar(normalized, candidates, _similarity.Threshold, _similarity.MaxResults);

        return new DuplicateCheckResponse(
            exact is not null,
            exact is null ? null : new ResourceSummaryResponse(exact.Id, exact.Title, null),
            similar.Select(m => new SimilarResourceResponse(m.Candidate.Id, m.Candidate.Title, null, Math.Round(m.Score, 4))).ToList());
    }

    public async Task<RankItemResponse> CreateAsync(Guid userId, Guid rankId, CreateRankItemRequest request, CancellationToken ct = default)
    {
        await EnsureRankAsync(rankId, ct);
        var normalized = TextNormalizer.Normalize(request.Title);
        if (normalized.Length == 0) throw new AppValidationException("title", "Título é obrigatório.");

        var existing = await items.GetExactAsync(rankId, normalized, null, ct);
        if (existing is not null) throw Conflict(existing);

        var now = DateTime.UtcNow;
        var item = new RankItem
        {
            Id = Guid.NewGuid(),
            RankId = rankId,
            CreatorId = userId,
            Title = request.Title.Trim(),
            NormalizedTitle = normalized,
            Description = NullIfBlank(request.Description),
            ImageUrl = NullIfBlank(request.ImageUrl),
            CreatedAt = now,
            UpdatedAt = now
        };
        items.Add(item);

        try
        {
            await uow.SaveChangesAsync(ct);
        }
        catch (DbUpdateException ex) when (ex.IsUniqueViolation())
        {
            var winner = await items.GetExactAsync(rankId, normalized, null, ct);
            throw winner is not null ? Conflict(winner) : new ConflictException("Já existe um item com este título no Rank.");
        }

        var created = await items.GetByIdAsync(rankId, item.Id, ct) ?? throw new NotFoundException("Item não encontrado.");
        return created.ToResponse(created.Creator!);
    }

    public async Task<RankItemResponse> UpdateAsync(Guid userId, Guid rankId, Guid itemId, UpdateRankItemRequest request, CancellationToken ct = default)
    {
        await EnsureRankAsync(rankId, ct);
        var item = await items.GetByIdAsync(rankId, itemId, ct) ?? throw new NotFoundException("Item não encontrado.");
        if (item.CreatorId != userId) throw new ForbiddenException("Apenas o criador do item pode editá-lo.");

        var normalized = TextNormalizer.Normalize(request.Title);
        if (normalized.Length == 0) throw new AppValidationException("title", "Título é obrigatório.");

        if (normalized != item.NormalizedTitle)
        {
            var existing = await items.GetExactAsync(rankId, normalized, item.Id, ct);
            if (existing is not null) throw Conflict(existing);
        }

        item.Title = request.Title.Trim();
        item.NormalizedTitle = normalized;
        item.Description = NullIfBlank(request.Description);
        item.ImageUrl = NullIfBlank(request.ImageUrl);
        item.UpdatedAt = DateTime.UtcNow;

        try
        {
            await uow.SaveChangesAsync(ct);
        }
        catch (DbUpdateException ex) when (ex.IsUniqueViolation())
        {
            throw new ConflictException("Já existe um item com este título no Rank.");
        }

        return item.ToResponse(item.Creator!);
    }

    public async Task DeleteAsync(Guid userId, Guid rankId, Guid itemId, CancellationToken ct = default)
    {
        await EnsureRankAsync(rankId, ct);
        var item = await items.GetByIdAsync(rankId, itemId, ct) ?? throw new NotFoundException("Item não encontrado.");
        if (item.CreatorId != userId) throw new ForbiddenException("Apenas o criador do item pode excluí-lo.");

        await uow.ExecuteInTransactionAsync(async () =>
        {
            var now = DateTime.UtcNow;

            // 1. Soft-delete e zera métricas globais.
            item.DeletedAt = now;
            item.UpdatedAt = now;
            item.GlobalPosition = null;
            item.VoteCount = 0;
            item.GlobalScore = 0;
            item.AverageRelativeScore = 0;
            item.AveragePosition = null;

            // 2/3. Remove entries do item e recompacta (ou remove) listas afetadas.
            var affected = await userRankings.GetTrackedContainingItemAsync(itemId, ct);
            var rebuilt = new List<UserRankingEntry>();
            foreach (var ranking in affected)
            {
                var remaining = ranking.Entries.Where(e => e.RankItemId != itemId).OrderBy(e => e.Position).ToList();
                if (remaining.Count < 2)
                {
                    userRankings.Remove(ranking);
                    continue;
                }

                userRankings.RemoveEntries(ranking.Entries.ToList());
                ranking.UpdatedAt = now;
                var position = 1;
                foreach (var entry in remaining)
                {
                    rebuilt.Add(new UserRankingEntry
                    {
                        Id = Guid.NewGuid(),
                        UserRankingId = ranking.Id,
                        RankItemId = entry.RankItemId,
                        Position = position++,
                        Note = entry.Note
                    });
                }
            }

            await uow.SaveChangesAsync(ct); // libera as posições antes de reinserir (índice UNIQUE)
            userRankings.AddEntries(rebuilt);
            await uow.SaveChangesAsync(ct);

            // 4. Recalcula ParticipantsCount e ranking global.
            await scoring.RecalculateAsync(rankId, ct);
            return true;
        }, ct);
    }

    private async Task EnsureRankAsync(Guid rankId, CancellationToken ct)
    {
        if (await ranks.GetByIdAsync(rankId, false, ct) is null) throw new NotFoundException("Rank não encontrado.");
    }

    private static ConflictException Conflict(RankItem existing) =>
        new("Já existe um item com este título no Rank.", existing.Id);

    private static string? NullIfBlank(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}

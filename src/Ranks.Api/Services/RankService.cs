using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Ranks.Api.Common;
using Ranks.Api.DTOs;
using Ranks.Api.Models.Entities;
using Ranks.Api.Repositories;

namespace Ranks.Api.Services;

public interface IRankService
{
    Task<PagedResponse<RankSummaryResponse>> ListAsync(string? categorySlug, string? search, string? sort, int? page, int? pageSize, CancellationToken ct = default);
    Task<DuplicateCheckResponse> CheckAsync(int categoryId, string? title, CancellationToken ct = default);
    Task<RankDetailResponse> GetAsync(Guid rankId, Guid? currentUserId, CancellationToken ct = default);
    Task<RankDetailResponse> GetBySlugAsync(string categorySlug, string rankSlug, Guid? currentUserId, CancellationToken ct = default);
    Task<RankDetailResponse> CreateAsync(Guid userId, CreateRankRequest request, CancellationToken ct = default);
    Task<RankDetailResponse> UpdateAsync(Guid userId, Guid rankId, UpdateRankRequest request, CancellationToken ct = default);
    Task DeleteAsync(Guid userId, Guid rankId, CancellationToken ct = default);
}

public sealed class RankService(
    IRankRepository ranks,
    ICategoryRepository categories,
    IRankLikeRepository likes,
    IUnitOfWork uow,
    IOptions<SimilarityOptions> similarityOptions) : IRankService
{
    private readonly SimilarityOptions _similarity = similarityOptions.Value;

    public async Task<PagedResponse<RankSummaryResponse>> ListAsync(
        string? categorySlug, string? search, string? sort, int? page, int? pageSize, CancellationToken ct = default)
    {
        var rankSort = (sort?.Trim().ToLowerInvariant()) switch
        {
            null or "" or "recent" => RankSort.Recent,
            "popular" => RankSort.Popular,
            "mostliked" => RankSort.MostLiked,
            _ => throw new AppValidationException("sort", "Valores válidos: recent, popular, mostLiked.")
        };

        var (p, s) = Pagination.Normalize(page, pageSize);
        var normalizedSearch = TextNormalizer.Normalize(search);
        var (items, total) = await ranks.SearchAsync(
            string.IsNullOrWhiteSpace(categorySlug) ? null : categorySlug.Trim().ToLowerInvariant(),
            normalizedSearch.Length == 0 ? null : normalizedSearch, rankSort, p, s, ct);

        return PagedResponse<RankSummaryResponse>.Create(items.Select(i => i.ToSummary()).ToList(), p, s, total);
    }

    public async Task<DuplicateCheckResponse> CheckAsync(int categoryId, string? title, CancellationToken ct = default)
    {
        var normalized = TextNormalizer.Normalize(title);
        if (normalized.Length == 0) throw new AppValidationException("title", "Título é obrigatório.");
        if (!await categories.ExistsAsync(categoryId, ct)) throw new AppValidationException("categoryId", "Categoria inexistente.");

        var exact = await ranks.GetExactAsync(categoryId, normalized, null, ct);
        var candidates = await ranks.GetCandidatesAsync(categoryId, ct);
        var similar = SimilarityCalculator.FindSimilar(normalized, candidates, _similarity.Threshold, _similarity.MaxResults);

        return new DuplicateCheckResponse(
            exact is not null,
            exact is null ? null : new ResourceSummaryResponse(exact.Id, exact.Title, exact.Slug),
            similar.Select(m => new SimilarResourceResponse(m.Candidate.Id, m.Candidate.Title, m.Candidate.Slug, Math.Round(m.Score, 4))).ToList());
    }

    public async Task<RankDetailResponse> GetAsync(Guid rankId, Guid? currentUserId, CancellationToken ct = default)
    {
        var rank = await ranks.GetByIdAsync(rankId, false, ct) ?? throw new NotFoundException("Rank não encontrado.");
        return await ToDetailAsync(rank, currentUserId, ct);
    }

    public async Task<RankDetailResponse> GetBySlugAsync(string categorySlug, string rankSlug, Guid? currentUserId, CancellationToken ct = default)
    {
        var rank = await ranks.GetBySlugAsync(categorySlug.ToLowerInvariant(), rankSlug.ToLowerInvariant(), ct)
                   ?? throw new NotFoundException("Rank não encontrado.");
        return await ToDetailAsync(rank, currentUserId, ct);
    }

    public async Task<RankDetailResponse> CreateAsync(Guid userId, CreateRankRequest request, CancellationToken ct = default)
    {
        if (!await categories.ExistsAsync(request.CategoryId, ct)) throw new NotFoundException("Categoria não encontrada.");

        var normalized = TextNormalizer.Normalize(request.Title);
        if (normalized.Length == 0) throw new AppValidationException("title", "Título é obrigatório.");

        var existing = await ranks.GetExactAsync(request.CategoryId, normalized, null, ct);
        if (existing is not null) throw Conflict(existing);

        var now = DateTime.UtcNow;
        var rank = new Rank
        {
            Id = Guid.NewGuid(),
            CategoryId = request.CategoryId,
            CreatorId = userId,
            Title = request.Title.Trim(),
            NormalizedTitle = normalized,
            Slug = await UniqueSlugAsync(request.CategoryId, request.Title, null, ct),
            Description = NullIfBlank(request.Description),
            CoverImageUrl = NullIfBlank(request.CoverImageUrl),
            CreatedAt = now,
            UpdatedAt = now
        };

        var seen = new HashSet<string>(StringComparer.Ordinal);
        foreach (var initial in request.InitialItems ?? [])
        {
            var itemNormalized = TextNormalizer.Normalize(initial.Title);
            if (itemNormalized.Length == 0)
                throw new AppValidationException("initialItems", "Itens iniciais devem ter título.");
            if (!seen.Add(itemNormalized))
                throw new AppValidationException("initialItems", $"Item duplicado entre os itens iniciais: '{initial.Title.Trim()}'.");

            rank.Items.Add(new RankItem
            {
                Id = Guid.NewGuid(),
                CreatorId = userId,
                Title = initial.Title.Trim(),
                NormalizedTitle = itemNormalized,
                Description = NullIfBlank(initial.Description),
                ImageUrl = NullIfBlank(initial.ImageUrl),
                CreatedAt = now,
                UpdatedAt = now
            });
        }

        ranks.Add(rank);
        try
        {
            await uow.SaveChangesAsync(ct);
        }
        catch (DbUpdateException ex) when (ex.IsUniqueViolation())
        {
            var winner = await ranks.GetExactAsync(request.CategoryId, normalized, null, ct);
            if (winner is not null) throw Conflict(winner);
            throw new ConflictException("Já existe um Rank com este título ou slug na categoria.");
        }

        var created = await ranks.GetByIdAsync(rank.Id, false, ct) ?? throw new NotFoundException("Rank não encontrado.");
        return await ToDetailAsync(created, userId, ct);
    }

    public async Task<RankDetailResponse> UpdateAsync(Guid userId, Guid rankId, UpdateRankRequest request, CancellationToken ct = default)
    {
        var rank = await ranks.GetByIdAsync(rankId, true, ct) ?? throw new NotFoundException("Rank não encontrado.");
        if (rank.CreatorId != userId) throw new ForbiddenException("Apenas o criador pode editar o Rank.");

        var normalized = TextNormalizer.Normalize(request.Title);
        if (normalized.Length == 0) throw new AppValidationException("title", "Título é obrigatório.");

        if (normalized != rank.NormalizedTitle)
        {
            var existing = await ranks.GetExactAsync(rank.CategoryId, normalized, rank.Id, ct);
            if (existing is not null) throw Conflict(existing);

            rank.Title = request.Title.Trim();
            rank.NormalizedTitle = normalized;
            rank.Slug = await UniqueSlugAsync(rank.CategoryId, request.Title, rank.Id, ct);
        }
        else
        {
            rank.Title = request.Title.Trim();
        }

        rank.Description = NullIfBlank(request.Description);
        rank.CoverImageUrl = NullIfBlank(request.CoverImageUrl);
        rank.UpdatedAt = DateTime.UtcNow;

        try
        {
            await uow.SaveChangesAsync(ct);
        }
        catch (DbUpdateException ex) when (ex.IsUniqueViolation())
        {
            throw new ConflictException("Já existe um Rank com este título ou slug na categoria.");
        }

        return await ToDetailAsync(rank, userId, ct);
    }

    public async Task DeleteAsync(Guid userId, Guid rankId, CancellationToken ct = default)
    {
        var rank = await ranks.GetByIdAsync(rankId, true, ct) ?? throw new NotFoundException("Rank não encontrado.");
        if (rank.CreatorId != userId) throw new ForbiddenException("Apenas o criador pode excluir o Rank.");

        rank.DeletedAt = DateTime.UtcNow;
        rank.UpdatedAt = rank.DeletedAt.Value;
        await uow.SaveChangesAsync(ct);
    }

    private async Task<RankDetailResponse> ToDetailAsync(Rank rank, Guid? currentUserId, CancellationToken ct)
    {
        var itemsCount = await ranks.CountItemsAsync(rank.Id, ct);
        var liked = currentUserId is not null && await likes.ExistsAsync(rank.Id, currentUserId.Value, ct);
        return rank.ToDetail(itemsCount, liked);
    }

    private async Task<string> UniqueSlugAsync(int categoryId, string title, Guid? excludeId, CancellationToken ct)
    {
        var baseSlug = TextNormalizer.Slugify(title, "rank");
        if (baseSlug.Length > 130) baseSlug = baseSlug[..130].Trim('-');

        var slug = baseSlug;
        for (var i = 2; await ranks.SlugExistsAsync(categoryId, slug, excludeId, ct); i++)
            slug = $"{baseSlug}-{i}";
        return slug;
    }

    private static ConflictException Conflict(Rank existing) =>
        new("Já existe um Rank com este título na categoria.", existing.Id, existing.Slug);

    private static string? NullIfBlank(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}

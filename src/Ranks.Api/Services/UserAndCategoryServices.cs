using Ranks.Api.Common;
using Ranks.Api.DTOs;
using Ranks.Api.Repositories;

namespace Ranks.Api.Services;

public interface IUserService
{
    Task<UserProfileResponse> GetProfileAsync(string username, CancellationToken ct = default);
    Task<PagedResponse<RankSummaryResponse>> GetRanksAsync(string username, int? page, int? pageSize, CancellationToken ct = default);
    Task<PagedResponse<RankSummaryResponse>> GetParticipationsAsync(string username, int? page, int? pageSize, CancellationToken ct = default);
    Task<UserResponse> UpdateMeAsync(Guid userId, UpdateProfileRequest request, CancellationToken ct = default);
}

public sealed class UserService(IUserRepository users, IRankRepository ranks, IUnitOfWork uow) : IUserService
{
    public async Task<UserProfileResponse> GetProfileAsync(string username, CancellationToken ct = default)
    {
        var user = await FindAsync(username, ct);
        var stats = await users.GetStatsAsync(user.Id, ct);
        return new UserProfileResponse(user.Id, user.Username, user.DisplayName, user.Bio, user.AvatarUrl, user.CreatedAt,
            new UserStatsResponse(stats.RanksCreated, stats.Participations, stats.LikesReceived));
    }

    public async Task<PagedResponse<RankSummaryResponse>> GetRanksAsync(string username, int? page, int? pageSize, CancellationToken ct = default)
    {
        var user = await FindAsync(username, ct);
        var (p, s) = Pagination.Normalize(page, pageSize);
        var (items, total) = await ranks.ListByCreatorAsync(user.Id, p, s, ct);
        return PagedResponse<RankSummaryResponse>.Create(items.Select(i => i.ToSummary()).ToList(), p, s, total);
    }

    public async Task<PagedResponse<RankSummaryResponse>> GetParticipationsAsync(string username, int? page, int? pageSize, CancellationToken ct = default)
    {
        var user = await FindAsync(username, ct);
        var (p, s) = Pagination.Normalize(page, pageSize);
        var (items, total) = await ranks.ListParticipationsAsync(user.Id, p, s, ct);
        return PagedResponse<RankSummaryResponse>.Create(items.Select(i => i.ToSummary()).ToList(), p, s, total);
    }

    /// <summary>DisplayName nulo mantém o valor atual; Bio e AvatarUrl são substituídos (vazio/nulo limpa).</summary>
    public async Task<UserResponse> UpdateMeAsync(Guid userId, UpdateProfileRequest request, CancellationToken ct = default)
    {
        var user = await users.GetByIdAsync(userId, ct) ?? throw new NotFoundException("Usuário não encontrado.");

        if (request.DisplayName is not null)
        {
            if (string.IsNullOrWhiteSpace(request.DisplayName))
                throw new AppValidationException("displayName", "DisplayName não pode ser vazio.");
            user.DisplayName = request.DisplayName.Trim();
        }

        user.Bio = string.IsNullOrWhiteSpace(request.Bio) ? null : request.Bio.Trim();
        user.AvatarUrl = string.IsNullOrWhiteSpace(request.AvatarUrl) ? null : request.AvatarUrl.Trim();
        user.UpdatedAt = DateTime.UtcNow;

        await uow.SaveChangesAsync(ct);
        return user.ToResponse();
    }

    private async Task<Models.Entities.User> FindAsync(string username, CancellationToken ct) =>
        await users.GetByNormalizedUsernameAsync(TextNormalizer.NormalizeIdentifier(username), ct)
        ?? throw new NotFoundException("Usuário não encontrado.");
}

public interface ICategoryService
{
    Task<IReadOnlyList<CategoryResponse>> ListAsync(CancellationToken ct = default);
    Task<CategoryResponse> GetBySlugAsync(string slug, CancellationToken ct = default);
}

public sealed class CategoryService(ICategoryRepository categories) : ICategoryService
{
    public async Task<IReadOnlyList<CategoryResponse>> ListAsync(CancellationToken ct = default) =>
        (await categories.ListWithCountsAsync(ct)).Select(c => c.ToResponse()).ToList();

    public async Task<CategoryResponse> GetBySlugAsync(string slug, CancellationToken ct = default) =>
        (await categories.GetBySlugAsync(slug.ToLowerInvariant(), ct) ?? throw new NotFoundException("Categoria não encontrada.")).ToResponse();
}

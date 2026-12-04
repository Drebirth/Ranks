using Microsoft.EntityFrameworkCore;
using Ranks.Api.Common;
using Ranks.Api.DTOs;
using Ranks.Api.Models.Entities;
using Ranks.Api.Repositories;

namespace Ranks.Api.Services;

public interface IUserRankingService
{
    Task<PagedResponse<UserRankingResponse>> ListAsync(Guid rankId, int? page, int? pageSize, CancellationToken ct = default);
    Task<UserRankingResponse> GetByUsernameAsync(Guid rankId, string username, CancellationToken ct = default);
    Task<UserRankingResponse> GetMineAsync(Guid userId, Guid rankId, CancellationToken ct = default);
    Task<UserRankingResponse> UpsertMineAsync(Guid userId, Guid rankId, UpsertMyRankingRequest request, CancellationToken ct = default);
    Task DeleteMineAsync(Guid userId, Guid rankId, CancellationToken ct = default);
}

public sealed class UserRankingService(
    IRankRepository ranks,
    IRankItemRepository items,
    IUserRankingRepository userRankings,
    IRankScoringService scoring,
    IUnitOfWork uow) : IUserRankingService
{
    public const int MinItems = 2;

    public async Task<PagedResponse<UserRankingResponse>> ListAsync(Guid rankId, int? page, int? pageSize, CancellationToken ct = default)
    {
        await EnsureRankAsync(rankId, ct);
        var (p, s) = Pagination.Normalize(page, pageSize);
        var (list, total) = await userRankings.ListByRankAsync(rankId, p, s, ct);
        return PagedResponse<UserRankingResponse>.Create(list.Select(r => r.ToResponse()).ToList(), p, s, total);
    }

    public async Task<UserRankingResponse> GetByUsernameAsync(Guid rankId, string username, CancellationToken ct = default)
    {
        await EnsureRankAsync(rankId, ct);
        var ranking = await userRankings.GetDetailedByUsernameAsync(rankId, TextNormalizer.NormalizeIdentifier(username), ct)
                      ?? throw new NotFoundException("Ranking pessoal não encontrado.");
        return ranking.ToResponse();
    }

    public async Task<UserRankingResponse> GetMineAsync(Guid userId, Guid rankId, CancellationToken ct = default)
    {
        await EnsureRankAsync(rankId, ct);
        var ranking = await userRankings.GetDetailedByUserIdAsync(rankId, userId, ct)
                      ?? throw new NotFoundException("Você ainda não submeteu um ranking para este Rank.");
        return ranking.ToResponse();
    }

    public async Task<UserRankingResponse> UpsertMineAsync(Guid userId, Guid rankId, UpsertMyRankingRequest request, CancellationToken ct = default)
    {
        await EnsureRankAsync(rankId, ct);
        var ordered = ValidateAndOrder(request);

        var ids = ordered.Select(e => e.RankItemId).ToList();
        var found = await items.GetByIdsAsync(rankId, ids, ct);
        if (found.Count != ids.Count)
            throw new AppValidationException("items", "Todos os itens devem pertencer ao Rank e estar ativos.");

        try
        {
            await uow.ExecuteInTransactionAsync(async () =>
            {
                var now = DateTime.UtcNow;
                var ranking = await userRankings.GetTrackedAsync(rankId, userId, ct);

                if (ranking is null)
                {
                    ranking = new UserRanking { Id = Guid.NewGuid(), RankId = rankId, UserId = userId, CreatedAt = now, UpdatedAt = now };
                    userRankings.Add(ranking);
                    await uow.SaveChangesAsync(ct);
                }
                else
                {
                    userRankings.RemoveEntries(ranking.Entries.ToList());
                    ranking.UpdatedAt = now;
                    await uow.SaveChangesAsync(ct); // libera posições/itens antes de reinserir (índices UNIQUE)
                }

                userRankings.AddEntries(ordered.Select(e => new UserRankingEntry
                {
                    Id = Guid.NewGuid(),
                    UserRankingId = ranking.Id,
                    RankItemId = e.RankItemId,
                    Position = e.Position!.Value,
                    Note = string.IsNullOrWhiteSpace(e.Note) ? null : e.Note.Trim()
                }));
                await uow.SaveChangesAsync(ct);

                await scoring.RecalculateAsync(rankId, ct);
                return true;
            }, ct);
        }
        catch (DbUpdateException ex) when (ex.IsUniqueViolation())
        {
            throw new ConflictException("Conflito de concorrência ao salvar o ranking. Tente novamente.");
        }

        return await GetMineAsync(userId, rankId, ct);
    }

    public async Task DeleteMineAsync(Guid userId, Guid rankId, CancellationToken ct = default)
    {
        await EnsureRankAsync(rankId, ct);
        var ranking = await userRankings.GetTrackedAsync(rankId, userId, ct)
                      ?? throw new NotFoundException("Você não possui ranking neste Rank.");

        await uow.ExecuteInTransactionAsync(async () =>
        {
            userRankings.Remove(ranking);
            await uow.SaveChangesAsync(ct);
            await scoring.RecalculateAsync(rankId, ct);
            return true;
        }, ct);
    }

    /// <summary>Valida mínimo, duplicidade e sequência contígua 1..k; retorna entradas ordenadas por posição.</summary>
    internal static IReadOnlyList<RankingEntryRequest> ValidateAndOrder(UpsertMyRankingRequest request)
    {
        var list = request.Items ?? [];
        if (list.Count < MinItems)
            throw new AppValidationException("items", $"O ranking deve conter no mínimo {MinItems} itens.");

        if (list.Select(e => e.RankItemId).Distinct().Count() != list.Count)
            throw new AppValidationException("items", "Não é permitido repetir itens no ranking.");

        var withPosition = list.Count(e => e.Position is not null);
        if (withPosition != 0 && withPosition != list.Count)
            throw new AppValidationException("items", "Informe a posição de todos os itens ou de nenhum (ordem do array).");

        var normalized = withPosition == 0
            ? list.Select((e, idx) => e with { Position = idx + 1 }).ToList()
            : list.OrderBy(e => e.Position).ToList();

        for (var i = 0; i < normalized.Count; i++)
        {
            if (normalized[i].Position != i + 1)
                throw new AppValidationException("items", "As posições devem formar uma sequência contígua 1..k.");
        }

        return normalized;
    }

    private async Task EnsureRankAsync(Guid rankId, CancellationToken ct)
    {
        if (await ranks.GetByIdAsync(rankId, false, ct) is null) throw new NotFoundException("Rank não encontrado.");
    }
}

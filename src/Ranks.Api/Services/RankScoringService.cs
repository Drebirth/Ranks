using Microsoft.Extensions.Options;
using Ranks.Api.Common;
using Ranks.Api.Repositories;

namespace Ranks.Api.Services;

public interface IRankScoringService
{
    /// <summary>Recalcula e persiste o ranking global materializado (deve rodar dentro da transação do chamador).</summary>
    Task RecalculateAsync(Guid rankId, CancellationToken ct = default);
}

public sealed class RankScoringService(
    IRankRepository ranks,
    IRankItemRepository items,
    IUserRankingRepository userRankings,
    IUnitOfWork uow,
    IOptions<ScoringOptions> options) : IRankScoringService
{
    private readonly ScoringOptions _options = options.Value;

    public async Task RecalculateAsync(Guid rankId, CancellationToken ct = default)
    {
        var activeItems = await items.GetAllActiveAsync(rankId, ct);
        var rankings = await userRankings.GetAllByRankAsync(rankId, ct);

        var votesByItem = rankings
            .SelectMany(r => r.Entries.Select(e => (e.RankItemId, Vote: new ItemVote(e.Position, r.Entries.Count))))
            .Where(x => x.Vote.ListSize >= 2)
            .ToLookup(x => x.RankItemId, x => x.Vote);

        var results = RankingEngine.Compute(
            activeItems.Select(i => new ItemScoreInput(i.Id, i.CreatedAt, votesByItem[i.Id].ToList())),
            _options.PriorMean,
            _options.MinVotes).ToDictionary(r => r.Id);

        foreach (var item in activeItems)
        {
            var r = results[item.Id];
            item.GlobalScore = r.GlobalScore;
            item.AverageRelativeScore = r.AverageRelativeScore;
            item.AveragePosition = r.AveragePosition;
            item.VoteCount = r.VoteCount;
            item.GlobalPosition = r.GlobalPosition;
        }

        var rank = await ranks.GetByIdAsync(rankId, true, ct);
        if (rank is not null) rank.ParticipantsCount = rankings.Count;

        await uow.SaveChangesAsync(ct);
    }
}

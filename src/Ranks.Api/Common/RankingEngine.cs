namespace Ranks.Api.Common;

public sealed record ItemVote(int Position, int ListSize);

public sealed record ItemScoreInput(Guid Id, DateTime CreatedAt, IReadOnlyList<ItemVote> Votes);

public sealed record ItemScoreResult(
    Guid Id,
    double GlobalScore,
    double AverageRelativeScore,
    double? AveragePosition,
    int VoteCount,
    int? GlobalPosition);

/// <summary>Motor puro de pontuação: posição relativa + média bayesiana ponderada.</summary>
public static class RankingEngine
{
    public const double DefaultPriorMean = 0.5;
    public const double DefaultMinVotes = 3;

    /// <summary>s(p,k) = (k - p) / (k - 1), para k >= 2.</summary>
    public static double RelativeScore(int position, int listSize)
    {
        if (listSize < 2) throw new ArgumentOutOfRangeException(nameof(listSize), "A lista deve ter ao menos 2 itens.");
        return (double)(listSize - position) / (listSize - 1);
    }

    /// <summary>(v·s̄ + m·C) / (v + m).</summary>
    public static double BayesianScore(int voteCount, double averageRelativeScore, double priorMean, double minVotes) =>
        (voteCount * averageRelativeScore + minVotes * priorMean) / (voteCount + minVotes);

    public static IReadOnlyList<ItemScoreResult> Compute(
        IEnumerable<ItemScoreInput> items,
        double priorMean = DefaultPriorMean,
        double minVotes = DefaultMinVotes)
    {
        var computed = items.Select(i =>
        {
            var v = i.Votes.Count;
            if (v == 0) return (Input: i, Result: new ItemScoreResult(i.Id, 0, 0, null, 0, null));

            var avgRel = i.Votes.Average(x => RelativeScore(x.Position, x.ListSize));
            var avgPos = i.Votes.Average(x => (double)x.Position);
            var score = BayesianScore(v, avgRel, priorMean, minVotes);
            return (Input: i, Result: new ItemScoreResult(i.Id, score, avgRel, avgPos, v, null));
        }).ToList();

        var ranked = computed
            .Where(x => x.Result.VoteCount > 0)
            .OrderByDescending(x => x.Result.GlobalScore)
            .ThenByDescending(x => x.Result.VoteCount)
            .ThenBy(x => x.Result.AveragePosition)
            .ThenBy(x => x.Input.CreatedAt)
            .ThenBy(x => x.Input.Id)
            .Select((x, idx) => x.Result with { GlobalPosition = idx + 1 })
            .ToList();

        var unranked = computed.Where(x => x.Result.VoteCount == 0).Select(x => x.Result);
        return ranked.Concat(unranked).ToList();
    }

    /// <summary>Recompacta posições (1..n) preservando a ordem relativa.</summary>
    public static IReadOnlyList<(Guid Id, int Position)> Compact(IEnumerable<(Guid Id, int Position)> entries) =>
        entries.OrderBy(e => e.Position).Select((e, idx) => (e.Id, idx + 1)).ToList();
}

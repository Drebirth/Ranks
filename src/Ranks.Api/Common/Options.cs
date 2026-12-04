namespace Ranks.Api.Common;

public sealed class JwtOptions
{
    public const string Section = "Jwt";
    public string Key { get; set; } = string.Empty;
    public string Issuer { get; set; } = "Ranks.Api";
    public string Audience { get; set; } = "Ranks.Client";
    public int AccessTokenMinutes { get; set; } = 15;
    public int RefreshTokenDays { get; set; } = 7;
}

public sealed class ScoringOptions
{
    public const string Section = "Scoring";
    public double PriorMean { get; set; } = RankingEngine.DefaultPriorMean;
    public double MinVotes { get; set; } = RankingEngine.DefaultMinVotes;
}

public sealed class SimilarityOptions
{
    public const string Section = "Similarity";
    public double Threshold { get; set; } = SimilarityCalculator.DefaultThreshold;
    public int MaxResults { get; set; } = SimilarityCalculator.DefaultMaxResults;
}

public sealed class UploadOptions
{
    public const string Section = "Uploads";
    public long MaxBytes { get; set; } = 5 * 1024 * 1024;
}

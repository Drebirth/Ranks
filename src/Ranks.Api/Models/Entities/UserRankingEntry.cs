namespace Ranks.Api.Models.Entities;

public class UserRankingEntry
{
    public Guid Id { get; set; }
    public Guid UserRankingId { get; set; }
    public Guid RankItemId { get; set; }
    public int Position { get; set; }
    public string? Note { get; set; }

    public UserRanking? UserRanking { get; set; }
    public RankItem? RankItem { get; set; }
}

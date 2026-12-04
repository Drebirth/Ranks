namespace Ranks.Api.Models.Entities;

public class UserRanking
{
    public Guid Id { get; set; }
    public Guid RankId { get; set; }
    public Guid UserId { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    public Rank? Rank { get; set; }
    public User? User { get; set; }
    public ICollection<UserRankingEntry> Entries { get; set; } = new List<UserRankingEntry>();
}

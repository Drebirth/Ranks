namespace Ranks.Api.Models.Entities;

public class RankLike
{
    public Guid RankId { get; set; }
    public Guid UserId { get; set; }
    public DateTime CreatedAt { get; set; }

    public Rank? Rank { get; set; }
    public User? User { get; set; }
}

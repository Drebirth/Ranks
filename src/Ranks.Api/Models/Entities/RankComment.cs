namespace Ranks.Api.Models.Entities;

public class RankComment
{
    public Guid Id { get; set; }
    public Guid RankId { get; set; }
    public Guid UserId { get; set; }
    public string Content { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public DateTime? DeletedAt { get; set; }

    public Rank? Rank { get; set; }
    public User? User { get; set; }
}

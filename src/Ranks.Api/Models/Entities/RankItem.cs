namespace Ranks.Api.Models.Entities;

public class RankItem
{
    public Guid Id { get; set; }
    public Guid RankId { get; set; }
    public Guid CreatorId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string NormalizedTitle { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? ImageUrl { get; set; }
    public double GlobalScore { get; set; }
    public double AverageRelativeScore { get; set; }
    public double? AveragePosition { get; set; }
    public int VoteCount { get; set; }
    public int? GlobalPosition { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public DateTime? DeletedAt { get; set; }

    public Rank? Rank { get; set; }
    public User? Creator { get; set; }
}

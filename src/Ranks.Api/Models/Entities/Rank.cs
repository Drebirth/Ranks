namespace Ranks.Api.Models.Entities;

public class Rank
{
    public Guid Id { get; set; }
    public int CategoryId { get; set; }
    public Guid CreatorId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string NormalizedTitle { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? CoverImageUrl { get; set; }
    public int LikesCount { get; set; }
    public int ParticipantsCount { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public DateTime? DeletedAt { get; set; }

    public Category? Category { get; set; }
    public User? Creator { get; set; }
    public ICollection<RankItem> Items { get; set; } = new List<RankItem>();
    public ICollection<UserRanking> UserRankings { get; set; } = new List<UserRanking>();
    public ICollection<RankLike> Likes { get; set; } = new List<RankLike>();
    public ICollection<RankComment> Comments { get; set; } = new List<RankComment>();
}

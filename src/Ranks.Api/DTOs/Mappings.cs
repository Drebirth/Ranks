using Ranks.Api.Models.Entities;
using Ranks.Api.Repositories;

namespace Ranks.Api.DTOs;

public static class Mappings
{
    public static UserResponse ToResponse(this User u) =>
        new(u.Id, u.Username, u.Email, u.DisplayName, u.Bio, u.AvatarUrl, u.CreatedAt);

    public static UserSummaryResponse ToSummary(this User u) =>
        new(u.Id, u.Username, u.DisplayName, u.AvatarUrl);

    public static CategoryResponse ToResponse(this CategoryWithCount c) =>
        new(c.Category.Id, c.Category.Name, c.Category.Slug, c.Category.Description, c.Category.DisplayOrder, c.RanksCount);

    public static RankSummaryResponse ToSummary(this RankListEntry e) => e.Rank.ToSummary(e.ItemsCount);

    public static RankSummaryResponse ToSummary(this Rank r, int itemsCount) => new(
        r.Id, r.Title, r.Slug, r.Description, r.CoverImageUrl,
        new CategorySummaryResponse(r.Category!.Id, r.Category.Name, r.Category.Slug),
        r.Creator!.ToSummary(),
        r.LikesCount, r.ParticipantsCount, itemsCount, r.CreatedAt, r.UpdatedAt);

    public static RankDetailResponse ToDetail(this Rank r, int itemsCount, bool liked) => new(
        r.Id, r.Title, r.Slug, r.Description, r.CoverImageUrl,
        new CategorySummaryResponse(r.Category!.Id, r.Category.Name, r.Category.Slug),
        r.Creator!.ToSummary(),
        r.LikesCount, r.ParticipantsCount, itemsCount, liked, r.CreatedAt, r.UpdatedAt);

    public static RankItemResponse ToResponse(this RankItem i, User creator) => new(
        i.Id, i.RankId, i.Title, i.Description, i.ImageUrl, i.GlobalScore, i.AverageRelativeScore,
        i.AveragePosition, i.VoteCount, i.GlobalPosition, creator.ToSummary(), i.CreatedAt, i.UpdatedAt);

    public static UserRankingResponse ToResponse(this UserRanking ur) => new(
        ur.Id, ur.RankId, ur.User!.ToSummary(),
        ur.Entries.OrderBy(e => e.Position)
            .Select(e => new RankingEntryResponse(e.RankItemId, e.RankItem!.Title, e.RankItem.ImageUrl, e.Position, e.Note))
            .ToList(),
        ur.CreatedAt, ur.UpdatedAt);

    public static CommentResponse ToResponse(this RankComment c) =>
        new(c.Id, c.RankId, c.User!.ToSummary(), c.Content, c.CreatedAt, c.UpdatedAt);
}

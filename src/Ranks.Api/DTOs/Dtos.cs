using System.ComponentModel.DataAnnotations;
using Ranks.Api.Common;

namespace Ranks.Api.DTOs;

// ---------- Auth / Users ----------
public sealed record RegisterRequest(
    [Required, StringLength(32, MinimumLength = 3), RegularExpression(@"^[a-zA-Z0-9._-]+$", ErrorMessage = "Username aceita apenas letras, números, '.', '_' e '-'.")] string Username,
    [Required, EmailAddress, StringLength(256)] string Email,
    [Required, StringLength(128, MinimumLength = 8)] string Password,
    [StringLength(60)] string? DisplayName);

public sealed record LoginRequest(
    [Required] string Login,
    [Required] string Password);

public sealed record RefreshRequest([Required] string RefreshToken);

public sealed record LogoutRequest([Required] string RefreshToken);

public sealed record UserResponse(Guid Id, string Username, string Email, string DisplayName, string? Bio, string? AvatarUrl, DateTime CreatedAt);

public sealed record UserSummaryResponse(Guid Id, string Username, string DisplayName, string? AvatarUrl);

public sealed record AuthResponse(
    string AccessToken,
    DateTime AccessTokenExpiresAt,
    string RefreshToken,
    DateTime RefreshTokenExpiresAt,
    UserResponse User);

public sealed record UserStatsResponse(int RanksCreated, int Participations, int LikesReceived);

public sealed record UserProfileResponse(
    Guid Id, string Username, string DisplayName, string? Bio, string? AvatarUrl, DateTime CreatedAt, UserStatsResponse Stats);

public sealed record UpdateProfileRequest(
    [StringLength(60, MinimumLength = 1)] string? DisplayName,
    [StringLength(300)] string? Bio,
    [StringLength(500), ImageUrl] string? AvatarUrl);

// ---------- Categories ----------
public sealed record CategoryResponse(int Id, string Name, string Slug, string? Description, int DisplayOrder, int RanksCount);

// ---------- Ranks ----------
public sealed record CategorySummaryResponse(int Id, string Name, string Slug);

public sealed record RankSummaryResponse(
    Guid Id,
    string Title,
    string Slug,
    string? Description,
    string? CoverImageUrl,
    CategorySummaryResponse Category,
    UserSummaryResponse Creator,
    int LikesCount,
    int ParticipantsCount,
    int ItemsCount,
    DateTime CreatedAt,
    DateTime UpdatedAt);

public sealed record RankDetailResponse(
    Guid Id,
    string Title,
    string Slug,
    string? Description,
    string? CoverImageUrl,
    CategorySummaryResponse Category,
    UserSummaryResponse Creator,
    int LikesCount,
    int ParticipantsCount,
    int ItemsCount,
    bool LikedByCurrentUser,
    DateTime CreatedAt,
    DateTime UpdatedAt);

public sealed record CreateRankItemRequest(
    [Required, StringLength(120, MinimumLength = 1)] string Title,
    [StringLength(500)] string? Description,
    [StringLength(500), ImageUrl] string? ImageUrl);

public sealed record CreateRankRequest(
    [Range(1, int.MaxValue)] int CategoryId,
    [Required, StringLength(120, MinimumLength = 1)] string Title,
    [StringLength(1000)] string? Description,
    [StringLength(500), ImageUrl] string? CoverImageUrl,
    List<CreateRankItemRequest>? InitialItems);

public sealed record UpdateRankRequest(
    [Required, StringLength(120, MinimumLength = 1)] string Title,
    [StringLength(1000)] string? Description,
    [StringLength(500), ImageUrl] string? CoverImageUrl);

public sealed record ResourceSummaryResponse(Guid Id, string Title, string? Slug);

public sealed record SimilarResourceResponse(Guid Id, string Title, string? Slug, double Score);

public sealed record DuplicateCheckResponse(
    bool ExactMatchExists,
    ResourceSummaryResponse? ExactMatch,
    IReadOnlyList<SimilarResourceResponse> SimilarItems);

// ---------- Rank Items ----------
public sealed record RankItemResponse(
    Guid Id,
    Guid RankId,
    string Title,
    string? Description,
    string? ImageUrl,
    double GlobalScore,
    double AverageRelativeScore,
    double? AveragePosition,
    int VoteCount,
    int? GlobalPosition,
    UserSummaryResponse Creator,
    DateTime CreatedAt,
    DateTime UpdatedAt);

public sealed record UpdateRankItemRequest(
    [Required, StringLength(120, MinimumLength = 1)] string Title,
    [StringLength(500)] string? Description,
    [StringLength(500), ImageUrl] string? ImageUrl);

// ---------- User Rankings ----------
public sealed record RankingEntryRequest(
    Guid RankItemId,
    int? Position,
    [StringLength(280)] string? Note);

public sealed record UpsertMyRankingRequest([Required] List<RankingEntryRequest> Items);

public sealed record RankingEntryResponse(Guid RankItemId, string Title, string? ImageUrl, int Position, string? Note);

public sealed record UserRankingResponse(
    Guid Id,
    Guid RankId,
    UserSummaryResponse User,
    IReadOnlyList<RankingEntryResponse> Items,
    DateTime CreatedAt,
    DateTime UpdatedAt);

// ---------- Likes & Comments ----------
public sealed record LikeResponse(int LikesCount, bool LikedByCurrentUser);

public sealed record CommentRequest([Required, StringLength(1000, MinimumLength = 1)] string Content);

public sealed record CommentResponse(
    Guid Id, Guid RankId, UserSummaryResponse User, string Content, DateTime CreatedAt, DateTime UpdatedAt);

// ---------- Uploads ----------
public sealed record UploadResponse(string Url, string FileName, long SizeBytes, string ContentType);


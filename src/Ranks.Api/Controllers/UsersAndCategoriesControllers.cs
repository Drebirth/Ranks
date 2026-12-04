using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Ranks.Api.Common;
using Ranks.Api.DTOs;
using Ranks.Api.Services;

namespace Ranks.Api.Controllers;

[ApiController]
[Route("api/users")]
public class UsersController(IUserService users) : ControllerBase
{
    [HttpGet("{username}")]
    public async Task<ActionResult<UserProfileResponse>> GetProfile(string username, CancellationToken ct) =>
        Ok(await users.GetProfileAsync(username, ct));

    [HttpGet("{username}/ranks")]
    public async Task<ActionResult<PagedResponse<RankSummaryResponse>>> GetRanks(
        string username, [FromQuery] int? page, [FromQuery] int? pageSize, CancellationToken ct) =>
        Ok(await users.GetRanksAsync(username, page, pageSize, ct));

    [HttpGet("{username}/participations")]
    public async Task<ActionResult<PagedResponse<RankSummaryResponse>>> GetParticipations(
        string username, [FromQuery] int? page, [FromQuery] int? pageSize, CancellationToken ct) =>
        Ok(await users.GetParticipationsAsync(username, page, pageSize, ct));

    [HttpPut("me")]
    [Authorize]
    public async Task<ActionResult<UserResponse>> UpdateMe(UpdateProfileRequest request, CancellationToken ct) =>
        Ok(await users.UpdateMeAsync(User.GetUserId(), request, ct));
}

[ApiController]
[Route("api/categories")]
public class CategoriesController(ICategoryService categories) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<CategoryResponse>>> List(CancellationToken ct) =>
        Ok(await categories.ListAsync(ct));

    [HttpGet("{slug}")]
    public async Task<ActionResult<CategoryResponse>> Get(string slug, CancellationToken ct) =>
        Ok(await categories.GetBySlugAsync(slug, ct));
}

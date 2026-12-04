using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Ranks.Api.Common;
using Ranks.Api.DTOs;
using Ranks.Api.Services;

namespace Ranks.Api.Controllers;

[ApiController]
[Route("api/ranks")]
public class RanksController(IRankService ranks) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<PagedResponse<RankSummaryResponse>>> List(
        [FromQuery] string? categorySlug, [FromQuery] string? search, [FromQuery] string? sort,
        [FromQuery] int? page, [FromQuery] int? pageSize, CancellationToken ct) =>
        Ok(await ranks.ListAsync(categorySlug, search, sort, page, pageSize, ct));

    [HttpGet("check")]
    public async Task<ActionResult<DuplicateCheckResponse>> Check(
        [FromQuery] int categoryId, [FromQuery] string? title, CancellationToken ct) =>
        Ok(await ranks.CheckAsync(categoryId, title, ct));

    [HttpGet("{rankId:guid}")]
    public async Task<ActionResult<RankDetailResponse>> Get(Guid rankId, CancellationToken ct) =>
        Ok(await ranks.GetAsync(rankId, User.TryGetUserId(), ct));

    [HttpGet("by-slug/{categorySlug}/{rankSlug}")]
    public async Task<ActionResult<RankDetailResponse>> GetBySlug(string categorySlug, string rankSlug, CancellationToken ct) =>
        Ok(await ranks.GetBySlugAsync(categorySlug, rankSlug, User.TryGetUserId(), ct));

    [HttpPost]
    [Authorize]
    public async Task<IActionResult> Create(CreateRankRequest request, CancellationToken ct)
    {
        var created = await ranks.CreateAsync(User.GetUserId(), request, ct);
        return CreatedAtAction(nameof(Get), new { rankId = created.Id }, created);
    }

    [HttpPut("{rankId:guid}")]
    [Authorize]
    public async Task<ActionResult<RankDetailResponse>> Update(Guid rankId, UpdateRankRequest request, CancellationToken ct) =>
        Ok(await ranks.UpdateAsync(User.GetUserId(), rankId, request, ct));

    [HttpDelete("{rankId:guid}")]
    [Authorize]
    public async Task<IActionResult> Delete(Guid rankId, CancellationToken ct)
    {
        await ranks.DeleteAsync(User.GetUserId(), rankId, ct);
        return NoContent();
    }
}

[ApiController]
[Route("api/ranks/{rankId:guid}/items")]
public class RankItemsController(IRankItemService items) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<PagedResponse<RankItemResponse>>> List(
        Guid rankId, [FromQuery] string? search, [FromQuery] string? sort,
        [FromQuery] int? page, [FromQuery] int? pageSize, CancellationToken ct) =>
        Ok(await items.ListAsync(rankId, search, sort, page, pageSize, ct));

    [HttpGet("check")]
    public async Task<ActionResult<DuplicateCheckResponse>> Check(Guid rankId, [FromQuery] string? title, CancellationToken ct) =>
        Ok(await items.CheckAsync(rankId, title, ct));

    [HttpPost]
    [Authorize]
    public async Task<IActionResult> Create(Guid rankId, CreateRankItemRequest request, CancellationToken ct)
    {
        var created = await items.CreateAsync(User.GetUserId(), rankId, request, ct);
        return Created($"/api/ranks/{rankId}/items/{created.Id}", created);
    }

    [HttpPut("{itemId:guid}")]
    [Authorize]
    public async Task<ActionResult<RankItemResponse>> Update(Guid rankId, Guid itemId, UpdateRankItemRequest request, CancellationToken ct) =>
        Ok(await items.UpdateAsync(User.GetUserId(), rankId, itemId, request, ct));

    [HttpDelete("{itemId:guid}")]
    [Authorize]
    public async Task<IActionResult> Delete(Guid rankId, Guid itemId, CancellationToken ct)
    {
        await items.DeleteAsync(User.GetUserId(), rankId, itemId, ct);
        return NoContent();
    }
}

[ApiController]
[Route("api/ranks/{rankId:guid}")]
public class UserRankingsController(IUserRankingService rankings) : ControllerBase
{
    [HttpGet("rankings")]
    public async Task<ActionResult<PagedResponse<UserRankingResponse>>> List(
        Guid rankId, [FromQuery] int? page, [FromQuery] int? pageSize, CancellationToken ct) =>
        Ok(await rankings.ListAsync(rankId, page, pageSize, ct));

    [HttpGet("rankings/{username}")]
    public async Task<ActionResult<UserRankingResponse>> GetByUsername(Guid rankId, string username, CancellationToken ct) =>
        Ok(await rankings.GetByUsernameAsync(rankId, username, ct));

    [HttpGet("my-ranking")]
    [Authorize]
    public async Task<ActionResult<UserRankingResponse>> GetMine(Guid rankId, CancellationToken ct) =>
        Ok(await rankings.GetMineAsync(User.GetUserId(), rankId, ct));

    [HttpPut("my-ranking")]
    [Authorize]
    public async Task<ActionResult<UserRankingResponse>> UpsertMine(Guid rankId, UpsertMyRankingRequest request, CancellationToken ct) =>
        Ok(await rankings.UpsertMineAsync(User.GetUserId(), rankId, request, ct));

    [HttpDelete("my-ranking")]
    [Authorize]
    public async Task<IActionResult> DeleteMine(Guid rankId, CancellationToken ct)
    {
        await rankings.DeleteMineAsync(User.GetUserId(), rankId, ct);
        return NoContent();
    }
}

[ApiController]
[Route("api/ranks/{rankId:guid}/likes")]
public class RankLikesController(IRankLikeService likes) : ControllerBase
{
    [HttpPut]
    [Authorize]
    public async Task<ActionResult<LikeResponse>> Like(Guid rankId, CancellationToken ct) =>
        Ok(await likes.LikeAsync(User.GetUserId(), rankId, ct));

    [HttpDelete]
    [Authorize]
    public async Task<ActionResult<LikeResponse>> Unlike(Guid rankId, CancellationToken ct) =>
        Ok(await likes.UnlikeAsync(User.GetUserId(), rankId, ct));
}

[ApiController]
[Route("api/ranks/{rankId:guid}/comments")]
public class RankCommentsController(IRankCommentService comments) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<PagedResponse<CommentResponse>>> List(
        Guid rankId, [FromQuery] int? page, [FromQuery] int? pageSize, CancellationToken ct) =>
        Ok(await comments.ListAsync(rankId, page, pageSize, ct));

    [HttpPost]
    [Authorize]
    public async Task<IActionResult> Create(Guid rankId, CommentRequest request, CancellationToken ct)
    {
        var created = await comments.CreateAsync(User.GetUserId(), rankId, request, ct);
        return Created($"/api/ranks/{rankId}/comments/{created.Id}", created);
    }

    [HttpPut("{commentId:guid}")]
    [Authorize]
    public async Task<ActionResult<CommentResponse>> Update(Guid rankId, Guid commentId, CommentRequest request, CancellationToken ct) =>
        Ok(await comments.UpdateAsync(User.GetUserId(), rankId, commentId, request, ct));

    [HttpDelete("{commentId:guid}")]
    [Authorize]
    public async Task<IActionResult> Delete(Guid rankId, Guid commentId, CancellationToken ct)
    {
        await comments.DeleteAsync(User.GetUserId(), rankId, commentId, ct);
        return NoContent();
    }
}

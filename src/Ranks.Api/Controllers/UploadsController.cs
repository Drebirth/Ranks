using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Ranks.Api.Common;
using Ranks.Api.DTOs;
using Ranks.Api.Services;

namespace Ranks.Api.Controllers;

[ApiController]
[Route("api/uploads")]
public class UploadsController(IUploadService uploads) : ControllerBase
{
    [HttpPost]
    [Authorize]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(20 * 1024 * 1024)]
    [ProducesResponseType<UploadResponse>(StatusCodes.Status201Created)]
    public async Task<IActionResult> Upload(IFormFile? file, CancellationToken ct)
    {
        if (file is null) throw new AppValidationException("file", "Campo 'file' é obrigatório.");

        await using var stream = file.OpenReadStream();
        var result = await uploads.SaveImageAsync(stream, file.FileName, file.Length, ct);
        return Created(result.Url, result);
    }
}

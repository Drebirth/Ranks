using System.Security.Claims;

namespace Ranks.Api.Common;

public static class ClaimsPrincipalExtensions
{
    public static Guid? TryGetUserId(this ClaimsPrincipal principal)
    {
        var value = principal.FindFirstValue("sub") ?? principal.FindFirstValue(ClaimTypes.NameIdentifier);
        return Guid.TryParse(value, out var id) ? id : null;
    }

    public static Guid GetUserId(this ClaimsPrincipal principal) =>
        principal.TryGetUserId() ?? throw new UnauthorizedAppException("Token sem identificação de usuário.");
}

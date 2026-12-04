using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace Ranks.Api.Common;

public sealed class GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        ProblemDetails problem;

        switch (exception)
        {
            case AppValidationException v:
                problem = new ValidationProblemDetails(v.Errors)
                {
                    Status = StatusCodes.Status400BadRequest,
                    Title = "Erro de validação.",
                    Detail = v.Message
                };
                break;
            case NotFoundException n:
                problem = Create(StatusCodes.Status404NotFound, "Recurso não encontrado.", n.Message);
                break;
            case ForbiddenException f:
                problem = Create(StatusCodes.Status403Forbidden, "Acesso negado.", f.Message);
                break;
            case UnauthorizedAppException u:
                problem = Create(StatusCodes.Status401Unauthorized, "Não autorizado.", u.Message);
                break;
            case UnsupportedMediaException m:
                problem = Create(StatusCodes.Status415UnsupportedMediaType, "Tipo de mídia não suportado.", m.Message);
                break;
            case ConflictException c:
                problem = Create(StatusCodes.Status409Conflict, "Conflito.", c.Message);
                if (c.ExistingId is not null) problem.Extensions["existingId"] = c.ExistingId;
                if (c.ExistingSlug is not null) problem.Extensions["existingSlug"] = c.ExistingSlug;
                break;
            default:
                logger.LogError(exception, "Erro não tratado.");
                problem = Create(StatusCodes.Status500InternalServerError, "Erro interno.", "Ocorreu um erro inesperado.");
                break;
        }

        httpContext.Response.StatusCode = problem.Status ?? StatusCodes.Status500InternalServerError;
        httpContext.Response.ContentType = "application/problem+json";
        await httpContext.Response.WriteAsJsonAsync(problem, problem.GetType(), options: null, contentType: "application/problem+json", cancellationToken);
        return true;
    }

    private static ProblemDetails Create(int status, string title, string detail) => new()
    {
        Status = status,
        Title = title,
        Detail = detail
    };
}

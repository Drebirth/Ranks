namespace Ranks.Api.Common;

public abstract class AppException(string message) : Exception(message);

public sealed class NotFoundException(string message) : AppException(message);

public sealed class ForbiddenException(string message = "Você não tem permissão para executar esta ação.") : AppException(message);

public sealed class UnauthorizedAppException(string message = "Credenciais inválidas ou token expirado.") : AppException(message);

public sealed class UnsupportedMediaException(string message) : AppException(message);

public sealed class AppValidationException : AppException
{
    public IDictionary<string, string[]> Errors { get; }

    public AppValidationException(string field, string message)
        : base(message) => Errors = new Dictionary<string, string[]> { [field] = [message] };

    public AppValidationException(IDictionary<string, string[]> errors)
        : base("Um ou mais erros de validação ocorreram.") => Errors = errors;
}

public sealed class ConflictException(string message, Guid? existingId = null, string? existingSlug = null) : AppException(message)
{
    public Guid? ExistingId { get; } = existingId;
    public string? ExistingSlug { get; } = existingSlug;
}

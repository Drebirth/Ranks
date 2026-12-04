using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace Ranks.Api.Common;

public static class DbExceptionExtensions
{
    /// <summary>SQLITE_CONSTRAINT (19): violação de UNIQUE/FK.</summary>
    public static bool IsUniqueViolation(this DbUpdateException ex) =>
        ex.InnerException is SqliteException { SqliteErrorCode: 19 };
}

using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace Ranks.Api.Data;

/// <summary>Factory de design-time para geração e inspeção de migrations do provedor PostgreSQL.</summary>
public sealed class PostgresDesignTimeDbContextFactory : IDesignTimeDbContextFactory<PostgresAppDbContext>
{
    public PostgresAppDbContext CreateDbContext(string[] args)
    {
        var connectionString = Environment.GetEnvironmentVariable("ConnectionStrings__Default")
            ?? "Host=localhost;Database=ranks;Username=postgres;Password=postgres";

        var optionsBuilder = new DbContextOptionsBuilder<PostgresAppDbContext>()
            .UseNpgsql(connectionString);

        return new PostgresAppDbContext(optionsBuilder.Options);
    }
}

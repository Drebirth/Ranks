using Microsoft.EntityFrameworkCore;

namespace Ranks.Api.Data;

/// <summary>Contexto dedicado às migrations específicas do provedor PostgreSQL (Npgsql).</summary>
public sealed class PostgresAppDbContext(DbContextOptions<PostgresAppDbContext> options) : AppDbContext(options);

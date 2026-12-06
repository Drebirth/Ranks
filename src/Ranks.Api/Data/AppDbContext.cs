using Microsoft.EntityFrameworkCore;
using Ranks.Api.Models.Entities;

namespace Ranks.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    protected AppDbContext(DbContextOptions options) : base(options)
    {
    }
    public DbSet<User> Users => Set<User>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Rank> Ranks => Set<Rank>();
    public DbSet<RankItem> RankItems => Set<RankItem>();
    public DbSet<UserRanking> UserRankings => Set<UserRanking>();
    public DbSet<UserRankingEntry> UserRankingEntries => Set<UserRankingEntry>();
    public DbSet<RankLike> RankLikes => Set<RankLike>();
    public DbSet<RankComment> RankComments => Set<RankComment>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
    }
}

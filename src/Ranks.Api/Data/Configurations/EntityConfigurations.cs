using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Ranks.Api.Models.Entities;

namespace Ranks.Api.Data.Configurations;

public class UserConfiguration : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.Username).HasMaxLength(32).IsRequired();
        b.Property(x => x.NormalizedUsername).HasMaxLength(32).IsRequired();
        b.Property(x => x.Email).HasMaxLength(256).IsRequired();
        b.Property(x => x.NormalizedEmail).HasMaxLength(256).IsRequired();
        b.Property(x => x.PasswordHash).IsRequired();
        b.Property(x => x.DisplayName).HasMaxLength(60).IsRequired();
        b.Property(x => x.Bio).HasMaxLength(300);
        b.Property(x => x.AvatarUrl).HasMaxLength(500);
        b.HasIndex(x => x.NormalizedUsername).IsUnique();
        b.HasIndex(x => x.NormalizedEmail).IsUnique();
    }
}

public class RefreshTokenConfiguration : IEntityTypeConfiguration<RefreshToken>
{
    public void Configure(EntityTypeBuilder<RefreshToken> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.TokenHash).HasMaxLength(64).IsRequired();
        b.HasIndex(x => x.TokenHash).IsUnique();
        b.HasIndex(x => x.UserId);
        b.HasOne(x => x.User).WithMany(u => u.RefreshTokens).HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
    }
}

public class CategoryConfiguration : IEntityTypeConfiguration<Category>
{
    public void Configure(EntityTypeBuilder<Category> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.Id).ValueGeneratedNever();
        b.Property(x => x.Name).HasMaxLength(50).IsRequired();
        b.Property(x => x.Slug).HasMaxLength(60).IsRequired();
        b.Property(x => x.Description).HasMaxLength(200);
        b.HasIndex(x => x.Slug).IsUnique();

        b.HasData(
            new Category { Id = 1, Name = "Livros", Slug = "livros", DisplayOrder = 1 },
            new Category { Id = 2, Name = "Séries", Slug = "series", DisplayOrder = 2 },
            new Category { Id = 3, Name = "Games", Slug = "games", DisplayOrder = 3 },
            new Category { Id = 4, Name = "Filmes", Slug = "filmes", DisplayOrder = 4 },
            new Category { Id = 5, Name = "Animes", Slug = "animes", DisplayOrder = 5 },
            new Category { Id = 6, Name = "Músicas", Slug = "musicas", DisplayOrder = 6 },
            new Category { Id = 7, Name = "Podcasts", Slug = "podcasts", DisplayOrder = 7 },
            new Category { Id = 8, Name = "HQs/Mangás", Slug = "hqs-mangas", DisplayOrder = 8 },
            new Category { Id = 9, Name = "Esportes", Slug = "esportes", DisplayOrder = 9 },
            new Category { Id = 10, Name = "Comidas", Slug = "comidas", DisplayOrder = 10 });
    }
}

public class RankConfiguration : IEntityTypeConfiguration<Rank>
{
    public const string ActiveFilter = "\"DeletedAt\" IS NULL";

    public void Configure(EntityTypeBuilder<Rank> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.Title).HasMaxLength(120).IsRequired();
        b.Property(x => x.NormalizedTitle).HasMaxLength(120).IsRequired();
        b.Property(x => x.Slug).HasMaxLength(140).IsRequired();
        b.Property(x => x.Description).HasMaxLength(1000);
        b.Property(x => x.CoverImageUrl).HasMaxLength(500);
        b.Property(x => x.LikesCount).HasDefaultValue(0);
        b.Property(x => x.ParticipantsCount).HasDefaultValue(0);

        b.HasOne(x => x.Category).WithMany(c => c.Ranks).HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.Creator).WithMany().HasForeignKey(x => x.CreatorId).OnDelete(DeleteBehavior.Restrict);

        b.HasIndex(x => new { x.CategoryId, x.NormalizedTitle }).IsUnique().HasFilter(ActiveFilter);
        b.HasIndex(x => new { x.CategoryId, x.Slug }).IsUnique().HasFilter(ActiveFilter);
        b.HasIndex(x => new { x.CreatorId, x.CreatedAt });

        b.HasQueryFilter(x => x.DeletedAt == null);
    }
}

public class RankItemConfiguration : IEntityTypeConfiguration<RankItem>
{
    public void Configure(EntityTypeBuilder<RankItem> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.Title).HasMaxLength(120).IsRequired();
        b.Property(x => x.NormalizedTitle).HasMaxLength(120).IsRequired();
        b.Property(x => x.Description).HasMaxLength(500);
        b.Property(x => x.ImageUrl).HasMaxLength(500);

        b.HasOne(x => x.Rank).WithMany(r => r.Items).HasForeignKey(x => x.RankId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(x => x.Creator).WithMany().HasForeignKey(x => x.CreatorId).OnDelete(DeleteBehavior.Restrict);

        b.HasIndex(x => new { x.RankId, x.NormalizedTitle }).IsUnique().HasFilter(RankConfiguration.ActiveFilter);
        b.HasIndex(x => new { x.RankId, x.GlobalPosition });

        b.HasQueryFilter(x => x.DeletedAt == null);
    }
}

public class UserRankingConfiguration : IEntityTypeConfiguration<UserRanking>
{
    public void Configure(EntityTypeBuilder<UserRanking> b)
    {
        b.HasKey(x => x.Id);
        b.HasOne(x => x.Rank).WithMany(r => r.UserRankings).HasForeignKey(x => x.RankId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => new { x.RankId, x.UserId }).IsUnique();
    }
}

public class UserRankingEntryConfiguration : IEntityTypeConfiguration<UserRankingEntry>
{
    public void Configure(EntityTypeBuilder<UserRankingEntry> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.Note).HasMaxLength(280);
        b.HasOne(x => x.UserRanking).WithMany(r => r.Entries).HasForeignKey(x => x.UserRankingId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(x => x.RankItem).WithMany().HasForeignKey(x => x.RankItemId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => new { x.UserRankingId, x.RankItemId }).IsUnique();
        b.HasIndex(x => new { x.UserRankingId, x.Position }).IsUnique();
    }
}

public class RankLikeConfiguration : IEntityTypeConfiguration<RankLike>
{
    public void Configure(EntityTypeBuilder<RankLike> b)
    {
        b.HasKey(x => new { x.RankId, x.UserId });
        b.HasOne(x => x.Rank).WithMany(r => r.Likes).HasForeignKey(x => x.RankId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
    }
}

public class RankCommentConfiguration : IEntityTypeConfiguration<RankComment>
{
    public void Configure(EntityTypeBuilder<RankComment> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.Content).HasMaxLength(1000).IsRequired();
        b.HasOne(x => x.Rank).WithMany(r => r.Comments).HasForeignKey(x => x.RankId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
        b.HasQueryFilter(x => x.DeletedAt == null);
    }
}

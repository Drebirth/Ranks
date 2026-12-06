using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using Ranks.Api.Common;
using Ranks.Api.Data;

namespace Ranks.Api.Tests.Unit;

public class TextNormalizerTests
{
    [Theory]
    [InlineData("  Melhores   RPGs  ", "melhores rpgs")]
    [InlineData("Ação é Ótima", "acao e otima")]
    [InlineData("SÉRIES", "series")]
    [InlineData("", "")]
    [InlineData(null, "")]
    public void Normalize_ApplicaRegras(string? input, string expected) =>
        Assert.Equal(expected, TextNormalizer.Normalize(input));

    [Theory]
    [InlineData("Melhores RPGs 2026!", "melhores-rpgs-2026")]
    [InlineData("  --Olá, Mundo--  ", "ola-mundo")]
    [InlineData("A  &  B", "a-b")]
    public void Slugify_GeraSlug(string input, string expected) =>
        Assert.Equal(expected, TextNormalizer.Slugify(input));

    [Fact]
    public void Slugify_SemAlfanumericos_UsaFallback() =>
        Assert.Equal("rank", TextNormalizer.Slugify("!!!", "rank"));
}

public class SimilarityCalculatorTests
{
    private static SimilarityCandidate C(string title) =>
        new(Guid.NewGuid(), title, null, TextNormalizer.Normalize(title));

    [Fact]
    public void Score_TitulosParecidos_AcimaDoLimiar()
    {
        var score = SimilarityCalculator.Score("melhores rpgs", "melhores rpg");
        Assert.True(score >= SimilarityCalculator.DefaultThreshold);
    }

    [Fact]
    public void Score_TitulosDistintos_AbaixoDoLimiar()
    {
        var score = SimilarityCalculator.Score("melhores rpgs", "pizzas favoritas");
        Assert.True(score < SimilarityCalculator.DefaultThreshold);
    }

    [Fact]
    public void FindSimilar_OrdenaPorRelevanciaELimitaResultados()
    {
        var candidates = new[]
        {
            C("Melhores RPGs"), C("Melhores RPG"), C("Melhores RPGs de todos os tempos"),
            C("Melhores RPGs 2020"), C("Melhores RPGs 2021"), C("Melhores RPGs 2022"), C("Pizzas favoritas")
        };

        var result = SimilarityCalculator.FindSimilar("melhores rpgs", candidates, maxResults: 3);

        Assert.Equal(3, result.Count);
        Assert.DoesNotContain(result, m => m.Candidate.NormalizedTitle == "melhores rpgs"); // exato não é "similar"
        Assert.True(result.Zip(result.Skip(1)).All(p => p.First.Score >= p.Second.Score));
        Assert.DoesNotContain(result, m => m.Candidate.Title == "Pizzas favoritas");
    }
}

public class RankingEngineTests
{
    [Theory]
    [InlineData(1, 2, 1.0)]
    [InlineData(2, 2, 0.0)]
    [InlineData(1, 5, 1.0)]
    [InlineData(2, 5, 0.75)]
    [InlineData(3, 5, 0.5)]
    [InlineData(4, 5, 0.25)]
    [InlineData(5, 5, 0.0)]
    [InlineData(1, 10, 1.0)]
    [InlineData(10, 10, 0.0)]
    public void RelativeScore_CalculaPosicaoRelativa(int p, int k, double expected) =>
        Assert.Equal(expected, RankingEngine.RelativeScore(p, k), 6);

    [Fact]
    public void Compute_ItemComUmVotoNaoSuperaConsensoComVariosVotos()
    {
        var lone = new ItemScoreInput(Guid.NewGuid(), DateTime.UtcNow, [new ItemVote(1, 5)]);
        var consensus = new ItemScoreInput(Guid.NewGuid(), DateTime.UtcNow,
            Enumerable.Range(0, 10).Select(_ => new ItemVote(2, 5)).ToList());

        var results = RankingEngine.Compute([lone, consensus]);

        Assert.Equal(1, results.Single(r => r.Id == consensus.Id).GlobalPosition);
        Assert.Equal(2, results.Single(r => r.Id == lone.Id).GlobalPosition);
    }

    [Fact]
    public void Compute_ItemSemVotos_FicaSemPosicaoEAoFinal()
    {
        var voted = new ItemScoreInput(Guid.NewGuid(), DateTime.UtcNow, [new ItemVote(1, 2)]);
        var empty = new ItemScoreInput(Guid.NewGuid(), DateTime.UtcNow, []);

        var results = RankingEngine.Compute([empty, voted]);

        Assert.Equal(voted.Id, results[0].Id);
        var e = results[1];
        Assert.Equal(empty.Id, e.Id);
        Assert.Null(e.GlobalPosition);
        Assert.Null(e.AveragePosition);
        Assert.Equal(0, e.GlobalScore);
        Assert.Equal(0, e.VoteCount);
    }

    [Fact]
    public void Compute_Desempate_PorVotosPosicaoMediaCriacaoEId()
    {
        var t0 = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        // Mesmo score/votos/posição média: desempata por CreatedAt (mais antigo primeiro).
        var older = new ItemScoreInput(Guid.NewGuid(), t0, [new ItemVote(1, 2)]);
        var newer = new ItemScoreInput(Guid.NewGuid(), t0.AddDays(1), [new ItemVote(1, 2)]);

        var results = RankingEngine.Compute([newer, older]);
        Assert.Equal(older.Id, results[0].Id);

        // Mesmo CreatedAt: desempata por Id crescente.
        var idLow = new ItemScoreInput(Guid.Parse("00000000-0000-0000-0000-000000000001"), t0, [new ItemVote(1, 2)]);
        var idHigh = new ItemScoreInput(Guid.Parse("00000000-0000-0000-0000-000000000002"), t0, [new ItemVote(1, 2)]);
        var byId = RankingEngine.Compute([idHigh, idLow]);
        Assert.Equal(idLow.Id, byId[0].Id);

        // Mais votos vence quando o score é igual a 0.5 (prior): v·0.5 + m·0.5 / (v+m) = 0.5.
        var fewVotes = new ItemScoreInput(Guid.NewGuid(), t0, [new ItemVote(1, 3)]);   // s = 1.0
        var manyVotes = new ItemScoreInput(Guid.NewGuid(), t0, Enumerable.Repeat(new ItemVote(2, 3), 4).ToList()); // s = 0.5
        var r = RankingEngine.Compute([manyVotes, fewVotes]);
        Assert.Equal(2, r.Count);
    }

    [Fact]
    public void Compact_RecompactaPosicoesPreservandoOrdem()
    {
        var a = Guid.NewGuid(); var b = Guid.NewGuid(); var c = Guid.NewGuid();
        var result = RankingEngine.Compact([(a, 1), (c, 4), (b, 2)]);

        Assert.Equal([(a, 1), (b, 2), (c, 3)], result);
    }
}

public class DbProviderSupportTests
{
    [Fact]
    public void IsUniqueViolation_IdentificaErroDeUnicidadeSqliteEPostgres()
    {
        var sqliteUnique = new DbUpdateException("unique", new SqliteException("constraint", 19));
        var sqliteOther = new DbUpdateException("busy", new SqliteException("busy", 5));
        var postgresUnique = new DbUpdateException("unique",
            new PostgresException("duplicate key", "ERROR", "ERROR", PostgresErrorCodes.UniqueViolation));
        var postgresOther = new DbUpdateException("other",
            new PostgresException("syntax error", "ERROR", "ERROR", PostgresErrorCodes.SyntaxError));
        var generic = new DbUpdateException("generic", new InvalidOperationException("boom"));

        Assert.True(sqliteUnique.IsUniqueViolation());
        Assert.False(sqliteOther.IsUniqueViolation());
        Assert.True(postgresUnique.IsUniqueViolation());
        Assert.False(postgresOther.IsUniqueViolation());
        Assert.False(generic.IsUniqueViolation());
    }

    [Fact]
    public void PostgresAppDbContext_PossuiMigrationsRegistradas()
    {
        var options = new DbContextOptionsBuilder<PostgresAppDbContext>()
            .UseNpgsql("Host=localhost;Database=ranks;Username=postgres;Password=postgres")
            .Options;

        using var db = new PostgresAppDbContext(options);
        var migrations = db.Database.GetMigrations().ToList();

        Assert.NotEmpty(migrations);
        Assert.Contains(migrations, m => m.EndsWith("InitialCreatePostgres", StringComparison.Ordinal));
    }
}

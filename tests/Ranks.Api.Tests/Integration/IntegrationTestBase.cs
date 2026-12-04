using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;

namespace Ranks.Api.Tests.Integration;

/// <summary>Factory com SQLite isolado em arquivo temporário (valida UNIQUE e transações reais).</summary>
public sealed class RanksApiFactory : WebApplicationFactory<Program>
{
    private readonly string _dbPath = Path.Combine(Path.GetTempPath(), $"ranks-tests-{Guid.NewGuid():N}.db");
    private readonly string _webRoot = Path.Combine(Path.GetTempPath(), $"ranks-wwwroot-{Guid.NewGuid():N}");

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        Directory.CreateDirectory(_webRoot);
        builder.UseEnvironment("Development");
        builder.UseWebRoot(_webRoot);
        builder.UseSetting("ConnectionStrings:Default", $"Data Source={_dbPath}");
        builder.UseSetting("Jwt:Key", "integration-tests-signing-key-0123456789-abcdef");
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (!disposing) return;
        SqliteConnection.ClearAllPools();
        TryDelete(() => File.Delete(_dbPath));
        TryDelete(() => Directory.Delete(_webRoot, true));
    }

    private static void TryDelete(Action action)
    {
        try { action(); } catch (IOException) { } catch (UnauthorizedAccessException) { }
    }
}

public sealed record TestUser(HttpClient Client, Guid Id, string Username, string AccessToken, string RefreshToken);

public abstract class IntegrationTestBase : IDisposable
{
    protected static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);
    protected readonly RanksApiFactory Factory = new();
    protected HttpClient Anonymous => _anonymous ??= Factory.CreateClient();
    private HttpClient? _anonymous;

    protected async Task<TestUser> RegisterAsync(string username)
    {
        var client = Factory.CreateClient();
        var response = await client.PostAsJsonAsync("/api/auth/register", new
        {
            username,
            email = $"{username}@example.com",
            password = "Senha@12345"
        });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>(Json);
        var access = body.GetProperty("accessToken").GetString()!;
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", access);
        return new TestUser(client, body.GetProperty("user").GetProperty("id").GetGuid(), username, access,
            body.GetProperty("refreshToken").GetString()!);
    }

    protected static async Task<JsonElement> ReadAsync(HttpResponseMessage response) =>
        await response.Content.ReadFromJsonAsync<JsonElement>(Json);

    protected async Task<Guid> CreateRankAsync(TestUser user, string title, int categoryId = 3, object[]? initialItems = null)
    {
        var response = await user.Client.PostAsJsonAsync("/api/ranks", new { categoryId, title, initialItems });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await ReadAsync(response)).GetProperty("id").GetGuid();
    }

    protected async Task<Guid> CreateItemAsync(TestUser user, Guid rankId, string title)
    {
        var response = await user.Client.PostAsJsonAsync($"/api/ranks/{rankId}/items", new { title });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await ReadAsync(response)).GetProperty("id").GetGuid();
    }

    protected static object[] Entries(params Guid[] orderedItemIds) =>
        orderedItemIds.Select((id, i) => (object)new { rankItemId = id, position = i + 1 }).ToArray();

    protected async Task<JsonElement> GlobalItemsAsync(Guid rankId) =>
        await ReadAsync(await Anonymous.GetAsync($"/api/ranks/{rankId}/items"));

    public void Dispose()
    {
        _anonymous?.Dispose();
        Factory.Dispose();
    }
}

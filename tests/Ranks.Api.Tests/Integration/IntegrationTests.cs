using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace Ranks.Api.Tests.Integration;

public class AuthFlowTests : IntegrationTestBase
{
    [Fact]
    public async Task Fluxo_Completo_RegistroLoginRefreshReusoELogout()
    {
        var user = await RegisterAsync("alice");

        // Protegido sem token -> 401; com token -> 200.
        Assert.Equal(HttpStatusCode.Unauthorized, (await Anonymous.GetAsync("/api/auth/me")).StatusCode);
        var me = await user.Client.GetAsync("/api/auth/me");
        Assert.Equal(HttpStatusCode.OK, me.StatusCode);
        Assert.Equal("alice", (await ReadAsync(me)).GetProperty("username").GetString());

        // Registro duplicado -> 409.
        var dup = await Anonymous.PostAsJsonAsync("/api/auth/register",
            new { username = "ALICE", email = "outro@example.com", password = "Senha@12345" });
        Assert.Equal(HttpStatusCode.Conflict, dup.StatusCode);

        // Login por username e por email.
        var loginUser = await Anonymous.PostAsJsonAsync("/api/auth/login", new { login = "alice", password = "Senha@12345" });
        Assert.Equal(HttpStatusCode.OK, loginUser.StatusCode);
        var loginEmail = await Anonymous.PostAsJsonAsync("/api/auth/login", new { login = "alice@example.com", password = "Senha@12345" });
        Assert.Equal(HttpStatusCode.OK, loginEmail.StatusCode);
        var bad = await Anonymous.PostAsJsonAsync("/api/auth/login", new { login = "alice", password = "errada123" });
        Assert.Equal(HttpStatusCode.Unauthorized, bad.StatusCode);

        // Rotação do refresh token.
        var refresh1 = await Anonymous.PostAsJsonAsync("/api/auth/refresh", new { refreshToken = user.RefreshToken });
        Assert.Equal(HttpStatusCode.OK, refresh1.StatusCode);
        var body1 = await ReadAsync(refresh1);
        var newRefresh = body1.GetProperty("refreshToken").GetString()!;
        Assert.NotEqual(user.RefreshToken, newRefresh);

        // Reuso do token revogado -> 401 e revoga todos os ativos.
        var reuse = await Anonymous.PostAsJsonAsync("/api/auth/refresh", new { refreshToken = user.RefreshToken });
        Assert.Equal(HttpStatusCode.Unauthorized, reuse.StatusCode);
        var afterReuse = await Anonymous.PostAsJsonAsync("/api/auth/refresh", new { refreshToken = newRefresh });
        Assert.Equal(HttpStatusCode.Unauthorized, afterReuse.StatusCode);

        // Logout revoga o token informado.
        var login = await ReadAsync(await Anonymous.PostAsJsonAsync("/api/auth/login", new { login = "alice", password = "Senha@12345" }));
        var access = login.GetProperty("accessToken").GetString()!;
        var refresh = login.GetProperty("refreshToken").GetString()!;
        using var authed = Factory.CreateClient();
        authed.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", access);
        Assert.Equal(HttpStatusCode.NoContent, (await authed.PostAsJsonAsync("/api/auth/logout", new { refreshToken = refresh })).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await Anonymous.PostAsJsonAsync("/api/auth/refresh", new { refreshToken = refresh })).StatusCode);
    }

    [Fact]
    public async Task Registro_Invalido_Retorna400ComProblemDetails()
    {
        var response = await Anonymous.PostAsJsonAsync("/api/auth/register", new { username = "a", email = "x", password = "1" });
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }
}

public class RankDuplicateTests : IntegrationTestBase
{
    [Fact]
    public async Task RankDuplicado_MesmaCategoria_409_EOutraCategoria_201()
    {
        var alice = await RegisterAsync("alice");
        var firstId = await CreateRankAsync(alice, "Melhores RPGs", categoryId: 3);

        var dup = await alice.Client.PostAsJsonAsync("/api/ranks", new { categoryId = 3, title = "  melhores   rpgs " });
        Assert.Equal(HttpStatusCode.Conflict, dup.StatusCode);
        var problem = await ReadAsync(dup);
        Assert.Equal(firstId, problem.GetProperty("existingId").GetGuid());
        Assert.Equal("melhores-rpgs", problem.GetProperty("existingSlug").GetString());

        var other = await alice.Client.PostAsJsonAsync("/api/ranks", new { categoryId = 4, title = "Melhores RPGs" });
        Assert.Equal(HttpStatusCode.Created, other.StatusCode);
    }

    [Fact]
    public async Task Check_RetornaDuplicataExataESimilares()
    {
        var alice = await RegisterAsync("alice");
        await CreateRankAsync(alice, "Melhores RPGs");
        await CreateRankAsync(alice, "Melhores RPGs de todos os tempos");
        await CreateRankAsync(alice, "Pizzas favoritas");

        var exact = await ReadAsync(await Anonymous.GetAsync("/api/ranks/check?categoryId=3&title=melhores%20rpgs"));
        Assert.True(exact.GetProperty("exactMatchExists").GetBoolean());
        Assert.Equal("Melhores RPGs", exact.GetProperty("exactMatch").GetProperty("title").GetString());
        var similar = exact.GetProperty("similarItems").EnumerateArray().Select(e => e.GetProperty("title").GetString()).ToList();
        Assert.Contains("Melhores RPGs de todos os tempos", similar);
        Assert.DoesNotContain("Pizzas favoritas", similar);

        var near = await ReadAsync(await Anonymous.GetAsync("/api/ranks/check?categoryId=3&title=melhores%20rpg"));
        Assert.False(near.GetProperty("exactMatchExists").GetBoolean());
        Assert.NotEmpty(near.GetProperty("similarItems").EnumerateArray());
    }

    [Fact]
    public async Task ItemDuplicado_409_ECheckDeItens()
    {
        var alice = await RegisterAsync("alice");
        var rankId = await CreateRankAsync(alice, "Melhores RPGs", initialItems: [new { title = "Skyrim" }, new { title = "Witcher 3" }]);

        var dup = await alice.Client.PostAsJsonAsync($"/api/ranks/{rankId}/items", new { title = "SKYRIM" });
        Assert.Equal(HttpStatusCode.Conflict, dup.StatusCode);

        var check = await ReadAsync(await Anonymous.GetAsync($"/api/ranks/{rankId}/items/check?title=skyrim"));
        Assert.True(check.GetProperty("exactMatchExists").GetBoolean());
    }

    [Fact]
    public async Task Rank_Excluido_LiberaTituloParaRecriar()
    {
        var alice = await RegisterAsync("alice");
        var id = await CreateRankAsync(alice, "Melhores RPGs");
        Assert.Equal(HttpStatusCode.NoContent, (await alice.Client.DeleteAsync($"/api/ranks/{id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await Anonymous.GetAsync($"/api/ranks/{id}")).StatusCode);

        var again = await alice.Client.PostAsJsonAsync("/api/ranks", new { categoryId = 3, title = "Melhores RPGs" });
        Assert.Equal(HttpStatusCode.Created, again.StatusCode);
    }
}

public class OpenPoolAndGlobalRankingTests : IntegrationTestBase
{
    [Fact]
    public async Task PoolAberto_ListasParciais_GeramRankingGlobalMaterializado()
    {
        var alice = await RegisterAsync("alice");
        var bob = await RegisterAsync("bob");

        var rankId = await CreateRankAsync(alice, "Melhores RPGs", initialItems: [new { title = "A" }, new { title = "B" }, new { title = "C" }]);
        var items = (await GlobalItemsAsync(rankId)).GetProperty("items").EnumerateArray()
            .ToDictionary(e => e.GetProperty("title").GetString()!, e => e.GetProperty("id").GetGuid());
        var d = await CreateItemAsync(bob, rankId, "D"); // Bob adiciona item ao pool

        // Alice: A > B > C ; Bob: B > A > D > C
        Assert.Equal(HttpStatusCode.OK, (await alice.Client.PutAsJsonAsync($"/api/ranks/{rankId}/my-ranking",
            new { items = Entries(items["A"], items["B"], items["C"]) })).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await bob.Client.PutAsJsonAsync($"/api/ranks/{rankId}/my-ranking",
            new { items = Entries(items["B"], items["A"], d, items["C"]) })).StatusCode);

        var global = await GlobalItemsAsync(rankId);
        var list = global.GetProperty("items").EnumerateArray().ToList();
        Assert.Equal(4, list.Count);
        Assert.All(list, e => Assert.NotEqual(JsonValueKind.Null, e.GetProperty("globalPosition").ValueKind));
        Assert.Equal(new[] { 1, 2, 3, 4 }, list.Select(e => e.GetProperty("globalPosition").GetInt32()).ToArray());

        // Valores esperados (C=0.5, m=3): A: (1.0+0.6667)/2=0.8333 ; B: (0.5+1.0)/2=0.75 → A lidera.
        Assert.Equal("A", list[0].GetProperty("title").GetString());
        Assert.Equal(2, list[0].GetProperty("voteCount").GetInt32());
        Assert.Equal(1.5, list[0].GetProperty("averagePosition").GetDouble(), 6);
        var scoreA = list[0].GetProperty("globalScore").GetDouble();
        Assert.Equal((2 * ((1.0 + 2.0 / 3.0) / 2) + 3 * 0.5) / (2 + 3), scoreA, 6);

        var rank = await ReadAsync(await Anonymous.GetAsync($"/api/ranks/{rankId}"));
        Assert.Equal(2, rank.GetProperty("participantsCount").GetInt32());

        // Substituição idempotente do ranking pessoal.
        Assert.Equal(HttpStatusCode.OK, (await alice.Client.PutAsJsonAsync($"/api/ranks/{rankId}/my-ranking",
            new { items = Entries(items["C"], items["A"]) })).StatusCode);
        var mine = await ReadAsync(await alice.Client.GetAsync($"/api/ranks/{rankId}/my-ranking"));
        Assert.Equal(2, mine.GetProperty("items").GetArrayLength());
    }

    [Fact]
    public async Task RankingPessoal_Invalido_Retorna400()
    {
        var alice = await RegisterAsync("alice");
        var rankId = await CreateRankAsync(alice, "R", initialItems: [new { title = "A" }, new { title = "B" }, new { title = "C" }]);
        var ids = (await GlobalItemsAsync(rankId)).GetProperty("items").EnumerateArray().Select(e => e.GetProperty("id").GetGuid()).ToArray();

        // Menos de 2 itens.
        Assert.Equal(HttpStatusCode.BadRequest, (await alice.Client.PutAsJsonAsync($"/api/ranks/{rankId}/my-ranking", new { items = Entries(ids[0]) })).StatusCode);
        // Duplicado.
        Assert.Equal(HttpStatusCode.BadRequest, (await alice.Client.PutAsJsonAsync($"/api/ranks/{rankId}/my-ranking", new { items = Entries(ids[0], ids[0]) })).StatusCode);
        // Posições não contíguas.
        var gap = new object[] { new { rankItemId = ids[0], position = 1 }, new { rankItemId = ids[1], position = 3 } };
        Assert.Equal(HttpStatusCode.BadRequest, (await alice.Client.PutAsJsonAsync($"/api/ranks/{rankId}/my-ranking", new { items = gap })).StatusCode);
        // Item de outro Rank.
        var other = await CreateRankAsync(alice, "Outro", initialItems: [new { title = "X" }]);
        var foreign = (await GlobalItemsAsync(other)).GetProperty("items")[0].GetProperty("id").GetGuid();
        Assert.Equal(HttpStatusCode.BadRequest, (await alice.Client.PutAsJsonAsync($"/api/ranks/{rankId}/my-ranking", new { items = Entries(ids[0], foreign) })).StatusCode);
        // Sem autenticação.
        Assert.Equal(HttpStatusCode.Unauthorized, (await Anonymous.PutAsJsonAsync($"/api/ranks/{rankId}/my-ranking", new { items = Entries(ids[0], ids[1]) })).StatusCode);
    }

    [Fact]
    public async Task ExcluirItemPopular_RecompactaListasERemoveRankingsAbaixoDeDois()
    {
        var alice = await RegisterAsync("alice");
        var bob = await RegisterAsync("bob");
        var carol = await RegisterAsync("carol");

        var rankId = await CreateRankAsync(alice, "Melhores RPGs");
        var a = await CreateItemAsync(alice, rankId, "A");
        var b = await CreateItemAsync(bob, rankId, "B");
        var c = await CreateItemAsync(carol, rankId, "C");

        await alice.Client.PutAsJsonAsync($"/api/ranks/{rankId}/my-ranking", new { items = Entries(a, b, c) });  // A B C
        await bob.Client.PutAsJsonAsync($"/api/ranks/{rankId}/my-ranking", new { items = Entries(c, a) });       // C A  (cairá para 1 item)
        await carol.Client.PutAsJsonAsync($"/api/ranks/{rankId}/my-ranking", new { items = Entries(c, b, a) });  // C B A

        // Alice (criadora de A) exclui A.
        Assert.Equal(HttpStatusCode.NoContent, (await alice.Client.DeleteAsync($"/api/ranks/{rankId}/items/{a}")).StatusCode);

        // Alice: B C (recompactado) ; Bob: removido ; Carol: C B.
        var aliceRanking = await ReadAsync(await alice.Client.GetAsync($"/api/ranks/{rankId}/my-ranking"));
        var titles = aliceRanking.GetProperty("items").EnumerateArray().Select(e => (e.GetProperty("title").GetString(), e.GetProperty("position").GetInt32())).ToArray();
        Assert.Equal([("B", 1), ("C", 2)], titles);

        Assert.Equal(HttpStatusCode.NotFound, (await bob.Client.GetAsync($"/api/ranks/{rankId}/my-ranking")).StatusCode);

        var carolRanking = await ReadAsync(await carol.Client.GetAsync($"/api/ranks/{rankId}/my-ranking"));
        Assert.Equal(new[] { ("C", 1), ("B", 2) },
            carolRanking.GetProperty("items").EnumerateArray().Select(e => (e.GetProperty("title").GetString()!, e.GetProperty("position").GetInt32())).ToArray());

        var rank = await ReadAsync(await Anonymous.GetAsync($"/api/ranks/{rankId}"));
        Assert.Equal(2, rank.GetProperty("participantsCount").GetInt32());

        var global = (await GlobalItemsAsync(rankId)).GetProperty("items").EnumerateArray().ToList();
        Assert.Equal(2, global.Count);
        Assert.DoesNotContain(global, e => e.GetProperty("title").GetString() == "A");
        Assert.Equal(new[] { 1, 2 }, global.Select(e => e.GetProperty("globalPosition").GetInt32()).ToArray());
        Assert.All(global, e => Assert.Equal(2, e.GetProperty("voteCount").GetInt32()));
    }
}

public class PermissionsAndEngagementTests : IntegrationTestBase
{
    [Fact]
    public async Task Permissoes_403_AoEditarOuExcluirRecursoDeOutroUsuario()
    {
        var alice = await RegisterAsync("alice");
        var bob = await RegisterAsync("bob");
        var rankId = await CreateRankAsync(alice, "Melhores RPGs");
        var itemId = await CreateItemAsync(alice, rankId, "Skyrim");
        var commentResp = await alice.Client.PostAsJsonAsync($"/api/ranks/{rankId}/comments", new { content = "Ótimo!" });
        var commentId = (await ReadAsync(commentResp)).GetProperty("id").GetGuid();

        Assert.Equal(HttpStatusCode.Forbidden, (await bob.Client.PutAsJsonAsync($"/api/ranks/{rankId}", new { title = "Hack" })).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await bob.Client.DeleteAsync($"/api/ranks/{rankId}")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await bob.Client.PutAsJsonAsync($"/api/ranks/{rankId}/items/{itemId}", new { title = "Hack" })).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await bob.Client.DeleteAsync($"/api/ranks/{rankId}/items/{itemId}")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await bob.Client.PutAsJsonAsync($"/api/ranks/{rankId}/comments/{commentId}", new { content = "x" })).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await bob.Client.DeleteAsync($"/api/ranks/{rankId}/comments/{commentId}")).StatusCode);

        // Criador do Rank pode apagar comentário alheio.
        var bobComment = await ReadAsync(await bob.Client.PostAsJsonAsync($"/api/ranks/{rankId}/comments", new { content = "Oi" }));
        Assert.Equal(HttpStatusCode.NoContent,
            (await alice.Client.DeleteAsync($"/api/ranks/{rankId}/comments/{bobComment.GetProperty("id").GetGuid()}")).StatusCode);
    }

    [Fact]
    public async Task Curtidas_SaoIdempotentes_EComentariosFuncionam()
    {
        var alice = await RegisterAsync("alice");
        var bob = await RegisterAsync("bob");
        var rankId = await CreateRankAsync(alice, "Melhores RPGs");

        for (var i = 0; i < 2; i++)
        {
            var like = await bob.Client.PutAsync($"/api/ranks/{rankId}/likes", null);
            Assert.Equal(HttpStatusCode.OK, like.StatusCode);
            Assert.Equal(1, (await ReadAsync(like)).GetProperty("likesCount").GetInt32());
        }
        await alice.Client.PutAsync($"/api/ranks/{rankId}/likes", null);

        var rank = await ReadAsync(await bob.Client.GetAsync($"/api/ranks/{rankId}"));
        Assert.Equal(2, rank.GetProperty("likesCount").GetInt32());
        Assert.True(rank.GetProperty("likedByCurrentUser").GetBoolean());

        for (var i = 0; i < 2; i++)
        {
            var unlike = await bob.Client.DeleteAsync($"/api/ranks/{rankId}/likes");
            Assert.Equal(HttpStatusCode.OK, unlike.StatusCode);
            Assert.Equal(1, (await ReadAsync(unlike)).GetProperty("likesCount").GetInt32());
        }

        Assert.Equal(HttpStatusCode.Unauthorized, (await Anonymous.PutAsync($"/api/ranks/{rankId}/likes", null)).StatusCode);

        var created = await bob.Client.PostAsJsonAsync($"/api/ranks/{rankId}/comments", new { content = "Boa lista" });
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var commentId = (await ReadAsync(created)).GetProperty("id").GetGuid();
        var edited = await bob.Client.PutAsJsonAsync($"/api/ranks/{rankId}/comments/{commentId}", new { content = "Boa lista!" });
        Assert.Equal("Boa lista!", (await ReadAsync(edited)).GetProperty("content").GetString());
        var list = await ReadAsync(await Anonymous.GetAsync($"/api/ranks/{rankId}/comments"));
        Assert.Equal(1, list.GetProperty("totalCount").GetInt32());
    }

    [Fact]
    public async Task Perfil_Categorias_Busca_ERanksDoUsuario()
    {
        var alice = await RegisterAsync("alice");
        var bob = await RegisterAsync("bob");
        var rankId = await CreateRankAsync(alice, "Melhores RPGs", categoryId: 3);
        var a = await CreateItemAsync(alice, rankId, "A");
        var b = await CreateItemAsync(alice, rankId, "B");
        await bob.Client.PutAsJsonAsync($"/api/ranks/{rankId}/my-ranking", new { items = Entries(a, b) });

        var categories = await ReadAsync(await Anonymous.GetAsync("/api/categories"));
        Assert.Equal(10, categories.GetArrayLength());
        var games = categories.EnumerateArray().Single(c => c.GetProperty("slug").GetString() == "games");
        Assert.Equal(1, games.GetProperty("ranksCount").GetInt32());

        var profile = await ReadAsync(await Anonymous.GetAsync("/api/users/alice"));
        Assert.Equal(1, profile.GetProperty("stats").GetProperty("ranksCreated").GetInt32());
        var participations = await ReadAsync(await Anonymous.GetAsync("/api/users/bob/participations"));
        Assert.Equal(1, participations.GetProperty("totalCount").GetInt32());
        Assert.Equal(HttpStatusCode.NotFound, (await Anonymous.GetAsync("/api/users/ninguem")).StatusCode);

        var search = await ReadAsync(await Anonymous.GetAsync("/api/ranks?categorySlug=games&search=rpg&sort=popular"));
        Assert.Equal(1, search.GetProperty("totalCount").GetInt32());
        var bySlug = await Anonymous.GetAsync("/api/ranks/by-slug/games/melhores-rpgs");
        Assert.Equal(HttpStatusCode.OK, bySlug.StatusCode);

        var update = await alice.Client.PutAsJsonAsync("/api/users/me", new { displayName = "Alice!", bio = "Oi" });
        Assert.Equal("Alice!", (await ReadAsync(update)).GetProperty("displayName").GetString());
    }
}

public class UploadTests : IntegrationTestBase
{
    private static MultipartFormDataContent Form(byte[] bytes, string fileName)
    {
        var form = new MultipartFormDataContent();
        var file = new ByteArrayContent(bytes);
        file.Headers.ContentType = new MediaTypeHeaderValue("application/octet-stream");
        form.Add(file, "file", fileName);
        return form;
    }

    private static readonly byte[] PngBytes = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0, 1, 2, 3];

    [Fact]
    public async Task Upload_Valido_Retorna201EArquivoServido()
    {
        var alice = await RegisterAsync("alice");
        var response = await alice.Client.PostAsync("/api/uploads", Form(PngBytes, "foto.png"));
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var body = await ReadAsync(response);
        var url = body.GetProperty("url").GetString()!;
        Assert.StartsWith("/uploads/", url);
        Assert.Equal("image/png", body.GetProperty("contentType").GetString());

        var served = await Anonymous.GetAsync(url);
        Assert.Equal(HttpStatusCode.OK, served.StatusCode);
    }

    [Fact]
    public async Task Upload_Invalido_ExtensaoOuMagicBytes_415_SemAuth_401()
    {
        var alice = await RegisterAsync("alice");
        Assert.Equal(HttpStatusCode.UnsupportedMediaType, (await alice.Client.PostAsync("/api/uploads", Form(PngBytes, "doc.txt"))).StatusCode);
        Assert.Equal(HttpStatusCode.UnsupportedMediaType,
            (await alice.Client.PostAsync("/api/uploads", Form("não sou imagem"u8.ToArray(), "falso.png"))).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await Anonymous.PostAsync("/api/uploads", Form(PngBytes, "foto.png"))).StatusCode);
    }

    [Fact]
    public async Task Upload_AcimaDoLimite_400()
    {
        var alice = await RegisterAsync("alice");
        var big = new byte[5 * 1024 * 1024 + 1];
        PngBytes.CopyTo(big, 0);
        Assert.Equal(HttpStatusCode.BadRequest, (await alice.Client.PostAsync("/api/uploads", Form(big, "grande.png"))).StatusCode);
    }
}

public class HealthCheckTests : IntegrationTestBase
{
    [Fact]
    public async Task Health_Retorna200Healthy()
    {
        var response = await Anonymous.GetAsync("/health");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await ReadAsync(response);
        Assert.Equal("healthy", body.GetProperty("status").GetString());
    }
}

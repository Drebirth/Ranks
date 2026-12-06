using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using Ranks.Api.Common;
using Ranks.Api.Data;
using Ranks.Api.Models.Entities;
using Ranks.Api.Repositories;
using Ranks.Api.Services;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

// Options
builder.Services.Configure<JwtOptions>(builder.Configuration.GetSection(JwtOptions.Section));
builder.Services.Configure<ScoringOptions>(builder.Configuration.GetSection(ScoringOptions.Section));
builder.Services.Configure<SimilarityOptions>(builder.Configuration.GetSection(SimilarityOptions.Section));
builder.Services.Configure<UploadOptions>(builder.Configuration.GetSection(UploadOptions.Section));

// Persistência (SQLite local por padrão; PostgreSQL/Npgsql configurável via Database:Provider)
var databaseProvider = builder.Configuration["Database:Provider"]?.Trim();
if (string.IsNullOrEmpty(databaseProvider) || databaseProvider.Equals("Sqlite", StringComparison.OrdinalIgnoreCase))
{
    builder.Services.AddDbContext<AppDbContext>((sp, options) =>
        options.UseSqlite(sp.GetRequiredService<IConfiguration>().GetConnectionString("Default") ?? "Data Source=ranks.db"));
}
else if (databaseProvider.Equals("PostgreSql", StringComparison.OrdinalIgnoreCase)
         || databaseProvider.Equals("Postgres", StringComparison.OrdinalIgnoreCase)
         || databaseProvider.Equals("Npgsql", StringComparison.OrdinalIgnoreCase))
{
    builder.Services.AddDbContext<PostgresAppDbContext>((sp, options) =>
    {
        var cs = sp.GetRequiredService<IConfiguration>().GetConnectionString("Default");
        if (string.IsNullOrWhiteSpace(cs))
            throw new InvalidOperationException("Configure 'ConnectionStrings:Default' para o provedor PostgreSql.");

        options.UseNpgsql(cs);
    });
    builder.Services.AddScoped<AppDbContext>(sp => sp.GetRequiredService<PostgresAppDbContext>());
}
else
{
    throw new InvalidOperationException(
        $"Provedor de banco não suportado: '{databaseProvider}'. Use 'Sqlite' ou 'PostgreSql'.");
}

builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();
builder.Services.AddScoped<IUserRepository, UserRepository>();
builder.Services.AddScoped<IRefreshTokenRepository, RefreshTokenRepository>();
builder.Services.AddScoped<ICategoryRepository, CategoryRepository>();
builder.Services.AddScoped<IRankRepository, RankRepository>();
builder.Services.AddScoped<IRankItemRepository, RankItemRepository>();
builder.Services.AddScoped<IUserRankingRepository, UserRankingRepository>();
builder.Services.AddScoped<IRankLikeRepository, RankLikeRepository>();
builder.Services.AddScoped<IRankCommentRepository, RankCommentRepository>();

// Serviços
builder.Services.AddScoped<IPasswordHasher<User>, PasswordHasher<User>>();
builder.Services.AddScoped<IJwtTokenService, JwtTokenService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<ICategoryService, CategoryService>();
builder.Services.AddScoped<IRankService, RankService>();
builder.Services.AddScoped<IRankItemService, RankItemService>();
builder.Services.AddScoped<IRankScoringService, RankScoringService>();
builder.Services.AddScoped<IUserRankingService, UserRankingService>();
builder.Services.AddScoped<IRankLikeService, RankLikeService>();
builder.Services.AddScoped<IRankCommentService, RankCommentService>();
builder.Services.AddScoped<IUploadService, UploadService>();

// Autenticação JWT (opções resolvidas de forma tardia para respeitar overrides de configuração)
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer();
builder.Services.AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
    .Configure<IOptions<JwtOptions>>((bearer, jwtOptions) =>
    {
        var jwt = jwtOptions.Value;
        if (string.IsNullOrWhiteSpace(jwt.Key) || jwt.Key.Length < 32)
            throw new InvalidOperationException(
                "Configure 'Jwt:Key' (mín. 32 caracteres) via User Secrets, variável de ambiente (Jwt__Key) ou appsettings.");

        bearer.MapInboundClaims = false;
        bearer.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwt.Issuer,
            ValidateAudience = true,
            ValidAudience = jwt.Audience,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Key)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromSeconds(30),
            NameClaimType = "unique_name"
        };
    });
builder.Services.AddAuthorization();

// API
var configuredOrigins = (builder.Configuration["Cors:AllowedOrigins"] ?? string.Empty)
    .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

builder.Services.AddCors(options =>
{
    options.AddPolicy("DevFrontend", policy =>
        policy.WithOrigins("http://localhost:5173", "http://127.0.0.1:5173")
              .AllowAnyHeader()
              .AllowAnyMethod());

    if (configuredOrigins.Length > 0)
    {
        options.AddPolicy("ConfiguredCors", policy =>
            policy.WithOrigins(configuredOrigins)
                  .AllowAnyHeader()
                  .AllowAnyMethod());
    }
});

builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.KnownIPNetworks.Clear();
    options.KnownProxies.Clear();
});

builder.Services.AddControllers();
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddOpenApi(options => options.AddDocumentTransformer<BearerSecuritySchemeTransformer>());

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger("DatabaseMigration");
    const int maxAttempts = 5;
    for (var attempt = 1; attempt <= maxAttempts; attempt++)
    {
        try
        {
            db.Database.Migrate();
            break;
        }
        catch (Exception ex) when (attempt < maxAttempts)
        {
            logger.LogWarning(ex, "Falha ao aplicar migrations (tentativa {Attempt}/{MaxAttempts}). Nova tentativa em 2s...", attempt, maxAttempts);
            Thread.Sleep(TimeSpan.FromSeconds(2));
        }
    }
}

app.UseForwardedHeaders();
app.UseExceptionHandler();
app.UseStatusCodePages();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference(); // /scalar/v1
}
else if (app.Configuration.GetValue("HttpsRedirection:Enabled", true))
{
    app.UseHttpsRedirection();
}

app.UseStaticFiles();
if (app.Environment.IsDevelopment())
{
    app.UseCors("DevFrontend");
}
else if (configuredOrigins.Length > 0)
{
    app.UseCors("ConfiguredCors");
}
app.UseAuthentication();
app.UseAuthorization();
app.MapGet("/health", async (AppDbContext db, CancellationToken ct) =>
    await db.Database.CanConnectAsync(ct)
        ? Results.Ok(new { status = "healthy" })
        : Results.StatusCode(StatusCodes.Status503ServiceUnavailable)).AllowAnonymous();
app.MapControllers();

app.Run();

public partial class Program;

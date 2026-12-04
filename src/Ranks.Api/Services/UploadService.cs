using Microsoft.Extensions.Options;
using Ranks.Api.Common;
using Ranks.Api.DTOs;

namespace Ranks.Api.Services;

public interface IUploadService
{
    Task<UploadResponse> SaveImageAsync(Stream content, string originalFileName, long length, CancellationToken ct = default);
}

public sealed class UploadService(IWebHostEnvironment env, IOptions<UploadOptions> options) : IUploadService
{
    private static readonly Dictionary<string, string> ContentTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        [".jpg"] = "image/jpeg",
        [".jpeg"] = "image/jpeg",
        [".png"] = "image/png",
        [".webp"] = "image/webp"
    };

    public async Task<UploadResponse> SaveImageAsync(Stream content, string originalFileName, long length, CancellationToken ct = default)
    {
        if (length <= 0) throw new AppValidationException("file", "Arquivo vazio ou não informado.");
        if (length > options.Value.MaxBytes)
            throw new AppValidationException("file", $"O arquivo excede o limite de {options.Value.MaxBytes / (1024 * 1024)} MB.");

        var ext = Path.GetExtension(originalFileName);
        if (!ContentTypes.TryGetValue(ext, out var contentType))
            throw new UnsupportedMediaException("Extensão não suportada. Use jpg, jpeg, png ou webp.");

        var header = new byte[12];
        var read = await content.ReadAtLeastAsync(header, header.Length, throwOnEndOfStream: false, ct);
        if (!MatchesSignature(header.AsSpan(0, read), contentType))
            throw new UnsupportedMediaException("O conteúdo do arquivo não corresponde a uma imagem válida da extensão informada.");

        var now = DateTime.UtcNow;
        var webRoot = env.WebRootPath ?? Path.Combine(env.ContentRootPath, "wwwroot");
        var relativeDir = Path.Combine("uploads", now.ToString("yyyy"), now.ToString("MM"));
        var directory = Path.Combine(webRoot, relativeDir);
        Directory.CreateDirectory(directory);

        var fileName = $"{Guid.NewGuid():N}{ext.ToLowerInvariant()}";
        await using (var target = File.Create(Path.Combine(directory, fileName)))
        {
            await target.WriteAsync(header.AsMemory(0, read), ct);
            await content.CopyToAsync(target, ct);
        }

        var url = $"/uploads/{now:yyyy}/{now:MM}/{fileName}";
        return new UploadResponse(url, fileName, length, contentType);
    }

    private static bool MatchesSignature(ReadOnlySpan<byte> h, string contentType) => contentType switch
    {
        "image/jpeg" => h.Length >= 3 && h[0] == 0xFF && h[1] == 0xD8 && h[2] == 0xFF,
        "image/png" => h.Length >= 8 && h[0] == 0x89 && h[1] == 0x50 && h[2] == 0x4E && h[3] == 0x47
                       && h[4] == 0x0D && h[5] == 0x0A && h[6] == 0x1A && h[7] == 0x0A,
        "image/webp" => h.Length >= 12 && h[0] == 'R' && h[1] == 'I' && h[2] == 'F' && h[3] == 'F'
                        && h[8] == 'W' && h[9] == 'E' && h[10] == 'B' && h[11] == 'P',
        _ => false
    };
}

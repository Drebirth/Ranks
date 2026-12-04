using System.ComponentModel.DataAnnotations;

namespace Ranks.Api.Common;

/// <summary>Aceita URL externa http(s) ou caminho relativo gerado pelo upload (/uploads/...).</summary>
[AttributeUsage(AttributeTargets.Property | AttributeTargets.Parameter)]
public sealed class ImageUrlAttribute : ValidationAttribute
{
    public static bool IsValid(string? url)
    {
        if (string.IsNullOrWhiteSpace(url)) return true;
        if (url.StartsWith("/uploads/", StringComparison.Ordinal) && !url.Contains("..", StringComparison.Ordinal)) return true;
        return Uri.TryCreate(url, UriKind.Absolute, out var uri)
               && (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps);
    }

    public override bool IsValid(object? value) => IsValid(value as string);

    public override string FormatErrorMessage(string name) =>
        $"{name} deve ser uma URL http/https válida ou um caminho /uploads/ gerado pela API.";
}

using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace Ranks.Api.Common;

public static partial class TextNormalizer
{
    /// <summary>Trim, minúsculas, remoção de diacríticos e colapso de espaços.</summary>
    public static string Normalize(string? input)
    {
        if (string.IsNullOrWhiteSpace(input)) return string.Empty;

        var lowered = input.Trim().ToLowerInvariant();
        var decomposed = lowered.Normalize(NormalizationForm.FormD);
        var sb = new StringBuilder(decomposed.Length);
        foreach (var c in decomposed)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark)
                sb.Append(c);
        }

        var recomposed = sb.ToString().Normalize(NormalizationForm.FormC);
        return WhitespaceRegex().Replace(recomposed, " ");
    }

    /// <summary>Gera slug a partir do texto normalizado (hífens no lugar de não alfanuméricos).</summary>
    public static string Slugify(string? input, string fallback = "item")
    {
        var normalized = Normalize(input);
        var slug = NonAlphaNumericRegex().Replace(normalized, "-").Trim('-');
        return slug.Length == 0 ? fallback : slug;
    }

    /// <summary>Normalização simples para identificadores (username/email).</summary>
    public static string NormalizeIdentifier(string? input) => (input ?? string.Empty).Trim().ToLowerInvariant();

    [GeneratedRegex(@"\s+")]
    private static partial Regex WhitespaceRegex();

    [GeneratedRegex(@"[^a-z0-9]+")]
    private static partial Regex NonAlphaNumericRegex();
}

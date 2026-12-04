namespace Ranks.Api.Common;

public sealed record SimilarityCandidate(Guid Id, string Title, string? Slug, string NormalizedTitle);

public sealed record SimilarityMatch(SimilarityCandidate Candidate, double Score);

public static class SimilarityCalculator
{
    public const double DefaultThreshold = 0.55;
    public const int DefaultMaxResults = 5;

    /// <summary>Similaridade entre dois títulos já normalizados (0..1).</summary>
    public static double Score(string a, string b)
    {
        if (a.Length == 0 || b.Length == 0) return 0;
        if (a == b) return 1;

        var levenshtein = 1.0 - (double)Levenshtein(a, b) / Math.Max(a.Length, b.Length);
        var tokens = Jaccard(Tokens(a), Tokens(b));
        var bigrams = Jaccard(Bigrams(a), Bigrams(b));
        var containment = Containment(a, b);

        return Math.Max(Math.Max(levenshtein, tokens), Math.Max(bigrams, containment));
    }

    public static IReadOnlyList<SimilarityMatch> FindSimilar(
        string normalizedTarget,
        IEnumerable<SimilarityCandidate> candidates,
        double threshold = DefaultThreshold,
        int maxResults = DefaultMaxResults)
    {
        return candidates
            .Where(c => c.NormalizedTitle != normalizedTarget)
            .Select(c => new SimilarityMatch(c, Score(normalizedTarget, c.NormalizedTitle)))
            .Where(m => m.Score >= threshold)
            .OrderByDescending(m => m.Score)
            .ThenBy(m => m.Candidate.NormalizedTitle, StringComparer.Ordinal)
            .Take(maxResults)
            .ToList();
    }

    private static double Containment(string a, string b)
    {
        var (shorter, longer) = a.Length <= b.Length ? (a, b) : (b, a);
        if (shorter.Length < 3 || !longer.Contains(shorter, StringComparison.Ordinal)) return 0;
        return 0.6 + 0.4 * ((double)shorter.Length / longer.Length);
    }

    private static HashSet<string> Tokens(string s) =>
        s.Split(' ', StringSplitOptions.RemoveEmptyEntries).ToHashSet(StringComparer.Ordinal);

    private static HashSet<string> Bigrams(string s)
    {
        var set = new HashSet<string>(StringComparer.Ordinal);
        if (s.Length < 2) { set.Add(s); return set; }
        for (var i = 0; i < s.Length - 1; i++) set.Add(s.Substring(i, 2));
        return set;
    }

    private static double Jaccard(HashSet<string> x, HashSet<string> y)
    {
        if (x.Count == 0 || y.Count == 0) return 0;
        var inter = x.Count(y.Contains);
        var union = x.Count + y.Count - inter;
        return (double)inter / union;
    }

    private static int Levenshtein(string a, string b)
    {
        var prev = new int[b.Length + 1];
        var curr = new int[b.Length + 1];
        for (var j = 0; j <= b.Length; j++) prev[j] = j;

        for (var i = 1; i <= a.Length; i++)
        {
            curr[0] = i;
            for (var j = 1; j <= b.Length; j++)
            {
                var cost = a[i - 1] == b[j - 1] ? 0 : 1;
                curr[j] = Math.Min(Math.Min(curr[j - 1] + 1, prev[j] + 1), prev[j - 1] + cost);
            }
            (prev, curr) = (curr, prev);
        }
        return prev[b.Length];
    }
}

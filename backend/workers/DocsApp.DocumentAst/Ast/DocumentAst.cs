namespace DocsApp.DocumentAst;

public sealed class DocumentAst
{
    public string SchemaVersion { get; init; } = "1.0";

    public string DialectVersion { get; init; } = "glfm-v0";

    public GeneratorInfo Generator { get; init; } = new();

    public DocumentMetadata Metadata { get; init; } = new();

    public SourceInfo? Source { get; init; }

    public List<Asset> Assets { get; init; } = new();

    public List<BlockNode> Blocks { get; init; } = new();

    public List<Diagnostic> Diagnostics { get; init; } = new();

    public Dictionary<string, string> Extensions { get; init; } = new();
}

public sealed class GeneratorInfo
{
    public string Name { get; init; } = "DocsApp.DocumentAst";

    public string Version { get; init; } = "0.1.0";
}

public sealed class DocumentMetadata
{
    public string? Title { get; init; }

    public string? Author { get; init; }

    public string? Date { get; init; }

    public string? Language { get; init; }

    public Dictionary<string, string> Extra { get; init; } = new();
}

public enum MarkdownDialect
{
    Commonmark,
    Gfm,
    Glfm,
    Obsidian,
}

public sealed class SourceInfo
{
    public string? Filename { get; init; }

    public string? Sha256 { get; init; }

    /// <summary>
    /// Dialect declared or detected for the input document.
    /// Null when unknown/unspecified.
    /// </summary>
    public MarkdownDialect? InputDialect { get; init; }
}

public sealed record SourceSpan(
    string? File,
    int Line,
    int Column,
    int Offset,
    int Length);

public enum DiagnosticSeverity
{
    Info,
    Warning,
    Error,
}

public enum DiagnosticOrigin
{
    Parser,
    Semantic,
    Renderer,
    Validator,
}

public sealed record Diagnostic
{
    public string Code { get; init; } = string.Empty;

    public DiagnosticSeverity Severity { get; init; } = DiagnosticSeverity.Warning;

    public DiagnosticOrigin Origin { get; init; } = DiagnosticOrigin.Parser;

    public string Message { get; init; } = string.Empty;

    public SourceSpan? Source { get; init; }

    public string? NodeId { get; init; }

    public string? RelatedNodeId { get; init; }

    public bool Blocking { get; init; }

    public Dictionary<string, string> Parameters { get; init; } = new();
}

public sealed record Asset(
    string Id,
    string Sha256,
    string MimeType,
    string OriginalFilename,
    long SizeBytes,
    string Kind = "image",
    int? Width = null,
    int? Height = null);

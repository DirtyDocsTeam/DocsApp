using System.Text.Json.Serialization;

namespace DocsApp.DocumentAst;

[JsonPolymorphic(TypeDiscriminatorPropertyName = "kind")]
[JsonDerivedType(typeof(TextInline), "text")]
[JsonDerivedType(typeof(EmphasisInline), "emphasis")]
[JsonDerivedType(typeof(StrongInline), "strong")]
[JsonDerivedType(typeof(StrikeThroughInline), "strikeThrough")]
[JsonDerivedType(typeof(CodeSpanInline), "codeSpan")]
[JsonDerivedType(typeof(LinkInline), "link")]
[JsonDerivedType(typeof(ImageInline), "image")]
[JsonDerivedType(typeof(SoftBreakInline), "softBreak")]
[JsonDerivedType(typeof(HardBreakInline), "hardBreak")]
[JsonDerivedType(typeof(MathInline), "math")]
[JsonDerivedType(typeof(TaskListInline), "taskList")]
[JsonDerivedType(typeof(FootnoteReferenceInline), "footnoteReference")]
[JsonDerivedType(typeof(RawInline), "raw")]
[JsonDerivedType(typeof(UnknownInline), "unknown")]
public abstract record InlineNode
{
    public string? Id { get; init; }

    public SourceSpan? Source { get; init; }
}

public sealed record TextInline : InlineNode
{
    public string Value { get; init; } = string.Empty;
}

public sealed record EmphasisInline : InlineNode
{
    public List<InlineNode> Children { get; init; } = new();
}

public sealed record StrongInline : InlineNode
{
    public List<InlineNode> Children { get; init; } = new();
}

public sealed record StrikeThroughInline : InlineNode
{
    public List<InlineNode> Children { get; init; } = new();
}

public sealed record CodeSpanInline : InlineNode
{
    public string Value { get; init; } = string.Empty;
}

public sealed record LinkInline : InlineNode
{
    public string Destination { get; init; } = string.Empty;

    public string? Title { get; init; }

    public bool Autolink { get; init; }

    public string? Reference { get; init; }

    public List<InlineNode> Children { get; init; } = new();
}

public sealed record ImageInline : InlineNode
{
    public string? AssetId { get; init; }

    public string? Destination { get; init; }

    public string Alt { get; init; } = string.Empty;

    public string? Title { get; init; }
}

public sealed record SoftBreakInline : InlineNode;

public sealed record HardBreakInline : InlineNode;

public sealed record MathInline : InlineNode
{
    public string Content { get; init; } = string.Empty;

    public string Engine { get; init; } = "latex";
}

public sealed record TaskListInline : InlineNode
{
    public bool Checked { get; init; }

    /// <summary>GLFM task state.</summary>
    public TaskItemStatus? TaskStatus { get; init; }
}

public sealed record FootnoteReferenceInline : InlineNode
{
    public string Label { get; init; } = string.Empty;
}

public sealed record RawInline : InlineNode
{
    public string Format { get; init; } = "html";

    public string Value { get; init; } = string.Empty;
}

public sealed record UnknownInline : InlineNode
{
    public string OriginalKind { get; init; } = string.Empty;

    public string Value { get; init; } = string.Empty;
}

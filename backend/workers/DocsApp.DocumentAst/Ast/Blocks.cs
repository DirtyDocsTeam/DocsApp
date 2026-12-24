using System.Text.Json.Serialization;

namespace DocsApp.DocumentAst;

[JsonPolymorphic(TypeDiscriminatorPropertyName = "kind")]
[JsonDerivedType(typeof(HeadingBlock), "heading")]
[JsonDerivedType(typeof(ParagraphBlock), "paragraph")]
[JsonDerivedType(typeof(ListBlock), "list")]
[JsonDerivedType(typeof(BlockQuoteBlock), "blockQuote")]
[JsonDerivedType(typeof(CodeBlock), "codeBlock")]
[JsonDerivedType(typeof(TableBlock), "table")]
[JsonDerivedType(typeof(ImageBlock), "image")]
[JsonDerivedType(typeof(ThematicBreakBlock), "thematicBreak")]
[JsonDerivedType(typeof(TableOfContentsBlock), "tableOfContents")]
[JsonDerivedType(typeof(PageBreakBlock), "pageBreak")]
[JsonDerivedType(typeof(SectionBreakBlock), "sectionBreak")]
[JsonDerivedType(typeof(MathBlock), "math")]
[JsonDerivedType(typeof(DiagramBlock), "diagram")]
[JsonDerivedType(typeof(FootnoteDefinitionBlock), "footnoteDefinition")]
[JsonDerivedType(typeof(RawBlock), "raw")]
[JsonDerivedType(typeof(UnknownBlock), "unknown")]
public abstract record BlockNode
{
    public string? Id { get; init; }

    public string? Role { get; init; }

    public SourceSpan? Source { get; init; }

    public List<string>? Labels { get; init; }
}

public sealed record HeadingBlock : BlockNode
{
    public int Level { get; init; }

    public List<InlineNode> Inlines { get; init; } = new();
}

public sealed record ParagraphBlock : BlockNode
{
    public List<InlineNode> Inlines { get; init; } = new();
}

public sealed record ListBlock : BlockNode
{
    public bool Ordered { get; init; }

    public int? Start { get; init; }

    public bool Tight { get; init; }

    public List<ListItemNode> Items { get; init; } = new();
}

public enum TaskItemStatus
{
    Todo,
    Done,
    Inapplicable,
}

public sealed record ListItemNode
{
    public bool? Checked { get; init; }

    /// <summary>GLFM task state. Null for non-task items.</summary>
    public TaskItemStatus? TaskStatus { get; init; }

    public SourceSpan? Source { get; init; }

    public List<BlockNode> Blocks { get; init; } = new();
}

public sealed record BlockQuoteBlock : BlockNode
{
    /// <summary>Callout/alert kind (for example NOTE or WARNING); null for a regular quote.</summary>
    public string? CalloutType { get; init; }

    public List<BlockNode> Blocks { get; init; } = new();
}

public sealed record CodeBlock : BlockNode
{
    public string? Language { get; init; }

    public string? Meta { get; init; }

    public string Value { get; init; } = string.Empty;

    public bool Fenced { get; init; } = true;
}

public enum TableAlignment
{
    Left,
    Center,
    Right,
}

public sealed record TableBlock : BlockNode
{
    public List<TableRowNode> Rows { get; init; } = new();

    public List<TableAlignment?> Alignments { get; init; } = new();

    public List<InlineNode>? Caption { get; init; }
}

public sealed record TableRowNode
{
    public bool Header { get; init; }

    public SourceSpan? Source { get; init; }

    public List<TableCellNode> Cells { get; init; } = new();
}

public sealed record TableCellNode
{
    public SourceSpan? Source { get; init; }

    public List<BlockNode> Blocks { get; init; } = new();

    public int? ColSpan { get; init; }

    public int? RowSpan { get; init; }
}

public sealed record ImageBlock : BlockNode
{
    public string? AssetId { get; init; }

    public string? Destination { get; init; }

    public string Alt { get; init; } = string.Empty;

    public string? Title { get; init; }

    public List<InlineNode>? Caption { get; init; }
}

public sealed record ThematicBreakBlock : BlockNode;

public sealed record TableOfContentsBlock : BlockNode
{
    /// <summary>GLFM marker that produced this block: [[_TOC_]] or [TOC].</summary>
    public string Marker { get; init; } = "[[_TOC_]]";
}

public sealed record PageBreakBlock : BlockNode;

public enum PageOrientation
{
    Portrait,
    Landscape,
}

public sealed record SectionSettings
{
    public string PageSize { get; init; } = "A4";

    public PageOrientation Orientation { get; init; } = PageOrientation.Portrait;
}

public enum SectionBreakType
{
    NextPage,
    Continuous,
    EvenPage,
    OddPage,
    NextColumn,
}

public sealed record SectionBreakBlock : BlockNode
{
    public SectionBreakType SectionType { get; init; } = SectionBreakType.NextPage;

    /// <summary>Settings for the section that starts after this break.</summary>
    public SectionSettings? NextSection { get; init; }
}

public sealed record MathBlock : BlockNode
{
    public string Content { get; init; } = string.Empty;

    public string Engine { get; init; } = "latex";

    public bool Display { get; init; } = true;
}

public sealed record DiagramBlock : BlockNode
{
    public string DiagramType { get; init; } = "mermaid";

    public string Content { get; init; } = string.Empty;

    public string? Alt { get; init; }

    public List<InlineNode>? Caption { get; init; }
}

public sealed record FootnoteDefinitionBlock : BlockNode
{
    public string Label { get; init; } = string.Empty;

    public List<BlockNode> Blocks { get; init; } = new();
}

public sealed record RawBlock : BlockNode
{
    public string Format { get; init; } = "html";

    public string Value { get; init; } = string.Empty;
}

public sealed record UnknownBlock : BlockNode
{
    public string OriginalKind { get; init; } = string.Empty;

    public string Value { get; init; } = string.Empty;
}

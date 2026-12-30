using Xunit;

namespace DocsApp.DocumentAst.Tests;

public sealed class AstJsonTests
{
    [Fact]
    public void SerializesAndDeserializesPolymorphicAst()
    {
        var document = new DocumentAst
        {
            Source = new SourceInfo
            {
                Filename = "sample.md",
                Sha256 = "abc",
                InputDialect = MarkdownDialect.Glfm,
            },
            Metadata = new DocumentMetadata { Title = "Sample", Language = "ru" },
            Blocks = new List<BlockNode>
            {
                new HeadingBlock
                {
                    Id = "h-1",
                    Level = 1,
                    Inlines = new List<InlineNode>
                    {
                        new TextInline { Value = "Title" },
                        new StrongInline
                        {
                            Children = new List<InlineNode> { new TextInline { Value = " bold" } },
                        },
                    },
                },
                new ParagraphBlock
                {
                    Id = "p-1",
                    Inlines = new List<InlineNode>
                    {
                        new ImageInline { AssetId = "asset-1", Alt = "image" },
                        new SoftBreakInline(),
                    },
                },
                new ListBlock
                {
                    Ordered = true,
                    Start = 1,
                    Items = new List<ListItemNode>
                    {
                        new()
                        {
                            Checked = true,
                            Blocks = new List<BlockNode>
                            {
                                new ParagraphBlock
                                {
                                    Inlines = new List<InlineNode> { new TextInline { Value = "item" } },
                                },
                            },
                        },
                    },
                },
            },
            Diagnostics = new List<Diagnostic>
            {
                new()
                {
                    Code = "TEST-001",
                    Severity = DiagnosticSeverity.Warning,
                    Origin = DiagnosticOrigin.Validator,
                    Message = "warning",
                },
            },
        };

        var json = AstJson.Serialize(document);
        var restored = AstJson.Deserialize(json);

        Assert.Contains("\"kind\": \"heading\"", json);
        Assert.Contains("\"kind\": \"strong\"", json);
        Assert.Contains("\"inputDialect\": \"glfm\"", json);
        Assert.Equal(json, AstJson.Serialize(restored));
        Assert.Equal(MarkdownDialect.Glfm, restored.Source!.InputDialect);
        Assert.IsType<HeadingBlock>(restored.Blocks[0]);
        Assert.IsType<ParagraphBlock>(restored.Blocks[1]);
        Assert.IsType<ListBlock>(restored.Blocks[2]);
    }

    [Fact]
    public void SerializesGlfmAndBreakNodes()
    {
        var document = new DocumentAst
        {
            Blocks = new List<BlockNode>
            {
                new TableOfContentsBlock
                {
                    Id = "toc-1",
                    Role = "tableOfContents",
                    Marker = "[[_TOC_]]",
                },
                new PageBreakBlock
                {
                    Id = "page-1",
                    Role = "pageBreak",
                },
                new SectionBreakBlock
                {
                    Id = "section-1",
                    Role = "sectionBreak",
                    SectionType = SectionBreakType.NextPage,
                    NextSection = new SectionSettings
                    {
                        PageSize = "A4",
                        Orientation = PageOrientation.Landscape,
                    },
                },
                new ListBlock
                {
                    Items = new List<ListItemNode>
                    {
                        new()
                        {
                            TaskStatus = TaskItemStatus.Inapplicable,
                            Blocks = new List<BlockNode>
                            {
                                new ParagraphBlock
                                {
                                    Inlines = new List<InlineNode> { new TextInline { Value = "task" } },
                                },
                            },
                        },
                    },
                },
            },
        };

        var json = AstJson.Serialize(document);
        Assert.Contains("\"dialectVersion\": \"glfm-v0\"", json);
        Assert.Contains("\"kind\": \"tableOfContents\"", json);
        Assert.Contains("\"kind\": \"pageBreak\"", json);
        Assert.Contains("\"kind\": \"sectionBreak\"", json);
        Assert.Contains("\"taskStatus\": \"inapplicable\"", json);

        var restored = AstJson.Deserialize(json);
        Assert.Equal("glfm-v0", restored.DialectVersion);
        Assert.Equal("[[_TOC_]]", Assert.IsType<TableOfContentsBlock>(restored.Blocks[0]).Marker);
        Assert.IsType<PageBreakBlock>(restored.Blocks[1]);
        var section = Assert.IsType<SectionBreakBlock>(restored.Blocks[2]);
        Assert.Equal(SectionBreakType.NextPage, section.SectionType);
        Assert.Equal(PageOrientation.Landscape, section.NextSection!.Orientation);
        Assert.Equal(TaskItemStatus.Inapplicable, Assert.IsType<ListBlock>(restored.Blocks[3]).Items[0].TaskStatus);
    }

    [Fact]
    public void SerializesCompatibilityFallbackNodes()
    {
        var source = new SourceSpan("doc.md", 1, 1, 0, 5);
        var document = new DocumentAst
        {
            Blocks = new List<BlockNode>
            {
                new BlockQuoteBlock
                {
                    CalloutType = "NOTE",
                    Blocks = new List<BlockNode>
                    {
                        new ParagraphBlock
                        {
                            Inlines = new List<InlineNode>
                            {
                                new TaskListInline
                                {
                                    Id = "task-1",
                                    Checked = false,
                                    TaskStatus = TaskItemStatus.Inapplicable,
                                    Source = source,
                                },
                                new RawInline
                                {
                                    Format = "html",
                                    Value = "<span>raw</span>",
                                },
                            },
                        },
                    },
                },
                new TableBlock
                {
                    Alignments = new List<TableAlignment?>
                    {
                        TableAlignment.Left,
                        null,
                        TableAlignment.Center,
                    },
                    Rows = new List<TableRowNode>
                    {
                        new()
                        {
                            Header = true,
                            Source = source,
                            Cells = new List<TableCellNode>
                            {
                                new()
                                {
                                    Source = source,
                                    Blocks = new List<BlockNode>
                                    {
                                        new ParagraphBlock
                                        {
                                            Inlines = new List<InlineNode>
                                            {
                                                new TextInline { Value = "A" },
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
                new RawBlock { Format = "tex", Value = "\\newpage" },
            },
        };

        var restored = AstJson.Deserialize(AstJson.Serialize(document));

        var quote = Assert.IsType<BlockQuoteBlock>(restored.Blocks[0]);
        Assert.Equal("NOTE", quote.CalloutType);
        var inline = Assert.IsType<TaskListInline>(Assert.IsType<ParagraphBlock>(quote.Blocks[0]).Inlines[0]);
        Assert.Equal("task-1", inline.Id);
        Assert.Equal(TaskItemStatus.Inapplicable, inline.TaskStatus);
        Assert.Equal(1, inline.Source!.Line);
        var table = Assert.IsType<TableBlock>(restored.Blocks[1]);
        Assert.Equal(new TableAlignment?[] { TableAlignment.Left, null, TableAlignment.Center }, table.Alignments);
        Assert.NotNull(table.Rows[0].Source);
        Assert.NotNull(table.Rows[0].Cells[0].Source);
        var raw = Assert.IsType<RawBlock>(restored.Blocks[2]);
        Assert.Equal("tex", raw.Format);
    }
}

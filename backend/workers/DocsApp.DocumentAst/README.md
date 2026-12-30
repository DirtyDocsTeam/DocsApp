# DocsApp.DocumentAst

Standalone .NET library defining the intermediate document representation (AST) used by DocsApp conversion workers.

## What it contains

- versioned `DocumentAst` model (`DialectVersion = "glfm-v0"`);
- block nodes (`Blocks.cs`), including GLFM-oriented nodes:
  - `TableOfContentsBlock` for `[[_TOC_]]` / `[TOC]`;
  - `PageBreakBlock` and `SectionBreakBlock` for future MD ↔ DOCX conversion;
  - `ListBlock`/`ListItemNode` with `TaskStatus` (`todo`, `done`, `inapplicable` for GLFM `[~]`);
- inline nodes (`Inlines.cs`);
- diagnostics, source spans, metadata (including YAML front matter), and asset descriptors;
- strict enums for constrained values: `MarkdownDialect` (`SourceInfo.InputDialect`), `TaskItemStatus`, `SectionBreakType`, `TableAlignment`, `PageOrientation`, diagnostics severity/origin;
- polymorphic JSON serialization (`AstJson`).

The library has no format-specific dependencies and contains no parsers, writers, or converters. Format adapters should live in separate projects that reference this library.

## Page and section breaks

The AST already models breaks so future DOCX/Markdown adapters can implement them without changing the contract:

- `PageBreakBlock` — page break inside the document flow.
- `SectionBreakBlock` with `SectionType` (`nextPage`, `continuous`, `evenPage`, `oddPage`, `nextColumn`) and `NextSection` (`PageSize`, `Orientation`) — section break and settings of the section that starts after it.

## Usage

```csharp
var document = new DocumentAst
{
    Blocks = new List<BlockNode>
    {
        new HeadingBlock
        {
            Id = "h1",
            Level = 1,
            Inlines = new List<InlineNode> { new TextInline { Value = "Title" } },
        },
        new PageBreakBlock { Id = "break-1", Role = "pageBreak" },
    },
};

var json = AstJson.Serialize(document);
var restored = AstJson.Deserialize(json);
```

## Project layout

```text
Ast/                 AST model, diagnostics, source spans, assets
Serialization/       JSON contract
```

Tests and golden fixtures are in `../DocsApp.DocumentAst.Tests/`.

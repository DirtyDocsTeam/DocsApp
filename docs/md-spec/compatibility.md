# Матрица совместимости Markdown-диалектов

> **Статус:** черновик раздела 6 спецификации. Матрица фиксирует, какие конструкции
> поддерживаются в CommonMark, GFM, GLFM и Obsidian, во что они ложатся в AST DocsApp и
> как деградируют при импорте чужого документа.

## Обозначения

| Обозначение | Значение |
|---|---|
| `native` | Диалект определяет конструкцию; она однозначно ложится в AST DocsApp. |
| `partial` | Конструкция поддержана ограниченно: зависит от версии/рендерера или не входит в ядро спецификации. |
| `—` | Диалект не определяет конструкцию. При импорте она не теряется молча, см. правила деградации. |
| `docsapp` | Конструкция является расширением DocsApp и не входит в перечисленные внешние диалекты. |

## Матрица конструкций

Колонки диалектов показывают поддержку конструкции **в исходном диалекте**. Если
`SourceInfo.InputDialect` указывает на диалект, где для встреченной конструкции стоит `—`
или ограниченный `partial`, импорт выдаёт предупреждение — даже если DocsApp умеет её
разбирать. При `InputDialect = null` проверка соответствия исходному диалекту не
выполняется, остаются только предупреждения о деградации в DocsApp.

### Базовые конструкции

| Конструкция | AST DocsApp | CommonMark | GFM | GLFM | Obsidian | Деградация / примечание |
|---|---|---:|---:|---:|---:|---|
| Заголовки ATX и Setext | `HeadingBlock` | `native` | `native` | `native` | `native` | Без деградации. |
| Абзацы и мягкие переносы | `ParagraphBlock`, `SoftBreakInline` | `native` | `native` | `native` | `native` | Без деградации. |
| Жёсткие переносы (2 пробела, `\`) | `HardBreakInline` | `native` | `native` | `native` | `native` | Без деградации. |
| Курсив и жирный | `EmphasisInline`, `StrongInline` | `native` | `native` | `native` | `native` | Без деградации. |
| Зачёркивание `~~text~~` | `StrikeThroughInline` | `—` | `native` | `native` | `native` | В CommonMark — warning о несоответствии исходному диалекту; DocsApp разбирает как `StrikeThroughInline`. |
| Встроенный код | `CodeSpanInline` | `native` | `native` | `native` | `native` | Без деградации. |
| Блоки кода (fenced/indented) | `CodeBlock` | `native` | `native` | `native` | `native` | Без деградации. |
| Цитаты | `BlockQuoteBlock` | `native` | `native` | `native` | `native` | Без деградации. |
| Маркированные и нумерованные списки | `ListBlock`, `ListItemNode` | `native` | `native` | `native` | `native` | Без деградации. |
| Вложенные списки | `ListBlock` (в `ListItemNode.Blocks`) | `native` | `native` | `native` | `native` | Без деградации. |
| Ссылки `[text](url)` и reference-ссылки | `LinkInline` | `native` | `native` | `native` | `native` | Без деградации. |
| Угловые автолинки `<https://...>` | `LinkInline` (`Autolink = true`) | `native` | `native` | `native` | `native` | Без деградации. |
| Голые автолинки URL/www/email | `LinkInline` (`Autolink = true`) | `—` | `native` | `native` | `partial` | В CommonMark и при ограничениях Obsidian — warning; DocsApp разбирает как `LinkInline`, если конструкция поддержана входным документом. |
| Изображения `![alt](src)` | `ImageBlock`, `ImageInline` | `native` | `native` | `native` | `native` | Внешние и отсутствующие ассеты сохраняются с `Destination`/`Alt` и предупреждением. |
| Тематический разделитель `---` / `***` / `___` | `ThematicBreakBlock` | `native` | `native` | `native` | `native` | Не путать с front matter. |
| Экранирование `\` | Текстовые узлы | `native` | `native` | `native` | `native` | Без деградации. |
| HTML-сущности (`&amp;`, `&copy;`) | `TextInline` (декодированный текст) | `native` | `native` | `native` | `native` | Без деградации. |
| Raw HTML (inline/block) | `RawInline`, `RawBlock` | `native` | `partial` | `partial` | `partial` | Если тег не поддержан исходным диалектом — warning; DocsApp не рендерит raw HTML до появления безопасного рендерера, сохраняет исходник и выдаёт предупреждение. |

### Расширения Markdown

| Конструкция | AST DocsApp | CommonMark | GFM | GLFM | Obsidian | Деградация / примечание |
|---|---|---:|---:|---:|---:|---|
| Чеклисты `- [ ]`, `- [x]` | `ListItemNode.Checked`, `TaskStatus` (`todo` / `done`) | `—` | `native` | `native` | `native` | В CommonMark — warning; DocsApp разбирает как task item (`ListItemNode`). |
| GLFM-статус `- [~]` | `ListItemNode.TaskStatus = "inapplicable"` | `—` | `—` | `native` | `—` | Вне GLFM — warning о несоответствии; DocsApp разбирает как `TaskStatus = inapplicable`. |
| Таблицы GFM (pipe) | `TableBlock` | `—` | `native` | `native` | `native` | В CommonMark — warning; DocsApp разбирает как `TableBlock`. |
| Grid-таблицы | `TableBlock` | `—` | `—` | `—` | `—` | Ни один внешний диалект не поддерживает — warning; сохранять исходный блок как raw/текст. |
| Сноски `[^1]` | `FootnoteDefinitionBlock`, `FootnoteReferenceInline` | `—` | `partial` | `native` | `native` | В CommonMark/GFM — warning; DocsApp разбирает как сноски; если рендерер не поддерживает — текстовый fallback + warning. |
| Математика LaTeX `$...$`, `$$...$$` | `MathInline`, `MathBlock` | `—` | `partial` | `native` | `native` | В CommonMark/GFM — warning о несоответствии; DocsApp разбирает как `Math*`; при отсутствии math-рендерера — текст/raw + warning. |
| Mermaid | `DiagramBlock` (`DiagramType = "mermaid"`) | `—` | `partial` | `native` | `native` | В CommonMark/GFM — warning о несоответствии; DocsApp разбирает как `DiagramBlock`; при отказе рендерера — `CodeBlock`/исходник + warning. |
| PlantUML | `DiagramBlock` (`DiagramType = "plantuml"`) | `—` | `—` | `native` | `—` | Вне GLFM — warning о несоответствии; DocsApp разбирает как `DiagramBlock`; при отсутствии рендерера — `CodeBlock` + warning. |
| Неизвестный язык code fence | `CodeBlock` | `native` | `native` | `native` | `native` | Нормальный код-блок без предупреждения. |

### GLFM- и Obsidian-специфичные конструкции

| Конструкция | AST DocsApp | CommonMark | GFM | GLFM | Obsidian | Деградация / примечание |
|---|---|---:|---:|---:|---:|---|
| Front matter YAML | `DocumentMetadata` (`Title`, `Author`, `Date`, `Language`, `Extra`) | `—` | `—` | `native` | `native` | Вне GLFM/Obsidian — warning; DocsApp разбирает поля в `DocumentMetadata`, не теряя их. |
| Оглавление `[[_TOC_]]` | `TableOfContentsBlock` | `—` | `—` | `native` | `—` | Вне GLFM — warning; DocsApp разбирает как `TableOfContentsBlock`. |
| Оглавление `[TOC]` | `TableOfContentsBlock` | `—` | `—` | `partial` | `—` | Поддержка зависит от версии/рендерера; при неоднозначности или несоответствии — warning, маркер сохранять. |
| Alerts / callouts `> [!NOTE]` | `BlockQuoteBlock` (`CalloutType` + исходный маркер) | `—` | `—` | `partial` | `native` | При несоответствии исходному диалекту — warning; DocsApp деградирует в `BlockQuoteBlock`, сохраняя маркер, и предупреждает о потере callout-стиля. |
| Wiki-ссылки `[[page]]`, `[[page\|alias]]` | `TextInline` или `LinkInline` при разрешении | `—` | `—` | `—` | `native` | Без резолвера сохранять как текст с предупреждением; с резолвером — `LinkInline`. |
| Embed `![[file]]` | `ImageBlock`/`ImageInline` при разрешении, иначе `TextInline` | `—` | `—` | `—` | `native` | Без ассета сохранять как текст с предупреждением; с ассетом — image-узел. |
| Блочные ссылки `^block-id` | `TextInline` | `—` | `—` | `—` | `native` | Сохранять идентификатор как текст с предупреждением. |
| Комментарии `%%...%%` | `RawInline`/`RawBlock` или `TextInline` | `—` | `—` | `—` | `native` | Не удалять молча: сохранять исходник с предупреждением. |
| Подсветка `==text==` | `TextInline` | `—` | `—` | `—` | `native` | Сохранять как текст с маркерами и предупреждением. |
| Теги `#tag` | `TextInline` | `—` | `—` | `—` | `native` | Сохранять как текст; возможен metadata-проход позже. |
| GitLab-ссылки `#123`, `!45`, `@user`, `$1` | `TextInline` или `LinkInline` | `—` | `partial` | `native` | `—` | Без контекста GitLab не превращать в внешние ссылки; сохранять текст. |
| Dataview и другие plugin-блоки | `CodeBlock` / `RawBlock` | `—` | `—` | `—` | `partial` | Не исполнять; сохранять исходник с предупреждением. |
| Raw TeX (`\newpage`, команды) | `RawBlock`/`RawInline` | `—` | `—` | `—` | `—` | Ни один внешний диалект не поддерживает — warning; DocsApp сохраняет исходник в `Raw*`, не рендерит. |
| Разрыв страницы `::: pagebreak` | `PageBreakBlock` | `—` | `—` | `—` | `—` | `docsapp`; при импорте из внешнего диалекта — warning о несоответствии; DocsApp разбирает как `PageBreakBlock`; при экспорте в чистый GLFM/GFM — текстовая директива + warning. |
| Разрыв секции `::: section ...` | `SectionBreakBlock` | `—` | `—` | `—` | `—` | `docsapp`; при импорте из внешнего диалекта — warning о несоответствии; DocsApp разбирает как `SectionBreakBlock`; при экспорте в чистый GLFM/GFM — текстовая директива + warning. |

## Правила мягкой деградации

1. **Ничего не терять молча.** Если конструкция не поддержана диалектом или рендерером,
   исходный фрагмент сохраняется в текстовом/raw-узле, а в `DocumentAst.Diagnostics`
   добавляется диагностика с `SourceSpan`.
2. **По умолчанию — предупреждение, не ошибка.** Неподдержанный синтаксис и несоответствие
   исходному диалекту дают `DiagnosticSeverity.Warning` и `Blocking = false`; документ может
   завершиться со статусом `COMPLETED_WITH_WARNINGS`. Ошибка/блокировка допустима только в
   strict-режиме или при нарушении безопасности/лимитов.
3. **Проверка исходного диалекта обязательна.** Если `SourceInfo.InputDialect` задан и
   встреченная конструкция не входит в этот диалект (в матрице `—` или ограниченный
   `partial`), импорт выдаёт предупреждение — даже если DocsApp умеет её разбирать. После
   предупреждения конструкция разбирается по возможностям DocsApp (если он её поддерживает)
   либо деградирует по правилам ниже. Чистый CommonMark и GFM без расширений разбираются
   без ошибок; GLFM-расширения в документе с `InputDialect = commonmark`/`gfm` дают warning,
   а не тихое принятие.
4. **Собственные конструкции не протекают во внешние диалекты.** `PageBreakBlock`,
   `SectionBreakBlock` и другие DocsApp-расширения не выдаются за стандартный Markdown;
   при экспорте в GLFM/GFM/Obsidian они деградируют до явно распознаваемой текстовой
   директивы с предупреждением.
5. **Изображения и вложения не ломают разбор.** Внешнее или отсутствующее изображение
   сохраняет `Destination`, `Alt`, `Title`; при наличии ассета — `ImageBlock`/`ImageInline`
   с `AssetId`. Отсутствие ассета — предупреждение, не ошибка парсинга.
6. **Диаграммы и формулы сохраняют исходник.** `DiagramBlock`, `MathBlock` и `MathInline`
   остаются в AST даже если на выходе нет рендерера; тогда рендерер падает обратно в
   `CodeBlock`/текст и добавляет предупреждение.
7. **HTML — только raw до безопасного рендерера.** Inline и block HTML сохраняются в
   `RawInline`/`RawBlock` и не исполняются; предупреждение добавляется всегда.
8. **Одинаковый вход → одинаковый AST.** Деградация детерминирована: порядок блоков,
   тексты и диагностики не зависят от версии рендерера; целевой диалект AST фиксируется в
   `DocumentAst.DialectVersion`, а входной диалект — в `SourceInfo.InputDialect`
   (`MarkdownDialect`: `commonmark`, `gfm`, `glfm`, `obsidian`; `null`, если не задан).

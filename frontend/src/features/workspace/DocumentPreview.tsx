import type { Theme } from "../demo/demo-data";
import { readPreview } from "./markdown";

const headings = ["h3", "h4", "h5", "h6", "h6", "h6"] as const;

export function DocumentPreview({ source, theme }: { source: string; theme: Theme }) {
  const { blocks, truncated } = readPreview(source);

  return (
    <div className="preview-canvas">
      <div className="preview-toolbar">
        <span>{theme.name}</span>
        <span className="tag">{theme.format}</span>
      </div>
      <article
        className={`document-sheet document-sheet-${theme.format.toLowerCase()}`}
        aria-label="Локальный предпросмотр"
        tabIndex={0}
      >
        {blocks.length === 0 ? <p className="muted">Здесь появится содержимое Markdown.</p> : null}
        {blocks.map((block) => {
          if (block.type === "heading") {
            const Heading = headings[block.level - 1];
            return <Heading className="document-heading" data-level={block.level} key={block.line}>{block.text}</Heading>;
          }
          if (block.type === "list") {
            const List = block.ordered ? "ol" : "ul";
            return <List key={block.line}>{block.items.map((item, index) => <li key={index}>{item}</li>)}</List>;
          }
          if (block.type === "quote") return <blockquote key={block.line}>{block.text}</blockquote>;
          if (block.type === "code") return <pre key={block.line}><code>{block.text}</code></pre>;
          return <p key={block.line}>{block.text}</p>;
        })}
        {truncated ? <p className="muted">Показано начало документа.</p> : null}
      </article>
    </div>
  );
}

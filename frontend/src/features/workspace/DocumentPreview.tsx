import type { CSSProperties } from "react";
import Markdown from "react-markdown";
import type { Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Theme } from "../demo/demo-data";
import { previewLimit } from "./markdown";

const plugins = [remarkGfm];

function renderHeading(Heading: "h2" | "h3" | "h4" | "h5" | "h6", level: number): Components["h1"] {
  return function DocumentHeading({ children }) {
    return <Heading className="document-heading" data-level={level}>{children}</Heading>;
  };
}

const components: Components = {
  h1: renderHeading("h2", 1), h2: renderHeading("h3", 2), h3: renderHeading("h4", 3),
  h4: renderHeading("h5", 4), h5: renderHeading("h6", 5), h6: renderHeading("h6", 6),
  img: ({ alt }) => <span className="document-image-label">[{alt || "Изображение"}]</span>,
  table: ({ children }) => <div className="document-table"><table>{children}</table></div>,
};

export const documentFonts = ["Times New Roman", "Arial", "Georgia"] as const;
export const documentSizes = ["12", "14", "16", "18"] as const;
export const documentSpacings = ["1", "1.15", "1.5", "2"] as const;

export function getDocumentTypography(theme: Theme) {
  const { "Шрифт": font, "Размер": size, "Интервал": spacing } = theme.settings ?? {};
  return {
    font: documentFonts.find((candidate) => candidate === font) ?? "Times New Roman",
    size: documentSizes.find((candidate) => candidate === size?.split(" ")[0]) ?? "14",
    spacing: documentSpacings.find((candidate) => Number(candidate) === Number(spacing?.replace(",", "."))) ?? "1.5",
  };
}

export function DocumentPreview({ source, theme, print = false, style }: {
  source: string; theme: Theme; print?: boolean; style?: CSSProperties;
}) {
  const { font, size, spacing } = getDocumentTypography(theme);
  const truncated = !print && source.length > previewLimit;

  return (
    <div className="preview-canvas">
      {!print ? <div className="preview-toolbar">
        <span>{theme.name}</span>
        <span className="tag">{theme.format}</span>
      </div> : null}
      <article
        className={`document-sheet document-sheet-${theme.format.toLowerCase()}`}
        aria-label="Локальный предпросмотр"
        tabIndex={print ? undefined : 0}
        style={{ fontFamily: `${font}, serif`, fontSize: `${size}pt`, lineHeight: spacing, ...style }}
      >
        {source.trim() ? (
          <Markdown remarkPlugins={plugins} components={components}>{truncated ? source.slice(0, previewLimit) : source}</Markdown>
        ) : <p className="muted">Здесь появится содержимое Markdown.</p>}
        {truncated ? <p className="muted">Показано начало документа.</p> : null}
      </article>
    </div>
  );
}

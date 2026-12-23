import type { TemplateFormat } from "./template-data";

export function TemplateFormatIcon({ format }: { format: TemplateFormat }) {
  return (
    <span className="template-format" data-format={format}>
      <svg width="36" height="38" viewBox="0 0 36 38" fill="none" aria-hidden="true">
        <path d="M5 1h21l9 9v23a4 4 0 0 1-4 4H5a4 4 0 0 1-4-4V5a4 4 0 0 1 4-4Z" fill="currentColor" fillOpacity=".09" />
        <path d="M26 1v6a3 3 0 0 0 3 3h6" fill="currentColor" fillOpacity=".35" />
        <path d="M9 10h7M9 15h15" stroke="currentColor" strokeOpacity=".65" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      {format === "Markdown" ? "MD" : format}
    </span>
  );
}

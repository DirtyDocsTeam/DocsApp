import type { Finding } from "../demo/demo-jobs";

export const exampleMarkdown = [
  "# Отчёт по проекту",
  "",
  "Краткий обзор выполненной работы и следующих шагов.",
  "",
  "## Что сделано",
  "",
  "- Собраны требования к документам.",
  "- Подготовлен пример оформления.",
  "",
  "#### Следующие шаги",
  "",
  "Согласовать структуру отчёта и проверить итоговый документ.",
].join("\n");

const heading = /^(#{1,6})[ \t]+(.+)/;
const fence = /^ {0,3}(`{3,}|~{3,})/;

export function checkMarkdown(source: string): Finding[] {
  if (!source.trim()) return [];

  const findings: Finding[] = [];
  let previousLevel = 0;
  let hasTitle = false;
  let openFence = "";
  const lines = source.split("\n");

  for (const [index, line] of lines.entries()) {
    const marker = fence.exec(line)?.[1];
    if (marker) {
      if (!openFence) openFence = marker;
      else if (marker.startsWith(openFence) && !line.trim().slice(marker.length).trim()) openFence = "";
      continue;
    }
    if (openFence) continue;
    const match = heading.exec(line);
    if (!match) continue;
    const level = match[1].length;
    if (level === 1) hasTitle = true;
    if (findings.length < 20 && previousLevel > 0 && level > previousLevel + 1) {
      findings.push({
        severity: "warning",
        line: index + 1,
        message: "Пропущен уровень заголовка.",
      });
    }
    previousLevel = level;
  }

  if (!hasTitle) {
    findings.unshift({ severity: "error", line: 1, message: "Добавьте заголовок первого уровня." });
  }
  return findings;
}

export type PreviewBlock =
  | { type: "heading"; level: number; text: string; line: number }
  | { type: "list"; ordered: boolean; items: string[]; line: number }
  | { type: "quote" | "paragraph" | "code"; text: string; line: number };

export const previewLimit = 18_000;
const listItem = /^\s*([-+*]|\d+[.)])[ \t]+(.+)/;

export function readPreview(source: string): { blocks: PreviewBlock[]; truncated: boolean } {
  const blocks: PreviewBlock[] = [];
  const excerpt = source.slice(0, previewLimit);
  const lines = excerpt.split("\n");
  let openCode: { marker: string; lines: string[]; line: number } | null = null;

  for (const [line, text] of lines.entries()) {
    const marker = fence.exec(text)?.[1];
    if (openCode) {
      if (marker?.startsWith(openCode.marker) && !text.trim().slice(marker.length).trim()) {
        blocks.push({ type: "code", line: openCode.line, text: openCode.lines.join("\n") });
        openCode = null;
      } else {
        openCode.lines.push(text);
      }
      continue;
    }
    if (marker) {
      openCode = { marker, lines: [], line };
      continue;
    }
    if (!text.trim()) continue;

    const title = heading.exec(text);
    const item = listItem.exec(text);
    const previous = blocks.at(-1);
    if (title) {
      blocks.push({ type: "heading", level: title[1].length, text: title[2], line });
    } else if (item) {
      const ordered = /^\d/.test(item[1]);
      if (previous?.type === "list" && previous.ordered === ordered && lines[line - 1]?.trim()) {
        previous.items.push(item[2]);
      } else {
        blocks.push({ type: "list", ordered, items: [item[2]], line });
      }
    } else if (text.startsWith("> ")) {
      blocks.push({ type: "quote", text: text.slice(2), line });
    } else if (previous?.type === "paragraph" && lines[line - 1]?.trim()) {
      previous.text += "\n" + text;
    } else {
      blocks.push({ type: "paragraph", text, line });
    }
  }
  if (openCode) blocks.push({ type: "code", line: openCode.line, text: openCode.lines.join("\n") });
  return { blocks, truncated: source.length > previewLimit };
}

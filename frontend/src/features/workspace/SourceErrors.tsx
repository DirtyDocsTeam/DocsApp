"use client";

import { ActionLink, Button, Panel, Screen } from "@/components/Wireframe";
import { useWorkspaceDraft } from "../demo/DemoProvider";
import { checkMarkdown } from "./markdown";
import { initialDraft } from "./workspace-draft";

const exampleLines = [
  { line: 40, text: "## Результаты" },
  { line: 41, text: "" },
  { line: 42, text: "![Диаграмма](images/chart.png)" },
  { line: 43, text: "Изображение не загружено." },
  { line: 77, text: "…" },
  { line: 78, text: "```mermaid" },
  { line: 79, text: "graph TD" },
  { line: 80, text: "A -->" },
  { line: 81, text: "```" },
];

export function SourceErrors() {
  const { draft } = useWorkspaceDraft();
  const sample = draft.source === initialDraft.source && draft.sourceName === initialDraft.sourceName;
  const findings = sample ? [
    { severity: "error", line: 42, message: "Изображение не найдено" },
    { severity: "error", line: 80, message: "Ошибка Mermaid" },
  ] : checkMarkdown(draft.source);
  const lines = draft.source.split("\n");
  const visibleLines = new Set([...lines.slice(0, 16).keys()].map((index) => index + 1));
  for (const { line } of findings) visibleLines.add(line);
  const sourceLines = sample ? exampleLines : [...visibleLines].sort((left, right) => left - right).map((line) => ({ line, text: lines[line - 1] }));
  const errorCount = findings.filter(({ severity }) => severity === "error").length;
  return (
    <Screen title="Исправьте ошибки в исходнике" subtitle={`${sample ? "example-errors.md" : draft.sourceName} · Ошибок: ${errorCount} · документы не созданы`}
      back={<ActionLink href="/create/settings">Загрузить исправленный файл</ActionLink>} note="Результат появится после исправления ошибок"
      action={<ActionLink href="/create/preview" variant="primary">Проверить снова</ActionLink>}>
      <div className="wf-split wf-split-balanced">
        <Panel title="Фрагмент Markdown">
          <div className="wf-source-lines">
            {sourceLines.map(({ line, text }) => <div key={line} tabIndex={-1} id={`source-line-${line}`} data-marked={findings.some((item) => item.line === line)}>
              <small>{line === 77 && sample ? "…" : line}</small><code>{text}</code>
            </div>)}
          </div>
          <div>{sample ? <a className="wf-button wf-text" href={`data:text/plain;charset=utf-8,${encodeURIComponent("# Результаты\n\n" + exampleLines.map(({ text }) => text).join("\n"))}`} download="example-errors.md">Скачать example-errors.md</a> : <ActionLink href="/editor">Редактировать Markdown</ActionLink>}</div>
        </Panel>
        <Panel title={errorCount ? `Ошибок: ${errorCount}` : "Замечания"}>
          {findings.length ? findings.map(({ line, message, severity }) => (
            <div className="wf-flow" key={`${severity}-${line}`}>
              <div className="wf-note"><strong>{message} · строка {line}</strong>
                {sample ? <p className="wf-muted">{line === 42 ? "images/chart.png — добавьте файл во вложения." : "У стрелки нет конечной вершины. Пример: A → B"}</p> : null}
              </div>
              {sample && line === 42 ? <div><ActionLink href="/create/settings" variant="neutral">Добавить изображение</ActionLink></div> :
                <Button variant="text" className="wf-self" onClick={() => {
                  const target = document.getElementById(`source-line-${line}`);
                  target?.focus();
                  target?.scrollIntoView({ block: "nearest" });
                }}>Показать строку {line}</Button>}
            </div>
          )) : <p>Локальная проверка Markdown не обнаружила замечаний.</p>}
        </Panel>
      </div>
    </Screen>
  );
}

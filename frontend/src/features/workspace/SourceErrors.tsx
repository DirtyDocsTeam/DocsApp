"use client";

import { ActionLink, Button, Panel, Screen } from "@/components/Wireframe";
import { useWorkspaceDraft } from "../demo/DemoProvider";
import { checkMarkdown } from "./markdown";

export function SourceErrors() {
  const { draft } = useWorkspaceDraft();
  const findings = checkMarkdown(draft.source);
  const lines = draft.source.split("\n");
  const marked = new Set(findings.map(({ line }) => line));
  const visibleLines = new Set([...marked, ...lines.slice(0, 16).map((_, index) => index + 1)]);
  const sourceLines = [...visibleLines].sort((left, right) => left - right).map((line) => ({ line, text: lines[line - 1] }));
  const errorCount = findings.filter(({ severity }) => severity === "error").length;

  return (
    <Screen title="Проверка Markdown" subtitle={`${draft.sourceName} · Ошибок: ${errorCount} · Предупреждений: ${findings.length - errorCount}`}
      back={<ActionLink href="/create/settings">Загрузить исправленный файл</ActionLink>}
      action={<ActionLink href="/create/preview" variant="primary">К предпросмотру</ActionLink>}>
      <div className="wf-split wf-split-balanced">
        <Panel title="Фрагмент Markdown">
          <div className="wf-source-lines">
            {sourceLines.map(({ line, text }) => <div key={line} tabIndex={-1} id={`source-line-${line}`} data-marked={marked.has(line)}>
              <small>{line}</small><code>{text}</code>
            </div>)}
          </div>
          <div><ActionLink href="/editor">Редактировать Markdown</ActionLink></div>
        </Panel>
        <Panel title={errorCount ? `Ошибок: ${errorCount}` : "Замечания"}>
          {findings.length ? findings.map(({ line, message, severity }) => (
            <div className="wf-flow" key={`${severity}-${line}`}>
              <div className="wf-note"><strong>{message} · строка {line}</strong></div>
              <Button variant="text" className="wf-self" onClick={() => {
                const target = document.getElementById(`source-line-${line}`);
                target?.focus();
                target?.scrollIntoView({ block: "nearest" });
              }}>Показать строку {line}</Button>
            </div>
          )) : <p>Локальная проверка Markdown не обнаружила замечаний.</p>}
        </Panel>
      </div>
    </Screen>
  );
}

"use client";

import Link from "next/link";
import { useConversion } from "./useConversion";
import { useDeferredValue, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useDemoIdentity, useDemoThemes, useWorkspaceDraft } from "../demo/DemoProvider";
import { DocumentPreview } from "./DocumentPreview";
import { DownloadMarkdown } from "./DownloadMarkdown";
import { checkMarkdown } from "./markdown";
import { ValidationReport } from "./ValidationReport";
import { markdownLimit, useMarkdownFile } from "./useMarkdownFile";
import { initialDraft } from "./workspace-draft";

const attachmentsLimit = 150_000_000;

function displaySize(size: number) {
  return size >= 1_000_000 ? `${(size / 1_000_000).toFixed(1)} МБ` : `${Math.ceil(size / 1000)} КБ`;
}

export function Workspace() {
  const { themes } = useDemoThemes();
  const { signedIn } = useDemoIdentity();
  const { draft, setDraft } = useWorkspaceDraft();
  const { source, sourceName, attachments, themeId } = draft;
  const [showReport, setShowReport] = useState(false);
  const [sourceError, setSourceError] = useState("");
  const [attachmentError, setAttachmentError] = useState("");
  const { load, error: uploadError, reading, reset: resetUpload } = useMarkdownFile();
  const sourceInput = useRef<HTMLInputElement>(null);
  const attachmentInput = useRef<HTMLInputElement>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const deferredSource = useDeferredValue(source);
  const findings = useMemo(() => checkMarkdown(deferredSource), [deferredSource]);
  const theme = themes.find(({ id }) => id === themeId) ?? themes[0];

  const conversion = useConversion(theme);

  function replaceSource(text: string, name: string) {
    resetUpload();
    setSourceError("");
    setDraft((current) => ({ ...current, source: text, sourceName: name, sourceSize: undefined }));
  }

  function addAttachments(files: FileList) {
    const next = new Map(attachments.map((file) => [file.id, file]));
    for (const file of files) {
      const id = JSON.stringify([file.name, file.size, file.lastModified]);
      next.set(id, { id, file, name: file.name, size: file.size });
    }
    const selected = Array.from(next.values());
    if (selected.reduce((total, file) => total + file.size, 0) > attachmentsLimit) {
      setAttachmentError("Размер всех вложений должен быть не больше 150 МБ.");
      return;
    }
    setAttachmentError("");
    setDraft((current) => ({ ...current, attachments: selected }));
  }

  function selectLine(line: number) {
    const textarea = editor.current;
    if (!textarea) return;
    const lines = textarea.value.split("\n");
    const start = lines.slice(0, line - 1).reduce((offset, text) => offset + text.length + 1, 0);
    textarea.focus();
    textarea.setSelectionRange(start, start + (lines[line - 1]?.length ?? 0));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (reading || conversion.submitting) return;
    if (!source.trim() || new Blob([source]).size > markdownLimit) {
      setSourceError("Добавьте Markdown объёмом до 10 МБ.");
      editor.current?.focus();
      return;
    }
    conversion.submit();
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Редактор Markdown</h1>
          <p>{sourceName}</p>
        </div>
        <div className="wf-inline">
          <DownloadMarkdown source={source} name={sourceName} />
          <Link className="button" href="/create/settings">Настройки документа</Link>
        </div>
      </div>

      <form className="workspace-form" onSubmit={submit}>
        <div className="workspace-grid">
          <section className="panel" aria-labelledby="source-title">
            <div className="panel-header">
              <h2 id="source-title">Исходный текст</h2>
              <button className="button button-small" type="button" onClick={() => sourceInput.current?.click()}>
                Открыть .md
              </button>
              <input
                ref={sourceInput}
                hidden
                type="file"
                accept=".md,.markdown"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) {
                    setSourceError("");
                    void load(file);
                  }
                  event.target.value = "";
                }}
              />
            </div>
            <div className="panel-body source-body">
              <label className="visually-hidden" htmlFor="markdown">Markdown</label>
              <textarea
                id="markdown"
                className="markdown-editor"
                ref={editor}
                value={source}
                spellCheck={false}
                placeholder="# Заголовок документа"
                aria-describedby="source-name"
                onChange={(event) => replaceSource(event.target.value, sourceName)}
              />
              <div className="field-heading">
                <p className="field-note" id="source-name">До 10 МБ</p>
                <button className="text-button" type="button" onClick={() => replaceSource(initialDraft.source, initialDraft.sourceName)}>
                  Загрузить пример
                </button>
              </div>
              {reading ? <p role="status">Читаем файл…</p> : null}
              {sourceError || uploadError ? <p className="field-error" role="alert">{sourceError || uploadError}</p> : null}
            </div>
            <div className="attachments">
              <div className="field-heading">
                <h3>Вложения</h3>
                <button className="button button-small" type="button" onClick={() => attachmentInput.current?.click()}>
                  Добавить файлы
                </button>
                <input
                  ref={attachmentInput}
                  hidden
                  type="file"
                  multiple
                  onChange={(event) => {
                    if (event.target.files) addAttachments(event.target.files);
                    event.target.value = "";
                  }}
                />
              </div>
              {attachments.length === 0 ? <p className="field-note">До 150 МБ суммарно.</p> : (
                <ul className="file-list">
                  {attachments.map((file) => (
                    <li key={file.id}>
                      <span>{file.name} <small>{displaySize(file.size)}</small></span>
                      <button
                        className="text-button"
                        type="button"
                        aria-label={`Убрать ${file.name}`}
                        onClick={() => {
                          setDraft((current) => ({
                            ...current,
                            attachments: current.attachments.filter(({ id }) => id !== file.id),
                          }));
                          setAttachmentError("");
                        }}
                      >Убрать</button>
                    </li>
                  ))}
                </ul>
              )}
              {attachmentError ? <p className="field-error" role="alert">{attachmentError}</p> : null}
            </div>
          </section>

          <section className="panel" aria-labelledby="preview-title">
            <h2 className="visually-hidden" id="preview-title">Просмотр документа</h2>
            <div className="segmented" role="group" aria-label="Вид просмотра">
              <button type="button" aria-pressed={!showReport} onClick={() => setShowReport(false)}>Предпросмотр</button>
              <button type="button" aria-pressed={showReport} onClick={() => setShowReport(true)}>
                Проверка{findings.length > 0 ? ` (${findings.length})` : ""}
              </button>
            </div>
            {showReport ? (
              <div className="panel-body report-panel">
                <p className="field-note">Локальная проверка заголовков Markdown.</p>
                {source.trim()
                  ? <ValidationReport findings={findings} onSelectLine={selectLine} />
                  : <p className="empty-state">Добавьте текст для проверки.</p>}
              </div>
            ) : <DocumentPreview source={deferredSource} theme={theme} />}
          </section>
        </div>

        <section className="panel settings-panel" aria-labelledby="settings-title">
          <h2 className="visually-hidden" id="settings-title">Параметры задания</h2>
          <div className="settings-fields panel-body">
            <label className="field">
              Стиль оформления
              <select value={theme.id} onChange={(event) => {
                const themeId = event.target.value;
                setDraft((current) => ({ ...current, themeId }));
              }}>
                {themes.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
            <label className="field">
              {signedIn ? "Формат результата" : "Форматы пробного задания"}
              <select value={conversion.formats.join(" + ")} onChange={(event) => {
                const choice = event.target.value;
                const format = choice === "PDF" ? "PDF" : "DOCX";
                setDraft((current) => ({ ...current, format, formats: choice === "DOCX + PDF" ? ["DOCX", "PDF"] : [format] }));
              }}>
                {!conversion.formats.length ? <option value="" disabled>Выберите формат</option> : null}
                {!signedIn ? <option>DOCX + PDF</option> : null}
                <option value="DOCX">DOCX</option>
                <option value="PDF">PDF</option>
              </select>
            </label>
            <button className="button button-primary" type="submit" disabled={reading || conversion.submitting || Boolean(conversion.unavailable)}>{conversion.label}</button>
          </div>
          {conversion.note ? <p className="panel-body wf-muted">{conversion.note}</p> : null}
          {conversion.error ? <p className="panel-body" role="alert">{conversion.error}</p> : null}
        </section>
      </form>
    </>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useRef, useState, useTransition } from "react";
import type { FormEvent } from "react";
import { useDemoJobs, useDemoThemes, useWorkspaceDraft } from "../demo/DemoProvider";
import { DocumentPreview } from "./DocumentPreview";
import { checkMarkdown } from "./markdown";
import { ValidationReport } from "./ValidationReport";
import { initialDraft } from "./workspace-draft";

const mainLimit = 10_000_000;
const attachmentsLimit = 150_000_000;

function displaySize(size: number) {
  return size >= 1_000_000 ? `${(size / 1_000_000).toFixed(1)} МБ` : `${Math.ceil(size / 1000)} КБ`;
}

export function Workspace() {
  const router = useRouter();
  const { createJob } = useDemoJobs();
  const { themes } = useDemoThemes();
  const { draft, setDraft } = useWorkspaceDraft();
  const { source, sourceName, attachments, themeId, format } = draft;
  const [showReport, setShowReport] = useState(false);
  const [sourceError, setSourceError] = useState("");
  const [attachmentError, setAttachmentError] = useState("");
  const [reading, setReading] = useState(false);
  const [submitting, startNavigation] = useTransition();
  const sourceInput = useRef<HTMLInputElement>(null);
  const attachmentInput = useRef<HTMLInputElement>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const sourceRevision = useRef(0);
  const deferredSource = useDeferredValue(source);
  const findings = useMemo(() => checkMarkdown(deferredSource), [deferredSource]);
  const theme = themes.find(({ id }) => id === themeId) ?? themes[0];

  useEffect(() => () => {
    sourceRevision.current += 1;
  }, []);

  function replaceSource(text: string, name: string) {
    sourceRevision.current += 1;
    setReading(false);
    setSourceError("");
    setDraft((current) => ({ ...current, source: text, sourceName: name, sourceSize: undefined }));
  }

  async function loadSource(file: File) {
    const revision = ++sourceRevision.current;
    setSourceError("");
    if (!/\.(md|markdown)$/i.test(file.name) || file.size > mainLimit) {
      setReading(false);
      setSourceError("Выберите файл Markdown (.md или .markdown) размером до 10 МБ.");
      return;
    }

    setReading(true);
    try {
      const contents = await file.text();
      if (revision === sourceRevision.current) {
        replaceSource(contents.replace(/\r\n?/g, "\n"), file.name);
      }
    } catch {
      if (revision === sourceRevision.current) {
        setSourceError("Не удалось прочитать файл. Выберите его ещё раз.");
      }
    } finally {
      if (revision === sourceRevision.current) setReading(false);
    }
  }

  function addAttachments(files: FileList) {
    const next = new Map(attachments.map((file) => [file.id, file]));
    for (const file of files) {
      const id = JSON.stringify([file.name, file.size, file.lastModified]);
      next.set(id, { id, name: file.name, size: file.size });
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
    if (reading || submitting) return;
    if (!source.trim() || new Blob([source]).size > mainLimit) {
      setSourceError("Добавьте Markdown объёмом до 10 МБ.");
      editor.current?.focus();
      return;
    }
    const id = createJob({
      sourceName,
      attachmentCount: attachments.length,
      themeName: theme.name,
      format,
      findings: deferredSource === source ? findings : checkMarkdown(source),
    });
    startNavigation(() => router.push(`/jobs/${id}`));
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Оформление документа</h1>
          <p>Подготовьте Markdown, выберите тему и формат результата.</p>
        </div>
        <Link className="button" href="/jobs">История заданий <span aria-hidden="true">→</span></Link>
      </div>

      <form className="workspace-form" onSubmit={submit}>
        <div className="workspace-grid">
          <section className="panel" aria-labelledby="source-title">
            <div className="panel-header">
              <h2 id="source-title">Исходник</h2>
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
                  if (file) void loadSource(file);
                  event.target.value = "";
                }}
              />
            </div>
            <div className="panel-body source-body">
              <div className="field-heading">
                <label htmlFor="markdown">Markdown</label>
                <button className="text-button" type="button" onClick={() => replaceSource(initialDraft.source, initialDraft.sourceName)}>
                  Загрузить пример
                </button>
              </div>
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
              <p className="field-note" id="source-name">{sourceName} · до 10 МБ</p>
              {reading ? <p role="status">Читаем файл…</p> : null}
              {sourceError ? <p className="field-error" role="alert">{sourceError}</p> : null}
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
            <div className="panel-header"><h2 id="preview-title">Просмотр документа</h2></div>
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
          <div className="panel-header"><h2 id="settings-title">Параметры задания</h2></div>
          <div className="settings-fields panel-body">
            <label className="field">
              Тема
              <select value={theme.id} onChange={(event) => {
                const themeId = event.target.value;
                setDraft((current) => ({ ...current, themeId }));
              }}>
                {themes.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
            <label className="field">
              Формат результата
              <select value={format} onChange={(event) => {
                const format = event.target.value === "PDF" ? "PDF" : "DOCX";
                setDraft((current) => ({ ...current, format, formats: [format] }));
              }}>
                <option value="DOCX">DOCX</option>
                <option value="PDF">PDF</option>
              </select>
            </label>
            <button className="button button-primary" type="submit" disabled={reading || submitting}>Создать задание</button>
          </div>
        </section>
      </form>
    </>
  );
}

"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ActionLink, Button, CheckboxField, Panel, Screen, SelectField, Table } from "@/components/Wireframe";
import { useDemoIdentity, useDemoThemes, useWorkspaceDraft } from "../demo/DemoProvider";
import type { OutputFormat } from "../demo/demo-jobs";
import { markdownLimit, useMarkdownFile } from "./useMarkdownFile";

const formats: OutputFormat[] = ["DOCX", "PDF"];

function sizeLabel(bytes: number) {
  if (bytes === 0) return "0 Б";
  const divisor = bytes < 1_000_000 ? 1000 : 1_000_000;
  return `${new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 }).format(bytes / divisor)} ${divisor === 1000 ? "КБ" : "МБ"}`;
}

export function ConversionSettings() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const attachmentInput = useRef<HTMLInputElement>(null);
  const { draft, setDraft } = useWorkspaceDraft();
  const { signedIn } = useDemoIdentity();
  const { themes } = useDemoThemes();
  const { load, error, reading } = useMarkdownFile();
  const [attachmentError, setAttachmentError] = useState("");
  const selectedFormats = draft.formats ?? [draft.format];
  const totalSize = draft.attachments.reduce((total, file) => total + file.size, 0);
  const sourceSize = draft.sourceSize ?? new Blob([draft.source]).size;
  const validSource = Boolean(draft.source.trim()) && sourceSize <= markdownLimit;

  function addFiles(files: FileList) {
    const next = new Map(draft.attachments.map((file) => [file.id, file]));
    for (const file of files) {
      const id = JSON.stringify([file.name, file.size, file.lastModified]);
      next.set(id, { file, name: file.name, size: file.size, id });
    }
    const attachments = Array.from(next.values());
    if (attachments.reduce((total, file) => total + file.size, 0) > 150_000_000) {
      setAttachmentError("Суммарный размер вложений должен быть не больше 150 МБ.");
      return;
    }
    setAttachmentError("");
    setDraft((current) => ({ ...current, attachments }));
  }

  return (
    <Screen title="Настройте документ" subtitle={draft.sourceName} back={<ActionLink href="/">Назад</ActionLink>}
      action={<Button variant="primary" disabled={!validSource || reading} onClick={() => router.push("/create/preview")}>Предпросмотр</Button>}>
      <div className="wf-split">
        <Panel title="Исходный файл">
          <div className="wf-row wf-file">
            <div><strong>{draft.sourceName}</strong><p><small>{sizeLabel(sourceSize)} · UTF-8</small></p></div>
            <Button variant="text" disabled={reading} onClick={() => input.current?.click()}>Заменить</Button>
            <input ref={input} type="file" hidden accept=".md,.markdown" onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void load(file);
              event.target.value = "";
            }} />
          </div>
          {error ? <p role="alert">{error}</p> : null}
          {!validSource && !error ? <p>Добавьте Markdown объёмом до 10 МБ.</p> : null}
          <div className="wf-row">
            <h2>Вложения</h2>
            <Button variant="text" onClick={() => attachmentInput.current?.click()}>Добавить файлы</Button>
            <input ref={attachmentInput} type="file" hidden multiple onChange={(event) => {
              if (event.target.files) addFiles(event.target.files);
              event.target.value = "";
            }} />
          </div>
          {draft.attachments.length ? <Table columns={["Файл", "Размер", "Связь с текстом", ""]} rows={draft.attachments.map((file) => [
            file.name, sizeLabel(file.size), draft.source.includes(file.name) ? "Найдена" : "—",
            <Button key={file.id} variant="text" aria-label={`Удалить ${file.name}`} onClick={() => {
              setAttachmentError("");
              setDraft((current) => ({ ...current, attachments: current.attachments.filter(({ id }) => id !== file.id) }));
            }}>Убрать</Button>,
          ])} /> : null}
          {attachmentError ? <p role="alert">{attachmentError}</p> : <small>{sizeLabel(totalSize)} из 150 МБ</small>}
          <div><ActionLink href="/editor">Редактировать Markdown</ActionLink></div>
        </Panel>
        <Panel title="Оформление">
          {signedIn ? <SelectField label="Формат результата" value={draft.format} onChange={(event) => {
            const format = event.target.value === "PDF" ? "PDF" : "DOCX";
            setDraft((current) => ({ ...current, format, formats: [format] }));
          }}><option>DOCX</option><option>PDF</option></SelectField> : <>
            <h3>Форматы пробного задания</h3>
            {formats.map((format) => (
              <CheckboxField key={format} label={format} checked={selectedFormats.includes(format)} onChange={(event) => {
                const checked = event.target.checked;
                const next = formats.filter((choice) => choice === format ? checked : selectedFormats.includes(choice));
                setDraft((current) => ({ ...current, formats: next, format: next[0] ?? current.format }));
              }} />
            ))}
            {!selectedFormats.length ? <p role="alert">Для пробного задания выберите хотя бы один формат. Предпросмотр доступен и без выбора.</p> : null}
          </>}
          <hr className="wf-rule" />
          <SelectField label="Стиль оформления" value={themes.some(({ id }) => id === draft.themeId) ? draft.themeId : themes[0].id}
            onChange={(event) => { const themeId = event.target.value; setDraft((current) => ({ ...current, themeId })); }}>
            {themes.map((theme) => <option key={theme.id} value={theme.id}>{theme.name}{theme.version ? ` · ${theme.version}` : ""}</option>)}
          </SelectField>
          <small>{signedIn ? "Сервер применит выбранный стиль при обработке." : "В браузере можно распечатать документ или сохранить его в PDF."}</small>
          <div><ActionLink href="/themes">Выбрать другой стиль</ActionLink></div>
        </Panel>
      </div>
    </Screen>
  );
}

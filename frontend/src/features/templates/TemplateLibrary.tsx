"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ActionLink, Button, InputField, Panel, Screen, Table } from "@/components/Wireframe";
import { createDemoId } from "../demo/DemoProvider";
import { useTemplateDemo } from "./TemplateDemoProvider";
import { letterFields } from "./template-data";
import type { TemplateFormat } from "./template-data";

export function TemplateLibrary({ adding = false }: { adding?: boolean }) {
  const router = useRouter();
  const { templates, setTemplates } = useTemplateDemo();
  const [query, setQuery] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [source, setSource] = useState<{ name: string; format: TemplateFormat; fields: string[] } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  async function selectFile(file: File) {
    setError("");
    const extension = file.name.split(".").at(-1)?.toLowerCase();
    if (!extension || !["docx", "odt", "md", "markdown"].includes(extension) || file.size > 10_000_000) {
      setError("Выберите DOCX, ODT или Markdown размером до 10 МБ.");
      return;
    }
    const format = extension === "docx" ? "DOCX" : extension === "odt" ? "ODT" : "Markdown";
    try {
      const fields = format === "Markdown"
        ? [...new Set(Array.from((await file.text()).matchAll(/\{\{\s*([^{}\n]{1,80}?)\s*\}\}/g), (match) => match[1]))].slice(0, 20)
        : letterFields;
      setSource({ name: file.name, format, fields });
      setName(file.name.replace(/\.[^.]+$/, "").slice(0, 80));
    } catch {
      setError("Не удалось прочитать файл шаблона.");
    }
  }

  if (adding) return (
    <Screen title="Добавить шаблон" subtitle="Загрузите документ с полями для подстановки данных." back={<ActionLink href="/templates">Отмена</ActionLink>}
      action={<Button variant="primary" disabled={!source || !name.trim()} onClick={() => {
        if (!source || !name.trim()) return;
        const entry = { id: createDemoId(), name: name.trim(), format: source.format, fields: source.fields, updated: "Сегодня" };
        setTemplates((current) => [...current, entry]);
        router.push("/templates");
      }}>Добавить шаблон</Button>}>
      <Panel title="Файл шаблона" className="wf-center">
        <p className="wf-muted">DOCX, ODT или Markdown · до 10 МБ</p>
        <div className="wf-row wf-file"><strong>{source?.name ?? "Файл не выбран"}</strong><Button variant="text" onClick={() => fileInput.current?.click()}>{source ? "Заменить" : "Выбрать файл"}</Button></div>
        <input ref={fileInput} hidden type="file" accept=".docx,.odt,.md,.markdown" onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void selectFile(file);
          event.target.value = "";
        }} />
        {error ? <p role="alert">{error}</p> : null}
        <InputField label="Название" value={name} maxLength={80} onChange={(event) => setName(event.target.value)} />
        {source ? <div className="wf-note"><strong>Поля документа</strong><p>{source.fields.join(" · ") || "Поля вида {{название}} не найдены."}</p>
          {source.format !== "Markdown" ? <small>Демонстрационный набор полей. Распознавание требует серверной обработки.</small> : null}</div> : null}
      </Panel>
    </Screen>
  );

  const visible = templates.filter((entry) => entry.name.toLocaleLowerCase("ru").includes(query.trim().toLocaleLowerCase("ru")));
  return (
    <Screen title="Шаблоны" subtitle="Документы с полями для подстановки данных.">
      <Panel>
        <div className="wf-template-search">
          <InputField label="Поиск" type="search" placeholder="Название шаблона" value={query} onChange={(event) => setQuery(event.target.value)} />
          <ActionLink href="/templates/new" variant="primary">Добавить шаблон</ActionLink>
        </div>
        <Table columns={["Название", "Формат", "Полей", "Изменён", ""]} rows={visible.map((entry) => [
          entry.name, entry.format, entry.fields.length, entry.updated,
          <ActionLink key={entry.id} href={`/templates/fill/${entry.id}`} variant="neutral">Заполнить</ActionLink>,
        ])} />
        {!visible.length ? <p className="wf-muted">Шаблоны не найдены.</p> : null}
        <small>Поддерживаемые форматы шаблонов: DOCX, ODT и Markdown.</small>
      </Panel>
    </Screen>
  );
}

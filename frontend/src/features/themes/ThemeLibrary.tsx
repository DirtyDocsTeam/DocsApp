"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ActionLink, Button, InputField, Panel, Screen, Table } from "@/components/Wireframe";
import { createDemoId, useDemoThemes } from "../demo/DemoProvider";

const filters = ["Все", "Системные", "Мои"];

export function ThemeLibrary() {
  const { themes, setThemes, setStyleSourceName } = useDemoThemes();
  const router = useRouter();
  const importFile = useRef<HTMLInputElement>(null);
  const docxFile = useRef<HTMLInputElement>(null);
  const [filter, setFilter] = useState("Все");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const visible = themes.filter((theme) =>
    (filter === "Все" || theme.system === (filter === "Системные")) && theme.name.toLocaleLowerCase("ru").includes(query.trim().toLocaleLowerCase("ru")));

  async function importTheme(file: File) {
    setError("");
    if (file.size > 1_000_000) {
      setError("Размер файла настроек должен быть не больше 1 МБ.");
      return;
    }
    try {
      const content = await file.text();
      const value: unknown = file.name.toLowerCase().endsWith(".json")
        ? JSON.parse(content)
        : Object.fromEntries(content.split(/\r?\n/).flatMap((line) => {
          const match = /^(name|format|description):\s*(.*)$/.exec(line);
          return match ? [[match[1], match[2].replace(/^"(.*)"$/, "$1")]] : [];
        }));
      if (typeof value !== "object" || !value || !("name" in value) || typeof value.name !== "string" || !value.name.trim()) {
        throw new Error("Invalid style");
      }
      const name = value.name.trim().slice(0, 80);
      const id = createDemoId();
      setThemes((current) => [...current, {
        id, name, system: false, version: "v1",
        format: "format" in value && value.format === "A5" ? "A5" : "A4",
        description: "description" in value && typeof value.description === "string" ? value.description.slice(0, 300) : "",
        styles: [],
      }]);
      router.push(`/styles/edit/${id}`);
    } catch {
      setError("Не удалось прочитать настройки. Укажите название стиля в поле name файла JSON или YAML.");
    }
  }

  return (
    <Screen title="Стили" subtitle="Оформление документа и правила проверки."
      back={<ActionLink href="/collections">Коллекции стилей</ActionLink>} action={<ActionLink href="/styles/new" variant="primary">Создать стиль</ActionLink>}>
      <div className="wf-split">
        <Panel>
          <div className="wf-tabs" aria-label="Источник стиля">{filters.map((label) => (
            <Button variant="tab" key={label} aria-pressed={filter === label} onClick={() => setFilter(label)}>{label}</Button>
          ))}</div>
          <InputField label="Поиск" type="search" placeholder="Название стиля" value={query} onChange={(event) => setQuery(event.target.value)} />
          <Table columns={["Название", "Источник / версия", ""]} rows={visible.map((theme) => [
            theme.name, `${theme.system ? "Системный" : "Мой"} · ${theme.version ?? "v1"}`,
            <ActionLink key={theme.id} href={`/styles/${theme.system ? "copy" : "edit"}/${theme.id}`}>{theme.system ? "Создать копию" : "Изменить"}</ActionLink>,
          ])} />
          {!visible.length ? <p className="wf-muted">Стили не найдены.</p> : null}
        </Panel>
        <Panel title="Добавить стиль">
          <div className="wf-drop wf-import">
            <h3>Из файла настроек</h3><p className="wf-muted">JSON или YAML</p>
            <Button onClick={() => importFile.current?.click()}>Выбрать файл</Button>
            <input ref={importFile} hidden type="file" accept=".json,.yaml,.yml" onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void importTheme(file);
              event.target.value = "";
            }} />
          </div>
          {error ? <p role="alert">{error}</p> : null}
          <hr className="wf-rule" />
          <h2>Из готового документа</h2>
          <p className="wf-muted">Извлечь оформление из DOCX и проверить распознанные стили.</p>
          <div><Button onClick={() => docxFile.current?.click()}>Выбрать DOCX</Button></div>
          <input ref={docxFile} hidden type="file" accept=".docx" onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            if (!/\.docx$/i.test(file.name) || file.size > 10_000_000) {
              setError("Выберите DOCX размером до 10 МБ.");
              return;
            }
            setStyleSourceName(file.name);
            router.push("/styles/extract");
          }} />
        </Panel>
      </div>
    </Screen>
  );
}

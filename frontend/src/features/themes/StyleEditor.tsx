"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ActionLink, Button, CheckboxField, InputField, Panel, Screen, SelectField, Table } from "@/components/Wireframe";
import { AppIcon } from "@/components/AppIcon";
import { ServerThemes } from "./ServerThemes";
import { useDemoIdentity, createDemoId, useDemoThemes, useWorkspaceDraft } from "../demo/DemoProvider";

const formattingGroups = [
  { name: "Основной текст", fields: [
    ["Шрифт", "Times New Roman", "Arial", "Georgia"],
    ["Размер", "14 пт", "12 пт", "16 пт"],
    ["Интервал", "1,5", "1,15", "2,0"],
    ["Первая строка", "1,25 см"],
    ["Выравнивание", "По ширине", "По левому краю"],
    ["После абзаца", "0 пт"],
  ] },
  { name: "Страница", fields: [["Формат страницы", "A4", "A5"], ["Слева", "30 мм"], ["Справа", "15 мм"], ["Сверху", "20 мм"], ["Снизу", "20 мм"]] },
  { name: "Заголовки", fields: [["Размер заголовка", "20 пт", "18 пт", "16 пт"]] },
  { name: "Списки", fields: [["Отступ списка", "1,25 см"]] },
  { name: "Рисунки и таблицы", fields: [["Подпись таблицы", "Перед таблицей", "После таблицы"]] },
];

export function StyleEditor({ id, mode }: { id?: string; mode: "edit" | "new" | "copy" | "rules" }) {
  const router = useRouter();
  const { server } = useDemoIdentity();
  const { themes, setThemes, setCollections } = useDemoThemes();
  const { setDraft } = useWorkspaceDraft();
  const original = themes.find((theme) => theme.id === id);
  const creating = mode === "new" || mode === "copy";
  const readOnly = !creating && Boolean(original?.system);
  const [rules, setRules] = useState(mode === "rules");
  const [name, setName] = useState(mode === "copy" && original ? `${original.name} — копия` : original?.name ?? "Новый стиль");
  const [settings, setSettings] = useState(original?.settings ?? {});
  const [opened, setOpened] = useState<string[]>(["Основной текст", "Страница"]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(100);

  function setValue(label: string, value: string) {
    setSettings((current) => ({ ...current, [label]: value }));
  }

  function field(values: string[]) {
    const [label, initial, ...options] = values;
    const value = settings[label] ?? initial;
    return options.length ? (
      <SelectField key={label} label={label} value={value} disabled={readOnly} onChange={(event) => setValue(label, event.target.value)}>
        {[initial, ...options].map((option) => <option key={option}>{option}</option>)}
      </SelectField>
    ) : <InputField key={label} label={label} value={value} disabled={readOnly} onChange={(event) => setValue(label, event.target.value)} />;
  }

  function rule(label: string) {
    return <CheckboxField key={label} label={label} checked={settings[label] !== "нет"} disabled={readOnly}
      onChange={(event) => setValue(label, event.target.checked ? "да" : "нет")} />;
  }

  function save() {
    if (readOnly || !name.trim()) return;
    const nextId = creating || !original ? createDemoId() : original.id;
    const next = {
      id: nextId, name: name.trim(), description: original?.description ?? "", system: false,
      version: creating ? "v1" : original?.version ?? "v1",
      format: (settings["Формат страницы"] ?? original?.format) === "A5" ? "A5" as const : "A4" as const,
      styles: original?.styles ?? [], settings,
    };
    setThemes((current) => creating || !original ? [...current, next] : current.map((theme) => theme.id === nextId ? next : theme));
    setDraft((current) => ({ ...current, themeId: nextId }));
    router.push("/themes");
  }

  if (server.workspace) return <ServerThemes themes={server.workspace.themes} refresh={server.refresh} />;

  return (
    <Screen title={name || "Новый стиль"}
      subtitle={readOnly ? "Системный стиль. Создайте копию, чтобы изменить настройки." :
        rules ? "Правила преобразования и проверки текста" : "Оформление текста и страницы"}
      back={<ActionLink href="/themes">К списку стилей</ActionLink>}
      action={readOnly ? <ActionLink href={`/styles/copy/${original?.id}`} variant="primary">Создать копию</ActionLink> : <Button variant="primary" onClick={save} disabled={!name.trim()}>Сохранить стиль</Button>}>
      <div className="wf-layout-tabs">
        <div className="wf-tabs">
          <Button variant="tab" aria-pressed={!rules} onClick={() => setRules(false)}>Оформление</Button>
          <Button variant="tab" aria-pressed={rules} onClick={() => setRules(true)}>Правила</Button>
        </div>
        {rules ? (
          <div className="wf-split wf-split-equal">
            <Panel title="Текст и структура">
              {rule("Нумеровать заголовки")}
              {field(["Формат нумерации", "1 / 1.1 / 1.1.1", "I / A / 1"])}
              {rule("Сохранять текст блоков кода")}
              {field(["Знак в конце пункта списка", "Точка с запятой; последний — точка", "Точка", "Сохранить как есть"])}
            </Panel>
            <Panel title="Ссылки и ограничения">
              {["Нумеровать рисунки и таблицы", "Создавать перекрёстные ссылки", "Собирать список источников"].map(rule)}
              {field(["Максимальная глубина списка", "3", "2", "4"])}
              {rule("Останавливать сборку при ошибке")}
              <small>Предупреждения не блокируют скачивание.</small>
            </Panel>
          </div>
        ) : (
          <div className="wf-split wf-style-editor">
            <Panel className="wf-scroll-settings">
              {creating ? <InputField label="Название" value={name} maxLength={80} onChange={(event) => setName(event.target.value)} /> : null}
              {formattingGroups.map(({ name, fields }) => (
                <div className="wf-flow wf-settings-group" key={name}>
                  <Button variant="text" className="wf-between" aria-expanded={opened.includes(name)} onClick={() => setOpened((current) => current.includes(name) ? current.filter((item) => item !== name) : [...current, name])}>
                    <strong>{name}</strong><AppIcon name="chevron" size={18} />
                  </Button>
                  {opened.includes(name) ? <div className="wf-pair">{fields.map(field)}</div> : null}
                </div>
              ))}
              {original && !readOnly && !creating ? <>
                <InputField label="Название" value={name} maxLength={80} onChange={(event) => setName(event.target.value)} />
                {confirmDelete ? <div className="wf-inline">
                  <Button variant="primary" onClick={() => {
                    setThemes((current) => current.filter((theme) => theme.id !== original.id));
                    setCollections((current) => current.map((collection) => ({ ...collection, themeIds: collection.themeIds.filter((themeId) => themeId !== original.id) })));
                    router.push("/themes");
                  }}>Подтвердить удаление стиля</Button>
                  <Button onClick={() => setConfirmDelete(false)}>Отмена</Button>
                </div> : <Button variant="text" onClick={() => setConfirmDelete(true)}>Удалить стиль</Button>}
              </> : null}
            </Panel>
            <Panel className="wf-preview-canvas">
              <div className="wf-row"><span>PDF　<small>Масштаб: по ширине</small></span><div className="wf-zoom">
                <Button variant="text" aria-label="Уменьшить масштаб" disabled={zoom <= 70} onClick={() => setZoom((current) => current - 10)}>−</Button>
                {zoom}%<Button variant="text" aria-label="Увеличить масштаб" disabled={zoom >= 130} onClick={() => setZoom((current) => current + 10)}>+</Button>
              </div></div>
              <article className="wf-paper wf-flow" style={{ width: `min(100%, ${460 * zoom / 100}px)`, fontFamily: settings["Шрифт"] ?? "Times New Roman", fontSize: `${Number.parseInt(settings["Размер"] ?? "14", 10)}px` }}>
                <h2>{page === 1 ? name : ["Результаты", "Диаграммы", "Источники"][page - 2]}</h2>
                <p>В этом разделе приведены результаты работы и сравнение показателей.</p>
                <p>Таблица 1 — Основные показатели</p>
                <Table columns={["Параметр", "Значение"]} rows={[["Формат", "DOCX / PDF"]]} />
              </article>
              <div className="wf-footer-end">
                <Button variant="text" aria-label="Предыдущая страница" disabled={page === 1} onClick={() => setPage((current) => current - 1)}>‹</Button>
                <small>Страница {page} из 4</small>
                <Button variant="text" aria-label="Следующая страница" disabled={page === 4} onClick={() => setPage((current) => current + 1)}>›</Button>
              </div>
            </Panel>
          </div>
        )}
      </div>
    </Screen>
  );
}

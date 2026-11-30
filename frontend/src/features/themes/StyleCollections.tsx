"use client";

import { useState } from "react";
import { ActionLink, Button, CheckboxField, InputField, Panel, Screen, SelectField, Table } from "@/components/Wireframe";
import { createDemoId, useDemoThemes } from "../demo/DemoProvider";

type CollectionAction = "new" | "rename" | "access" | "add";

export function StyleCollections() {
  const { collections, setCollections, themes } = useDemoThemes();
  const [id, setId] = useState("work");
  const [action, setAction] = useState<CollectionAction | null>(null);
  const [name, setName] = useState("");
  const [exportId, setExportId] = useState("");
  const [format, setFormat] = useState("JSON");
  const [error, setError] = useState("");
  const collection = collections.find((entry) => entry.id === id);
  const members = collection ? themes.filter((theme) => collection.themeIds.includes(theme.id)) : themes;
  const exportTheme = members.find((theme) => theme.id === exportId) ?? members[0];

  function toggleMember(themeId: string, added: boolean) {
    setCollections((current) => current.map((entry) => entry.id !== id ? entry : {
      ...entry, themeIds: added ? [...new Set([...entry.themeIds, themeId])] : entry.themeIds.filter((member) => member !== themeId),
    }));
  }

  function saveName() {
    const value = name.trim();
    if (!value) return;
    if (collections.some((entry) => (action !== "rename" || entry.id !== id) && entry.name.toLocaleLowerCase("ru") === value.toLocaleLowerCase("ru"))) {
      setError("Коллекция с таким названием уже есть.");
      return;
    }
    if (action === "new") {
      const nextId = createDemoId();
      setCollections((current) => [...current, { id: nextId, name: value, themeIds: [] }]);
      setId(nextId);
    } else {
      setCollections((current) => current.map((entry) => entry.id === id ? { ...entry, name: value } : entry));
    }
    setAction(null);
    setError("");
  }

  function open(next: CollectionAction) {
    setError("");
    setName(next === "rename" ? collection?.name ?? "" : "");
    setAction(next);
  }

  const exportText = exportTheme ? (format === "YAML"
    ? `name: ${JSON.stringify(exportTheme.name)}\nformat: ${exportTheme.format}\ndescription: ${JSON.stringify(exportTheme.description)}\n`
    : JSON.stringify(exportTheme, null, 2)) : "";

  return (
    <Screen title="Коллекции стилей" subtitle="Сгруппируйте стили для проекта или команды."
      back={<ActionLink href="/themes">Все стили</ActionLink>}
      action={<>
        <Button disabled={!collection} onClick={() => open("add")}>Добавить стили</Button>
        {exportTheme ? <a className="wf-button wf-primary" href={`data:text/plain;charset=utf-8,${encodeURIComponent(exportText)}`} download={`style.${format.toLowerCase()}`}>Скачать стиль</a> : <Button variant="primary" disabled>Скачать стиль</Button>}
      </>}>
      <div className="wf-split wf-collection-grid">
        <Panel title="Коллекции">
          <Button variant="text" aria-pressed={!collection} onClick={() => { setId(""); setAction(null); }}>Все стили · {themes.length}</Button>
          {collections.map((entry) => <Button key={entry.id} variant="text" aria-pressed={entry.id === id} onClick={() => { setId(entry.id); setAction(null); }}>{entry.name} · {entry.themeIds.length}</Button>)}
          <Button onClick={() => open("new")}>Новая коллекция</Button>
        </Panel>
        <Panel>
          <div className="wf-row"><h2>{collection?.name ?? "Все стили"}</h2>{collection ? <div className="wf-inline">
            <Button variant="text" onClick={() => open("rename")}>Переименовать</Button>
            <Button variant="text" onClick={() => open("access")}>Доступ</Button>
          </div> : null}</div>
          {action === "new" || action === "rename" ? <form className="wf-note" onSubmit={(event) => { event.preventDefault(); saveName(); }}>
            <InputField label="Название коллекции" value={name} required maxLength={80} onChange={(event) => setName(event.target.value)} />
            <div className="wf-inline"><Button variant="primary" type="submit">Сохранить</Button><Button onClick={() => setAction(null)}>Отмена</Button></div>
            {error ? <p role="alert">{error}</p> : null}
          </form> : null}
          {action === "access" ? <div className="wf-note"><p>Коллекция доступна в этой вкладке. Доступ для команды появится после подключения аккаунтов.</p><div><Button onClick={() => setAction(null)}>Закрыть</Button></div></div> : null}
          {action === "add" ? <div className="wf-note">
            {themes.map((theme) => <CheckboxField key={theme.id} label={theme.name} checked={members.some((item) => item.id === theme.id)} onChange={(event) => toggleMember(theme.id, event.target.checked)} />)}
            <div><Button onClick={() => setAction(null)}>Готово</Button></div>
          </div> : null}
          <Table columns={["Стиль", "Версия", ""]} rows={members.map((theme) => [
            theme.name, theme.version ?? "v1",
            collection ? <Button key={theme.id} variant="text" onClick={() => toggleMember(theme.id, false)}>Убрать</Button> :
              <ActionLink key={theme.id} href={`/styles/${theme.system ? "copy" : "edit"}/${theme.id}`}>Открыть</ActionLink>,
          ])} />
          <div className="wf-pair">
            <SelectField label="Стиль для экспорта" value={exportTheme?.id ?? ""} onChange={(event) => setExportId(event.target.value)}>
              {!members.length ? <option value="">Нет стилей</option> : null}{members.map((theme) => <option key={theme.id} value={theme.id}>{theme.name} · {theme.version ?? "v1"}</option>)}
            </SelectField>
            <SelectField label="Формат" value={format} onChange={(event) => setFormat(event.target.value)}><option>JSON</option><option>YAML</option></SelectField>
          </div>
          <small>Удаление из коллекции сохраняет сам стиль.</small>
        </Panel>
      </div>
    </Screen>
  );
}

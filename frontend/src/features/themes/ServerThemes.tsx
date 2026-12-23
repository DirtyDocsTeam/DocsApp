"use client";

import { useState } from "react";
import { ActionLink, Button, InputField, Panel, Screen, SelectField, Table } from "@/components/Wireframe";
import { createTheme } from "../api/themes";
import { useWorkspaceDraft } from "../demo/DemoProvider";
import type { Theme } from "../demo/demo-data";

export function ServerThemes({ themes, refresh }: { themes: Theme[]; refresh: () => Promise<void> }) {
  const { draft, setDraft } = useWorkspaceDraft();
  const [query, setQuery] = useState("");
  const [name, setName] = useState("");
  const [format, setFormat] = useState<"A4" | "A5">("A4");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const visible = themes.filter((theme) => theme.name.toLowerCase().includes(query.toLowerCase().trim()));

  function select(themeId: string) {
    setDraft((current) => ({ ...current, themeId }));
  }

  async function save() {
    if (!name.trim() || busy) return;
    setBusy(true);
    setError(false);
    try {
      select(await createTheme(name.trim(), format));
      setName("");
      setQuery("");
      await refresh();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen title="Стили" subtitle="Выберите стиль сервера для текущего документа."
      back={<ActionLink href="/collections">Коллекции стилей</ActionLink>}
      action={<ActionLink href="/create/settings" variant="primary">Настроить документ</ActionLink>}>
      <div className="wf-split">
        <Panel>
          <InputField label="Поиск по названию" type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
          {visible.length ? <Table columns={["Стиль", ""]} rows={visible.map((theme) => [
            theme.name,
            <Button key={theme.id} variant="tab" aria-pressed={draft.themeId === theme.id} onClick={() => select(theme.id)}>
              {draft.themeId === theme.id ? "Выбран" : "Выбрать"}
            </Button>,
          ])} /> : <p className="wf-muted">{themes.length ? "Стили не найдены." : "Создайте первый стиль."}</p>}
        </Panel>
        <Panel title="Новый личный стиль">
          <InputField label="Название" maxLength={80} value={name} onChange={(event) => setName(event.target.value)} />
          <SelectField label="Формат страницы" value={format} onChange={(event) => setFormat(event.target.value === "A5" ? "A5" : "A4")}>
            <option>A4</option><option>A5</option>
          </SelectField>
          <small>Книжная ориентация. Поля слева 30 мм, справа 15 мм, сверху и снизу 20 мм.</small>
          <Button variant="primary" disabled={!name.trim() || busy} onClick={save}>Создать стиль</Button>
          {error ? <p role="alert">Не удалось сохранить стиль. Проверьте подключение и права доступа.</p> : null}
        </Panel>
      </div>
    </Screen>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ActionLink, Button, InputField, Panel, Screen } from "@/components/Wireframe";
import { ServerThemes } from "./ServerThemes";
import { useDemoIdentity, createDemoId, useDemoThemes } from "../demo/DemoProvider";

const recognized = [
  ["Раздел", "Заголовок 1"], ["Подраздел", "Заголовок 2"], ["Обычный", "Основной текст"], ["Название рисунка", "Подпись рисунка"],
] as const;

export function StyleExtraction() {
  const router = useRouter();
  const { server } = useDemoIdentity();
  const { styleSourceName, setThemes } = useDemoThemes();
  const [name, setName] = useState("Стиль из образца");
  const [roles, setRoles] = useState<Record<string, string>>(() => Object.fromEntries(recognized));

  if (server.workspace) return <ServerThemes themes={server.workspace.themes} refresh={server.refresh} />;

  return (
    <Screen title="Проверьте распознанные стили" subtitle={`${styleSourceName} · демонстрационный результат извлечения`}
      back={<ActionLink href="/themes">Отмена</ActionLink>}
      action={<Button variant="primary" disabled={!name.trim()} onClick={() => {
        const id = createDemoId();
        setThemes((current) => [...current, { id, name: name.trim(), description: "Стиль из демонстрационного образца", format: "A4", system: false, version: "v1", settings: roles, styles: [] }]);
        router.push("/themes");
      }}>Сохранить стиль</Button>}>
      <div className="wf-split">
        <Panel title="Назначьте роли">
          <div className="wf-pair"><small>СТИЛЬ В DOCX</small><small>РОЛЬ В ДОКУМЕНТЕ</small></div>
          {recognized.map(([label]) => <div className="wf-pair wf-mapping" key={label}>
            <span>{label}</span>
            <select className="wf-control" aria-label={`Роль: ${label}`} value={roles[label]} onChange={(event) => {
              const role = event.target.value;
              setRoles((current) => ({ ...current, [label]: role }));
            }}>{recognized.map(([, role]) => <option key={role}>{role}</option>)}</select>
          </div>)}
        </Panel>
        <Panel title="Новый стиль">
          <InputField label="Название" maxLength={80} value={name} onChange={(event) => setName(event.target.value)} />
          <p>Times New Roman · 14 пт · интервал 1,5</p><p>A4 · поля 30 / 15 / 20 / 20 мм</p>
          <div className="wf-note"><strong>Проверьте основной текст</strong><p className="wf-muted">Параметры показаны на демонстрационном примере.</p></div>
        </Panel>
      </div>
    </Screen>
  );
}

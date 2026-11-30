"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ActionLink, Button, Panel, Screen } from "@/components/Wireframe";
import { useMarkdownFile } from "./useMarkdownFile";

export function ConversionStart() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const { load, error, reading } = useMarkdownFile(() => router.push("/create/settings"));

  return (
    <Screen title="Создайте документ из Markdown" subtitle="Выберите файл, настройте оформление и скачайте результат." note="Документы хранятся 3 часа, вложения — 7 дней">
      <div className="wf-split">
        <Panel title="Markdown → DOCX / PDF" className="wf-landing">
          <div className="wf-drop" data-dragging={dragging}
            onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
            onDragLeave={(event) => { if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragging(false); }}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              const file = event.dataTransfer.files[0];
              if (file) void load(file);
            }}>
            <h2>Перетащите файл Markdown</h2>
            <p className="wf-muted">Файл .md до 10 МБ</p>
            <Button variant="primary" disabled={reading} onClick={() => input.current?.click()}>{reading ? "Читаем файл…" : "Выбрать файл"}</Button>
            <input ref={input} hidden type="file" accept=".md,.markdown" onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void load(file);
              event.target.value = "";
            }} />
            {error ? <p role="alert">{error}</p> : null}
          </div>
          <p className="wf-muted">Вложения можно добавить на следующем шаге.</p>
          <p className="wf-inline"><strong>Результат:</strong><span>DOCX &nbsp;·&nbsp; PDF</span></p>
        </Panel>
        <div className="wf-flow wf-flow-gap wf-landing-aside">
          <Panel title="Заполнить шаблон">
            <p className="wf-muted">Один документ или несколько из таблицы.</p>
            <ActionLink href="/templates" variant="neutral">Выбрать шаблон</ActionLink>
          </Panel>
          <Panel title="Проверить документ">
            <p className="wf-muted">Найдите отклонения от нужного оформления.</p>
            <ActionLink href="/check" variant="neutral">Начать проверку</ActionLink>
          </Panel>
          <div><ActionLink href="/reverse">Преобразовать DOCX / ODT в Markdown</ActionLink></div>
        </div>
      </div>
    </Screen>
  );
}

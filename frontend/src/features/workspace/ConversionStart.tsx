"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { AppIcon } from "@/components/AppIcon";
import { Button } from "@/components/Wireframe";
import { useMarkdownFile } from "./useMarkdownFile";

const formats = [
  { name: "Markdown", extension: ".md", description: "Исходный файл" },
  { name: "DOCX", extension: ".docx", description: "Для правок" },
  { name: "PDF", extension: ".pdf", description: "Просмотр" },
];

export function ConversionStart() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const { load, error, reading } = useMarkdownFile(() => router.push("/create/settings"));

  return (
    <section className="dashboard-converter" id="convert" tabIndex={-1} aria-labelledby="convert-title">
      <div className="conversion-upload">
        <div className="conversion-heading">
          <h2 id="convert-title">Конвертация Markdown</h2>
          <p>Подготовьте документ в DOCX или PDF.</p>
        </div>
        <div className="conversion-drop" data-dragging={dragging}
          onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
          onDragLeave={(event) => { if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragging(false); }}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            const file = event.dataTransfer.files[0];
            if (file) void load(file);
          }}>
          <div className="conversion-drop-icon"><AppIcon name="upload" size={24} /></div>
          <div>
            <h3>Перетащите файл Markdown</h3>
            <p>.md или .markdown до 10 МБ</p>
          </div>
          <Button variant="primary" disabled={reading} onClick={() => input.current?.click()}>
            {reading ? "Читаем файл…" : "Выбрать файл"}<AppIcon name="arrow" size={17} />
          </Button>
          <input ref={input} hidden type="file" accept=".md,.markdown" onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void load(file);
            event.target.value = "";
          }} />
          {error ? <p role="alert">{error}</p> : null}
        </div>
        <p className="conversion-note">Вложения можно добавить на следующем шаге.</p>
      </div>
      <ul className="conversion-formats" aria-label="Форматы файлов">
        {formats.map(({ name, extension, description }) => (
          <li key={name}>
            <span className="conversion-format-label" aria-hidden="true">{extension}</span>
            <span><strong>{name}</strong><small>{description}</small></span>
          </li>
        ))}
      </ul>
    </section>
  );
}

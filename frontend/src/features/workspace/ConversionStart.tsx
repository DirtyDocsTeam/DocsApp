"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { AppIcon } from "@/components/AppIcon";
import { ActionLink, Button } from "@/components/Wireframe";
import { useMarkdownFile } from "./useMarkdownFile";

export function ConversionStart() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const { load, error, reading } = useMarkdownFile({
    onLoaded: () => router.push("/create/settings"),
    newDocument: true,
  });

  return (
    <section className="dashboard-converter" id="convert" tabIndex={-1} aria-labelledby="convert-title">
      <div className="conversion-upload">
        <div className="conversion-heading">
          <div className="conversion-steps" aria-label="Вход и форматы результата">
            <span>Markdown</span><AppIcon name="arrow" size={14} /><span>DOCX</span><span>PDF</span>
          </div>
          <h2 id="convert-title">Оформите документ</h2>
          <p>Загрузите исходник, выберите стиль и проверьте оформление.</p>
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
          <div className="conversion-drop-icon"><AppIcon name="upload" size={21} /></div>
          <div>
            <h3>Перетащите файл Markdown</h3>
            <p>.md или .markdown до 10 МБ</p>
          </div>
          <Button className="conversion-choose" disabled={reading} onClick={() => input.current?.click()}>
            {reading ? "Читаем файл…" : "Выбрать файл"}<AppIcon name="arrow" size={16} />
          </Button>
          <input ref={input} hidden type="file" accept=".md,.markdown" onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void load(file);
            event.target.value = "";
          }} />
          {error ? <p role="alert">{error}</p> : null}
        </div>
        <ActionLink className="conversion-editor-link" href="/editor">Открыть редактор Markdown <AppIcon name="chevron" size={15} /></ActionLink>
      </div>
      <div className="conversion-art" aria-hidden="true">
        <div className="conversion-sheet conversion-sheet-source"><span>.md</span><i /><i /><i /><i /></div>
        <div className="conversion-sheet conversion-sheet-result"><span>PDF</span><i /><i /><i /><i /></div>
        <span className="conversion-art-arrow"><AppIcon name="arrow" size={25} /></span>
      </div>
    </section>
  );
}

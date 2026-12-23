"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { AppIcon } from "@/components/AppIcon";
import { Button } from "@/components/Wireframe";
import { useDemoIdentity } from "../demo/DemoProvider";
import { useMarkdownFile } from "./useMarkdownFile";

const tools = [
  { href: "/editor", label: "Редактор", detail: "Ввести текст Markdown", icon: "edit" },
  { href: "/check", label: "Проверка", detail: "Оформление DOCX", icon: "check" },
  { href: "/reverse", label: "В Markdown", detail: "Из DOCX или ODT", icon: "reverse" },
] as const;

export function ConversionStart() {
  const { signedIn } = useDemoIdentity();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const { load, error, reading } = useMarkdownFile({
    onLoaded: () => router.push("/create/settings"),
    newDocument: true,
  });

  return (
    <section className="converter" id="convert" tabIndex={-1} aria-label="Создание документа">
      <div className="drop-area" data-dragging={dragging}
        onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
        onDragLeave={(event) => { if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragging(false); }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const file = event.dataTransfer.files[0];
          if (file) void load(file);
        }}>
        <svg className="upload-paper" viewBox="0 0 112 86" fill="none" aria-hidden="true">
          <g transform="rotate(-16 51 46)">
            <rect x="22" y="12" width="54" height="65" rx="7" fill="var(--brand-fill)"/>
            <path d="M30 26h25M30 32h17" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
          </g>
          <g transform="rotate(10 60 43)">
            <path d="M38 10q0-6 6-6h31l16 16v48q0 6-6 6H44q-6 0-6-6Z" fill="white" stroke="var(--foreground)" strokeWidth="2.5"/>
            <path d="M75 5v10q0 5 5 5h10M49 32h30M49 40h30M49 48h18" stroke="var(--foreground)" strokeWidth="2.5" strokeLinecap="round"/>
          </g>
          <circle cx="85" cy="63" r="18" fill="var(--foreground)" />
          <path d="M85 71V55m-7 7 7-7 7 7" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <h2>{dragging ? "Отпустите файл здесь" : "Перетащите файл Markdown"}</h2>
        <p>.md или .markdown до 10 МБ</p>
        <Button variant="primary" disabled={reading} onClick={() => input.current?.click()}>
          <AppIcon name="upload" size={17} />{reading ? "Читаем файл…" : "Выбрать файл"}
        </Button>
        <input ref={input} hidden type="file" accept=".md,.markdown" onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void load(file);
          event.target.value = "";
        }} />
        {error ? <p role="alert">{error}</p> : null}
        {!error ? <small>{signedIn ? "Выберите DOCX или PDF после загрузки" : "Сохранить PDF можно через меню печати."}</small> : null}
      </div>
      <nav className="document-tools" aria-label="Инструменты">
        {tools.map(({ href, label, detail, icon }) => (
          <Link href={href} key={href}>
            <AppIcon name={icon} size={21} />
            <strong>{label}</strong>
            <span>{detail}</span>
            <AppIcon name="chevron" size={16} />
          </Link>
        ))}
      </nav>
    </section>
  );
}

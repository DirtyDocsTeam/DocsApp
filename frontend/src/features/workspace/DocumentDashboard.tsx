"use client";

import Image from "next/image";
import Link from "next/link";
import { AppIcon } from "@/components/AppIcon";
import decor from "../../../design/decor.jpg";
import { useDemoIdentity, useDemoThemes, useWorkspaceDraft } from "../demo/DemoProvider";
import { JobList } from "../jobs/JobList";
import { TemplateFormatIcon } from "../templates/TemplateFormatIcon";
import { useTemplateDemo } from "../templates/TemplateDemoProvider";
import { ConversionStart } from "./ConversionStart";
import { initialDraft } from "./workspace-draft";

export function DocumentDashboard() {
  const { signedIn, server } = useDemoIdentity();
  const { draft } = useWorkspaceDraft();
  const { themes } = useDemoThemes();
  const { templates } = useTemplateDemo();
  const theme = themes.find(({ id }) => id === draft.themeId) ?? themes[0];
  const example = draft.source === initialDraft.source && draft.sourceName === initialDraft.sourceName && !draft.attachments.length;

  return (
    <div className="dashboard">
      <div className="dashboard-work">
        <div className="dashboard-heading">
          <h1>Новый документ</h1>
          <Link href="/service" data-offline={server.phase === "offline"}>
            {signedIn ? "Сервер подключён" : server.phase === "offline" ? "Сервер недоступен" : "Локальный режим"}
            <AppIcon name="chevron" size={14} />
          </Link>
        </div>
        <ConversionStart />
        <JobList recent />
      </div>
      <aside className="dashboard-aside" aria-label="Черновик, шаблоны и стили">
        <Link className="draft-folder" href="/editor">
          <svg className="folder-layers" viewBox="0 0 360 184" preserveAspectRatio="none" aria-hidden="true">
            {([["var(--brand-tint)", 0], ["var(--brand-fill)", 11], ["#111", 22]] as const).map(([fill, y]) => (
              <path key={fill} fill={fill} transform={`translate(0 ${y})`}
                d="M0 22Q0 0 22 0H166C184 0 187 22 205 22H338Q360 22 360 44V184H0Z" />
            ))}
          </svg>
          <span><AppIcon name="edit" size={15} />{example ? "Пример Markdown" : "Черновик"}</span>
          <strong>{draft.sourceName || "Без названия"}</strong>
          <span>Открыть в редакторе <AppIcon name="arrow" size={17} /></span>
          <Image src={decor} alt="" sizes="210px" priority />
        </Link>
        <section className="dashboard-templates" aria-labelledby="templates-title">
          <div className="section-title">
            <h2 id="templates-title">Шаблоны</h2>
            <Link href="/templates">Все шаблоны <AppIcon name="chevron" size={15} /></Link>
          </div>
          <ul className="template-list">
            {templates.slice(0, 3).map((template) => (
              <li key={template.id}>
                <Link href={`/templates/fill/${template.id}`}>
                  <TemplateFormatIcon format={template.format} />
                  <strong>{template.name}</strong>
                  <AppIcon name="chevron" size={16} />
                </Link>
              </li>
            ))}
          </ul>
          <Link className="template-add" href="/templates/new"><AppIcon name="plus" size={18} />Добавить шаблон</Link>
        </section>
        <Link href="/themes" className="style-link">
          <span>Стили оформления</span>
          <strong>{signedIn && !server.workspace?.themes.length ? "Создать стиль" : theme.name}</strong>
          <span>К библиотеке <AppIcon name="arrow" size={17} /></span>
          <b aria-hidden="true">Aa</b>
        </Link>
      </aside>
    </div>
  );
}

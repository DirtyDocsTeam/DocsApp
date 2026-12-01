"use client";

import { useDeferredValue, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AppIcon } from "@/components/AppIcon";
import { ActionLink, Button, CheckboxField, Panel, Screen, SelectField } from "@/components/Wireframe";
import { useDemoJobs, useDemoThemes, useWorkspaceDraft } from "../demo/DemoProvider";
import { DocumentPreview } from "./DocumentPreview";
import { checkMarkdown, readPreview } from "./markdown";

export function ConversionPreview() {
  const router = useRouter();
  const { draft, setDraft } = useWorkspaceDraft();
  const { themes } = useDemoThemes();
  const { createJob } = useDemoJobs();
  const [structure, setStructure] = useState(true);
  const [formatting, setFormatting] = useState(true);
  const [section, setSection] = useState<string | null>(null);
  const [zoom, setZoom] = useState(100);
  const [font, setFont] = useState("Times New Roman");
  const [size, setSize] = useState("14");
  const [spacing, setSpacing] = useState("1.5");
  const [numbered, setNumbered] = useState(true);
  const [submitting, navigate] = useTransition();
  const source = useDeferredValue(draft.source);
  const theme = themes.find(({ id }) => id === draft.themeId) ?? themes[0];
  const formats = draft.formats ?? [draft.format];
  const headings = readPreview(source).blocks.filter((block) => block.type === "heading");
  const findings = checkMarkdown(source);
  const errors = findings.filter(({ severity }) => severity === "error").length;
  const sectionIndex = Math.max(0, headings.findIndex(({ text }) => text === section));
  const currentPage = headings.length ? sectionIndex + 1 : 1;
  const totalPages = Math.max(1, headings.length);
  const sectionSource = section && headings.length
    ? source.split("\n").slice(headings[sectionIndex].line, headings[sectionIndex + 1]?.line).join("\n")
    : source;

  function goToPage(index: number) {
    setSection(headings[index]?.text ?? null);
  }

  function submit() {
    if (submitting || !draft.source.trim() || !formats.length) return;
    const id = createJob({
      sourceName: draft.sourceName, attachmentCount: draft.attachments.length, themeName: theme.name,
      format: formats[0], formats, findings: checkMarkdown(draft.source),
    });
    navigate(() => router.push(`/jobs/${id}`));
  }

  return (
    <Screen title="Предпросмотр" subtitle={`${draft.sourceName} · ${theme.name}${theme.version ? `, ${theme.version}` : ""} · ${totalPages} стр.`}
      back={<ActionLink href="/create/settings">К настройкам</ActionLink>} note="Панели можно свернуть"
      action={<Button variant="primary" onClick={submit} disabled={submitting || !formats.length || !draft.source.trim()}>Создать документы</Button>}>
      <div className="wf-preview-grid" style={{ gridTemplateColumns: `${structure ? "minmax(168px, 220fr)" : "52px"} minmax(0, 792fr) ${formatting ? "minmax(240px, 300fr)" : "52px"}` }}>
        <Panel className={structure ? "wf-preview-side" : "wf-preview-collapsed"}>
          <div className="wf-row">
            {structure ? <h3>Структура</h3> : null}
            <Button className="wf-icon-button" aria-label={structure ? "Свернуть структуру" : "Развернуть структуру"} aria-expanded={structure} onClick={() => setStructure((open) => !open)}>
              <AppIcon name="chevron" size={16} className={structure ? "wf-chevron-back" : undefined} />
            </Button>
          </div>
          {structure ? <>
            <ul className="wf-structure">{headings.map(({ line, text, level }, index) => (
              <li key={line} style={{ paddingInlineStart: Math.min(level - 1, 3) * 8 }}><Button variant="text" onClick={() => goToPage(index)}>{numbered ? `${index + 1}. ` : ""}{text}</Button></li>
            ))}</ul>
            <hr className="wf-rule" />
            <small>Ошибок: {errors} · Предупреждений: {findings.length - errors}</small>
            {errors ? <div><ActionLink href="/create/errors">Показать ошибки</ActionLink></div> : null}
          </> : null}
        </Panel>
        <Panel className="wf-preview-canvas">
          <div className="wf-row">
            <span className="wf-preview-format">{formats.includes("PDF") ? "PDF" : "DOCX"}</span>
            <div className="wf-zoom">
              <Button className="wf-icon-button" aria-label="Уменьшить масштаб" disabled={zoom <= 70} onClick={() => setZoom((value) => value - 10)}><AppIcon name="minus" size={16} /></Button>{zoom}%
              <Button className="wf-icon-button" aria-label="Увеличить масштаб" disabled={zoom >= 130} onClick={() => setZoom((value) => value + 10)}><AppIcon name="plus" size={16} /></Button>
            </div>
          </div>
          <div className="wf-paper" style={{ width: `min(100%, ${460 * zoom / 100}px)`, "--paper-font": font, "--paper-size": `${Number(size) * zoom / 100}px`, "--paper-spacing": spacing } as React.CSSProperties}>
            <DocumentPreview source={sectionSource} theme={theme} />
          </div>
          <div className="wf-footer-end">
            <Button className="wf-icon-button" aria-label="Предыдущая страница" disabled={currentPage <= 1} onClick={() => goToPage(sectionIndex - 1)}><AppIcon name="chevron" size={16} className="wf-chevron-back" /></Button>
            <small>Страница {currentPage} из {totalPages}</small>
            <Button className="wf-icon-button" aria-label="Следующая страница" disabled={currentPage >= totalPages} onClick={() => goToPage(sectionIndex + 1)}><AppIcon name="chevron" size={16} /></Button>
          </div>
        </Panel>
        <Panel className={formatting ? "wf-preview-side" : "wf-preview-collapsed"}>
          <div className="wf-row">
            {formatting ? <h3>Оформление</h3> : null}
            <Button className="wf-icon-button" aria-label={formatting ? "Свернуть оформление" : "Развернуть оформление"} aria-expanded={formatting} onClick={() => setFormatting((open) => !open)}>
              <AppIcon name="chevron" size={16} className={formatting ? undefined : "wf-chevron-back"} />
            </Button>
          </div>
          {formatting ? <>
            <SelectField label="Стиль" value={theme.id} onChange={(event) => {
              const themeId = event.target.value;
              setDraft((current) => ({ ...current, themeId }));
            }}>{themes.map(({ id, name, version }) => <option key={id} value={id}>{name}{version ? ` · ${version}` : ""}</option>)}</SelectField>
            <SelectField label="Шрифт" value={font} onChange={(event) => setFont(event.target.value)}>{["Times New Roman", "Arial", "Georgia"].map((value) => <option key={value}>{value}</option>)}</SelectField>
            <div className="wf-pair">
              <SelectField label="Размер" value={size} onChange={(event) => setSize(event.target.value)}>{["12", "14", "16", "18"].map((value) => <option key={value} value={value}>{value} пт</option>)}</SelectField>
              <SelectField label="Интервал" value={spacing} onChange={(event) => setSpacing(event.target.value)}><option value="1">1,0</option><option value="1.15">1,15</option><option value="1.5">1,5</option><option value="2">2,0</option></SelectField>
            </div>
            <CheckboxField label="Нумеровать заголовки" checked={numbered} onChange={(event) => setNumbered(event.target.checked)} />
            <div><ActionLink href="/styles/edit">Все параметры</ActionLink></div>
            <div><ActionLink href="/styles/new">Сохранить как новый стиль</ActionLink></div>
          </> : null}
        </Panel>
      </div>
    </Screen>
  );
}

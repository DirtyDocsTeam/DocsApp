"use client";

import { useDeferredValue, useEffect, useMemo, useState, useTransition } from "react";
import type { CSSProperties } from "react";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import { AppIcon } from "@/components/AppIcon";
import { ActionLink, Button, CheckboxField, Panel, Screen, SelectField } from "@/components/Wireframe";
import type { Theme } from "../demo/demo-data";
import { useDemoJobs, useDemoThemes, useWorkspaceDraft } from "../demo/DemoProvider";
import { DocumentPreview, documentFonts, documentSizes, documentSpacings, getDocumentTypography } from "./DocumentPreview";
import { DownloadMarkdown } from "./DownloadMarkdown";
import { checkMarkdown, readPreview } from "./markdown";
import { markdownLimit } from "./useMarkdownFile";

export function ConversionPreview() {
  const router = useRouter();
  const { draft, setDraft } = useWorkspaceDraft();
  const { themes } = useDemoThemes();
  const { createJob } = useDemoJobs();
  const [structure, setStructure] = useState(true);
  const [formatting, setFormatting] = useState(true);
  const [section, setSection] = useState<number | null>(null);
  const [zoom, setZoom] = useState(100);
  const [typography, setTypography] = useState<{ font?: string; size?: string; spacing?: string }>({});
  const [numbered, setNumbered] = useState(true);
  const [printDocument, setPrintDocument] = useState<{ source: string; theme: Theme; style: CSSProperties } | null>(null);
  const [submitting, navigate] = useTransition();
  const source = useDeferredValue(draft.source);
  const theme = themes.find(({ id }) => id === draft.themeId) ?? themes[0];
  const { font, size, spacing } = { ...getDocumentTypography(theme), ...typography };
  const formats = draft.formats ?? [draft.format];
  const headings = useMemo(() => readPreview(source).blocks.filter((block) => block.type === "heading"), [source]);
  const findings = useMemo(() => checkMarkdown(source), [source]);
  const errors = findings.filter(({ severity }) => severity === "error").length;
  const sectionIndex = headings.findIndex(({ line }) => line === section);
  const sectionSource = sectionIndex >= 0
    ? source.split("\n").slice(headings[sectionIndex].line, headings[sectionIndex + 1]?.line).join("\n")
    : source;
  const canExport = Boolean(draft.source.trim());
  const sourceSize = useMemo(() => draft.sourceSize ?? new Blob([draft.source]).size, [draft.source, draft.sourceSize]);
  const canSubmit = canExport && sourceSize <= markdownLimit && formats.length > 0;
  const documentStyle = { fontFamily: `${font}, serif`, fontSize: `${size}pt`, lineHeight: spacing };

  useEffect(() => {
    function finishPrinting() { setPrintDocument(null); }
    window.addEventListener("afterprint", finishPrinting);
    return () => window.removeEventListener("afterprint", finishPrinting);
  }, []);

  function print() {
    flushSync(() => setPrintDocument({ source: draft.source, theme, style: documentStyle }));
    window.print();
  }

  function submit() {
    if (submitting || !canSubmit) return;
    const id = createJob({
      sourceName: draft.sourceName, attachmentCount: draft.attachments.length, themeName: theme.name,
      format: formats[0], formats, findings: checkMarkdown(draft.source),
    });
    navigate(() => router.push(`/jobs/${id}`));
  }

  return (
    <>
    <Screen title="Предпросмотр" subtitle={`${draft.sourceName} · ${theme.name}${theme.version ? `, ${theme.version}` : ""}`}
      back={<ActionLink href="/create/settings">К настройкам</ActionLink>}
      action={<div className="wf-inline">
        <DownloadMarkdown source={draft.source} name={draft.sourceName} />
        <Button onClick={submit} disabled={submitting || !canSubmit}>Пробное задание</Button>
        <Button variant="primary" onClick={print} disabled={!canExport}>Печать / PDF</Button>
      </div>}>
      <div className="wf-preview-grid" style={{ gridTemplateColumns: `${structure ? "minmax(168px, 220fr)" : "52px"} minmax(0, 792fr) ${formatting ? "minmax(240px, 300fr)" : "52px"}` }}>
        <Panel className={structure ? "wf-preview-side" : "wf-preview-collapsed"}>
          <div className="wf-row">
            {structure ? <h3>Структура</h3> : null}
            <Button className="wf-icon-button" aria-label={structure ? "Свернуть структуру" : "Развернуть структуру"} aria-expanded={structure} onClick={() => setStructure((open) => !open)}>
              <AppIcon name="chevron" size={16} className={structure ? "wf-chevron-back" : undefined} />
            </Button>
          </div>
          {structure ? <>
            <ul className="wf-structure">
              <li><Button variant="text" aria-pressed={sectionIndex < 0} onClick={() => setSection(null)}>Весь документ</Button></li>
              {headings.map(({ line, text, level }, index) => (
                <li key={line} style={{ paddingInlineStart: Math.min(level - 1, 3) * 8 }}><Button variant="text" aria-pressed={line === section} onClick={() => setSection(line)}>{numbered ? `${index + 1}. ` : ""}{text}</Button></li>
            ))}</ul>
            <hr className="wf-rule" />
            <small>Ошибок: {errors} · Предупреждений: {findings.length - errors}</small>
            {errors ? <div><ActionLink href="/create/errors">Показать ошибки</ActionLink></div> : null}
          </> : null}
        </Panel>
        <Panel className="wf-preview-canvas">
          <div className="wf-row">
            <span className="wf-preview-format">{theme.format}</span>
            <div className="wf-zoom">
              <Button className="wf-icon-button" aria-label="Уменьшить масштаб" disabled={zoom <= 70} onClick={() => setZoom((value) => value - 10)}><AppIcon name="minus" size={16} /></Button>{zoom}%
              <Button className="wf-icon-button" aria-label="Увеличить масштаб" disabled={zoom >= 130} onClick={() => setZoom((value) => value + 10)}><AppIcon name="plus" size={16} /></Button>
            </div>
          </div>
          <div className="wf-paper" style={{ width: `min(100%, ${460 * zoom / 100}px)` }}>
            <DocumentPreview source={sectionSource} theme={theme} style={{ ...documentStyle, fontSize: `${Number(size) * zoom / 100}pt` }} />
          </div>
          {headings.length ? <div className="wf-footer-end">
            <Button className="wf-icon-button" aria-label="Предыдущий раздел" disabled={sectionIndex < 0} onClick={() => setSection(headings[sectionIndex - 1]?.line ?? null)}><AppIcon name="chevron" size={16} className="wf-chevron-back" /></Button>
            <small>{sectionIndex < 0 ? "Весь документ" : `Раздел ${sectionIndex + 1} из ${headings.length}`}</small>
            <Button className="wf-icon-button" aria-label="Следующий раздел" disabled={sectionIndex === headings.length - 1} onClick={() => setSection(headings[sectionIndex + 1].line)}><AppIcon name="chevron" size={16} /></Button>
          </div> : null}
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
              setTypography({});
              setDraft((current) => ({ ...current, themeId }));
            }}>{themes.map(({ id, name, version }) => <option key={id} value={id}>{name}{version ? ` · ${version}` : ""}</option>)}</SelectField>
            <SelectField label="Шрифт" value={font} onChange={(event) => setTypography({ ...typography, font: event.target.value })}>{documentFonts.map((value) => <option key={value}>{value}</option>)}</SelectField>
            <div className="wf-pair">
              <SelectField label="Размер" value={size} onChange={(event) => setTypography({ ...typography, size: event.target.value })}>{documentSizes.map((value) => <option key={value} value={value}>{value} пт</option>)}</SelectField>
              <SelectField label="Интервал" value={spacing} onChange={(event) => setTypography({ ...typography, spacing: event.target.value })}>{documentSpacings.map((value) => <option key={value} value={value}>{value.replace(".", ",")}</option>)}</SelectField>
            </div>
            <CheckboxField label="Нумеровать разделы в структуре" checked={numbered} onChange={(event) => setNumbered(event.target.checked)} />
            <div><ActionLink href={`/styles/edit/${encodeURIComponent(theme.id)}`}>Параметры стиля</ActionLink></div>
            <div><ActionLink href="/styles/new">Сохранить как новый стиль</ActionLink></div>
          </> : null}
        </Panel>
      </div>
    </Screen>
    {printDocument ? <div className="print-document"><DocumentPreview {...printDocument} print /></div> : null}
    </>
  );
}

"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ActionLink, Button, CheckboxField, InputField, Panel, Screen, SelectField, Table } from "@/components/Wireframe";
import { letterExample, readCsv } from "./template-data";
import { useTemplateDemo } from "./TemplateDemoProvider";

export function TemplateFill({ id, batch = false }: { id?: string; batch?: boolean }) {
  const router = useRouter();
  const { templates, result, setResult } = useTemplateDemo();
  const template = templates.find((entry) => entry.id === id) ?? templates[0];
  const previous = result?.template.id === template.id && result.batch === batch ? result : null;
  const [values, setValues] = useState(() => previous && !batch ? previous.rows[0] : template.id === "letter" ? letterExample : template.fields.map(() => ""));
  const [formats, setFormats] = useState(previous?.formats ?? ["DOCX", "PDF"]);
  const [merged, setMerged] = useState(previous?.merged ?? false);
  const [csvName, setCsvName] = useState("clients.csv");
  const [csv, setCsv] = useState<string[][] | null>(null);
  const [error, setError] = useState("");
  const [mapping, setMapping] = useState<Record<number, number>>({});
  const [nameColumn, setNameColumn] = useState(1);
  const fileInput = useRef<HTMLInputElement>(null);
  const headers = csv?.[0] ?? template.fields;
  const rows = csv?.slice(1) ?? Array.from({ length: 24 }, (_, index) => template.fields.map((_, column) => column === 0 ? `ООО «${["Пример", "Вектор", "Сфера", "Ритм"][index % 4]}»` : `${index + 1}`));
  const rowCount = rows.length;
  const templateLink = `/templates/fill/${template.id}`;
  const batchLink = `/templates/batch/${template.id}`;

  function submit() {
    if (!formats.length || (batch && !rowCount)) return;
    const batchRows = rows.map((row) => template.fields.map((_, index) => row[mapping[index] ?? index] ?? ""));
    const failures = !batch ? [] : !csv && !merged ? [6, 18] :
      batchRows.flatMap((row, index) => row.slice(0, 3).some((value) => !value.trim()) ? [index] : []);
    const resultRows = batch ? batchRows.map((row, index) => [row[0] || String(index + 1), rows[index][nameColumn] || String(index + 1)]) : [values];
    setResult({ template, rows: resultRows, batch, merged: batch && merged, formats, failures });
    router.push(batch ? "/templates/results" : "/templates/result");
  }

  return (
    <Screen title={template.name}
      subtitle={batch ? "Одна строка CSV — один документ" : `Шаблон ${template.format} · Полей — ${template.fields.length}`}
      back={batch ? <ActionLink href="/templates">Все шаблоны</ActionLink> : <div className="wf-inline">
        {["DOCX", "PDF"].map((format) => <CheckboxField key={format} label={format} checked={formats.includes(format)} onChange={(event) => setFormats(event.target.checked ? [...formats, format].sort() : formats.filter((item) => item !== format))} />)}
      </div>}
      action={<Button variant="primary" type={batch ? "button" : "submit"} form={batch ? undefined : "template-fields"} disabled={!formats.length || (batch && !rowCount)} onClick={batch ? submit : undefined}>
        {batch ? `Проверить строки (${rowCount})` : "Проверить заполнение"}
      </Button>}>
      <div className="wf-layout-tabs">
        <nav className="wf-tabs" aria-label="Заполнение шаблона"><ActionLink href={templateLink} variant="tab" current={!batch}>Один документ</ActionLink><ActionLink href={batchLink} variant="tab" current={batch}>Несколько документов</ActionLink></nav>
        {batch ? <div className="wf-split">
          <Panel>
            <div className="wf-row wf-file"><div><strong>{csvName}</strong><p><small>Строк: {rowCount} · Столбцов: {headers.length} · UTF-8</small></p></div><Button variant="text" onClick={() => fileInput.current?.click()}>Заменить</Button></div>
            <input ref={fileInput} hidden type="file" accept=".csv,text/csv" onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              try {
                if (!/\.csv$/i.test(file.name) || file.size > 10_000_000) throw new Error("Invalid CSV");
                const data = readCsv(await file.text());
                if (data.length < 2) throw new Error("Empty CSV");
                setCsv(data); setCsvName(file.name); setError(""); setMapping({}); setNameColumn(Math.min(1, data[0].length - 1));
              } catch { setError("Выберите CSV с заголовками и хотя бы одной строкой данных, размером до 10 МБ."); }
            }} />
            {error ? <p role="alert">{error}</p> : null}
            <Table columns={["Поле документа", "Столбец CSV", "Заполнено"]} rows={template.fields.map((field, index) => [
              field + (index < 3 ? " *" : ""), <select className="wf-control" key={field} aria-label={`Столбец: ${field}`} value={String(mapping[index] ?? (index < headers.length ? index : -1))} onChange={(event) => {
                const column = Number(event.target.value);
                setMapping((current) => ({ ...current, [index]: column }));
              }}><option value="-1">Не выбран</option>{headers.map((header, column) => <option key={column} value={column}>{header}</option>)}</select>,
              index >= 3 ? "Необязательно" : `${rows.filter((row) => row[mapping[index] ?? index]?.trim()).length} из ${rowCount}`,
            ])} />
            <a className="wf-button wf-text wf-self" href={`data:text/csv;charset=utf-8,${encodeURIComponent(template.fields.join(";") + "\n" + template.fields.map(() => "Пример").join(";"))}`} download="example.csv">Скачать пример CSV</a>
          </Panel>
          <Panel title="Результат">
            <SelectField label="Форматы" value={formats.join(" + ")} onChange={(event) => setFormats(event.target.value.split(" + "))}><option>DOCX + PDF</option><option>DOCX</option><option>PDF</option></SelectField>
            <SelectField label="Имя файла" value={nameColumn} onChange={(event) => setNameColumn(Number(event.target.value))}>{headers.map((header, index) => <option value={index} key={index}>{header}</option>)}</SelectField>
            <CheckboxField label="Объединить документы" checked={merged} onChange={(event) => setMerged(event.target.checked)} />
            <div className="wf-note"><strong>Документов: {rowCount} · Файлов: {merged ? formats.length : rowCount * formats.length}</strong><small>{merged ? "По одному общему файлу каждого формата." : "Отдельные файлы для каждой строки таблицы."}</small></div>
          </Panel>
        </div> : <div className="wf-split wf-template-fill">
          <Panel title="Поля документа">
            <form id="template-fields" className="wf-flow" onSubmit={(event) => { event.preventDefault(); submit(); }}>
              {template.fields.map((field, index) => <InputField key={field} label={field + (index < 3 ? " *" : "")} required={index < 3} value={values[index] ?? ""} maxLength={200} onChange={(event) => {
                const value = event.target.value;
                setValues((current) => current.map((text, position) => position === index ? value : text));
              }} />)}
            </form>
            {!formats.length ? <p role="alert">Выберите DOCX или PDF для проверки заполнения.</p> : null}
          </Panel>
          <Panel className="wf-template-preview">
            <article className="wf-paper wf-flow">
              <h2>{template.name}</h2>
              {template.id === "letter" ? <><strong>{values[0]}</strong><p>Договор № {values[1]}<br />от {values[2]}</p><p>Уважаемый {values[3]?.toLocaleLowerCase("ru") || "представитель компании"}!</p><p>Направляем документы по договору.</p></> :
                template.fields.map((field, index) => <p key={field}><strong>{field}</strong> · {values[index] || "—"}</p>)}
            </article>
            <small>Страница 1 из 1</small>
          </Panel>
        </div>}
      </div>
    </Screen>
  );
}

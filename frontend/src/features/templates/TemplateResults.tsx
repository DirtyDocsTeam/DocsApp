"use client";

import { useState } from "react";
import { ActionLink, Button, Panel, Screen, Table } from "@/components/Wireframe";
import { useTemplateDemo } from "./TemplateDemoProvider";
import { initialTemplates, letterExample } from "./template-data";

const unavailable = "Скачивание появится после подключения обработки шаблонов.";

export function TemplateResults({ batch = false }: { batch?: boolean }) {
  const { result } = useTemplateDemo();
  const [limit, setLimit] = useState(8);
  const [reason, setReason] = useState<number | null>(null);
  const fallback = { template: initialTemplates[0], formats: ["DOCX", "PDF"], rows: batch ? Array.from({ length: 24 }, () => letterExample) : [letterExample], merged: false, failures: batch ? [6, 18] : [] };
  const { template, formats, rows, merged, failures } = result?.batch === batch ? result : fallback;
  const count = rows.length - failures.length;
  const fileCount = merged ? formats.length : formats.length * count;
  const target = `/templates/${batch ? "batch" : "fill"}/${template.id}`;
  const title = batch ? "Пример пакетной обработки" : "Предпросмотр результата";
  const report = [title, `${template.name}. Готово: ${count} из ${rows.length}`, ...failures.map((index) => `Строка ${index + 1}: проверьте данные.`)].join("\n");

  return (
    <Screen title={title}
      subtitle={batch ? `${template.name} · Готово: ${count} из ${rows.length}` : `${template.name} · ${rows[0]?.[0] ?? "Демонстрационный результат"}`}
      back={<div className="wf-inline"><ActionLink href={batch ? target : "/templates"}>{!batch || merged ? "К шаблонам" : "Исправить данные"}</ActionLink>
        {batch && !merged ? <a className="wf-button wf-text" download="template-report.txt" href={`data:text/plain;charset=utf-8,${encodeURIComponent(report)}`}>Скачать отчёт</a> : null}
      </div>}
      action={<Button variant="primary" disabled title={unavailable}>{merged ? `Скачать всё · Файлов: ${fileCount}` : batch ? `Скачать файлы · ZIP (${fileCount})` : "Скачать всё · ZIP"}</Button>}>
      {batch && !merged ? (
        <Panel>
          <div className="wf-inline"><strong>{count} готово</strong><strong>{failures.length} не созданы</strong><span className="wf-muted">{fileCount} файлов · {formats.join(" + ")}</span></div>
          <Table columns={["Строка", "Получатель", "Результат", ""]} rows={rows.slice(0, limit).map((row, index) => [
            index + 1, row[0], failures.includes(index) ? "Ошибка создания" : `${formats.join(" и ")} готовы`,
            failures.includes(index) ? <Button key={index} variant="text" onClick={() => setReason(index)}>Посмотреть причину</Button> : <Button key={index} disabled title={unavailable}>Скачать</Button>,
          ])} />
          {rows.length > limit ? <Button onClick={() => setLimit((value) => value + 8)}>Показать ещё</Button> : null}
          {reason !== null ? <div className="wf-note" role="status">Строка {reason + 1}: проверьте обязательные поля и вложения.</div> : null}
          <small>Демонстрационный результат. Реальная обработка шаблонов требует подключения сервиса.</small>
        </Panel>
      ) : (
        <div className="wf-split">
          <Panel title={merged ? `${count} документов в ${formats.join(" и ")}` : "Результат заполнения"}>
            <Table columns={["Файл", merged ? "Содержимое" : "Размер", ""]} rows={formats.map((format) => [
              `${merged ? "Письма-клиентам" : rows[0]?.[1] || "Документ"}.${format.toLowerCase()}`,
              merged ? `${count} документа` : "—", <Button key={format} disabled title={unavailable}>{merged ? `Скачать ${format}` : "Скачать"}</Button>,
            ])} />
            <p className="wf-muted">{merged ? "Порядок документов соответствует строкам таблицы." : "Демонстрационная проверка завершена."}</p>
          </Panel>
          <Panel title={merged ? "Объединённые документы" : "Выгрузка документов"}>
            {merged ? <p>В каждом файле — все подготовленные документы.</p> : null}
            <p className="wf-muted">{unavailable}</p>
            <div className="wf-flow wf-links"><ActionLink href={target}>{merged ? "Изменить параметры" : "Изменить данные"}</ActionLink>
              {!merged ? <><ActionLink href={`/templates/batch/${template.id}`}>Создать несколько документов</ActionLink><ActionLink href="/jobs">Мои документы</ActionLink></> : null}
            </div>
          </Panel>
        </div>
      )}
    </Screen>
  );
}

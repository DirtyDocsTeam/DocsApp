"use client";

import { useEffect, useState } from "react";
import { ActionLink, Button, Panel, Screen, Table } from "@/components/Wireframe";
import { useDemoJobs, useWorkspaceDraft } from "../demo/DemoProvider";
import { canCancelJob, formatDate, jobStatusLabels, processingStages, resultExpiresAt } from "../demo/demo-jobs";
import { ValidationReport } from "../workspace/ValidationReport";

const processingLabels = ["Загрузка файлов", "Разбор документа", "Оформление и сборка", "Проверка результата"];

export function JobDetails({ id }: { id: string }) {
  const { jobs, cancelJob } = useDemoJobs();
  const { draft } = useWorkspaceDraft();
  const job = jobs.find((entry) => entry.id === id);
  const expiresAt = job ? resultExpiresAt(job) : null;
  const [expiredResult, setExpiredResult] = useState<number | null>(null);

  useEffect(() => {
    if (expiresAt === null) return;
    const timer = window.setTimeout(() => setExpiredResult(expiresAt), Math.max(0, expiresAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [expiresAt]);

  if (!job) return (
    <Screen title="Задание недоступно" subtitle="Демонстрационные задания хранятся в этой вкладке до обновления." back={<ActionLink href="/jobs">К документам</ActionLink>}>
      <Panel><ActionLink href="/" variant="primary">Создать документ</ActionLink></Panel>
    </Screen>
  );

  const formats = job.formats ?? [job.format];
  if (canCancelJob(job.status)) {
    const stage = Math.min(3, Math.max(0, processingStages.indexOf(job.status) - (job.status === "BUILDING" || job.status === "VALIDATION" ? 1 : 0)));
    return (
      <Screen title="Создаём документы" subtitle={`Шаг 2 из 3 · ${job.sourceName} · ${formats.join(" и ")}`}
        back={<Button variant="text" onClick={() => cancelJob(id)}>Отменить обработку</Button>} note="Результат появится здесь автоматически">
        <Panel className="wf-job-panel" title="Оформляем документ">
          <progress className="wf-progress" value={stage + 1} max={5} aria-label="Ход обработки" />
          <div role="status" aria-live="polite" className="wf-flow">
            {processingLabels.map((label, index) => (
              <div className="wf-row" key={label} aria-current={index === stage ? "step" : undefined}>
                <span>{label}</span><small>{index < stage ? "Готово" : index === stage ? "Выполняется" : "Ожидает"}</small>
              </div>
            ))}
          </div>
          <small>Задание {job.id.split("-")[0]} · {job.themeName}</small>
        </Panel>
      </Screen>
    );
  }

  if (expiresAt === null) {
    const failed = job.status === "VALIDATION_FAILED";
    return (
      <Screen title={failed ? "Исправьте ошибки в исходнике" : jobStatusLabels[job.status]} subtitle={`${job.sourceName} · документы не созданы`}
        back={<ActionLink href="/jobs">К документам</ActionLink>}
        action={<ActionLink href="/create/settings" variant="primary">К настройкам</ActionLink>}>
        <div className="wf-split wf-split-balanced">
          <Panel title="Фрагмент Markdown">
            {draft.sourceName === job.sourceName ? <pre className="wf-code">{draft.source.split("\n").slice(0, 24).join("\n")}</pre> : <p className="wf-muted">Откройте исходный файл, чтобы внести изменения.</p>}
          </Panel>
          <Panel title={failed ? "Ошибки проверки" : "Результат"}><ValidationReport findings={job.findings} /></Panel>
        </div>
      </Screen>
    );
  }

  const report = job.findings.map(({ line, message }) => `Строка ${line}. ${message}`).join("\n") || "Замечаний нет.";
  return (
    <Screen title="Документы готовы" subtitle={`Шаг 3 из 3 · ${job.sourceName} · Предупреждений: ${job.findings.length}`}
      back={<ActionLink href="/create/settings">К настройкам</ActionLink>} note="Вложения будут удалены через 7 дней"
      action={<Button variant="primary" disabled title="Требуется подключение обработки и хранилища">Скачать всё · ZIP</Button>}>
      <div className="wf-split">
        <Panel title="Скачайте результат">
          <Table columns={["Файл", "Размер", ""]} rows={formats.map((format) => [
            `${job.sourceName.replace(/\.[^.]+$/, "")}.${format.toLowerCase()}`, "—",
            <Button key={format} disabled title="Файл не создаётся в демонстрационном режиме">Скачать</Button>,
          ])} />
          {job.findings.map(({ line, message }) => <div className="wf-note" key={line}><strong>{message}</strong><p className="wf-muted">Документ готов. Замечание относится к строке {line}.</p></div>)}
          {job.findings.length && draft.sourceName === job.sourceName ? <ActionLink href="/create/preview">Показать в документе</ActionLink> : null}
        </Panel>
        <Panel title={job.filesRemoved ? "Файлы удалены" : expiredResult === expiresAt ? "Срок хранения истёк" : "Результат доступен 3 часа"}>
          <p className="wf-muted">Срок хранения до {formatDate(expiresAt)}. Для скачивания файлов нужно подключить обработку и хранилище.</p>
          <hr className="wf-rule" />
          {!job.filesRemoved ? <a className="wf-button wf-text" href={`data:text/plain;charset=utf-8,${encodeURIComponent(report)}`} download={`report-${id}.txt`}>Скачать отчёт</a> : null}
          <ActionLink href="/create/preview">Изменить оформление</ActionLink>
          <ActionLink href="/">Создать новый документ</ActionLink>
        </Panel>
      </div>
    </Screen>
  );
}

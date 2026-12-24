"use client";

import { useEffect, useState } from "react";
import { ActionLink, Button, Panel, Screen } from "@/components/Wireframe";
import { useDemoJobs, useWorkspaceDraft } from "../demo/DemoProvider";
import { canCancelJob, formatDate, jobStatusLabels, processingStages, resultExpiresAt } from "../demo/demo-jobs";
import { ServerJob } from "./ServerJob";
import { ValidationReport } from "../workspace/ValidationReport";

const processingLabels = ["Подготовка исходника", "Разбор документа", "Оформление и сборка", "Проверка результата"];

export function JobDetails({ id }: { id: string }) {
  const { jobs, cancelJob } = useDemoJobs();
  const { draft } = useWorkspaceDraft();
  const job = jobs.find((entry) => entry.id === id);
  const expiresAt = job && !job.server ? resultExpiresAt(job) : null;
  const [expiredResult, setExpiredResult] = useState<number | null>(null);

  useEffect(() => {
    if (expiresAt === null) return;
    const timer = window.setTimeout(() => setExpiredResult(expiresAt), Math.max(0, expiresAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [expiresAt]);

  if (!job) return (
    <Screen title="Задание недоступно" subtitle="Проверьте список доступных заданий." back={<ActionLink href="/jobs">К документам</ActionLink>}>
      <Panel><ActionLink href="/" variant="primary">Создать документ</ActionLink></Panel>
    </Screen>
  );

  if (job.server) return <ServerJob job={job} />;

  const formats = job.formats ?? [job.format];
  if (canCancelJob(job.status)) {
    const stage = Math.min(3, Math.max(0, processingStages.indexOf(job.status) - (job.status === "BUILDING" || job.status === "VALIDATION" ? 1 : 0)));
    return (
      <Screen title="Пробное задание" subtitle={`${job.sourceName} · ${formats.join(" и ")}`}
        back={<Button variant="text" onClick={() => cancelJob(id)}>Отменить обработку</Button>} note="Результат появится здесь автоматически">
        <Panel className="wf-job-panel" title="Ход обработки">
          <progress className="wf-progress" value={stage + 1} max={processingLabels.length} aria-label="Ход обработки" />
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
    <Screen title="Пробное задание завершено" subtitle={`${job.sourceName} · Предупреждений: ${job.findings.length}`}
      back={<ActionLink href="/jobs">К документам</ActionLink>}
      action={job.filesRemoved || expiredResult === expiresAt ? null : <a className="wf-button wf-primary" href={`data:text/plain;charset=utf-8,${encodeURIComponent(report)}`} download={`report-${id}.txt`}>Скачать отчёт</a>}>
      <div className="wf-split">
        <Panel title="Проверка исходника">
          <ValidationReport findings={job.findings} />
        </Panel>
        <Panel title="Экспорт документа">
          <p>Форматы задания: {formats.join(", ")}. Серверная обработка требует подключения файлового шлюза.</p>
          {draft.sourceName === job.sourceName && !job.filesRemoved ? <ActionLink href="/create/preview">Открыть предпросмотр и сохранить PDF</ActionLink> : null}
          <small>{job.filesRemoved ? "Файлы удалены" : expiredResult === expiresAt ? "Срок хранения отчёта истёк" : `Отчёт доступен до ${formatDate(expiresAt)}`}</small>
        </Panel>
      </div>
    </Screen>
  );
}

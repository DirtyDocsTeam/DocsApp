export type OutputFormat = "DOCX" | "PDF" | "ODT";

export type JobStatus =
  | "WAITING_FOR_MEDIA"
  | "PROCESSING"
  | "QUEUED"
  | "PARSING"
  | "RENDERING"
  | "BUILDING"
  | "VALIDATION"
  | "COMPLETED"
  | "COMPLETED_WITH_WARNINGS"
  | "VALIDATION_FAILED"
  | "FAILED"
  | "CANCELLED";

export type Finding = {
  severity: "error" | "warning";
  line: number;
  message: string;
};

export type JobInput = {
  sourceName: string;
  attachmentCount: number;
  themeName: string;
  format: OutputFormat;
  formats?: OutputFormat[];
  findings: Finding[];
};

export type DemoJob = JobInput & {
  id: string;
  createdAt: number;
  status: JobStatus;
  statusChangedAt: number;
  simulate: boolean;
  filesRemoved?: boolean;
  server?: { results: number; missing?: number };
};

export const jobStatusLabels: Record<JobStatus, string> = {
  WAITING_FOR_MEDIA: "Ожидает файлы",
  PROCESSING: "В обработке",
  QUEUED: "В очереди",
  PARSING: "Разбор Markdown",
  RENDERING: "Применение темы",
  BUILDING: "Сборка документа",
  VALIDATION: "Проверка",
  COMPLETED: "Готово",
  COMPLETED_WITH_WARNINGS: "С предупреждениями",
  VALIDATION_FAILED: "Проверка не пройдена",
  FAILED: "Ошибка обработки",
  CANCELLED: "Отменено",
};

export const processingStages: readonly JobStatus[] = [
  "QUEUED", "PARSING", "RENDERING", "BUILDING", "VALIDATION",
];

const stageDuration = 850;
const resultRetention = 3 * 60 * 60 * 1000;
const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "UTC",
});

export function formatDate(timestamp: number) {
  return dateFormatter.format(timestamp) + " UTC";
}

export function canCancelJob(status: JobStatus) {
  return status === "PROCESSING" || status === "WAITING_FOR_MEDIA" || processingStages.includes(status);
}

function completionStatus(findings: Finding[]): JobStatus {
  if (findings.some(({ severity }) => severity === "error")) return "VALIDATION_FAILED";
  return findings.length > 0 ? "COMPLETED_WITH_WARNINGS" : "COMPLETED";
}

export function advanceDemoJob(job: DemoJob, now: number): DemoJob {
  if (!job.simulate || !canCancelJob(job.status)) return job;

  const stage = Math.max(0, Math.floor((now - job.createdAt) / stageDuration));
  const status = processingStages[stage] ?? completionStatus(job.findings);
  if (status === job.status) return job;

  return {
    ...job,
    status,
    statusChangedAt: job.createdAt + Math.min(stage, processingStages.length) * stageDuration,
    simulate: canCancelJob(status),
  };
}

export function resultExpiresAt(job: DemoJob): number | null {
  if (job.status !== "COMPLETED" && job.status !== "COMPLETED_WITH_WARNINGS") return null;
  return job.statusChangedAt + resultRetention;
}

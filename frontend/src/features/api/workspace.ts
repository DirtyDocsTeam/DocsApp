import type { Theme, ThemeCollection } from "../demo/demo-data";
import { jobStatusLabels } from "../demo/demo-jobs";
import type { DemoJob, JobStatus } from "../demo/demo-jobs";
import { graphql, list, numericId, record, string } from "./graphql";

export const jobFields = "id type outputType status createdAt updatedAt theme { name } results { id }";

function date(value: unknown) {
  const timestamp = Date.parse(string(value));
  if (!Number.isFinite(timestamp)) throw new Error("Invalid date");
  return timestamp;
}

function isStatus(value: string): value is JobStatus {
  return Object.hasOwn(jobStatusLabels, value);
}

export function readJob(value: unknown): DemoJob {
  const job = record(value);
  const id = string(job.id);
  const format = string(job.outputType).toUpperCase();
  const status = string(job.status);
  if (!/^[\w-]+$/.test(id) || !isStatus(status) || (format !== "DOCX" && format !== "PDF" && format !== "ODT")) {
    throw new Error("Invalid job");
  }
  if (job.type !== "CONVERSION" && job.type !== "TEMPLATING" && job.type !== "VALIDATION") throw new Error("Invalid job type");
  const name = job.type === "VALIDATION" ? "Проверка" : job.type === "TEMPLATING" ? "Шаблон" : "Конвертация";
  return {
    id, status, format, sourceName: `${name} №${id.slice(0, 8)}`,
    themeName: job.theme ? string(record(job.theme).name) : "Стиль недоступен",
    createdAt: date(job.createdAt), statusChangedAt: date(job.updatedAt),
    simulate: false, findings: [], attachmentCount: 0, server: { results: list(job.results).length },
  };
}

function readTheme(value: unknown): Theme {
  const theme = record(value);
  return {
    id: numericId(theme.id), name: string(theme.name), description: "",
    system: true, format: "A4", styles: [],
  };
}

function readCollection(value: unknown): ThemeCollection {
  const collection = record(value);
  return {
    id: numericId(collection.id), name: string(collection.name),
    themeIds: list(collection.themes).map((theme) => numericId(record(theme).id)),
  };
}

export async function loadWorkspace(signal: AbortSignal) {
  const data = await graphql(`query Workspace {
    me { id email apiTokens { createdAt expiresAt } }
    myJobs(limit: 100, offset: 0) { ${jobFields} }
    listThemes(limit: 100, offset: 0) { id name }
    listThemeCollections(limit: 100, offset: 0) { id name themes { id } }
  }`, {}, signal);
  if (data.me === null) return null;
  const me = record(data.me);
  return {
    id: numericId(me.id), email: string(me.email),
    tokens: list(me.apiTokens).map((value) => {
      const token = record(value);
      return { created: date(token.createdAt), expires: date(token.expiresAt) };
    }),
    jobs: list(data.myJobs).map(readJob),
    themes: list(data.listThemes).map(readTheme),
    collections: list(data.listThemeCollections).map(readCollection),
  };
}

export type ServerWorkspace = NonNullable<Awaited<ReturnType<typeof loadWorkspace>>>;

"use client";

import Link from "next/link";
import { useState } from "react";
import { AppIcon } from "@/components/AppIcon";
import { useDemoIdentity, useDemoJobs } from "../demo/DemoProvider";
import { canCancelJob, formatDate, resultExpiresAt } from "../demo/demo-jobs";
import type { DemoJob } from "../demo/demo-jobs";
import { JobStatusBadge } from "./JobStatusBadge";

const filters = ["Все", "В работе", "Готовые", "Ошибки и отмены"] as const;

function group(job: DemoJob) {
  if (canCancelJob(job.status)) return "В работе";
  return resultExpiresAt(job) !== null ? "Готовые" : "Ошибки и отмены";
}

export function JobList({ recent = false }: { recent?: boolean }) {
  const { jobs } = useDemoJobs();
  const { signedIn } = useDemoIdentity();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<typeof filters[number]>("Все");
  const search = query.trim().toLocaleLowerCase("ru");
  const matches = jobs.filter((job) => job.sourceName.toLocaleLowerCase("ru").includes(search));
  const filtered = matches.filter((job) => filter === "Все" || group(job) === filter);
  const visible = recent ? filtered.slice(0, 4) : filtered;
  const examples = !signedIn && jobs.length > 0 && jobs.every(({ id }) => id.startsWith("primer-"));

  return (
    <section className="job-list" aria-label="Список заданий">
      {recent ? <div className="section-title">
        <h2>{examples ? "Примеры заданий" : "Недавние задания"}</h2>
        <Link href="/jobs">Все задания <AppIcon name="chevron" size={15} /></Link>
      </div> : null}
      <div className="job-tools">
        <div className="job-filters" role="group" aria-label="Статус задания">
          {filters.map((name) => (
            <button type="button" key={name} onClick={() => setFilter(name)} aria-pressed={name === filter}>
              {name} <span>{name === "Все" ? matches.length : matches.filter((job) => group(job) === name).length}</span>
            </button>
          ))}
        </div>
        {!recent ? <label className="job-search">
          <AppIcon name="search" size={18} />
          <input type="search" aria-label="Поиск заданий" placeholder={signedIn ? "Тип или номер задания" : "Название документа"}
            value={query} onChange={(event) => setQuery(event.target.value)} />
        </label> : null}
      </div>
      {visible.length ? <ul>
        {visible.map((job) => {
          const expires = resultExpiresAt(job);
          const active = canCancelJob(job.status);
          return (
            <li key={job.id}>
              <Link href={`/jobs/${encodeURIComponent(job.id)}`}>
                <AppIcon name="brand" size={23} />
                <div className="job-name">
                  <strong>{job.sourceName}</strong>
                  <span>{job.filesRemoved ? "Файлы удалены" : (job.formats ?? [job.format]).join(" + ")} · {job.themeName}</span>
                </div>
                <JobStatusBadge status={job.status} />
                {!recent ? <span className="job-time">{signedIn ? `Обновлено ${formatDate(job.statusChangedAt)}` :
                  expires && !job.filesRemoved ? `Хранение до ${formatDate(expires)}` : `Создано ${formatDate(job.createdAt)}`}</span> : null}
                <span className="job-open">
                  {!recent ? <span>{active ? "Ход обработки" : "Открыть"}</span> : null}
                  <AppIcon name="chevron" size={17} />
                </span>
              </Link>
            </li>
          );
        })}
      </ul> : <p className="job-empty" role="status">
        {!jobs.length ? "Здесь появятся задания после первой обработки документа." :
          search ? "Документы не найдены." : "Заданий с таким статусом нет."}
      </p>}
    </section>
  );
}

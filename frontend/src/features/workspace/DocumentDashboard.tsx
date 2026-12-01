"use client";

import Link from "next/link";
import { AppIcon } from "@/components/AppIcon";
import { useDemoJobs, useWorkspaceDraft } from "../demo/DemoProvider";
import { canCancelJob, resultExpiresAt } from "../demo/demo-jobs";
import { JobStatusBadge } from "../jobs/JobStatusBadge";
import { useTemplateDemo } from "../templates/TemplateDemoProvider";
import { ConversionStart } from "./ConversionStart";

const shortcuts = [
  { href: "/templates", label: "Шаблоны", icon: "template" },
  { href: "/check", label: "Проверить", icon: "check" },
  { href: "/reverse", label: "В Markdown", icon: "reverse" },
] as const;

export function DocumentDashboard() {
  const { jobs } = useDemoJobs();
  const { draft } = useWorkspaceDraft();
  const { templates } = useTemplateDemo();
  const metrics = [
    { label: "Всего заданий", value: jobs.length, icon: "documents" },
    { label: "Готовые", value: jobs.filter((job) => resultExpiresAt(job) !== null).length, icon: "check" },
    { label: "В обработке", value: jobs.filter((job) => canCancelJob(job.status)).length, icon: "clock" },
  ] as const;

  return (
    <div className="dashboard">
      <div className="dashboard-heading">
        <h1>Рабочая область</h1>
        <p>Создавайте, оформляйте и проверяйте документы.</p>
      </div>
      <dl className="dashboard-metrics" aria-label="Сводка заданий">
        {metrics.map(({ label, value, icon }) => (
          <div className="dashboard-metric" key={label}>
            <dt><AppIcon name={icon} size={16} />{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <ConversionStart />
      <aside className="dashboard-aside" aria-label="Черновик и недавние задания">
        <div className="dashboard-draft">
          <Link className="dashboard-draft-card" href="/editor">
            <span className="dashboard-draft-mark"><AppIcon name="brand" size={22} /></span>
            <span className="dashboard-draft-label">Черновик Markdown</span>
            <strong>{draft.sourceName || "Новый документ"}</strong>
            <span className="dashboard-draft-action">Открыть редактор <AppIcon name="arrow" size={17} /></span>
            <span className="dashboard-draft-type" aria-hidden="true">.md</span>
          </Link>
        </div>
        <nav className="dashboard-shortcuts" aria-label="Действия с документами">
          {shortcuts.map(({ href, label, icon }) => (
            <Link key={href} href={href}>
              <span><AppIcon name={icon} size={18} /></span>{label}
            </Link>
          ))}
        </nav>
        <section className="dashboard-recent" aria-labelledby="recent-title">
          <div className="dashboard-section-heading">
            <h2 id="recent-title">Недавние задания</h2>
            <Link className="dashboard-text-link" href="/jobs">Все задания <AppIcon name="chevron" size={14} /></Link>
          </div>
          {jobs.length ? (
            <ul className="dashboard-job-list">
              {jobs.slice(0, 3).map((job) => (
                <li key={job.id}>
                  <Link href={`/jobs/${job.id}`}>
                    <span className="dashboard-job-icon"><AppIcon name="brand" size={19} /></span>
                    <span className="dashboard-job-summary">
                      <strong>{job.sourceName}</strong>
                      <JobStatusBadge status={job.status} />
                    </span>
                    <span className="dashboard-job-format">{(job.formats ?? [job.format]).join(" + ")}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="wf-muted">Здесь появятся ваши задания.</p>}
        </section>
      </aside>
      <section className="dashboard-templates" aria-labelledby="templates-title">
        <div className="dashboard-section-heading">
          <h2 id="templates-title">Шаблоны документов</h2>
          <Link className="dashboard-text-link" href="/templates">Все шаблоны <AppIcon name="chevron" size={14} /></Link>
        </div>
        <div className="dashboard-template-grid">
          {templates.slice(0, 3).map((template) => (
            <Link className="dashboard-template" key={template.id} href={`/templates/fill/${template.id}`}>
              <span className="dashboard-template-preview" data-format={template.format} aria-hidden="true">
                <span className="dashboard-template-paper">
                  <span>{template.format === "Markdown" ? "#" : template.format}</span>
                  <i /><i /><i />
                </span>
              </span>
              <strong>{template.name}</strong>
            </Link>
          ))}
          <Link className="dashboard-template" href="/templates/new">
            <span className="dashboard-template-add"><AppIcon name="plus" size={24} /></span>
            <strong>Добавить шаблон</strong>
          </Link>
        </div>
      </section>
      <Link className="dashboard-guide" href="/help">
        <span className="dashboard-guide-copy">
          <strong>Как начать</strong>
          <span>Работа с документами <AppIcon name="arrow" size={16} /></span>
        </span>
        <span className="dashboard-guide-art" aria-hidden="true">
          <AppIcon name="brand" size={54} />
        </span>
      </Link>
    </div>
  );
}

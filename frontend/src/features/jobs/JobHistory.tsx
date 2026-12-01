"use client";

import { useState } from "react";
import { ActionLink, Button, InputField, Panel, Screen, SelectField, Table } from "@/components/Wireframe";
import { useRouter } from "next/navigation";
import { AccountTabs } from "../account/AccountTabs";
import { useDemoIdentity, useDemoJobs } from "../demo/DemoProvider";
import { canCancelJob, formatDate, resultExpiresAt } from "../demo/demo-jobs";
import { JobStatusBadge } from "./JobStatusBadge";

export function JobHistory() {
  const { jobs } = useDemoJobs();
  const { signedIn, setSignedIn } = useDemoIdentity();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const visibleJobs = jobs.filter((job) => job.sourceName.toLocaleLowerCase("ru").includes(query.trim().toLocaleLowerCase("ru")) &&
    (!status || (status === "active" ? canCancelJob(job.status) : status === "finished" ? resultExpiresAt(job) !== null : !canCancelJob(job.status) && resultExpiresAt(job) === null)));

  return (
    <Screen title="Мои документы" subtitle={signedIn ? "Аккаунт · демонстрационный сеанс" : "История документов в этой вкладке"}
      back={<Button variant="text" onClick={() => { setSignedIn(false); router.push("/login"); }}>{signedIn ? "Выйти" : "Войти"}</Button>}
      note="История заданий доступна после удаления файлов"
      action={<ActionLink href="/#convert" variant="primary">Создать документ</ActionLink>}>
      <div className="wf-layout-tabs">
        <AccountTabs current="/jobs" />
        <Panel>
          <div className="wf-split wf-filter-row">
            <InputField label="Поиск" placeholder="Название документа" type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
            <SelectField label="Статус" value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">Все</option><option value="active">В обработке</option><option value="finished">Готовые</option><option value="other">С ошибками и отменённые</option>
            </SelectField>
          </div>
          <Table columns={["Документ", "Результат", "Статус", "До удаления", ""]} rows={visibleJobs.map((job) => {
            const expires = resultExpiresAt(job);
            const active = canCancelJob(job.status);
            return [job.sourceName, job.filesRemoved ? "Файлы удалены" : (job.formats ?? [job.format]).join(" + "),
              <JobStatusBadge key={job.id} status={job.status} />, expires && !job.filesRemoved ? formatDate(expires) : "—",
              <ActionLink key={job.id} href={`/jobs/${job.id}`} variant={active ? "text" : "neutral"}>{active ? "Ход обработки" : "Открыть"}</ActionLink>];
          })} />
          {!visibleJobs.length ? <p className="wf-muted">Документы не найдены.</p> : null}
        </Panel>
      </div>
    </Screen>
  );
}

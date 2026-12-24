"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ActionLink, Button, Panel, Screen } from "@/components/Wireframe";
import { deleteJob } from "../api/jobs";
import { useDemoIdentity } from "../demo/DemoProvider";
import { canCancelJob, formatDate, jobStatusLabels } from "../demo/demo-jobs";
import type { DemoJob } from "../demo/demo-jobs";

export function ServerJob({ job }: { job: DemoJob }) {
  const router = useRouter();
  const { server } = useDemoIdentity();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const active = canCancelJob(job.status);
  const waiting = job.status === "WAITING_FOR_MEDIA";

  async function remove() {
    setBusy(true);
    try {
      await deleteJob(job.id);
      router.replace("/jobs");
      await server.refresh();
    } catch {
      setError("Не удалось удалить задание. Обновите список и попробуйте ещё раз.");
      setBusy(false);
    }
  }

  return (
    <Screen title={job.sourceName} subtitle={job.themeName} back={<ActionLink href="/jobs">Все задания</ActionLink>}
      action={<Button onClick={() => setConfirm(true)} disabled={confirm}>{active ? "Отменить и удалить" : "Удалить задание"}</Button>}>
      <div className="wf-split">
        <Panel title={jobStatusLabels[job.status]}>
          <div role="status">
            {waiting ? "Сервер ожидает файлы. Передача через файловый шлюз пока недоступна." :
              active ? "Статус обновится автоматически." :
              job.server?.results ? "Сервер сохранил результат. Для скачивания нужен файловый шлюз." : "Результатов для скачивания нет."}
          </div>
          {active ? <Button onClick={() => void server.refresh()}>Обновить</Button> : null}
          {confirm ? <div className="wf-note">
            <p>{active ? "Обработка остановится. " : ""}Задание исчезнет из истории.</p>
            <div className="wf-inline">
              <Button variant="primary" onClick={remove} disabled={busy}>Подтвердить удаление</Button>
              <Button onClick={() => setConfirm(false)} disabled={busy}>Назад</Button>
            </div>
            {error ? <p role="alert">{error}</p> : null}
          </div> : null}
        </Panel>
        <Panel title="Параметры задания">
          <p>Формат результата — {job.format}</p>
          <small>Создано {formatDate(job.createdAt)}</small>
          <small>Обновлено {formatDate(job.statusChangedAt)}</small>
        </Panel>
      </div>
    </Screen>
  );
}

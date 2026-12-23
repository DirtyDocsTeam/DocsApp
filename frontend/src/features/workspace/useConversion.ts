"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useDemoIdentity, useDemoJobs, useWorkspaceDraft } from "../demo/DemoProvider";
import type { Theme } from "../demo/demo-data";
import { checkMarkdown } from "./markdown";

export function useConversion(theme: Theme) {
  const router = useRouter();
  const { draft } = useWorkspaceDraft();
  const { server: { workspace } } = useDemoIdentity();
  const { createJob } = useDemoJobs();
  const [submitting, start] = useTransition();
  const [error, setError] = useState("");
  const formats = workspace ? [draft.format] : draft.formats ?? [draft.format];
  const unavailable = !formats.length || (workspace && !workspace.themes.length);

  function submit() {
    if (submitting || unavailable) return;
    setError("");
    start(async () => {
      try {
        const id = await createJob({
          sourceName: draft.sourceName, attachmentCount: draft.attachments.length,
          themeName: theme.name, format: formats[0], formats, findings: checkMarkdown(draft.source),
        }, draft, theme.id);
        router.push(`/jobs/${encodeURIComponent(id)}`);
      } catch {
        setError("Не удалось создать задание. Проверьте подключение и повторите попытку.");
      }
    });
  }

  return {
    submit, submitting, error, formats, unavailable,
    label: submitting ? "Создаём…" : workspace ? "Создать задание" : "Пробное задание",
    note: !formats.length ? "Для пробного задания выберите формат результата." : unavailable ? "Создайте стиль на сервере, чтобы запустить задание." : workspace
      ? "Сервер получит хеши файлов. Если файлов нет в хранилище, без шлюза задание останется в ожидании."
      : "",
  };
}

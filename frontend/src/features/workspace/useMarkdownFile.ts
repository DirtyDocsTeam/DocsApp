"use client";

import { useEffect, useRef, useState } from "react";
import { useWorkspaceDraft } from "../demo/DemoProvider";

export const markdownLimit = 10_000_000;

export function useMarkdownFile({ onLoaded, newDocument = false }: { onLoaded?: () => void; newDocument?: boolean } = {}) {
  const { setDraft } = useWorkspaceDraft();
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const revision = useRef(0);

  useEffect(() => () => {
    revision.current += 1;
  }, []);

  function reset() {
    revision.current += 1;
    setError("");
    setReading(false);
  }

  async function load(file: File) {
    const request = ++revision.current;
    setError("");
    if (!/\.(md|markdown)$/i.test(file.name) || file.size > markdownLimit) {
      setReading(false);
      setError("Выберите файл Markdown (.md или .markdown) размером до 10 МБ.");
      return;
    }
    setReading(true);
    try {
      const source = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer()).replace(/\r\n?/g, "\n");
      if (request !== revision.current) return;
      setDraft((draft) => ({
        ...draft, source, sourceName: file.name, sourceSize: file.size,
        attachments: newDocument ? [] : draft.attachments,
      }));
      onLoaded?.();
    } catch {
      if (request === revision.current) setError("Не удалось прочитать файл. Сохраните Markdown в кодировке UTF-8 и повторите загрузку.");
    } finally {
      if (request === revision.current) setReading(false);
    }
  }

  return { load, error, reading, reset };
}

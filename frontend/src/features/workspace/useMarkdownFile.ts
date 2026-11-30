"use client";

import { useEffect, useRef, useState } from "react";
import { useWorkspaceDraft } from "../demo/DemoProvider";

export function useMarkdownFile(onLoaded?: () => void) {
  const { setDraft } = useWorkspaceDraft();
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const revision = useRef(0);

  useEffect(() => () => {
    revision.current += 1;
  }, []);

  async function load(file: File) {
    const request = ++revision.current;
    setError("");
    if (!/\.(md|markdown)$/i.test(file.name) || file.size > 10_000_000) {
      setReading(false);
      setError("Выберите файл Markdown (.md или .markdown) размером до 10 МБ.");
      return;
    }
    setReading(true);
    try {
      const source = (await file.text()).replace(/\r\n?/g, "\n");
      if (request !== revision.current) return;
      setDraft((draft) => ({ ...draft, source, sourceName: file.name, sourceSize: file.size }));
      onLoaded?.();
    } catch {
      if (request === revision.current) setError("Не удалось прочитать файл. Выберите его ещё раз.");
    } finally {
      if (request === revision.current) setReading(false);
    }
  }

  return { load, error, reading };
}

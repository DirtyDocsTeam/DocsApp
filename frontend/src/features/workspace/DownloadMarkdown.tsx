"use client";

import { Button } from "@/components/Wireframe";

export function DownloadMarkdown({ source, name }: { source: string; name: string }) {
  function download() {
    const url = URL.createObjectURL(new Blob([source], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = /\.(md|markdown)$/i.test(name) ? name : `${name || "document"}.md`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <Button onClick={download} disabled={!source.trim()}>Скачать Markdown</Button>;
}

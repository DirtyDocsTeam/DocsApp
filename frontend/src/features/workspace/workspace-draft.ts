import { defaultThemeId } from "../demo/demo-data";
import type { OutputFormat } from "../demo/demo-jobs";
import { exampleMarkdown } from "./markdown";

export type Attachment = { id: string; name: string; size: number; file: File };

export type WorkspaceDraft = {
  source: string;
  sourceName: string;
  attachments: Attachment[];
  themeId: string;
  format: OutputFormat;
  formats?: OutputFormat[];
  sourceSize?: number;
};

export const initialDraft: WorkspaceDraft = {
  source: exampleMarkdown,
  sourceName: "project.md",
  attachments: [],
  themeId: defaultThemeId,
  format: "DOCX",
  formats: ["DOCX", "PDF"],
};

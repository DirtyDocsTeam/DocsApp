import assert from "node:assert/strict";
import test from "node:test";
import { advanceDemoJob, resultExpiresAt } from "../src/features/demo/demo-jobs.ts";
import { checkMarkdown, readPreview } from "../src/features/workspace/markdown.ts";
import { readCsv } from "../src/features/templates/template-data.ts";

const job = {
  id: "demo",
  sourceName: "report.md",
  attachmentCount: 0,
  themeName: "Стандартный документ",
  format: "DOCX",
  findings: [],
  createdAt: 10_000,
  status: "QUEUED",
  statusChangedAt: 10_000,
  simulate: true,
};

test("a queued job advances through the demo stages and expires three hours after completion", () => {
  assert.equal(advanceDemoJob(job, 11_000).status, "PARSING");
  const completed = advanceDemoJob(job, 15_000);
  assert.equal(completed.status, "COMPLETED");
  assert.equal(completed.simulate, false);
  assert.equal(resultExpiresAt(completed), completed.statusChangedAt + 3 * 60 * 60 * 1000);
});

test("warnings allow completion and validation errors do not produce a result", () => {
  const warning = { severity: "warning", line: 3, message: "Пропущен уровень заголовка." };
  const withWarning = advanceDemoJob({ ...job, findings: [warning] }, 15_000);
  assert.equal(withWarning.status, "COMPLETED_WITH_WARNINGS");
  assert.ok(resultExpiresAt(withWarning));

  const error = { severity: "error", line: 1, message: "Добавьте заголовок первого уровня." };
  const failed = advanceDemoJob({ ...job, findings: [error] }, 15_000);
  assert.equal(failed.status, "VALIDATION_FAILED");
  assert.equal(resultExpiresAt(failed), null);
});

test("cancellation stops the simulation", () => {
  const cancelled = { ...job, status: "CANCELLED", simulate: false };
  assert.equal(advanceDemoJob(cancelled, 15_000), cancelled);
});

test("heading validation points to the source line and ignores headings in code fences", () => {
  const source = ["# Title", "", "~~~text", "#### Example", "~~~", "", "### Skipped level"].join("\n");
  assert.deepEqual(checkMarkdown(source).map(({ severity, line }) => [severity, line]), [["warning", 7]]);
  assert.equal(checkMarkdown("~~~\n# Only code\n~~~")[0]?.severity, "error");
  assert.deepEqual(checkMarkdown("  "), []);
});

test("the preview groups list items and treats embedded HTML as text", () => {
  const preview = readPreview("# Title\n\n1. First\n2. Second\n\n<script>demo()</script>");
  assert.deepEqual(preview.blocks.map(({ type }) => type), ["heading", "list", "paragraph"]);
  assert.deepEqual(preview.blocks[1].items, ["First", "Second"]);
  assert.equal(preview.blocks[2].text, "<script>demo()</script>");
});

test("the template CSV accepts quoted separators, escaped quotes and Windows line endings", () => {
  assert.deepEqual(readCsv('\uFEFFКомпания;Комментарий\r\n"ООО; Пример";"Строка ""А""\r\nи строка Б"\r\n'), [
    ["Компания", "Комментарий"],
    ["ООО; Пример", 'Строка "А"\nи строка Б'],
  ]);
  assert.deepEqual(readCsv('name,value\n"unfinished'), []);
});

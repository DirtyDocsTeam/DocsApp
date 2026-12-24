export type TemplateFormat = "DOCX" | "ODT" | "Markdown";

export type Template = {
  id: string;
  name: string;
  format: TemplateFormat;
  fields: string[];
  updated: string;
};

export const letterFields = ["Компания", "Номер договора", "Дата документа", "Контактное лицо"];
export const initialTemplates: Template[] = [
  { id: "letter", name: "Письмо клиенту", format: "DOCX", fields: letterFields, updated: "Сегодня" },
  { id: "request", name: "Заявление", format: "ODT", fields: ["Получатель", "Заявитель", "Дата"], updated: "Вчера" },
  { id: "minutes", name: "Протокол встречи", format: "Markdown", fields: ["Тема", "Дата", "Место", "Участники", "Решение"], updated: "04.11.2026" },
];

export const letterExample = ["ООО «Пример»", "Д-2026-014", "05.11.2026", "Представитель компании"];

export function readCsv(source: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = "";
  let quoted = false;
  const text = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const separator = text.split("\n", 1)[0]?.includes(";") ? ";" : ",";
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === '"' && quoted && text[index + 1] === '"') {
      value += '"';
      index++;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (!quoted && (char === separator || char === "\n")) {
      row.push(value);
      value = "";
      if (char === "\n") {
        if (row.some((cell) => cell.trim())) rows.push(row);
        row = [];
      }
    } else value += char;
  }
  if (quoted) return [];
  row.push(value);
  if (row.some((cell) => cell.trim())) rows.push(row);
  return rows;
}

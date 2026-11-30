import type { DemoJob } from "./demo-jobs";

export type Style = {
  type: "TRANSFORM" | "RENDER" | "VALIDATION";
  description: string;
};

export type Theme = {
  id: string;
  name: string;
  description: string;
  system: boolean;
  version?: string;
  settings?: Record<string, string>;
  format: "A4" | "A5";
  styles: Style[];
};

export type ThemeCollection = {
  id: string;
  name: string;
  themeIds: string[];
};

export type DemoToken = {
  id: string;
  name: string;
  jobs: "read" | "edit";
  themes: "read" | "edit";
  revoked: boolean;
};

export const initialTokens: DemoToken[] = [
  { id: "sample-ci", name: "CI / сборка документации", jobs: "edit", themes: "read", revoked: false },
];

export const defaultThemeId = "department";

export const initialThemes: Theme[] = [
  {
    id: defaultThemeId,
    name: "Отчёт отдела",
    description: "Оформление отчётов и внутренних документов.",
    system: false,
    version: "v2",
    format: "A4",
    styles: [
      { type: "RENDER", description: "Заголовки, основной текст и списки" },
      { type: "VALIDATION", description: "Заголовок документа и порядок уровней" },
    ],
  },
  {
    id: "gost",
    name: "Отчёт по ГОСТ (демо)",
    description: "Пример темы для организационно-распорядительных документов.",
    system: true,
    version: "v0.1",
    format: "A4",
    styles: [
      { type: "RENDER", description: "Поля страницы и оформление основного текста" },
      { type: "VALIDATION", description: "Обязательные элементы документа" },
    ],
  },
  {
    id: "notes",
    name: "Технический документ",
    description: "Личная тема для протоколов встреч и коротких записей.",
    system: false,
    version: "v1",
    format: "A5",
    styles: [
      { type: "RENDER", description: "Компактная страница и заголовки разделов" },
    ],
  },
  { id: "standard", name: "Базовый документ", description: "Базовые параметры страницы.", system: true, version: "v1", format: "A4", styles: [] },
];

export const initialCollections: ThemeCollection[] = [
  { id: "work", name: "Работа", themeIds: [defaultThemeId, "notes", "standard"] },
  { id: "study", name: "Учёба", themeIds: ["standard", "gost"] },
  { id: "favorites", name: "Избранное", themeIds: [defaultThemeId] },
];

const sampleDate = Date.UTC(2026, 10, 30, 9, 15);

export const initialJobs: DemoJob[] = [
  {
    id: "primer-otchet",
    sourceName: "otchet-po-proektu.md",
    themeName: "Стандартный документ",
    format: "DOCX",
    attachmentCount: 1,
    status: "COMPLETED_WITH_WARNINGS",
    createdAt: sampleDate,
    statusChangedAt: sampleDate + 6000,
    simulate: false,
    findings: [{ severity: "warning", line: 8, message: "Пропущен уровень заголовка." }],
  },
  {
    id: "primer-protokol",
    sourceName: "protokol-vstrechi.md",
    themeName: "Рабочие заметки",
    format: "PDF",
    attachmentCount: 0,
    status: "COMPLETED",
    createdAt: sampleDate - 900_000,
    statusChangedAt: sampleDate - 894_000,
    simulate: false,
    findings: [],
  },
  {
    id: "primer-instruktsiya",
    sourceName: "instruktsiya.md",
    themeName: "ГОСТ 7.0.97",
    format: "DOCX",
    attachmentCount: 0,
    status: "VALIDATION_FAILED",
    createdAt: sampleDate - 1_800_000,
    statusChangedAt: sampleDate - 1_794_000,
    simulate: false,
    findings: [{ severity: "error", line: 1, message: "Добавьте заголовок первого уровня." }],
  },
];

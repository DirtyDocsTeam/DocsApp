"use client";

import { createContext, useContext, useState } from "react";
import type { Dispatch, ReactNode, SetStateAction } from "react";
import { initialTemplates } from "./template-data";
import type { Template } from "./template-data";

type TemplateResult = { template: Template; formats: string[]; rows: string[][]; batch: boolean; merged: boolean; failures: number[] };
const TemplateContext = createContext<{
  templates: Template[];
  setTemplates: Dispatch<SetStateAction<Template[]>>;
  result: TemplateResult | null;
  setResult: Dispatch<SetStateAction<TemplateResult | null>>;
} | null>(null);

export function TemplateDemoProvider({ children }: { children: ReactNode }) {
  const [templates, setTemplates] = useState(initialTemplates);
  const [result, setResult] = useState<TemplateResult | null>(null);
  return <TemplateContext.Provider value={{ templates, setTemplates, result, setResult }}>{children}</TemplateContext.Provider>;
}

export function useTemplateDemo() {
  const state = useContext(TemplateContext);
  if (!state) throw new Error("TemplateDemoProvider is missing");
  return state;
}

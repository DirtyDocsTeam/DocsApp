"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Dispatch, ReactNode, SetStateAction } from "react";
import { initialCollections, initialJobs, initialThemes } from "./demo-data";
import type { Theme, ThemeCollection } from "./demo-data";
import { advanceDemoJob, canCancelJob } from "./demo-jobs";
import type { DemoJob, JobInput } from "./demo-jobs";
import { useServerWorkspace } from "../api/useServerWorkspace";
import { requestConversion } from "../api/jobs";
import { initialDraft } from "../workspace/workspace-draft";
import type { WorkspaceDraft } from "../workspace/workspace-draft";

type DemoJobsState = {
  jobs: DemoJob[];
  createJob: (input: JobInput, draft: WorkspaceDraft, themeId: string) => Promise<string>;
  cancelJob: (id: string) => void;
  clearFiles: () => void;
};

type DemoThemesState = {
  themes: Theme[];
  setThemes: Dispatch<SetStateAction<Theme[]>>;
  collections: ThemeCollection[];
  setCollections: Dispatch<SetStateAction<ThemeCollection[]>>;
  styleSourceName: string;
  setStyleSourceName: Dispatch<SetStateAction<string>>;
};

const DemoJobsContext = createContext<DemoJobsState | null>(null);
const DemoThemesContext = createContext<DemoThemesState | null>(null);
const WorkspaceDraftContext = createContext<{
  draft: WorkspaceDraft;
  setDraft: Dispatch<SetStateAction<WorkspaceDraft>>;
} | null>(null);
const DemoIdentityContext = createContext<{
  signedIn: boolean;
  server: ReturnType<typeof useServerWorkspace>;
} | null>(null);
const ValidationDraftContext = createContext<{
  validation: { fileName: string; themeId: string };
  setValidation: Dispatch<SetStateAction<{ fileName: string; themeId: string }>>;
} | null>(null);

export function createDemoId() {
  return crypto.getRandomValues(new Uint32Array(4)).join("-");
}

export function DemoProvider({ children }: { children: ReactNode }) {
  const server = useServerWorkspace();
  if (server.phase === "loading") return <p className="wf-screen" role="status">Открываем рабочую область…</p>;
  return <WorkspaceProvider key={server.workspace?.id ?? "local"} server={server}>{children}</WorkspaceProvider>;
}

function WorkspaceProvider({ server, children }: { server: ReturnType<typeof useServerWorkspace>; children: ReactNode }) {
  const { workspace, refresh, setWorkspace } = server;
  const signedIn = Boolean(workspace);
  const retry = useRef<{ draft: WorkspaceDraft; themeId: string; key: string } | null>(null);
  const [jobs, setJobs] = useState(signedIn ? [] : initialJobs);
  const [themes, setThemes] = useState(initialThemes);
  const [collections, setCollections] = useState(initialCollections);
  const [styleSourceName, setStyleSourceName] = useState("reference.docx");
  const [draft, setDraft] = useState(initialDraft);
  const [validation, setValidation] = useState({ fileName: "", themeId: "" });
  const hasRunningJob = jobs.some((job) => job.simulate);

  useEffect(() => {
    if (!hasRunningJob) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setJobs((current) => {
        const advanced = current.map((job) => advanceDemoJob(job, now));
        return advanced.some((job, index) => job !== current[index]) ? advanced : current;
      });
    }, 250);
    return () => window.clearInterval(timer);
  }, [hasRunningJob]);

  const jobsState = useMemo<DemoJobsState>(() => ({
    jobs: workspace?.jobs ?? jobs,
    async createJob(input, document, themeId) {
      if (workspace) {
        if (retry.current?.draft !== document || retry.current.themeId !== themeId) {
          retry.current = { draft: document, themeId, key: createDemoId() };
        }
        const job = await requestConversion(document, themeId, retry.current.key);
        retry.current = null;
        setWorkspace((current) => current && current.id === workspace.id ? {
          ...current, jobs: [job, ...current.jobs.filter(({ id }) => id !== job.id)],
        } : current);
        void refresh();
        return job.id;
      }
      const id = createDemoId();
      const now = Date.now();
      setJobs((current) => [{
        ...input,
        id,
        createdAt: now,
        status: "QUEUED",
        statusChangedAt: now,
        simulate: true,
      }, ...current]);
      return id;
    },
    cancelJob(id) {
      const now = Date.now();
      setJobs((current) => current.map((job) => {
        if (job.id !== id || !canCancelJob(job.status)) return job;
        return { ...job, status: "CANCELLED", statusChangedAt: now, simulate: false };
      }));
    },
    clearFiles() {
      setJobs((current) => current.map((job) => ({ ...job, filesRemoved: true })));
      retry.current = null;
      setDraft({ ...initialDraft, source: "", sourceName: "document.md" });
      setValidation({ fileName: "", themeId: "" });
    },
  }), [jobs, workspace, refresh, setWorkspace]);

  const themesState = useMemo(
    () => ({
      themes: workspace ? workspace.themes.length ? workspace.themes : initialThemes.filter(({ id }) => id === "standard") : themes,
      collections: workspace?.collections ?? collections,
      setThemes, setCollections, styleSourceName, setStyleSourceName,
    }),
    [themes, collections, styleSourceName, workspace],
  );
  const draftState = useMemo(() => ({ draft, setDraft }), [draft]);

  if (workspace && server.phase === "offline") {
    return <div className="wf-shell">
      <div className="wf-screen">
        <h1>Связь с сервером прервалась</h1>
        <p role="alert">Черновик сохранён во вкладке. Повторите подключение без перезагрузки страницы.</p>
        <button className="wf-button wf-primary wf-self" onClick={() => void refresh()}>Подключиться снова</button>
      </div>
    </div>;
  }

  return (
    <DemoJobsContext.Provider value={jobsState}>
      <DemoThemesContext.Provider value={themesState}>
        <WorkspaceDraftContext.Provider value={draftState}>
          <DemoIdentityContext.Provider value={{ signedIn, server }}>
            <ValidationDraftContext.Provider value={{ validation, setValidation }}>{children}</ValidationDraftContext.Provider>
          </DemoIdentityContext.Provider>
        </WorkspaceDraftContext.Provider>
      </DemoThemesContext.Provider>
    </DemoJobsContext.Provider>
  );
}

export function useDemoJobs() {
  const state = useContext(DemoJobsContext);
  if (!state) throw new Error("DemoProvider is missing");
  return state;
}

export function useDemoThemes() {
  const state = useContext(DemoThemesContext);
  if (!state) throw new Error("DemoProvider is missing");
  return state;
}

export function useWorkspaceDraft() {
  const state = useContext(WorkspaceDraftContext);
  if (!state) throw new Error("DemoProvider is missing");
  return state;
}

export function useDemoIdentity() {
  const state = useContext(DemoIdentityContext);
  if (!state) throw new Error("DemoProvider is missing");
  return state;
}

export function useValidationDraft() {
  const state = useContext(ValidationDraftContext);
  if (!state) throw new Error("DemoProvider is missing");
  return state;
}

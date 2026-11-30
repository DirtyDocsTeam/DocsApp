"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { Dispatch, ReactNode, SetStateAction } from "react";
import { initialCollections, initialJobs, initialThemes, initialTokens } from "./demo-data";
import type { DemoToken, Theme, ThemeCollection } from "./demo-data";
import { advanceDemoJob, canCancelJob } from "./demo-jobs";
import type { DemoJob, JobInput } from "./demo-jobs";
import { initialDraft } from "../workspace/workspace-draft";
import type { WorkspaceDraft } from "../workspace/workspace-draft";

type DemoJobsState = {
  jobs: DemoJob[];
  createJob: (input: JobInput) => string;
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
const DemoTokensContext = createContext<{
  tokens: DemoToken[];
  setTokens: Dispatch<SetStateAction<DemoToken[]>>;
} | null>(null);
const WorkspaceDraftContext = createContext<{
  draft: WorkspaceDraft;
  setDraft: Dispatch<SetStateAction<WorkspaceDraft>>;
} | null>(null);
const DemoIdentityContext = createContext<{
  signedIn: boolean;
  setSignedIn: Dispatch<SetStateAction<boolean>>;
} | null>(null);
const ValidationDraftContext = createContext<{
  validation: { fileName: string; themeId: string };
  setValidation: Dispatch<SetStateAction<{ fileName: string; themeId: string }>>;
} | null>(null);

export function createDemoId() {
  return crypto.getRandomValues(new Uint32Array(4)).join("-");
}

export function DemoProvider({ children }: { children: ReactNode }) {
  const [jobs, setJobs] = useState(initialJobs);
  const [themes, setThemes] = useState(initialThemes);
  const [collections, setCollections] = useState(initialCollections);
  const [styleSourceName, setStyleSourceName] = useState("reference.docx");
  const [tokens, setTokens] = useState(initialTokens);
  const [draft, setDraft] = useState(initialDraft);
  const [signedIn, setSignedIn] = useState(false);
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
    jobs,
    createJob(input) {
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
      setDraft(initialDraft);
      setValidation({ fileName: "", themeId: "" });
    },
  }), [jobs]);

  const themesState = useMemo(
    () => ({ themes, setThemes, collections, setCollections, styleSourceName, setStyleSourceName }),
    [themes, collections, styleSourceName],
  );
  const tokensState = useMemo(() => ({ tokens, setTokens }), [tokens]);
  const draftState = useMemo(() => ({ draft, setDraft }), [draft]);

  return (
    <DemoJobsContext.Provider value={jobsState}>
      <DemoThemesContext.Provider value={themesState}>
        <DemoTokensContext.Provider value={tokensState}>
          <WorkspaceDraftContext.Provider value={draftState}>
            <DemoIdentityContext.Provider value={{ signedIn, setSignedIn }}>
              <ValidationDraftContext.Provider value={{ validation, setValidation }}>{children}</ValidationDraftContext.Provider>
            </DemoIdentityContext.Provider>
          </WorkspaceDraftContext.Provider>
        </DemoTokensContext.Provider>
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

export function useDemoTokens() {
  const state = useContext(DemoTokensContext);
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

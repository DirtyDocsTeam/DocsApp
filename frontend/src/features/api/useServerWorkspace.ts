"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { canCancelJob } from "../demo/demo-jobs";
import { apiEnabled, SessionExpired } from "./graphql";
import { loadWorkspace } from "./workspace";
import type { ServerWorkspace } from "./workspace";

export function useServerWorkspace() {
  const [workspace, setWorkspace] = useState<ServerWorkspace | null>(null);
  const [phase, setPhase] = useState<"loading" | "offline" | "ready">(apiEnabled ? "loading" : "ready");
  const request = useRef<AbortController | null>(null);
  const refresh = useCallback(async () => {
    if (!apiEnabled) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    try {
      const result = await loadWorkspace(controller.signal);
      if (controller.signal.aborted) return;
      setWorkspace(result);
      setPhase("ready");
    } catch (error) {
      if (controller.signal.aborted) return;
      if (error instanceof SessionExpired) setWorkspace(null);
      setPhase("offline");
    }
  }, []);

  useEffect(() => {
    if (!apiEnabled) return;
    const start = window.setTimeout(refresh, 0);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearTimeout(start);
      window.removeEventListener("focus", refresh);
      request.current?.abort();
    };
  }, [refresh]);

  const active = workspace?.jobs.filter((job) => canCancelJob(job.status)).map((job) => job.id).join(",") ?? "";
  const viewer = workspace?.id;
  useEffect(() => {
    if (!viewer) return;
    const url = new URL("/graphql", window.location.href);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    const socket = new WebSocket(url, "graphql-transport-ws");
    const send = (message: object) => socket.send(JSON.stringify(message));
    socket.onopen = () => send({ type: "connection_init" });
    socket.onmessage = ({ data }) => {
      if (typeof data !== "string") return;
      let message: unknown;
      try { message = JSON.parse(data); } catch { return; }
      if (!message || typeof message !== "object" || !("type" in message)) return;
      if (message.type === "connection_ack") {
        send({ type: "subscribe", id: "themes", payload: { query: "subscription { themeChanges { themeId } }" } });
        for (const id of active.split(",").filter(Boolean)) {
          send({ type: "subscribe", id, payload: {
            query: "subscription Job($id: String!) { jobStatus(jobId: $id) { status } }", variables: { id },
          } });
        }
      } else if (message.type === "ping") send({ type: "pong" });
      else if (message.type === "next") void refresh();
    };
    // Reconcile changes missed while disconnected, including terminal job updates.
    const timer = window.setInterval(() => {
      if (!document.hidden) void refresh();
    }, active ? 20000 : 90000);
    return () => {
      window.clearInterval(timer);
      socket.onmessage = null;
      socket.close();
    };
  }, [active, viewer, refresh]);

  return { workspace, phase, refresh, setWorkspace };
}

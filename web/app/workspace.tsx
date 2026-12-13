"use client";

import Script from "next/script";
import { WorkspaceShell } from "./workspace-shell";
import { useEffect, useState, type ReactNode } from "react";

export type Estimate = {
  id: number;
  title: string;
  summary: string;
  total: number;
  created_at: string;
  inputs?: Record<string, unknown>;
};

type Session = {
  user: { id: number; username: string; full_name: string; role: string; role_label: string; created_at: string; is_admin: boolean };
  csrf: string;
};

export async function api<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(path, { cache: "no-store", signal });
  if (response.status === 401) {
    location.replace("/login?next=" + encodeURIComponent(location.pathname + location.search));
    throw new Error("Your session has expired.");
  }
  if (response.status === 404) throw new Error("That record could not be found.");
  if (!response.ok) throw new Error("The server could not load this page. Please try again.");
  return response.json();
}

export function Workspace({ children }: { children: (session: Session, scriptsReady: boolean) => ReactNode }) {
  const [session, setSession] = useState<Session>();
  const [error, setError] = useState("");
  const [scriptsReady, setScriptsReady] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api<Session>("/api/session", controller.signal).then(setSession).catch((failure: Error) => {
      if (!controller.signal.aborted) setError(failure.message);
    });
    return () => controller.abort();
  }, []);

  if (!session) return <main className="page" role="status">{error || "Loading workspace…"}</main>;

  return <>
    <meta name="csrf-token" content={session.csrf} />
    <WorkspaceShell user={session.user} csrf={session.csrf}>
      {children(session, scriptsReady)}
    </WorkspaceShell>
    <Script src="/static/js/app.js" onReady={() => setScriptsReady(true)} />
  </>;
}

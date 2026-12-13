import type { ReactNode } from "react";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return <main className="page">
    <div className="page-head"><h1>{title}</h1><a className="btn ghost" href="/login">Back to sign-in</a></div>
    <section className="panel legal">{children}</section>
  </main>;
}

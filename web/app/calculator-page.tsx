"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { CalculatorForm } from "./calculator-form";
import { api, type Estimate, Workspace } from "./workspace";

function Calculator({ userId, scriptsReady, estimateId, editing }: { userId: number; scriptsReady: boolean; estimateId?: string; editing: boolean }) {
  const [initial, setInitial] = useState<{ estimate?: Estimate } | undefined>(estimateId ? undefined : {});
  const [error, setError] = useState("");

  useEffect(() => {
    if (!estimateId) return;
    const controller = new AbortController();
    api<{ estimate: Estimate }>(`/api/estimates/${estimateId}`, controller.signal).then(setInitial).catch((failure: Error) => {
      if (!controller.signal.aborted) setError(failure.message);
    });
    return () => controller.abort();
  }, [estimateId]);

  return <main className="page calc-page">
    {initial ? <>
      <CalculatorForm userId={userId} preload={initial.estimate} editing={editing} />
      {scriptsReady && <Script src="/static/js/estimator.js" />}
    </> : <p role="status">{error || "Loading calculator…"}</p>}
  </main>;
}

export function CalculatorPage({ estimateId, editing }: { estimateId?: string; editing: boolean }) {
  return <Workspace>{({ user }, scriptsReady) => <Calculator key={estimateId} userId={user.id} scriptsReady={scriptsReady} estimateId={estimateId} editing={editing} />}</Workspace>;
}


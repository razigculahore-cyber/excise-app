"use client";

import { useState, type FormEvent } from "react";
import { Workspace } from "../workspace";

const passwordFields = [
  { name: "current", label: "Current password", autoComplete: "current-password" },
  { name: "password", label: "New password (at least 10 characters, letters and numbers)", autoComplete: "new-password" },
  { name: "confirm", label: "Confirm new password", autoComplete: "new-password" },
];

function PasswordForm({ csrf }: { csrf: string }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ message?: string; error?: string }>({});

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    try {
      const response = await fetch("/api/account/password", { method: "POST", body: new FormData(form) });
      if (response.status === 401) {
        location.replace("/login?next=/account");
        return;
      }
      setResult(await response.json());
      if (response.ok) form.reset();
    } catch {
      setResult({ error: "The password could not be changed. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  return <section className="panel">
    <h2>Change password</h2>
    {result.error && <p role="alert">{result.error}</p>}
    {result.message && <p role="status">{result.message}</p>}
    <form method="post" onSubmit={event => void save(event)}>
      <input type="hidden" name="csrf" value={csrf} />
      {passwordFields.map(field => <label key={field.name}>{field.label}
        <span className="pw-wrap">
          <input type="password" name={field.name} autoComplete={field.autoComplete} required
            minLength={field.name === "current" ? undefined : 10} />
          <button type="button" className="pw-toggle" data-pw-toggle aria-pressed="false">Show</button>
        </span>
      </label>)}
      <div className="actions"><button type="submit" disabled={busy}>Change password</button></div>
    </form>
  </section>;
}

export default function AccountPage() {
  return <Workspace>{({ user, csrf }) => <main className="page narrow">
    <div className="page-head">
      <div>
        <p className="eyebrow">Your account</p>
        <h1>{user.full_name || user.username}</h1>
        <p className="sub">Signed in as <strong>{user.username}</strong> · {user.role_label} · member since {user.created_at.slice(0, 10)}</p>
      </div>
    </div>
    <PasswordForm csrf={csrf} />
  </main>}</Workspace>;
}

"use client";

import { useEffect, useState, type FormEvent } from "react";
import { LoginIcon, LoginStory } from "./login-story";

type LoginState = {
  csrf?: string;
  messages?: string[];
  allow_signup?: boolean;
  signed_in?: boolean;
  unverified?: string;
  destination?: string;
  error?: string;
};

export function Login({ admin = false }: { admin?: boolean }) {
  const endpoint = admin ? "/api/admin/login" : "/api/login";
  const [state, setState] = useState<LoginState>();
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch(endpoint + location.search, { cache: "no-store", signal: controller.signal })
      .then(response => response.json())
      .then((data: LoginState) => {
        if (data.destination) location.replace(data.destination);
        else setState(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ error: "Sign-in is unavailable. Refresh and try again." });
      });
    return () => controller.abort();
  }, [endpoint]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    try {
      const response = await fetch(endpoint + location.search, { method: "POST", body: data });
      const result: LoginState = await response.json();
      if (result.destination) {
        location.assign(result.destination);
        return;
      }
      setState(previous => ({ csrf: previous?.csrf, allow_signup: previous?.allow_signup, ...result }));
      form.querySelector<HTMLInputElement>("[name=password]")?.focus();
    } catch {
      setState(previous => ({ ...previous, error: "Sign-in is unavailable. Try again." }));
    } finally {
      setBusy(false);
    }
  }

  const portal = admin ? "admin" : "user";
  return (
    <div className={'login-shell login-shell--' + portal}>
      {/* Shared with the Flask login templates. */}
      <link rel="stylesheet" href="/static/css/login.css" precedence="login" />
      <div className="executive-artwork" aria-hidden="true" />
      <div className="login-container">
        <LoginStory admin={admin} />
        <main className="login-main">
          {admin && <nav className="login-navigation" aria-label="Switch login portal">
            <a href="/login" className="auth-corner-btn"><LoginIcon name="back" /> User Login</a>
          </nav>}
          <section className="login-card" aria-labelledby="sign-in-title">
            <header>
              <p className="login-eyebrow"><LoginIcon name={admin ? "shield" : "user"} />{admin ? "ADMINISTRATOR ACCESS" : "YOUR ACCOUNT"}</p>
              <h1 id="sign-in-title">{admin ? "Admin Login" : "Welcome back"}</h1>
              <p className="intro">{admin ? "Enter your credentials to access the administration console." : "Sign in to continue to your account."}</p>
            </header>

            {state?.messages?.map(message => <p className="login-message" role="status" key={message}>{message}</p>)}
            {state?.error && <p className="login-message" role="alert">{state.error}</p>}
            {!state && <p className="login-message" role="status">Loading sign-in…</p>}

            {state?.csrf && state.signed_in && <div className="session-notice">
              <p>You’re already signed in. Sign out to use a different account.</p>
              <form action={`/logout?portal=${portal}`} method="post">
                <input type="hidden" name="csrf" value={state.csrf} />
                <button type="submit" className="block">Sign out and continue</button>
              </form>
              <a href="/">Return to your workspace</a>
            </div>}

            {state?.csrf && !state.signed_in && <>
              {state.unverified && <form method="post" action="/verify-email/resend" className="inline-notice">
                <input type="hidden" name="csrf" value={state.csrf} />
                <input type="hidden" name="email" value={state.unverified} />
                <span>Didn’t get the confirmation email?</span>
                <button type="submit" className="login-secondary">Resend confirmation email</button>
              </form>}
              <form method="post" onSubmit={event => void signIn(event)}>
                <input type="hidden" name="csrf" value={state.csrf} />
                <label>Email or username
                  <span className="login-input-wrap">
                    <span className="input-leading"><LoginIcon name="mail" /></span>
                    <input name="identifier" type="text" autoComplete="username" inputMode={admin ? "text" : "email"}
                      autoCapitalize="none" spellCheck={false} maxLength={254} required />
                  </span>
                </label>
                <label htmlFor="sign-in-password">Password
                  <span className="pw-wrap">
                    <span className="input-leading"><LoginIcon name="lock" /></span>
                    <input id="sign-in-password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required />
                    <button type="button" className="pw-toggle" aria-label={showPassword ? "Hide password" : "Show password"}
                      aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}>
                      <LoginIcon name={showPassword ? "eye-off" : "eye"} />
                    </button>
                  </span>
                </label>
                {!admin && <div className="form-row">
                  <label className="check"><input type="checkbox" name="remember" value="1" /> Remember me for 30 days</label>
                  <a className="text-link" href="/forgot-password">Forgot password?</a>
                </div>}
                <button type="submit" className="block login-submit" disabled={busy}>{busy ? "Signing in…" : admin ? "Sign in as Admin" : "Login"}</button>
              </form>
              {admin ? <p className="auth-switch">Not an administrator? <a href="/login">Go to User Login</a></p>
                : state.allow_signup && <p className="auth-switch">Don’t have an account? <a href="/signup">Create Account</a></p>}
            </>}

            {!admin && <a href="/admin/login" className="login-secondary"><LoginIcon name="shield" /> Admin Login</a>}
          </section>
        </main>
      </div>
    </div>
  );
}



"use client";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { officeApi, OfficeError, type Customer } from "./api";
export function ErrorNotice({ error }: {
    error?: Error;
}) { return error ? <div className="office-error" role="alert"><p>{error.message}</p>{error instanceof OfficeError && error.existingId && <a href={`/accounts/${error.existingId}`}>Open the existing customer account</a>}</div> : null; }
export function Field({ name, label, error, children }: {
    name: string;
    label: string;
    error?: OfficeError;
    children: ReactNode;
}) { return <label>{label}{children}{error?.fields[name] && <span className="field-error" role="alert">{error.fields[name].join(" ")}</span>}</label>; }
export function CustomerForm({ csrf, customer, onSaved, onCancel }: {
  csrf: string;
  customer?: Customer;
  onSaved: (customer: Customer) => void;
  onCancel: () => void;
}) {
  const [error, setError] = useState<OfficeError>();
  const [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const inFlight = useRef(false);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError(undefined);
    try {
      const data = Object.fromEntries(new FormData(event.currentTarget));
      const row = await officeApi<Customer>(customer ? `customers/${customer.id}/` : "customers/", {
        method: customer ? "PUT" : "POST", body: JSON.stringify(data),
      }, csrf);
      dialog.current?.close();
      onSaved(row);
    } catch (failure) {
      setError(failure as OfficeError);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  function dismiss() {
    dialog.current?.close();
    onCancel();
  }

  return <dialog ref={dialog} className="accounts-dialog" aria-labelledby="customer-form-title" onCancel={event => {
    event.preventDefault();
    if (!inFlight.current) dismiss();
  }}>
    <header><span className="accounts-icon-well"><svg className="accounts-icon" aria-hidden="true"><use href="/static/img/customer-icons.svg#people" /></svg></span>
      <div><h2 id="customer-form-title">{customer ? "Edit customer" : "Add customer"}</h2>
        <p>{customer ? `${customer.name} · ${customer.account_no}` : "Create a profile to track charges, payments, and statements."}</p></div>
    </header>
    <ErrorNotice error={error} />
    <form className="office-form" onSubmit={save}>
      {([["name", "Customer name", 120], ["phone", "Phone", 40], ["cnic", "CNIC", 15],
        ["address", "Address", 500], ["notes", "Notes", 2000]] as const).map(([name, label, max]) => {
          const message = error?.fields[name]?.join(" ");
          return <label key={name} className={name === "address" || name === "notes" ? "accounts-dialog-wide" : undefined}>
            {label}{name !== "name" && <small>Optional</small>}
            <input name={name} defaultValue={customer?.[name] ?? ""} required={name === "name"} maxLength={max}
              autoFocus={name === "name"} placeholder={name === "cnic" ? "35202-1234567-1" : undefined}
              aria-invalid={!!message} aria-describedby={message ? `customer-error-${name}` : undefined} />
            {message && <span id={`customer-error-${name}`} className="field-error" role="alert">{message}</span>}
          </label>;
        })}
      <div className="office-actions">
        <button type="button" className="ghost" disabled={busy} onClick={dismiss}>Cancel</button>
        <button type="submit" disabled={busy}>{busy ? "Saving…" : "Save customer"}</button>
      </div>
    </form>
  </dialog>;
}

export function ConfirmDialog({ title, reasonRequired = false, detail, confirmLabel = "Confirm", onConfirm, onCancel }: {
    title: string;
    reasonRequired?: boolean;
    detail?: string;
    confirmLabel?: string;
    onConfirm: (reason: string) => Promise<void>;
    onCancel: () => void;
}) {
    const [error, setError] = useState<Error>();
    const [busy, setBusy] = useState(false);
    const dialog = useRef<HTMLDialogElement>(null);
    const submitting = useRef(false);
    useEffect(() => { const element = dialog.current; element?.showModal(); return () => element?.close(); }, []);
    function dismiss() { dialog.current?.close(); onCancel(); }
    async function submit(e: FormEvent<HTMLFormElement>) { e.preventDefault(); if (submitting.current) return; submitting.current = true; setBusy(true); try {
        await onConfirm(String(new FormData(e.currentTarget).get('reason') ?? ''));
        dismiss();
    }
    catch (e) {
        setError(e as Error);
    }
    finally {
        submitting.current = false;
        setBusy(false);
    } }
    return <dialog id="office-confirm" ref={dialog} className={reasonRequired ? undefined : "accounts-dialog"} onCancel={event => { event.preventDefault(); if (!submitting.current) dismiss(); }} aria-describedby={detail ? "confirm-customer-detail" : undefined} aria-labelledby="confirm-title"><form onSubmit={submit}><h2 id="confirm-title">{title}</h2>{detail && <p id="confirm-customer-detail">{detail}</p>}<ErrorNotice error={error}/>{reasonRequired && <label>Reason<input name="reason" required maxLength={300} autoFocus/></label>}<div className="office-actions"><button disabled={busy}>{busy && !reasonRequired ? "Working…" : confirmLabel}</button><button type="button" autoFocus={!reasonRequired} disabled={busy} className="ghost" onClick={dismiss}>Cancel</button></div></form></dialog>;
}

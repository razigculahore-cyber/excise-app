"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { formatDate, formatRs, officeApi, type Customer, type Entry, type OfficeError, type Statement } from "../../office/api";
import { ErrorNotice, Field } from "../../office/components";
import "./ledger.css";

const pageSize = 25;
const blank = { query: "", kind: "", status: "", from: "", to: "" };
const types = { charge: "Charge", payment: "Payment" };
const metrics = [
    ["charged", "Total charged", "All posted charges", "charge"],
    ["received", "Total received", "All posted payments", "payment"],
    ["due", "Balance due", "Outstanding amount", "warning"],
    ["advance", "Advance held", "Credit on this account", "wallet"],
] as const;

function Icon({ name }: { name: string }) {
    return <svg className="ledger-icon" aria-hidden="true"><use href={`/static/img/ledger-icons.svg#${name}`} /></svg>;
}

function position(balance: string) {
    return balance.startsWith("-") ? ["0", balance.slice(1)] : [balance, "0"];
}

function cents(value: string) {
    const [whole, fraction = ""] = value.replace(/^-/, "").split(".");
    const magnitude = BigInt(whole) * BigInt(100) + BigInt(fraction.padEnd(2, "0"));
    return value.startsWith("-") ? -magnitude : magnitude;
}

function fromCents(value: bigint) {
    const digits = (value < BigInt(0) ? -value : value).toString().padStart(3, "0");
    return `${value < BigInt(0) ? "-" : ""}${digits.slice(0, -2)}.${digits.slice(-2)}`;
}

type Workflow = Entry["kind"] | "detail" | "void";
type Selection = { kind: Entry["kind"]; entry?: never } | { kind: "detail" | "void"; entry: Entry };

export function Ledger({ customer, csrf, onUpdated }: {
    customer: Customer;
    csrf: string;
    onUpdated: (updated: Customer) => void;
}) {
    const [snapshot, setSnapshot] = useState<Statement>();
    const [error, setError] = useState<Error>();
    const [notice, setNotice] = useState("");
    const [selection, setSelection] = useState<Selection>();
    const [filters, setFilters] = useState(blank);
    const [page, setPage] = useState(1);
    const [revision, setRevision] = useState(0);
    const id = customer.id;
    const [due, advance] = position(customer.balance);
    const values = { charged: customer.charged, received: customer.received, due, advance };

    useEffect(() => {
        const controller = new AbortController();
        officeApi<Statement>(`customers/${id}/statement/`, { signal: controller.signal })
            .then(data => {
                if (!controller.signal.aborted) {
                    setSnapshot(data);
                    setError(undefined);
                }
            })
            .catch(failure => { if (!controller.signal.aborted) setError(failure); });
        return () => controller.abort();
    }, [id, revision]);

    const query = filters.query.trim().toLowerCase();
    const entries = snapshot?.entries ?? [];
    const matches = entries.filter(entry =>
        (!query || [entry.description, entry.ref, entry.method].some(value => value.toLowerCase().includes(query))) &&
        (!filters.kind || entry.kind === filters.kind) &&
        (!filters.status || entry.voided === (filters.status === "voided")) &&
        (!filters.from || entry.date >= filters.from) && (!filters.to || entry.date <= filters.to));
    const pages = Math.max(1, Math.ceil(matches.length / pageSize));
    const visiblePage = Math.min(page, pages);
    const start = (visiblePage - 1) * pageSize;
    const statement = `/print/accounts/${id}/statement`;
    const exportUrl = `/api/office/customers/${id}/statement.csv`;

    function updateFilter(key: keyof typeof blank, value: string) {
        setFilters(current => ({ ...current, [key]: value }));
        setPage(1);
    }

    function refresh(updated: Customer, message: string) {
        onUpdated(updated);
        setNotice(message);
        setRevision(value => value + 1);
        setSelection(undefined);
    }

    return <section className="ledger-studio" id="account-register" aria-labelledby="ledger-title">
        <header className="ledger-hero">
            <a href="#customer-profile">← Back to Customer</a>
            <div className="ledger-identity">
                <span className="ledger-avatar" aria-hidden="true">{customer.name.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]).join("")}</span>
                <div><p className="ledger-eyebrow">Customer financial ledger</p>
                    <h2 id="ledger-title">{customer.name}</h2>
                    <p>{customer.account_no} <span className="ledger-account-status">{customer.is_active ? "Active" : "Archived"}</span></p>
                </div>
            </div>
            <p>Review charges, record payments, and track this customer’s account balance.</p>
            <div className="ledger-actions">
                {customer.is_active && <>
                    <button type="button" className="ledger-primary" onClick={() => setSelection({ kind: "payment" })}><Icon name="payment" /> Record Payment</button>
                    <button type="button" onClick={() => setSelection({ kind: "charge" })}><Icon name="charge" /> Add Charge</button>
                </>}
                <a className="ledger-button" href={statement}><Icon name="statement" /> View Statement</a>
            </div>
        </header>
        {notice && <p role="status" className="ledger-notice"><Icon name="success" />{notice}</p>}
        <div className="ledger-metrics">
            {metrics.map(([key, label, description, icon]) => <article key={key} className={`ledger-metric ledger-${key}`}>
                <Icon name={icon} /><h3>{label}</h3><strong>{formatRs(values[key])}</strong><p>{description}</p>
            </article>)}
        </div>
        <section className="ledger-position ledger-surface" aria-labelledby="ledger-position-title">
            <h3 id="ledger-position-title"><Icon name="chart" /> Financial position</h3>
            <PositionChart charged={customer.charged} received={customer.received} />
            <p>Net position <strong>{customer.balance_label}</strong></p>
        </section>
        <section className="ledger-register ledger-surface" aria-labelledby="ledger-register-title">
            <header className="ledger-register-head"><div><h3 id="ledger-register-title">Transaction ledger</h3><p>Posted entries and void history in chronological order.</p></div>
                <div className="ledger-actions"><a className="ledger-button" href={exportUrl}><Icon name="download" /> Export CSV</a></div>
            </header>
            <div className="ledger-filters">
                <label>Search transactions<span className="ledger-search"><Icon name="search" /><input type="search" placeholder="Description, reference, or method" value={filters.query} onChange={e => updateFilter("query", e.target.value)} /></span></label>
                <label>Type<select value={filters.kind} onChange={e => updateFilter("kind", e.target.value)}><option value="">All types</option><option value="charge">Charge</option><option value="payment">Payment</option></select></label>
                <label>Status<select value={filters.status} onChange={e => updateFilter("status", e.target.value)}><option value="">All statuses</option><option value="posted">Posted</option><option value="voided">Voided</option></select></label>
                <label>From<input type="date" value={filters.from} onChange={e => updateFilter("from", e.target.value)} /></label>
                <label>To<input type="date" value={filters.to} onChange={e => updateFilter("to", e.target.value)} /></label>
                <button type="button" onClick={() => { setFilters(blank); setPage(1); }}>Clear Filters</button>
            </div>
            <ErrorNotice error={error} />
            {error && <button type="button" onClick={() => setRevision(value => value + 1)}>Retry</button>}
            {!snapshot && !error && <div className="ledger-loading" role="status"><span /><span /><span /><p>Loading transactions…</p></div>}
            {snapshot && <p className="ledger-results" role="status">{matches.length === 1 ? "1 transaction" : `${matches.length} transactions`}{matches.length !== entries.length && ` of ${entries.length}`}</p>}
            {snapshot && !matches.length && <div className="ledger-empty"><Icon name={entries.length ? "search" : "statement"} />
                <h4>{entries.length ? "No matching transactions" : "No transactions yet"}</h4>
                <p>{entries.length ? "Change your search or clear the filters." : "Charges and payments for this customer will appear here."}</p>
            </div>}
            {!!matches.length && <>
                <table className="ledger-table" aria-label="Customer transactions">
                    <thead><tr>{["Date", "Transaction", "Reference", "Charge", "Payment", "Running balance", "Actions"].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
                    <tbody>{matches.slice(start, start + pageSize).map(entry => <tr key={entry.id} data-voided={entry.voided}>
                        <td data-label="Date">{formatDate(entry.date)}</td>
                        <td data-label="Transaction"><span className="ledger-type"><Icon name={entry.kind} />{types[entry.kind]}{entry.voided && <span className="ledger-void-tag">Voided</span>}</span><span className="ledger-description">{entry.description}</span></td>
                        <td data-label="Reference">{entry.ref || "—"}</td>
                        <td data-label="Charge">{entry.kind === "charge" ? formatRs(entry.amount) : "—"}</td>
                        <td data-label="Payment">{entry.kind === "payment" ? formatRs(entry.amount) : "—"}</td>
                        <td data-label="Running balance">{entry.running_balance.startsWith("-") ? `(${formatRs(entry.running_balance.slice(1))})` : formatRs(entry.running_balance)}</td>
                        <td data-label="Actions"><button type="button" aria-label={`View transaction ${entry.ref || entry.id}`} onClick={() => setSelection({ kind: "detail", entry })}>View</button></td>
                    </tr>)}</tbody>
                </table>
                {pages > 1 && <nav className="ledger-pagination" aria-label="Transaction pages">
                    <button type="button" disabled={visiblePage === 1} onClick={() => setPage(visiblePage - 1)}>Previous</button>
                    <span>Page {visiblePage} of {pages}</span>
                    <button type="button" disabled={visiblePage === pages} onClick={() => setPage(visiblePage + 1)}>Next</button>
                </nav>}
            </>}
        </section>
        {selection && <TransactionDialog key={selection.kind} selection={selection} customer={customer} csrf={csrf}
            onClose={() => setSelection(undefined)} onVoid={entry => setSelection({ kind: "void", entry })} onSaved={refresh} />}
    </section>;
}

function PositionChart({ charged, received }: { charged: string; received: string }) {
    const scale = Math.max(Number(charged), Number(received));
    return <div className="ledger-chart">
        {([["Charges", charged], ["Receipts", received]] as const).map(([label, value]) => <div key={label}>
            <span>{label}</span>
            {scale > 0 ? <meter aria-label={label} aria-valuetext={formatRs(value)} min={0} max={scale} value={Number(value)} /> : <span className="ledger-zero" aria-hidden="true" />}
            <strong>{formatRs(value)}</strong>
        </div>)}
    </div>;
}

const dialogs: Record<Workflow, [string, string]> = {
    charge: ["Add Charge", "charge"],
    payment: ["Record Payment", "wallet"],
    detail: ["Transaction receipt", "statement"],
    void: ["Void this transaction?", "warning"],
};

function TransactionDialog({ selection, customer, csrf, onClose, onVoid, onSaved }: {
    selection: Selection;
    customer: Customer;
    csrf: string;
    onClose: () => void;
    onVoid: (entry: Entry) => void;
    onSaved: (customer: Customer, message: string) => void;
}) {
    const { kind, entry } = selection;
    const [title, icon] = dialogs[kind];
    const dialog = useRef<HTMLDialogElement>(null);
    const inFlight = useRef(false);
    const [busy, setBusy] = useState(false);
    const [amount, setAmount] = useState("");
    const [error, setError] = useState<OfficeError>();
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

    useEffect(() => {
        const element = dialog.current;
        element?.showModal();
        return () => element?.close();
    }, []);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (inFlight.current || kind === "detail") return;
        inFlight.current = true;
        setBusy(true);
        setError(undefined);
        const payload = Object.fromEntries(new FormData(event.currentTarget));
        const options = { method: "POST", body: JSON.stringify(kind === "void" ? payload : { ...payload, kind }) };
        try {
            if (kind === "void" && entry) {
                const updated = await officeApi<Customer>(`entries/${entry.id}/void/`, options, csrf);
                onSaved(updated, "Transaction voided. The original entry remains in the ledger.");
            } else {
                const result = await officeApi<{ customer: Customer; entry: Entry }>(`customers/${customer.id}/entries/`, options, csrf);
                onSaved(result.customer, `${kind === "charge" ? "Charge" : "Payment"} of ${formatRs(result.entry.amount)} saved.`);
            }
        } catch (failure) {
            setError(failure as OfficeError);
        } finally {
            inFlight.current = false;
            setBusy(false);
        }
    }

    function footer(label: string, extra?: ReactNode) {
        return <div className="ledger-dialog-actions"><button type="button" disabled={busy} onClick={onClose}>{kind === "detail" ? "Close" : "Cancel"}</button>
            {extra}{kind !== "detail" && <button disabled={busy} type="submit" className={kind === "void" ? "ledger-danger" : "ledger-primary"}>{busy ? "Saving…" : label}</button>}</div>;
    }

    const movement = /^(?:\d{1,12}(?:\.\d{0,2})?|\.\d{1,2})$/.test(amount) && Number(amount) > 0
        ? cents(amount.startsWith(".") ? `0${amount}` : amount) : undefined;
    const current = cents(customer.balance);
    const result = movement === undefined ? undefined : position(fromCents(current + (kind === "charge" ? movement : -movement)));
    const [currentDue, currentAdvance] = position(customer.balance);

    return <dialog ref={dialog} className="ledger-dialog" data-workflow={kind} aria-labelledby="ledger-dialog-title" onCancel={event => {
        event.preventDefault();
        if (!inFlight.current) onClose();
    }}>
        <header><Icon name={icon} /><div><h2 id="ledger-dialog-title">{title}</h2><p>{customer.name} · {customer.account_no}</p></div></header>
        <div className="ledger-dialog-body">
            <ErrorNotice error={error} />
            {kind === "detail" && entry && <>
                <div className="ledger-receipt"><span>{types[entry.kind]} · {entry.voided ? "Voided" : "Posted"}</span><strong>{formatRs(entry.amount)}</strong></div>
                <dl className="ledger-details">{[
                    ["Reference", entry.ref || "—"], ["Date", formatDate(entry.date)], ["Description", entry.description],
                    ...(entry.method ? [["Payment method", entry.method]] : []),
                    ["Entered by", entry.entered_by], ...(entry.voided ? [["Void reason", entry.void_reason]] : []),
                ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
                {footer("", !entry.voided && <button type="button" className="ledger-danger" onClick={() => onVoid(entry)}>Void transaction</button>)}
            </>}
            {kind === "void" && entry && <form onSubmit={submit}>
                <p><strong>{types[entry.kind]} · {formatRs(entry.amount)}</strong>{entry.ref && ` · ${entry.ref}`}</p>
                <p>Voiding removes this {entry.kind} from the running balance and totals. The original record and reason stay in the ledger.</p>
                <Field name="reason" label="Reason" error={error}><textarea name="reason" required maxLength={300} autoFocus /></Field>
                {footer("Confirm void")}
            </form>}
            {(kind === "payment" || kind === "charge") && <form onSubmit={submit}>
                <div className="ledger-form-grid">
                    <Field name="amount" label="Amount (PKR)" error={error}><input className="ledger-amount" name="amount" inputMode="decimal" type="number" min="0.01" max="999999999999.99" step="0.01" required autoFocus value={amount} onChange={event => setAmount(event.target.value)} /></Field>
                    <Field name="date" label="Date" error={error}><input type="date" name="date" required defaultValue={today} /></Field>
                    {kind === "payment" && <Field name="method" label="Paid by" error={error}><select name="method">{["Cash", "Bank transfer", "JazzCash", "Easypaisa", "Cheque", "Other"].map(method => <option key={method}>{method}</option>)}</select></Field>}
                    <Field name="ref" label="Receipt / reference" error={error}><input name="ref" maxLength={60} /></Field>
                    <Field name="description" label="Description" error={error}><input name="description" maxLength={300} /></Field>
                </div>
                <dl className="ledger-preview">
                    <div><dt>Current balance due</dt><dd>{formatRs(currentDue)}</dd></div>
                    <div><dt>Current advance held</dt><dd>{formatRs(currentAdvance)}</dd></div>
                    {result && movement !== undefined && <>
                        <div><dt>{types[kind]} amount</dt><dd>{formatRs(fromCents(movement))}</dd></div>
                        <div><dt>Balance due after posting (preview)</dt><dd>{formatRs(result[0])}</dd></div>
                        <div><dt>Advance after posting (preview)</dt><dd>{formatRs(result[1])}</dd></div>
                    </>}
                </dl>
                {footer(kind === "payment" ? "Save payment" : "Save charge")}
            </form>}
        </div>
    </dialog>;
}

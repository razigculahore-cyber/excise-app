"use client";

import Image from "next/image";
import { use, useEffect, useState } from "react";
import { api } from "../../../../../workspace";
import { officeApi, formatDate, formatRs, OfficeError, type Statement } from "../../../../../office/api";
import "./statement.css";

function Icon({ name }: { name: string }) {
    return <svg className="statement-icon" aria-hidden="true"><use href={`/static/img/statement-icons.svg#${name}`} /></svg>;
}

function statementDetails(data: Statement) {
    const entries = data.entries.filter(entry => !entry.voided);
    const first = entries[0];
    const last = entries.at(-1);
    const period = first && last ? [first.date, ...(first.date === last.date ? [] : [last.date])].map(formatDate).join(" – ") : "No posted transactions";
    const advance = data.customer.balance.startsWith("-");
    return {
        entries, period, advance, position: advance ? "Advance held" : "Balance due",
        totals: [
            { label: "Total charged", value: data.customer.charged, style: "charged", icon: "document" },
            { label: "Total received", value: data.customer.received, style: "received", icon: "payment" },
            { label: advance ? "Advance held" : "Balance due", value: data.customer.balance.replace(/^-/, ""), style: advance ? "advance" : "due", icon: advance ? "wallet" : "due" },
        ],
    };
}

function StatementDocument({ data, details }: { data: Statement; details: ReturnType<typeof statementDetails> }) {
    const { business, customer } = data;
    const { entries, period, totals, position, advance } = details;
    return <article className="statement-paper" aria-labelledby="statement-document-title">
        <header className="statement-document-head">
            <div className="statement-business">
                <Image src="/static/favicon.svg" alt="" width={38} height={38} unoptimized />
                <div><strong>{business.name}</strong>
                    {business.address && <p>{business.address}</p>}
                    {business.phone && <p>{business.phone}</p>}
                    {business.ntn && <p>NTN {business.ntn}</p>}
                </div>
            </div>
            <div>
                <h2 id="statement-document-title">Customer Account Statement</h2>
                <dl className="statement-document-meta"><div><dt>Account</dt><dd>{customer.account_no}</dd></div>
                    <div><dt>Prepared</dt><dd>{formatDate(data.statement_date)}</dd></div></dl>
            </div>
        </header>

        <section className="statement-customer">
            <div><span className="statement-document-label">Customer</span><h3>{customer.name}</h3>
                {customer.phone && <p>Phone {customer.phone}</p>}
                {customer.cnic && <p>CNIC {customer.cnic}</p>}
                {customer.address && <p>{customer.address}</p>}
            </div>
            <div><span className="statement-document-label">Statement period</span><strong>{period}</strong></div>
        </section>

        <dl className="statement-document-totals">
            {totals.map(total => <div key={total.style} data-tone={total.style}><dt>{total.label}</dt><dd>{formatRs(total.value)}</dd></div>)}
        </dl>

        <table className="statement-table">
            <caption>Account activity</caption>
            <colgroup><col className="statement-date-col" /><col className="statement-description-col" /><col className="statement-ref-col" /><col span={2} /><col className="statement-balance-col" /></colgroup>
            <thead><tr>{["Date", "Description", "Reference", "Charge", "Payment", "Running balance"].map(label => <th key={label} scope="col" aria-label={label === "Reference" ? label : undefined}>{label === "Reference" ? <><span className="statement-ref-full">Reference</span><span className="statement-ref-short">Ref.</span></> : label}</th>)}</tr></thead>
            <tbody>{entries.map(entry => <tr key={entry.id}>
                <td>{formatDate(entry.date)}</td>
                <td>{entry.description}{entry.method && <small>{entry.method}</small>}</td>
                <td>{entry.ref || "—"}</td>
                <td>{entry.kind === "charge" ? formatRs(entry.amount) : "—"}</td>
                <td>{entry.kind === "payment" ? formatRs(entry.amount) : "—"}</td>
                <td>{entry.running_balance.startsWith("-") ? `(${formatRs(entry.running_balance.slice(1))})` : formatRs(entry.running_balance)}</td>
            </tr>)}
            {!entries.length && <tr><td colSpan={6} className="statement-empty"><Icon name="empty" /><strong>No posted transactions</strong><span>This account has no charges or payments to display.</span></td></tr>}</tbody>
        </table>

        <section className="statement-closing" aria-label="Closing financial position">
            <div><span className="statement-document-label">Closing financial position</span><strong data-tone={advance ? "advance" : "due"}>{customer.balance_label}</strong></div>
            <p>{position} in words: Rupees {customer.balance_in_words} Only</p>
        </section>
        <footer className="statement-footer">
            <p>Figures in brackets are advances held on the customer&apos;s behalf. Please report any difference within 7 days.</p>
            <p className="statement-signature">Authorised signature</p>
        </footer>
    </article>;
}

export default function StatementPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    return <StatementWorkspace key={id} id={id} />;
}

function StatementWorkspace({ id }: { id: string }) {
    const [data, setData] = useState<Statement>();
    const [error, setError] = useState<Error>();
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;
        api("/api/session", signal)
            .then(() => officeApi<Statement>(`customers/${id}/statement/`, { signal }))
            .then(statement => { if (!signal.aborted) setData(statement); })
            .catch(failure => { if (!signal.aborted) setError(failure); });
        return () => controller.abort();
    }, [id, attempt]);

    const details = data && statementDetails(data);
    const unavailable = error instanceof OfficeError && [401, 403, 404].includes(error.status);
    const print = () => window.print();

    return <main className="statement-studio">
        <header className="statement-hero statement-screen">
            <a href={`/accounts/${id}#account-register`}><Icon name="back" /> Back to Ledger</a>
            <p className="statement-eyebrow">Financial documents</p>
            <h1>Customer Statement</h1>
            {data && <p className="statement-hero-account">{data.customer.name} <span>{data.customer.account_no}</span></p>}
            <p>Review account activity and print an A4 statement for your customer.</p>
            <button type="button" className="statement-action statement-hero-action" disabled={!data} onClick={print}><Icon name="print" /> Print Statement</button>
        </header>
        {error && <section className="statement-state statement-screen" role="alert">
            <Icon name="error" /><h2>{unavailable ? "Statement unavailable" : "Could not load the statement"}</h2>
            <p>{unavailable ? "This statement could not be opened with your account." : error.message}</p>
            {unavailable ? <a href="/accounts">Back to Customer Accounts</a> :
                <button type="button" className="statement-action" onClick={() => { setError(undefined); setAttempt(value => value + 1); }}>Try again</button>}
        </section>}
        {!data && !error && <div className="statement-state statement-skeleton statement-screen" role="status">
            <Icon name="document" /><p>Loading statement…</p><span /><span /><span />
        </div>}
        {data && details && <div className="statement-workspace">
            <aside className="statement-sidebar statement-screen" aria-label="Statement settings and totals">
                <section className="statement-panel">
                    <h2><Icon name="calendar" /> Statement details</h2>
                    <dl>
                        <div><dt>Customer</dt><dd>{data.customer.name}</dd></div>
                        <div><dt>Account reference</dt><dd>{data.customer.account_no}</dd></div>
                        <div><dt>Period · full history</dt><dd>{details.period}</dd></div>
                        <div><dt>Prepared</dt><dd>{formatDate(data.statement_date)}</dd></div>
                    </dl>
                    <button type="button" className="statement-action" onClick={print}><Icon name="print" /> Print Statement</button>
                    <p className="statement-hint">Choose Save as PDF in your browser’s print dialog to keep a copy.</p>
                </section>
                <section className="statement-overview" aria-labelledby="statement-overview-title">
                    <h2 id="statement-overview-title">Financial overview</h2>
                    {details.totals.map(total => <div key={total.style} className="statement-metric" data-tone={total.style}>
                        <Icon name={total.icon} /><div><span>{total.label}</span><strong>{formatRs(total.value)}</strong></div>
                    </div>)}
                </section>
            </aside>

            <div className="statement-viewer">
                <div className="statement-viewer-toolbar statement-screen"><h2><Icon name="document" /> Document preview</h2><span>A4 portrait</span></div>
                <StatementDocument data={data} details={details} />
            </div>
        </div>}
    </main>;
}

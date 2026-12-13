"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Workspace } from "../workspace";
import { officeApi, formatRs, type Customer, type List, type Summary } from "../office/api";
import { CustomerForm, ErrorNotice } from "../office/components";
import { AccountIcon, AccountsEmpty, AccountsLoading, AccountStatus, ActiveBalanceChart, Avatar, balanceParts, MoneyCards, sumAmounts } from "./presentation";
import "./accounts.css";

type Directory = List<Customer> & { summary: Summary };
const pageSize = 25;

function CustomerRow({ customer }: { customer: Customer }) {
  const { due, advance } = balanceParts(customer.balance);
  const money = [
    ["Charged", customer.charged], ["Received", customer.received], ["Balance due", due], ["Advance held", advance],
  ] as const;
  return <tr role="row">
    <th scope="row" className="accounts-directory-name">
      <div><Avatar customer={customer} /><span><strong>{customer.name}</strong><small>{customer.account_no}</small></span></div>
    </th>
    <td className="accounts-contact" role="cell"><span className="accounts-mobile-label">Phone</span>{customer.phone || "—"}</td>
    <td className="accounts-row-status" role="cell"><AccountStatus active={customer.is_active} /></td>
    {money.map(([label, value]) => <td key={label} role="cell" className="accounts-number" data-zero={Number(value) === 0}>
      <span className="accounts-mobile-label">{label}</span>{formatRs(value)}
    </td>)}
    <td className="accounts-row-open" role="cell"><a href={`/accounts/${customer.id}`} className="btn ghost" aria-label={`Open ${customer.name}`}>Open <AccountIcon name="arrow" /></a></td>
  </tr>;
}

function Accounts({ csrf }: { csrf: string }) {
  const router = useRouter();
  const [result, setResult] = useState<{ key: string; data?: Directory; error?: Error }>();
  const [q, setQ] = useState("");
  const [archived, setArchived] = useState(false);
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [adding, setAdding] = useState(false);
  const path = `customers/?q=${encodeURIComponent(q)}&archived=${archived ? 1 : 0}&page=${page}`;
  const key = path + "#" + attempt;
  const data = result?.key === key ? result.data : undefined;
  const error = result?.key === key ? result.error : undefined;
  const activeCount = result?.data?.summary.customers;

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      officeApi<Directory>(path, { signal: controller.signal })
        .then(data => { if (!controller.signal.aborted) setResult({ key, data }); })
        .catch(error => { if (!controller.signal.aborted) setResult({ key, error }); });
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [path, key]);

  function clearFilters() {
    setQ("");
    setArchived(false);
    setPage(1);
  }

  return <main className="page accounts-page">
    <header className="accounts-banner accounts-directory-banner">
      <div className="accounts-banner-copy">
        <p className="accounts-eyebrow">Customer management</p>
        <h1>Customer Accounts</h1>
        <p>Manage customer profiles, track balances, and open account statements.</p>
        <div className="accounts-directory-hero-actions">
          <button type="button" className="accounts-banner-button" onClick={() => setAdding(true)}><AccountIcon name="plus" /> Add customer</button>
          {activeCount !== undefined && <span className="accounts-banner-count"><AccountIcon name="people" />{activeCount} active {activeCount === 1 ? "customer" : "customers"}</span>}
        </div>
      </div>
      {result?.data && <ActiveBalanceChart due={result.data.summary.to_receive} advance={result.data.summary.advances_held} />}
    </header>
    {data && <MoneyCards directory charged={sumAmounts(data.results.map(row => row.charged))}
      received={sumAmounts(data.results.map(row => row.received))} due={data.summary.to_receive} advance={data.summary.advances_held} />}
    <section className="accounts-panel" aria-labelledby="accounts-directory-title">
      <div className="accounts-panel-heading">
        <h2 id="accounts-directory-title">Customer directory</h2>
        {data && <span role="status">{data.count} {data.count === 1 ? "result" : "results"}</span>}
      </div>
      <div className="accounts-filters">
        <label>Search customers<span className="accounts-search"><AccountIcon name="search" />
          <input type="search" value={q} placeholder="Name, phone or CNIC" onChange={event => { setQ(event.target.value); setPage(1); }} />
        </span></label>
        <label>Account status<select value={archived ? "all" : "active"} onChange={event => { setArchived(event.target.value === "all"); setPage(1); }}>
          <option value="active">Active accounts</option><option value="all">Include archived</option>
        </select></label>
        <button type="button" className="ghost" onClick={clearFilters}>Clear filters</button>
        <a className="btn ghost" href={`/api/office/customers/export.csv?archived=${archived ? 1 : 0}`}><AccountIcon name="download" /> Export balances</a>
      </div>
      {!data && !error && <AccountsLoading />}
      {error && <div className="accounts-error-state"><ErrorNotice error={error} />
        <button type="button" className="ghost" onClick={() => setAttempt(value => value + 1)}>Try again</button></div>}
      {data?.count === 0 && <AccountsEmpty filtered={!!q.trim() || archived} onAction={q.trim() || archived ? clearFilters : () => setAdding(true)} />}
      {!!data?.results.length && <table className="accounts-table" role="table" aria-label="Customer accounts">
        <thead role="rowgroup"><tr role="row">
          {["Customer", "Phone", "Status", "Charged", "Received", "Balance due", "Advance held", "Actions"].map(label => <th scope="col" key={label}>{label}</th>)}
        </tr></thead>
        <tbody role="rowgroup">{data.results.map(customer => <CustomerRow key={customer.id} customer={customer} />)}</tbody>
      </table>}
      {!!data?.count && <nav className="accounts-pagination" aria-label="Customer directory pages">
        <span>Page {page} of {Math.ceil(data.count / pageSize)}</span>
        <div><button type="button" className="ghost" disabled={page === 1} onClick={() => setPage(value => value - 1)}>Previous</button>
          <button type="button" className="ghost" disabled={page * pageSize >= data.count} onClick={() => setPage(value => value + 1)}>Next</button></div>
      </nav>}
    </section>
    {adding && <CustomerForm csrf={csrf} onCancel={() => setAdding(false)} onSaved={customer => {
      try { sessionStorage.setItem(`customer-created-${customer.id}`, "1"); } catch { /* Continue if browser storage is disabled. */ }
      router.push(`/accounts/${customer.id}`);
    }} />}
  </main>;
}

export default function Page() {
  return <Workspace>{session => <Accounts csrf={session.csrf} />}</Workspace>;
}

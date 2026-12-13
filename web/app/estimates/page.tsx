"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { api, type Estimate, Workspace } from "../workspace";

const transactions = { new: "New registration", nrt: "New + transfer", transfer: "Transfer of ownership" };
const vehicles = { motorcycle: "Motor cycle", car: "Motor car", commercial: "Commercial", ev: "Electric vehicle" };
const pageSize = 10;
const format = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 2 });
type SavedEstimate = Estimate & { lines: { label: string; amount: number }[] };

function description(options: Record<string, string>, value: unknown) {
  return typeof value === "string" && Object.hasOwn(options, value) ? options[value] : "";
}

function Icon({ name }: { name: string }) {
  return <svg className="saved-icon" aria-hidden="true"><use href={`/static/img/estimates-icons.svg#${name}`} /></svg>;
}

function PrintEstimate({ estimate }: { estimate: SavedEstimate }) {
  return <section className="saved-print">
    <p>Excise Fee Estimator · Estimate only</p>
    <h1>{estimate.title}</h1>
    <p>Reference #{estimate.id} · Saved {estimate.created_at.slice(0, 10)}</p>
    <p>{estimate.summary}</p>
    <table>
      <thead><tr><th scope="col">Fee or tax</th><th scope="col">Amount (PKR)</th></tr></thead>
      <tbody>{estimate.lines.map(({ label, amount }, index) => <tr key={index}><td>{label}</td><td>{format.format(amount)}</td></tr>)}</tbody>
      <tfoot><tr><th scope="row">Estimated total</th><td>PKR {format.format(estimate.total)}</td></tr></tfoot>
    </table>
    <p>Confirm final amounts with the Excise &amp; Taxation office.</p>
  </section>;
}

function SavedEstimates({ csrf }: { csrf: string }) {
  const [records, setRecords] = useState<SavedEstimate[]>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [transaction, setTransaction] = useState("");
  const [vehicle, setVehicle] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<SavedEstimate>();
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [notice, setNotice] = useState("");
  const [printing, setPrinting] = useState<SavedEstimate>();
  const dialog = useRef<HTMLDialogElement>(null);
  const results = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    api<{ estimates: SavedEstimate[] }>("/api/estimates?all=1", controller.signal)
      .then(data => setRecords(data.estimates))
      .catch((failure: Error) => { if (!controller.signal.aborted) setError(failure.message); });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    const finish = () => setPrinting(undefined);
    window.addEventListener("afterprint", finish);
    return () => window.removeEventListener("afterprint", finish);
  }, []);

  const term = query.trim().toLowerCase();
  const matches = records?.filter(estimate => {
    const transactionLabel = description(transactions, estimate.inputs?.txn);
    const vehicleLabel = description(vehicles, estimate.inputs?.vehicle);
    return (!transaction || estimate.inputs?.txn === transaction) && (!vehicle || estimate.inputs?.vehicle === vehicle)
      && [`#${estimate.id}`, estimate.title, estimate.summary, transactionLabel, vehicleLabel].join(" ").toLowerCase().includes(term);
  }) ?? [];
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const current = Math.min(page, pages);
  const visible = matches.slice((current - 1) * pageSize, current * pageSize);

  function openDelete(estimate: SavedEstimate) {
    setSelected(estimate);
    setDeleteError("");
    setNotice("");
    dialog.current?.showModal();
  }

  async function remove() {
    if (!selected || deleting) return;
    setDeleting(true);
    setDeleteError("");
    try {
      const response = await fetch(`/api/estimates/${selected.id}`, {
        method: "DELETE", headers: { "X-CSRF-Token": csrf },
      });
      if (!response.ok) throw new Error("The estimate could not be deleted. Try again.");
      dialog.current?.close();
      setRecords(items => items?.filter(item => item.id !== selected.id));
      setPage(Math.max(1, Math.min(current, Math.ceil((matches.length - 1) / pageSize))));
      setNotice("Estimate deleted.");
      results.current?.focus();
    } catch (failure) {
      setDeleteError(failure instanceof Error ? failure.message : "Could not delete the estimate.");
    } finally {
      setDeleting(false);
    }
  }

  return <main className="page saved-page" data-printing={printing ? "" : undefined}>
    <link rel="stylesheet" href="/static/css/saved-estimates.css" precedence="saved-estimates" />
    <header className="page-head">
      <div><h1>Saved estimates</h1><p className="sub">Find, reopen, or print estimates you saved from the calculator.</p></div>
      <a className="btn saved-primary" href="/"><Icon name="plus" /> New estimate</a>
    </header>
    {notice && <p role="status" className="saved-notice">{notice}</p>}
    {error && <section className="saved-card saved-state" role="alert"><h2>Estimates could not be loaded</h2><p>{error}</p>
      <button type="button" className="ghost" onClick={() => { setError(""); setAttempt(value => value + 1); }}>Try again</button>
    </section>}
    {!records && !error && <section className="saved-card saved-skeleton" aria-busy="true" role="status">
      <span className="sr-only">Loading saved estimates…</span><span /><span /><span />
    </section>}
    {!!records?.length && <dl className="saved-stats">
      <div className="saved-card"><Icon name="file" /><div><dt>Saved estimates</dt><dd>{records.length}</dd></div></div>
      <div className="saved-card"><Icon name="date" /><div><dt>Latest saved</dt><dd>{records[0].created_at.slice(0, 10)}</dd></div></div>
      <div className="saved-card"><Icon name="value" /><div><dt>Largest estimate</dt><dd>PKR {format.format(records.reduce((max, item) => Math.max(max, item.total), records[0].total))}</dd></div></div>
    </dl>}
    {records && <section className="saved-card saved-library" aria-labelledby="saved-results-title">
      <h2 id="saved-results-title" ref={results} tabIndex={-1}>Estimate library</h2>
      {!records.length ? <div className="saved-state"><Icon name="file" /><h3>No saved estimates yet</h3>
        <p>Save an estimate from the calculator and it will appear here.</p><a href="/" className="btn ghost">Open calculator</a>
      </div> : <>
        <div className="saved-filters">
          <label>Search estimates<span className="saved-search"><Icon name="search" /><input type="search" value={query} placeholder="Search by title, reference or vehicle"
            onChange={event => { setQuery(event.target.value); setPage(1); }} /></span></label>
          <label>Transaction type<select value={transaction} onChange={event => { setTransaction(event.target.value); setPage(1); }}>
            <option value="">All transactions</option>{Object.entries(transactions).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
          </select></label>
          <label>Vehicle type<select value={vehicle} onChange={event => { setVehicle(event.target.value); setPage(1); }}>
            <option value="">All vehicles</option>{Object.entries(vehicles).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
          </select></label>
          <button type="button" className="ghost" onClick={() => { setQuery(""); setTransaction(""); setVehicle(""); setPage(1); }}>Clear filters</button>
        </div>
        {matches.length === 0 ? <div className="saved-state" role="status"><Icon name="search" /><h3>No matching estimates</h3><p>Try another search or clear the filters.</p></div> : <>
          <table className="saved-table" role="table" aria-label="Saved estimates">
            <thead role="rowgroup"><tr role="row"><th scope="col">Estimate</th><th scope="col">Vehicle and transaction</th><th scope="col">Saved date</th><th scope="col">Total (PKR)</th><th scope="col">Actions</th></tr></thead>
            <tbody role="rowgroup">{visible.map(estimate => {
              const vehicleLabel = description(vehicles, estimate.inputs?.vehicle);
              const transactionLabel = description(transactions, estimate.inputs?.txn);
              return <tr role="row" key={estimate.id}>
                <th scope="row"><small>#{estimate.id}</small><strong>{estimate.title}</strong></th>
                <td className="saved-details" role="cell">{vehicleLabel && <strong>{vehicleLabel}</strong>}
                  <span>{transactionLabel || estimate.summary || "—"}</span></td>
                <td className="saved-date" role="cell"><span className="saved-mobile-label">Saved date</span><time dateTime={estimate.created_at.slice(0, 10)}>{estimate.created_at.slice(0, 10)}</time></td>
                <td className="saved-money" role="cell"><span className="saved-mobile-label">Total (PKR)</span>{format.format(estimate.total)}</td>
                <td className="saved-row-controls" role="cell"><div className="saved-actions">
                  <a className="btn ghost" href={`/?estimate=${estimate.id}`} title="Reopen in the calculator"><Icon name="open" /> Reopen</a>
                  <a className="btn saved-primary" href={`/?estimate=${estimate.id}&edit=1`} title="Edit this estimate"><Icon name="edit" /> Edit</a>
                  <button className="ghost" type="button" title="Print the saved breakdown" onClick={() => {
                    flushSync(() => setPrinting(estimate));
                    window.print();
                  }}><Icon name="print" /> Print</button>
                  <button type="button" className="danger" title="Delete this estimate" onClick={() => openDelete(estimate)}><Icon name="delete" /> Delete</button>
                </div></td>
              </tr>;
            })}</tbody>
          </table>
          <footer className="saved-pagination">
            <span role="status">Showing {(current - 1) * pageSize + 1}–{Math.min(current * pageSize, matches.length)} of {matches.length}</span>
            {pages > 1 && <nav aria-label="Estimate pages">
              <button className="ghost" type="button" disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button>
              <span>Page {current} of {pages}</span>
              <button className="ghost" type="button" disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button>
            </nav>}
          </footer>
        </>}
      </>}
    </section>}
    <dialog ref={dialog} className="saved-dialog" aria-labelledby="saved-delete-title" aria-describedby="saved-delete-description"
      onCancel={event => { if (deleting) event.preventDefault(); }}>
      <form onSubmit={event => { event.preventDefault(); void remove(); }}>
        <h2 id="saved-delete-title">Delete saved estimate?</h2>
        <p id="saved-delete-description">“{selected?.title}” will be permanently deleted.</p>
        {deleteError && <p role="alert" className="saved-error">{deleteError}</p>}
        <div className="saved-actions">
          <button type="button" className="ghost" autoFocus disabled={deleting} onClick={() => dialog.current?.close()}>Cancel</button>
          <button type="submit" className="danger" disabled={deleting}>{deleting ? "Deleting…" : "Delete estimate"}</button>
        </div>
      </form>
    </dialog>
    {printing && <PrintEstimate estimate={printing} />}
  </main>;
}

export default function EstimatesPage() {
  return <Workspace>{({ csrf }) => <SavedEstimates csrf={csrf} />}</Workspace>;
}

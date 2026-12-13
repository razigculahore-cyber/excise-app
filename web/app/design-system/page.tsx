"use client";

import { useRef, useState, type ComponentProps } from "react";
import { Workspace } from "../workspace";
import "./design-system.css";

function Button({ variant = "primary", ...props }: ComponentProps<"button"> & {
  variant?: "primary" | "secondary" | "danger";
}) {
  return <button type="button" {...props} className="ee-button" data-variant={variant} />;
}

const records = [
  { name: "Sample A", status: "Balance due", tone: "warning", amount: "Rs 12,500.00" },
  { name: "Sample B", status: "Advance held", tone: "success", amount: "Rs 3,000.00" },
  { name: "Sample C", status: "Settled", tone: "neutral", amount: "Rs 0.00" },
] as const;

function Preview() {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const dialog = useRef<HTMLDialogElement>(null);
  const matches = records.filter(record => record.name.toLowerCase().includes(query.trim().toLowerCase()));
  const pageSize = 2;
  const pageCount = Math.max(1, Math.ceil(matches.length / pageSize));
  const visible = matches.slice((page - 1) * pageSize, page * pageSize);

  return <main className="ee">
    <div className="ee-container">
      <header>
        <h1>Executive Emerald</h1>
        <p>Design system preview. All records on this page are illustrative.</p>
      </header>

      <div className="ee-grid">
        <section className="ee-card" aria-labelledby="ee-controls">
          <h2 id="ee-controls">Buttons and fields</h2>
          <div className="ee-actions">
            <Button onClick={() => dialog.current?.showModal()}>Open dialog</Button>
            <Button variant="secondary" onClick={() => { setQuery(""); setPage(1); }}>Reset search</Button>
            <Button disabled>Unavailable</Button>
          </div>
          <label className="ee-field">Customer name
            <input type="text" placeholder="Enter a name" />
          </label>
          <label className="ee-field">Payment method
            <select defaultValue="Cash">
              <option>Cash</option>
              <option>Bank transfer</option>
            </select>
          </label>
          <label className="ee-field">Reference
            <input type="text" aria-invalid="true" aria-describedby="ee-reference-error" />
            <span className="ee-error-text" id="ee-reference-error">Enter a payment reference.</span>
          </label>
          <label className="ee-field">Account number
            <input type="text" value="Sample account" disabled />
          </label>
        </section>

        <section className="ee-card" aria-labelledby="ee-feedback">
          <h2 id="ee-feedback">Feedback and summary</h2>
          <div className="ee-summary">
            <span>Sample balance due</span>
            <strong className="ee-money">Rs 12,500.00</strong>
          </div>
          <p className="ee-alert" data-tone="success">Payment recorded.</p>
          <p className="ee-alert" data-tone="warning">Check the payment reference before submitting.</p>
          <p className="ee-alert" data-tone="error">The register could not be loaded.</p>
          <div className="ee-state">
            <span className="ee-spinner" aria-hidden="true" />
            <span>Loading records…</span>
          </div>
        </section>

        <section className="ee-card ee-wide" aria-labelledby="ee-records">
          <h2 id="ee-records">Customer table</h2>
          <label className="ee-field">Search sample customers
            <input type="search" value={query} placeholder="Search by name"
              onChange={event => { setQuery(event.target.value); setPage(1); }} />
          </label>
          {visible.length ? <div className="ee-table-scroll" tabIndex={0} role="region" aria-label="Sample customer records">
            <table className="ee-table">
              <thead><tr><th scope="col">Customer</th><th scope="col">Status</th><th scope="col">Amount</th></tr></thead>
              <tbody>
                {visible.map(record => <tr key={record.name}>
                  <th scope="row">{record.name}</th>
                  <td><span className="ee-badge" data-tone={record.tone}>{record.status}</span></td>
                  <td className="ee-money">{record.amount}</td>
                </tr>)}
              </tbody>
            </table>
          </div> : <p className="ee-state" role="status">No sample customers match your search.</p>}
          <nav className="ee-actions" aria-label="Sample table pagination">
            <Button variant="secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
            <span aria-live="polite">Page {page} of {pageCount}</span>
            <Button variant="secondary" disabled={page === pageCount} onClick={() => setPage(page + 1)}>Next</Button>
          </nav>
        </section>
      </div>

      <dialog className="ee-dialog" ref={dialog} aria-labelledby="ee-dialog-title">
        <form method="dialog">
          <h2 id="ee-dialog-title">Delete sample record?</h2>
          <p>This preview closes without changing any records.</p>
          <div className="ee-actions">
            <Button type="submit" variant="secondary" autoFocus>Cancel</Button>
            <Button type="submit" variant="danger">Delete sample</Button>
          </div>
        </form>
      </dialog>
    </div>
  </main>;
}

export default function DesignSystemPage() {
  return <Workspace>{() => <Preview />}</Workspace>;
}

import { formatDate, formatRs, type Customer, type Entry } from "../../office/api";
import { AccountIcon, AccountStatus, Avatar, balanceParts, MoneyCards } from "../presentation";

export function Profile({ customer, recent, previewUnavailable, onEdit, onArchive, onDelete }: {
  customer: Customer; recent?: Entry[]; previewUnavailable: boolean; onEdit: () => void; onArchive: () => void; onDelete: () => void;
}) {
  const { due, advance } = balanceParts(customer.balance);
  const charges = Number(customer.charged);
  const receipts = Number(customer.received);
  const maxAmount = Math.max(charges, receipts);
  const statement = `/print/accounts/${customer.id}/statement`;
  const details = [
    ["Account number", customer.account_no], ["Phone", customer.phone], ["CNIC", customer.cnic],
    ["Address", customer.address], ["Notes", customer.notes],
    ["Last activity", customer.last_entry_date ? formatDate(customer.last_entry_date) : ""],
  ];

  return <>
    <header className="accounts-banner accounts-profile-banner">
      <a className="accounts-back" href="/accounts"><AccountIcon name="back" /> Back to customers</a>
      <div className="accounts-profile-title">
        <Avatar customer={customer} />
        <div className="accounts-banner-copy">
          <div className="accounts-profile-meta"><span>{customer.account_no}</span><AccountStatus active={customer.is_active} /></div>
          <h1>{customer.name}</h1>
          {customer.phone && <p>{customer.phone}</p>}
        </div>
      </div>
      <div className="accounts-profile-actions">
        <button type="button" className="accounts-banner-button" onClick={onEdit}><AccountIcon name="edit" /> Edit customer</button>
        {(customer.is_active || !customer.entry_count) && <details className="accounts-menu">
          <summary aria-label="More account actions" title="More account actions"><AccountIcon name="more" /></summary>
          <div>
            {customer.is_active && <button type="button" className="ghost" onClick={onArchive}>Archive account</button>}
            {!customer.entry_count && <button type="button" className="danger" onClick={onDelete}>Delete empty account</button>}
          </div>
        </details>}
      </div>
    </header>

    <MoneyCards charged={customer.charged} received={customer.received} due={due} advance={advance} />

    <div className="accounts-overview">
      <section className="accounts-panel accounts-profile-info" aria-labelledby="customer-info-title">
        <h2 id="customer-info-title"><AccountIcon name="people" /> Customer information</h2>
        <dl>{details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || "—"}</dd></div>)}
          <div><dt>Status</dt><dd><AccountStatus active={customer.is_active} /></dd></div>
        </dl>
        <button type="button" className="ghost" onClick={onEdit}><AccountIcon name="edit" /> Edit customer</button>
      </section>
      <section className="accounts-panel accounts-position" aria-labelledby="customer-position-title">
        <h2 id="customer-position-title"><AccountIcon name="value" /> Financial position</h2>
        <div className="accounts-position-meter">
          <div><span>Receipts and charges</span><strong>{customer.balance_label}</strong></div>
          {maxAmount > 0 && <div className="accounts-position-bars">
            {([["Charged", customer.charged, charges], ["Received", customer.received, receipts]] as const).map(([label, amount, value]) =>
              <div key={label} className="accounts-position-bar" data-kind={label.toLowerCase()}>
                <span>{label}</span>
                <meter min={0} max={maxAmount} value={value} aria-label={label} aria-valuetext={formatRs(amount)} />
                <strong>{formatRs(amount)}</strong>
              </div>)}
          </div>}
        </div>
        <h3>Recent transactions</h3>
        {!recent && <p className="accounts-muted" role="status">Loading transaction preview…</p>}
        {recent?.length === 0 && <p className="accounts-muted">{previewUnavailable ? "Transaction preview is unavailable. Open the ledger for account activity." : "No transactions to preview."}</p>}
        {!!recent?.length && <ul className="accounts-recent">
          {recent.map(entry => <li key={entry.id}>
            <span className="accounts-icon-well"><AccountIcon name={entry.kind === "payment" ? "received" : "charged"} /></span>
            <span><strong>{entry.description || (entry.kind === "payment" ? "Payment" : "Charge")}</strong>
              <small>{formatDate(entry.date)}{entry.ref && ` · ${entry.ref}`}</small></span>
            <span><strong>{formatRs(entry.amount)}</strong><small>{entry.voided ? "Voided" : entry.kind === "payment" ? "Payment" : "Charge"}</small></span>
          </li>)}
        </ul>}
        <div className="accounts-quick-actions">
          <a href="#account-register"><AccountIcon name="ledger" /><span><strong>View ledger</strong><small>Entries and running balances</small></span><AccountIcon name="arrow" /></a>
          <a href={statement}><AccountIcon name="statement" /><span><strong>View statement</strong><small>Printable account summary</small></span><AccountIcon name="arrow" /></a>
        </div>
      </section>
    </div>
  </>;
}

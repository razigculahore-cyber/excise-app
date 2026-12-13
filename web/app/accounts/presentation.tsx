import Image from "next/image";
import { formatRs, type Customer } from "../office/api";

export function AccountIcon({ name }: { name: string }) {
  return <svg className="accounts-icon" aria-hidden="true"><use href={`/static/img/customer-icons.svg#${name}`} /></svg>;
}

export function Avatar({ customer }: { customer: Customer }) {
  const initials = customer.name.trim().split(/\s+/).slice(0, 2).map(part => [...part][0]).join("").toUpperCase();
  return <span className="accounts-avatar" data-tone={customer.id % 3} aria-hidden="true">{initials}</span>;
}

export function AccountStatus({ active }: { active: boolean }) {
  return <span className="accounts-status" data-active={active}>{active ? "Active" : "Archived"}</span>;
}

export function balanceParts(balance: string) {
  return balance.startsWith("-") ? { due: "0", advance: balance.slice(1) } : { due: balance, advance: "0" };
}

export function sumAmounts(values: string[]): string {
  const cents = values.reduce((total, value) => {
    const [whole, fraction = ""] = value.split(".");
    const negative = whole.startsWith("-");
    const amount = BigInt(whole.replace("-", "")) * BigInt(100) + BigInt(fraction.padEnd(2, "0"));
    return total + (negative ? -amount : amount);
  }, BigInt(0));
  const magnitude = cents < BigInt(0) ? -cents : cents;
  return `${cents < BigInt(0) ? "-" : ""}${magnitude / BigInt(100)}.${String(magnitude % BigInt(100)).padStart(2, "0")}`;
}

export function ActiveBalanceChart({ due, advance }: { due: string; advance: string }) {
  const outstanding = Number(due);
  const credit = Number(advance);
  const total = outstanding + credit;
  const share = total ? outstanding / total * 100 : 0;

  return <figure className="accounts-balance-chart">
    <figcaption>Active account balances</figcaption>
    <div className="accounts-balance-content">
      <svg className="accounts-balance-ring" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="25" fill="none" stroke="var(--accounts-ring-track)" strokeWidth="7" />
        {total > 0 && <circle cx="32" cy="32" r="25" fill="none" stroke="var(--accounts-ring-credit)" strokeWidth="7" />}
        {share > 0 && <circle cx="32" cy="32" r="25" fill="none" stroke="var(--accounts-ring-due)" strokeWidth="7"
          pathLength="100" strokeDasharray={`${share} ${100 - share}`} transform="rotate(-90 32 32)" />}
      </svg>
      <dl>
        <div><dt><i aria-hidden="true" /> Balance due</dt><dd>{formatRs(due)}</dd></div>
        <div><dt><i aria-hidden="true" /> Advance held</dt><dd>{formatRs(advance)}</dd></div>
      </dl>
    </div>
  </figure>;
}

export function MoneyCards({ charged, received, due, advance, directory = false }: {
  charged: string; received: string; due: string; advance: string; directory?: boolean;
}) {
  const scope = directory ? "On this page" : undefined;
  const cards = [
    ["charged", "Total charged", charged, scope ?? "Charges posted to this account"],
    ["received", "Total received", received, scope ?? "Payments recorded on this account"],
    ["due", "Balance due", due, directory ? "Across active accounts" : "Amount still to receive"],
    ["advance", "Advance held", advance, directory ? "Across active accounts" : "Credit on this account"],
  ];
  return <dl className="accounts-money-cards" aria-label="Financial summary">
    {cards.map(([tone, label, value, detail]) => <div key={tone} className="accounts-money-card" data-tone={tone}>
      <span className="accounts-icon-well"><AccountIcon name={tone} /></span>
      <dt>{label}</dt><dd>{formatRs(value)}</dd><small>{detail}</small>
    </div>)}
  </dl>;
}

export function AccountsEmpty({ filtered, onAction }: { filtered: boolean; onAction: () => void }) {
  return <div className="accounts-empty">
    <Image src="/static/img/customer-empty.svg" width={168} height={100} alt="" unoptimized />
    <h3>{filtered ? "No matching customers" : "No customer accounts yet"}</h3>
    <p>{filtered ? "Try another name, phone number or CNIC." : "Add a customer to track their charges, payments and balance."}</p>
    <button type="button" className="ghost" onClick={onAction}>{filtered ? "Clear filters" : "Add customer"}</button>
  </div>;
}

export function AccountsLoading() {
  return <div className="accounts-skeleton" role="status" aria-busy="true">
    <span className="sr-only">Loading customer accounts…</span>
    <div aria-hidden="true"><span /><span /><span /><span /></div>
    <span aria-hidden="true" />
  </div>;
}

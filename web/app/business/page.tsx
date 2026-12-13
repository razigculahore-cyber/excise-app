"use client";
import { useEffect, useState, type FormEvent } from "react";
import { Workspace } from "../workspace";
import { officeApi, type Business, OfficeError } from "../office/api";
import { ErrorNotice, Field } from "../office/components";
import "../office/office.css";
function BusinessForm({ csrf }: {
    csrf: string;
}) { const [business, setBusiness] = useState<Business>(); const [error, setError] = useState<OfficeError>(); const [saved, setSaved] = useState(false); const [busy, setBusy] = useState(false); useEffect(() => { const c = new AbortController(); officeApi<Business>('business/', { signal: c.signal }).then(setBusiness).catch(e => { if (!c.signal.aborted)
    setError(e); }); return () => c.abort(); }, []); async function save(e: FormEvent<HTMLFormElement>) { e.preventDefault(); setBusy(true); setSaved(false); setError(undefined); try {
    setBusiness(await officeApi<Business>('business/', { method: 'PUT', body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))) }, csrf));
    setSaved(true);
}
catch (e) {
    setError(e as OfficeError);
}
finally {
    setBusy(false);
} } return <main className="page office-page"><div className="page-head"><div><p className="eyebrow">Office settings</p><h1>Business details</h1><p>Shown on your customer statements.</p></div></div><ErrorNotice error={error}/>{saved && <p role="status">Business details saved.</p>}{business && <section className="panel"><form className="office-form" onSubmit={save}>{([['name', 'Business name', 120], ['address', 'Address', 500], ['phone', 'Phone', 40], ['ntn', 'NTN', 40]] as const).map(([name, label, max]) => <Field name={name} label={label} error={error} key={name}><input name={name} defaultValue={business[name]} maxLength={max} required={name === 'name'}/></Field>)}<button disabled={busy}>Save business details</button></form></section>}</main>; }
export default function Page() { return <Workspace>{s => <BusinessForm csrf={s.csrf}/>}</Workspace>; }

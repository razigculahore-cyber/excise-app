"use client";
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { Workspace } from "../../workspace";
import { officeApi, type Customer, type Entry, type List, OfficeError } from "../../office/api";
import { CustomerForm, ConfirmDialog, ErrorNotice } from "../../office/components";
import "../../office/office.css";
import "../accounts.css";
import { AccountsLoading } from "../presentation";
import { Profile } from "./profile";
import { Ledger } from "./ledger";
function Account({ id, csrf }: {
    id: string;
    csrf: string;
}) {
    const router = useRouter();
    const [customer, setCustomer] = useState<Customer>();
    const [recent, setRecent] = useState<Entry[]>();
    const [previewUnavailable, setPreviewUnavailable] = useState(false);
    const [error, setError] = useState<OfficeError>();
    const [notice, setNotice] = useState('');
    const [editing, setEditing] = useState(false);
    const [version, setVersion] = useState(0);
    const [action, setAction] = useState<{
        title: string;
        reason?: boolean;
        detail?: string;
        confirmLabel?: string;
        run: (reason: string) => Promise<void>;
    }>();
    useEffect(() => {
        const controller = new AbortController();
        const request = { signal: controller.signal };
        const entries = (number: number) => officeApi<List<Entry>>(`customers/${id}/entries/?page=${number}`, request);
        Promise.all([officeApi<Customer>(`customers/${id}/`, request), entries(1)]).then(async ([account, current]) => {
            if (controller.signal.aborted) return;
            setCustomer(account);
            setError(undefined);
            try {
                const createdKey = `customer-created-${id}`;
                if (sessionStorage.getItem(createdKey)) {
                    sessionStorage.removeItem(createdKey);
                    setNotice("Customer account created.");
                }
            } catch { /* Continue if browser storage is disabled. */ }
            const last = Math.max(1, Math.ceil(current.count / 25));
            try {
                const latest = last === 1 ? current : await entries(last);
                const previous = latest.results.length < 3 && last > 1
                    ? (last === 2 ? current : await entries(last - 1)).results : [];
                if (!controller.signal.aborted) { setRecent([...previous, ...latest.results].slice(-3).reverse()); setPreviewUnavailable(false); }
            } catch {
                if (!controller.signal.aborted) { setRecent([]); setPreviewUnavailable(true); }
            }
        }).catch(error => { if (!controller.signal.aborted) setError(error); });
        return () => controller.abort();
    }, [id, version]);

    return <main className="page office-page accounts-page" id="customer-profile">
        <ErrorNotice error={error} />
        {notice && <p role="status" className="office-notice">{notice}</p>}
        {!customer && !error && <AccountsLoading />}
        {!customer && error && <a href="/accounts">Back to customers</a>}
        {customer && <>
            <Profile customer={customer} recent={recent} previewUnavailable={previewUnavailable}
                onEdit={() => setEditing(true)}
                onArchive={() => setAction({
                    title: "Archive this customer?",
                    detail: `${customer.name} (${customer.account_no}) will be hidden from the active directory. Their ledger and statements remain available.`,
                    confirmLabel: "Archive customer",
                    run: async () => {
                        const updated = await officeApi<Customer>(`customers/${id}/archive/`, { method: "POST" }, csrf);
                        setCustomer(updated);
                        setNotice("Customer account archived.");

                    },
                })}
                onDelete={() => setAction({
                    title: "Delete this empty customer account?",
                    confirmLabel: "Delete account",
                    run: async () => {
                        await officeApi(`customers/${id}/`, { method: "DELETE" }, csrf);
                        router.push("/accounts");
                    },
                })}
            />
            {editing && <CustomerForm customer={customer} csrf={csrf} onCancel={() => setEditing(false)} onSaved={updated => {
                setEditing(false);
                setCustomer(updated);
                setNotice("Customer profile updated.");
            }} />}
            <Ledger customer={customer} csrf={csrf} onUpdated={updated => {
                setCustomer(updated);
                setVersion(value => value + 1);
            }} />
        </>}
        {action && <ConfirmDialog title={action.title} reasonRequired={action.reason}
            detail={action.detail} confirmLabel={action.confirmLabel}
            onConfirm={action.run} onCancel={() => setAction(undefined)} />}
    </main>;
}
export default function Page({ params }: {
    params: Promise<{
        id: string;
    }>;
}) { const { id } = use(params); return <Workspace>{s => <Account key={id} id={id} csrf={s.csrf}/>}</Workspace>; }

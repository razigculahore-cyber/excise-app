export type Business = {
    name: string;
    address: string;
    phone: string;
    ntn: string;
};
export type Customer = {
    id: number;
    account_no: string;
    name: string;
    phone: string;
    cnic: string;
    address: string;
    notes: string;
    is_active: boolean;
    charged: string;
    received: string;
    balance: string;
    balance_label: string;
    balance_in_words: string;
    entry_count: number;
    last_entry_date: string | null;
};
export type Entry = {
    id: number;
    kind: "charge" | "payment";
    date: string;
    amount: string;
    method: string;
    ref: string;
    description: string;
    running_balance: string;
    entered_by: string;
    voided: boolean;
    void_reason: string;
};
export type List<T> = {
    results: T[];
    count: number;
};
export type Statement = {
    business: Business;
    customer: Customer;
    entries: Entry[];
    statement_date: string;
};
export type Summary = {
    customers: number;
    to_receive: string;
    advances_held: string;
};
export class OfficeError extends Error {
    constructor(message: string, public fields: Record<string, string[]> = {}, public status = 400, public existingId?: number) { super(message); }
}
export async function officeApi<T>(path: string, options: RequestInit = {}, csrf = ""): Promise<T> {
    const headers = new Headers(options.headers);
    if (options.body)
        headers.set("Content-Type", "application/json");
    if (["POST", "PUT", "PATCH", "DELETE"].includes((options.method ?? "GET").toUpperCase()))
        headers.set("X-CSRF-Token", csrf);
    const response = await fetch("/api/office/" + path, { ...options, headers, credentials: "include", cache: "no-store" });
    if (response.status === 401) {
        location.replace("/login?next=" + encodeURIComponent(location.pathname + location.search));
        throw new OfficeError("Please sign in again.", {}, 401);
    }
    if (response.status === 204)
        return undefined as T;
    const data = await response.json().catch(() => ({ error: "The server is unavailable. Please try again.", fields: {} }));
    if (!response.ok)
        throw new OfficeError(data.error ?? "Could not complete this request.", data.fields, response.status, data.existing_id);
    return data as T;
}
export function formatRs(value: string | number): string {
    const raw = String(value);
    if (!/^-?\d+(\.\d{1,2})?$/.test(raw))
        return "Rs —";
    const [whole, fraction = ""] = raw.split(".");
    const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return "Rs " + grouped + (fraction && /[1-9]/.test(fraction) ? "." + fraction.padEnd(2, "0") : "");
}
export function formatDate(value: string): string {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
    if (!match)
        return "—";
    return `${Number(match[3])} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(match[2]) - 1]} ${match[1]}`;
}
export function rupeesInWords(value: string | number): string {
    const raw = String(value).replace(/^-/, "");
    if (!/^\d+(\.\d+)?$/.test(raw))
        return "";
    const [whole, fraction = ""] = raw.split(".");
    const n = Number(whole) + (Number(fraction[0] ?? "0") >= 5 ? 1 : 0);
    if (!Number.isSafeInteger(n))
        return "";
    const ones = "Zero One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen".split(" ");
    const tens = "Zero Ten Twenty Thirty Forty Fifty Sixty Seventy Eighty Ninety".split(" ");
    function words(n: number): string {
        if (n < 20)
            return ones[n];
        if (n < 100)
            return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "");
        for (const [size, label] of [[10000000, "Crore"], [100000, "Lakh"], [1000, "Thousand"], [100, "Hundred"]] as const)
            if (n >= size)
                return words(Math.floor(n / size)) + " " + label + (n % size ? " " + words(n % size) : "");
        return "";
    }
    return words(n);
}

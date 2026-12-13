import type { ReactNode } from "react";
import { formatDate, type Business } from "./api";
export function PrintSheet({ business, title, number, date, children }: {
    business: Business;
    title: string;
    number: string;
    date: string;
    children: ReactNode;
}) { return <article className="office-print-sheet"><header className="office-print-heading"><div><h1>{business.name}</h1><p>{business.address}</p><p>{business.phone}{business.ntn && ` · NTN ${business.ntn}`}</p></div><div><h2>{title}</h2><p>{number}</p><p>{formatDate(date)}</p></div></header>{children}</article>; }

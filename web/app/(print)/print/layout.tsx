import type { ReactNode } from "react";
import "../../office/office.css";
export default function PrintLayout({ children }: {
    children: ReactNode;
}) { return <div className="office-print-layout">{children}</div>; }

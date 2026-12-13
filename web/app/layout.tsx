import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Excise Fee Estimator",
  icons: { icon: "/static/favicon.svg" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head><link rel="stylesheet" href="/static/css/app.css" /></head>
      <body>{children}</body>
    </html>
  );
}

"use client";

import Image from "next/image";
import Script from "next/script";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const core = [
  { href: "/", label: "Calculator", icon: "calculator" },
  { href: "/estimates", label: "Saved estimates", icon: "estimates" },
  { href: "/accounts", label: "Accounts", icon: "accounts" },
];
const staff = [
  { href: "/admin/users", label: "Users", icon: "users" },
  { href: "/admin/estimates", label: "All estimates", icon: "archive" },
  { href: "/admin/estimator", label: "Estimator & invoices", icon: "invoice" },
];
const activity = { href: "/admin/activity", label: "Activity", icon: "activity" };

function Icon({ name }: { name: string }) {
  return <svg className="workspace-icon" aria-hidden="true"><use href={`/static/img/workspace-icons.svg#${name}`} /></svg>;
}

function Brand() {
  return <a className="workspace-brand" href="/" aria-label="Excise Fee Estimator" title="Excise Fee Estimator">
    <Image src="/static/img/logo-mark.svg" width={38} height={38} unoptimized alt="" />
    <span><strong>Excise Fee Estimator</strong><small>Excise &amp; Taxation</small></span>
  </a>;
}

type User = { full_name: string; username: string; role: string; role_label: string; is_admin: boolean };

export function WorkspaceShell({ user, csrf, children }: { user: User; csrf: string; children: ReactNode }) {
  const pathname = usePathname();
  const sections = [
    { label: "Workspace", links: core },
    { label: "Administration", links: !user.is_admin ? [] : user.role === "superadmin" ? [...staff, activity] : staff },
  ];
  const active = sections.flatMap(section => section.links).find(({ href }) => pathname === href || (href !== "/" && pathname.startsWith(href + "/")));
  const currentLabel = active?.label ?? ({
    "/business": "Business details", "/account": "Account & password", "/design-system": "Design system",
  } as Record<string, string>)[pathname] ?? "Workspace";
  const name = user.full_name || user.username;
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();

  const navigation = <nav className="workspace-nav" aria-label="Main navigation">
    {sections.filter(({ links }) => links.length).map(({ label, links }) => <section key={label}>
      <h2>{label}</h2>
      <ul>{links.map(link => <li key={link.href}>
        <a href={link.href} title={link.label} aria-label={link.label}
          aria-current={active === link ? (pathname === link.href ? "page" : "location") : undefined}>
          <Icon name={link.icon} /><span>{link.label}</span>
        </a>
      </li>)}</ul>
    </section>)}
  </nav>;

  return <div className="workspace-shell">
    <link rel="stylesheet" href="/static/css/workspace-shell.css" precedence="workspace" />
    <a className="workspace-skip" href="#workspace-content">Skip to content</a>
    <aside id="workspace-sidebar" className="workspace-sidebar">
      <div className="workspace-brand-row"><Brand /></div>
      {navigation}
    </aside>
    <div className="workspace-resizer" role="separator" tabIndex={0} aria-orientation="vertical" aria-label="Resize sidebar"
      aria-controls="workspace-sidebar" aria-valuemin={200} aria-valuemax={380} aria-valuenow={252}
      title="Drag to resize. Double-click to reset." />
    <header className="workspace-header">
      <div className="workspace-header-start">
        <button type="button" className="workspace-control" data-workspace-action="collapse" aria-label="Collapse sidebar"
          aria-controls="workspace-sidebar" aria-expanded="true"><Icon name="sidebar" /></button>
        <button type="button" className="workspace-control" data-workspace-action="open" aria-label="Open navigation"
          aria-haspopup="dialog" aria-controls="workspace-drawer"><Icon name="menu" /></button>
        <nav className="workspace-breadcrumb" aria-label="Breadcrumb"><ol>
          <li>{sections[1].links.some(link => link === active) ? "Administration" : "Workspace"}</li>
          <li className="workspace-crumb-divider" aria-hidden="true"><Icon name="chevron" /></li>
          <li aria-current="page">{currentLabel}</li>
        </ol></nav>
      </div>
      <details className="workspace-profile">
        <summary aria-label="Account menu">
          <span className="workspace-avatar" aria-hidden="true">{initials}</span>
          <span className="workspace-profile-name"><strong>{name}</strong>{user.role_label}</span>
          <Icon name="down" />
        </summary>
        <div className="workspace-profile-menu">
          <a href="/account"><Icon name="profile" />Account &amp; password</a>
          <a href="/business"><Icon name="business" />Business details</a>
          <form action="/logout" method="post">
            <input type="hidden" name="csrf" value={csrf} />
            <button type="submit"><Icon name="logout" />Sign out</button>
          </form>
        </div>
      </details>
    </header>
    <dialog id="workspace-drawer" className="workspace-drawer" aria-label="Workspace navigation">
      <div className="workspace-brand-row"><Brand />
        <button type="button" className="workspace-control" data-workspace-action="close" aria-label="Close navigation" autoFocus><Icon name="close" /></button>
      </div>
      {navigation}
    </dialog>
    <div id="workspace-content" className="workspace-content" tabIndex={-1}>{children}</div>
    <Script src="/static/js/workspace-shell.js" />
  </div>;
}

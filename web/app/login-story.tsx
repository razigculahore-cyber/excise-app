import Image from "next/image";

const paths = {
  car: "m5 7 2-4h10l2 4 2 3v8H3v-8zM3 10h18M7 14h1m8 0h1M5 18v3m14-3v3",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4",
  user: "M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a8 8 0 0 1 16 0v2z",
  users: "M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2m7 0v-2a4 4 0 0 0-3-4m-3-12a4 4 0 0 1 0 8",
  key: "M15 3a5 5 0 0 0-5 6L3 16v5h5v-3h3v-3l3-3a5 5 0 0 0 6-6l-3 3-3-3 3-3z",
  chart: "M4 20V12h3v8zm7 0V8h3v12zm7 0V4h3v16z",
  mail: "M3 5h18v14H3zM3 6l9 7 9-7",
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2",
  eye: "M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  "eye-off": "M3 3l18 18M10 6a11 11 0 0 1 2 0c6 0 10 6 10 6a18 18 0 0 1-3 3M6 7a18 18 0 0 0-4 5s4 6 10 6a11 11 0 0 0 4-1",
  layers: "m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5",
  lightning: "m13 2-9 12h7l-1 8 10-12h-7z",
  percent: "M5 19 19 5M9 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm10 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z",
  document: "M5 3h9l5 5v13H5zM14 3v6h5M8 13h8m-8 4h8",
  info: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 11v6m0-10h.01",
  back: "M20 12H4m7-7-7 7 7 7",
};

export function LoginIcon({ name }: { name: keyof typeof paths }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}

const adminFeatures = [
  ["users", "Centralized user management", "Add, update, and manage user accounts."],
  ["key", "Account and permission controls", "Assign roles and manage access securely."],
  ["chart", "Sign-in activity monitoring", "Track access, logins, and system activity."],
] as const;

function AdminPreview() {
  return <div className="fee-preview admin-preview" aria-label="Illustrative administration overview">
    <div className="preview-heading">
      <span className="preview-symbol"><LoginIcon name="shield" /></span>
      <div>Administration Activity<small>Secure account management overview</small></div>
      <span className="preview-tag">Illustrative Preview</span>
    </div>
    <ul className="activity-preview">
      {([["users", "User management", "Accounts"], ["key", "Permission controls", "Access"], ["chart", "Sign-in monitoring", "Activity"]] as const)
        .map(([icon, label, value]) => <li key={icon}>
          <span className="activity-mark"><LoginIcon name={icon} /></span><strong>{label}</strong><span className="activity-detail">{value}</span>
        </li>)}
    </ul>
  </div>;
}

function VehiclePreview() {
  return <div className="fee-preview vehicle-preview" aria-label="Illustrative vehicle fee estimate">
    <div className="preview-heading">
      <span className="preview-symbol"><LoginIcon name="car" /></span>
      <div>Vehicle Fee Estimate<small>(Illustrative Example)</small></div>
      <span className="preview-tag">Estimate Only <LoginIcon name="info" /></span>
    </div>
    <div className="vehicle-stage" aria-hidden="true">
      <Image className="hero-sedan" src="/static/img/auth-sedan.png" alt="" width={460} height={240} unoptimized />
    </div>
    <dl className="preview-breakdown">
      {([["car", "Vehicle Type", "Sedan (1600cc)"], ["layers", "Registration Fee", "PKR 12,000"],
        ["percent", "Excise Duty (3%)", "PKR 8,400"], ["document", "Other Charges", "PKR 2,600"]] as const)
        .map(([icon, label, value]) => <div key={icon}><dt><LoginIcon name={icon} />{label}</dt><dd>{value}</dd></div>)}
    </dl>
    <div className="preview-total"><span>Estimated Total</span><strong><small>PKR</small> 23,000</strong></div>
  </div>;
}

export function LoginStory({ admin }: { admin: boolean }) {
  return <aside className="login-story">
    <a className="brand" href="/login">
      <span className="login-logo"><LoginIcon name="car" /></span>
      <span className="brand-name">Excise Fee Estimator<small>EXCISE &amp; TAXATION</small></span>
    </a>
    <div className="login-pitch">
      <p className="login-badge"><LoginIcon name="shield" />{admin ? "SECURE ADMINISTRATION" : "SMART VEHICLE FEE ESTIMATION"}</p>
      {admin ? <>
        <h2>Control with<br /> <span className="hero-accent">confidence.</span></h2>
        <p>Manage users, account access, and administrative activity from one secure workspace.</p>
        <ul className="login-features">{adminFeatures.map(([icon, title, detail]) => <li key={icon}>
          <span className="feature-icon"><LoginIcon name={icon} /></span>
          <span className="feature-copy"><strong>{title}</strong><small>{detail}</small></span>
        </li>)}</ul>
      </> : <>
        <h2>Vehicle fee<br /> estimates,<br /> <span className="hero-accent">made simple.</span></h2>
        <p>Estimate registration, transfer, and taxation charges in seconds — all in one secure place.</p>
      </>}
    </div>
    {admin ? <>
      <AdminPreview />
      <p className="login-disclaimer"><LoginIcon name="info" />Authorized administrators only.</p>
    </> : <>
      <VehiclePreview />
      <ul className="vehicle-highlights">
        {([["lightning", "Fast & transparent estimates"], ["layers", "Save and revisit calculations"], ["shield", "Secure account access"]] as const)
          .map(([icon, label]) => <li key={icon}><span><LoginIcon name={icon} /></span>{label}</li>)}
      </ul>
    </>}
  </aside>;
}

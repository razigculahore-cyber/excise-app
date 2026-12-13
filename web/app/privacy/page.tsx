import { LegalPage } from "../legal-page";

export default function Privacy() {
  return <LegalPage title="Privacy Policy">
    <p>We store your name, your email address, a one-way hash of your password (never the password itself) and the estimates you choose to save.</p>
    <p>Your saved estimates are visible only to you and to the system&apos;s Super Administrator. Sign-in activity (time and IP address) is recorded for security.</p>
    <p>Your email address is used for password recovery. Registration does not require a confirmation email. It isn&apos;t sold or shared.</p>
  </LegalPage>;
}

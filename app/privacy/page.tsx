import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Global Scholarships handles your information.",
  alternates: { canonical: "/privacy" },
  openGraph: { title: "Privacy Policy | Global Scholarships", description: "How Global Scholarships handles your information.", url: "/privacy" },
};
export default function PrivacyPage() {
  return (
    <LegalPage eyebrow="Legal" title="Privacy Policy" updated="9 December 2026">
      <section>
        <h2>What this website does</h2>
        <p>Global Scholarships is a public scholarship discovery website. In its current phase it does not offer user accounts, and you do not need to provide personal information to browse scholarships.</p>
      </section>
      <section>
        <h2>Information we collect</h2>
        <ul>
          <li><strong>Browsing:</strong> our hosting and database providers may process standard technical information (such as IP address, browser type and pages visited) in server logs, for security and reliability.</li>
          <li><strong>Contact:</strong> if you email us, we receive your email address and message. The contact form on this site opens your own email app; nothing is submitted to or stored by this website.</li>
          <li><strong>Cookies:</strong> we do not use advertising or cross-site tracking cookies. Essential cookies may be used only if account features are introduced in a future phase, and this policy will be updated before that happens.</li>
        </ul>
      </section>
      <section>
        <h2>How information is used</h2>
        <p>Technical logs are used to operate and secure the website. Emails are used to respond to you and to correct or improve listings. We do not sell personal information.</p>
      </section>
      <section>
        <h2>Third-party services and links</h2>
        <p>The website is hosted with third-party infrastructure (such as Vercel) and its database is provided by Supabase; those providers process data under their own privacy terms. Scholarship listings link to official provider websites, which have their own privacy policies — please review them before submitting an application.</p>
      </section>
      <section>
        <h2>Your choices</h2>
        <p>You may contact us to ask what correspondence we hold about you, or to request its deletion, using the contact details on our <a href="/contact">Contact page</a> when available.</p>
      </section>
      <section>
        <h2>Changes</h2>
        <p>We may update this policy as the platform develops. The date at the top of this page shows when it was last revised.</p>
      </section>
    </LegalPage>
  );
}

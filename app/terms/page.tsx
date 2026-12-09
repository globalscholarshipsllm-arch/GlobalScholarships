import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
export const metadata: Metadata = {
  title: "Terms and Conditions",
  description: "Terms for using the Global Scholarships website.",
  alternates: { canonical: "/terms" },
  openGraph: { title: "Terms and Conditions | Global Scholarships", description: "Terms for using the Global Scholarships website.", url: "/terms" },
};
export default function TermsPage() {
  return (
    <LegalPage eyebrow="Legal" title="Terms and Conditions" updated="9 December 2026">
      <section>
        <h2>About the service</h2>
        <p>Global Scholarships provides information about international scholarship opportunities to help students, particularly Pakistani students, discover programmes they may be eligible for. <strong>Global Scholarships does not award scholarships, does not process applications, does not guarantee admission or funding, and does not represent any scholarship provider, university or government.</strong></p>
      </section>
      <section>
        <h2>Using the website</h2>
        <ul>
          <li>You may browse and share links to listings for personal, non-commercial use.</li>
          <li>You must not misuse the website, attempt to gain unauthorised access, scrape it in a way that degrades the service, or present its content as your own official offering.</li>
          <li>We may change, suspend or discontinue any part of the website at any time.</li>
        </ul>
      </section>
      <section>
        <h2>Accuracy of listings</h2>
        <p>We work to verify listings against official sources and show when each was last checked, but scholarship details — including eligibility, funding and deadlines — can change without notice. <strong>You must confirm final eligibility, requirements and deadlines through the official provider source before applying.</strong> Where a listing shows a deadline date without an exact time, verify the provider&rsquo;s exact cutoff time and timezone.</p>
      </section>
      <section>
        <h2>Applications and fees</h2>
        <p>Applications are made directly with the provider through its official page, linked from each listing. Global Scholarships does not charge students to browse listings or to apply. If anyone asks you to pay to access a scholarship listed here, treat it with caution and verify through the official source.</p>
      </section>
      <section>
        <h2>Intellectual property</h2>
        <p>The website&rsquo;s design and original text belong to Global Scholarships. Scholarship names and provider materials belong to their respective owners and are referenced for information only.</p>
      </section>
      <section>
        <h2>Limitation of liability</h2>
        <p>To the extent permitted by law, Global Scholarships is not liable for losses arising from reliance on listing information that has changed, from provider decisions, or from third-party websites linked from this site. Nothing in these terms limits liability that cannot legally be limited.</p>
      </section>
      <section>
        <h2>Changes to these terms</h2>
        <p>We may update these terms as the platform develops. Continued use of the website after an update means you accept the revised terms.</p>
      </section>
    </LegalPage>
  );
}

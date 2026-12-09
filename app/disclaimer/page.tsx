import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
export const metadata: Metadata = {
  title: "Disclaimer",
  description: "Important information about scholarship listings on Global Scholarships.",
  alternates: { canonical: "/disclaimer" },
  openGraph: { title: "Disclaimer | Global Scholarships", description: "Important information about scholarship listings on Global Scholarships.", url: "/disclaimer" },
};
export default function DisclaimerPage() {
  return (
    <LegalPage eyebrow="Legal" title="Disclaimer" updated="9 December 2026">
      <section>
        <h2>Information only</h2>
        <p>Content on Global Scholarships is provided for general information to help students discover scholarship opportunities. It is not advice about your individual eligibility, and it does not create any relationship between you and a scholarship provider.</p>
      </section>
      <section>
        <h2>No affiliation or guarantee</h2>
        <p>Global Scholarships is independent. We do not award scholarships, guarantee admission or funding, or represent scholarship providers, universities or governments. Mention of a programme does not imply endorsement by its provider.</p>
      </section>
      <section>
        <h2>Verify before you apply</h2>
        <p>Eligibility rules, funding coverage, opening dates and deadlines change, sometimes at short notice. Each listing links to the official provider page and shows when it was last checked; details marked as not confirmed, and deadline dates without an exact cutoff time, must be verified with the provider. <strong>Always confirm final eligibility and deadlines through official provider sources before applying or making travel, financial or study decisions.</strong></p>
      </section>
      <section>
        <h2>External links</h2>
        <p>Links to provider and university websites are provided for convenience. We are not responsible for the content, availability or practices of external sites.</p>
      </section>
      <section>
        <h2>Corrections</h2>
        <p>If you believe a listing is inaccurate or out of date, please let us know via the <a href="/contact">Contact page</a> with a link to the official source, and we will review it.</p>
      </section>
    </LegalPage>
  );
}

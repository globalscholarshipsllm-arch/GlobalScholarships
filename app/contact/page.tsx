import type { Metadata } from "next";
import ContactForm from "@/components/ContactForm";
export const metadata: Metadata = { title: "Contact Us", description: "Contact the Global Scholarships team.", alternates: { canonical: "/contact" }, openGraph: { url: "/contact" } };
export default function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">Contact</p>
      <h1 className="mt-1.5 font-serif text-4xl font-bold text-navy">Contact us</h1>
      <p className="mt-5 leading-relaxed text-navy/85">
        Found an error in a listing, or know of a verified scholarship we should include?
        Corrections help every student who uses this platform — please include the official source link.
      </p>
      <ContactForm />
      <section className="mt-10 space-y-4 text-sm leading-relaxed text-navy/85">
        <h2 className="font-serif text-2xl font-bold text-navy">Before you write</h2>
        <p>
          <strong>Applying for a scholarship:</strong> Global Scholarships does not accept
          applications and cannot check your individual eligibility. Apply through the
          official provider link on each listing, and confirm the final deadline and
          requirements there — deadlines can change.
        </p>
        <p>
          <strong>Reporting a correction:</strong> note the scholarship name, what looks
          wrong, and the official provider page that shows the correct information.
          Listings are only changed against official sources, never on request alone.
        </p>
        <p>
          <strong>Suggesting a scholarship:</strong> include the official provider link,
          who is eligible (including whether Pakistani applicants are eligible), the
          degree level, funding coverage and the application deadline if announced.
        </p>
      </section>
    </div>
  );
}

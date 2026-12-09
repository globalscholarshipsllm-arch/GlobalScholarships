import type { Metadata } from "next";
import { Mail } from "lucide-react";
export const metadata: Metadata = { title: "Contact Us", description: "Contact the Global Scholarships team.", alternates: { canonical: "/contact" }, openGraph: { url: "/contact" } };
export default function ContactPage() {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">Contact</p>
      <h1 className="mt-1.5 font-serif text-4xl font-bold text-navy">Contact us</h1>
      <p className="mt-5 leading-relaxed text-navy/85">
        Found an error in a listing, or know of a verified scholarship we should include?
        Corrections help every student who uses this platform — please include the official source link.
      </p>
      {email ? (
        <>
          <a href={`mailto:${email}`} className="focus-ring mt-7 inline-flex items-center gap-2 rounded-md bg-navy px-6 py-3.5 text-sm font-bold text-ivory hover:bg-navy-800">
            <Mail size={16} aria-hidden /> {email}
          </a>
          <form action={`mailto:${email}`} method="get" className="mt-10 space-y-4 rounded-xl border border-navy/10 bg-white p-6 shadow-card">
            <div><label htmlFor="subject" className="label">Subject</label>
              <input id="subject" name="subject" required className="input" placeholder="e.g. Correction to a listing" /></div>
            <div><label htmlFor="body" className="label">Message</label>
              <textarea id="body" name="body" required rows={6} className="input" placeholder="Your message, with the official source link if relevant…" /></div>
            <button type="submit" className="focus-ring rounded-md bg-navy px-6 py-3 text-sm font-bold text-ivory hover:bg-navy-800">
              Open in your email app
            </button>
            <p className="text-xs text-navy/55">This opens your own email app — nothing is sent or stored by this website.</p>
          </form>
        </>
      ) : (
        <div className="mt-7 rounded-xl border border-gold/60 bg-gold/10 px-6 py-5 text-sm leading-relaxed text-navy" role="status">
          A public contact email has not been configured yet. The site owner can set{" "}
          <code className="rounded bg-white px-1 py-0.5 text-xs">NEXT_PUBLIC_CONTACT_EMAIL</code> to enable it.
          We would rather show nothing than a placeholder address that goes nowhere.
        </div>
      )}
    </div>
  );
}

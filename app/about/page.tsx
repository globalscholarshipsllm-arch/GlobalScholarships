import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, Globe2, ShieldCheck } from "lucide-react";
export const metadata: Metadata = { title: "About Us", description: "Global Scholarships helps Pakistani students discover authentic international scholarship opportunities.", alternates: { canonical: "/about" }, openGraph: { url: "/about" } };
export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">About us</p>
      <h1 className="mt-1.5 font-serif text-4xl font-bold text-navy">Opportunities Without Borders.</h1>
      <p className="mt-6 leading-relaxed text-navy/85">
        Global Scholarships (GS) helps Pakistani students discover authentic international scholarship
        opportunities worldwide. Finding a scholarship should not depend on paying an agent or sorting
        through misleading social-media posts — it should start with accurate, verifiable information.
      </p>
      <div className="mt-10 space-y-6">
        {[
          [BadgeCheck, "Verified against official sources", "Each listing records its official source and the date it was last verified. Unconfirmed details are labelled as such, never guessed."],
          [ShieldCheck, "No invented data", "We never fabricate scholarships, deadlines, funding amounts or eligibility rules, and unpublished records never appear in public results."],
          [Globe2, "Built for Pakistani students", "Listings focus on opportunities Pakistani applicants can genuinely pursue, with direct links to the provider's official application page."],
        ].map(([Icon, title, body]) => {
          const I = Icon as typeof BadgeCheck;
          return (
            <div key={title as string} className="flex gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-navy text-gold"><I size={20} aria-hidden /></span>
              <div>
                <h2 className="font-serif text-lg font-bold text-navy">{title as string}</h2>
                <p className="mt-1 leading-relaxed text-navy/75">{body as string}</p>
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-10 leading-relaxed text-navy/85">
        Global Scholarships is an independent discovery platform and is not affiliated with any
        scholarship provider, university or government. Always confirm details on the official source.
      </p>
      <Link href="/scholarships" className="focus-ring mt-8 inline-block rounded-md bg-navy px-6 py-3 text-sm font-bold text-ivory hover:bg-navy-800">Explore scholarships</Link>
    </div>
  );
}

import Link from "next/link";
import { ArrowRight, BookOpenCheck, FileCheck2, Globe2, GraduationCap, Landmark, ShieldCheck } from "lucide-react";
import SearchBar from "@/components/SearchBar";
import { EmptyState, ErrorNotice, ScholarshipCard, SectionHeading, SetupNotice } from "@/components/ui";
import type { DataResult } from "@/lib/data/scholarships";
import type { Scholarship } from "@/types/scholarship";
import { getCountriesWithCounts, getFeatured, getFullyFunded, getLatest, getStats } from "@/lib/data/scholarships";
import { isSampleMode, isSupabaseConfigured } from "@/lib/utils";
import { DEGREE_LABELS, DEGREE_LEVELS } from "@/types/scholarship";

export const revalidate = 900;
const wrap = "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8";

function ScholarshipSection({ result, emptyTitle, emptyBody }: {
  result: DataResult<Scholarship[]>; emptyTitle: string; emptyBody: string;
}) {
  if (result.error) return <ErrorNotice message={result.error} />;
  if (!result.data.length) return <EmptyState title={emptyTitle} body={emptyBody} />;
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {result.data.map((s) => <ScholarshipCard key={s.id} s={s} />)}
    </div>
  );
}

export default async function HomePage() {
  const [featured, latest, fullyFunded, countries, stats] = await Promise.all([
    getFeatured(), getLatest(), getFullyFunded(), getCountriesWithCounts(), getStats(),
  ]);
  const configured = isSupabaseConfigured() || isSampleMode();
  return (
    <>
      {/* Hero */}
      <section className="bg-navy text-ivory">
        <div className={`${wrap} py-16 sm:py-20 lg:py-24`}>
          <div className="animate-rise max-w-3xl">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-gold">
              <span className="h-px w-8 bg-gold" aria-hidden /> Global Scholarships
            </p>
            <h1 className="mt-4 font-serif text-4xl font-bold leading-[1.12] sm:text-5xl lg:text-6xl">
              Your Global Education Journey Starts Here.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-mist/85 sm:text-lg">
              Discover international scholarships available to Pakistani students. Explore verified
              opportunities, understand eligibility and take your next step towards studying abroad.
            </p>
          </div>
          <div className="animate-rise mt-9 max-w-4xl">
            <SearchBar countries={countries.data} />
          </div>
          {stats.data ? (
            <dl className="mt-10 flex flex-wrap gap-x-12 gap-y-5">
              {[[stats.data.total, "Published scholarships"], [stats.data.open, "Currently open"],
                [stats.data.fullyFunded, "Fully funded"], [stats.data.countries, "Destination countries"]].map(([n, label]) => (
                <div key={label as string}>
                  <dd className="font-serif text-3xl font-bold text-gold">{n}</dd>
                  <dt className="mt-0.5 text-xs uppercase tracking-wider text-mist/70">{label}</dt>
                </div>
              ))}
            </dl>
          ) : stats.error ? (
            <p className="mt-10 text-sm text-mist/75" role="status">
              Scholarship statistics are temporarily unavailable.
            </p>
          ) : null}
        </div>
      </section>

      <div className={`${wrap} space-y-20 py-16`}>
        {!configured && <SetupNotice />}

        <section aria-label="Featured opportunities">
          <SectionHeading eyebrow="Hand-picked" title="Featured opportunities" href="/scholarships" />
          <ScholarshipSection result={featured} emptyTitle="No featured scholarships yet" emptyBody="Verified opportunities will appear here once they are published. We only list scholarships confirmed against official sources." />
        </section>

        <section aria-label="Browse by destination">
          <SectionHeading eyebrow="Destinations" title="Browse by country" href="/countries" linkLabel="All countries" />
          {countries.error ? (
            <ErrorNotice message={countries.error} />
          ) : countries.data.length ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {countries.data.slice(0, 8).map((c) => (
                <Link key={c.slug} href={`/scholarships?country=${c.slug}`}
                  className="focus-ring group rounded-xl border border-navy/10 bg-white p-5 shadow-card transition hover:border-gold/60">
                  <Globe2 className="text-gold-dark" size={22} aria-hidden />
                  <p className="mt-3 font-serif text-lg font-bold text-navy group-hover:underline group-hover:decoration-gold group-hover:underline-offset-4">{c.name}</p>
                  <p className="text-sm text-navy/60">{c.scholarship_count} {c.scholarship_count === 1 ? "scholarship" : "scholarships"}</p>
                </Link>
              ))}
            </div>
          ) : <EmptyState title="No destinations yet" body="Countries will appear here as verified scholarships are published." />}
        </section>

        <section aria-label="Browse by academic level">
          <SectionHeading eyebrow="Academic level" title="Browse by degree" href="/degrees" linkLabel="All degrees" />
          <div className="flex flex-wrap gap-3">
            {DEGREE_LEVELS.map((d) => (
              <Link key={d} href={`/scholarships?degree=${d}`}
                className="focus-ring inline-flex items-center gap-2 rounded-full border border-navy/15 bg-white px-5 py-2.5 text-sm font-semibold text-navy shadow-card transition hover:border-gold hover:bg-navy hover:text-ivory">
                <GraduationCap size={16} aria-hidden /> {DEGREE_LABELS[d]}
              </Link>
            ))}
          </div>
        </section>

        <section aria-label="Fully funded scholarships">
          <SectionHeading eyebrow="Funding" title="Fully funded scholarships" href="/scholarships?funding=fully_funded" />
          <ScholarshipSection result={fullyFunded} emptyTitle="No fully funded listings yet" emptyBody="Fully funded opportunities will be highlighted here once verified and published." />
        </section>

        <section aria-label="Latest scholarships">
          <SectionHeading eyebrow="Recently added" title="Latest scholarships" href="/scholarships?sort=newest" />
          <ScholarshipSection result={latest} emptyTitle="Nothing published yet" emptyBody="New verified scholarships will appear here as soon as they are added." />
        </section>

        {/* Guidance */}
        <section className="rounded-2xl bg-navy px-6 py-12 text-ivory sm:px-10" aria-label="Application guidance">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Application guidance</p>
          <h2 className="mt-2 font-serif text-3xl font-bold">Apply with confidence, step by step</h2>
          <div className="mt-9 grid gap-8 md:grid-cols-3">
            {[
              [BookOpenCheck, "1. Check eligibility first", "Read the official eligibility rules on each listing — nationality, degree, field and language requirements — before you invest time in an application."],
              [FileCheck2, "2. Prepare your documents", "Transcripts, degree certificates, references and language test scores take time. Start gathering and attesting them well before the deadline."],
              [ShieldCheck, "3. Apply only via the official source", "Every listing links directly to the provider's official page. Legitimate scholarships never ask you to pay an agent to apply."],
            ].map(([Icon, title, body]) => {
              const I = Icon as typeof BookOpenCheck;
              return (
                <div key={title as string}>
                  <I className="text-gold" size={26} aria-hidden />
                  <h3 className="mt-3 font-serif text-lg font-bold">{title as string}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-mist/80">{body as string}</p>
                </div>
              );
            })}
          </div>
          <Link href="/scholarships" className="focus-ring mt-10 inline-flex items-center gap-2 rounded-md bg-gold px-6 py-3 text-sm font-bold text-navy transition hover:bg-gold-light">
            <Landmark size={16} aria-hidden /> Browse all scholarships <ArrowRight size={16} aria-hidden />
          </Link>
        </section>
      </div>
    </>
  );
}

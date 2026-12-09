import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BadgeCheck, ExternalLink } from "lucide-react";
import { ErrorNotice, StatusBadge } from "@/components/ui";
import { getScholarshipBySlug, getScholarshipExtras } from "@/lib/data/scholarships";
import { deadlineLabel, effectiveStatus, formatDate, isVerificationStale, siteUrl } from "@/lib/utils";
import { DEGREE_LABELS, FUNDING_LABELS, STATUS_LABELS } from "@/types/scholarship";

export const revalidate = 900;
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { scholarship: s, error } = await getScholarshipBySlug(slug);
  if (error) return { title: "Scholarship" }; // DB failure is not a 404
  if (!s) notFound(); // thrown before streaming so the response is a real 404
  const description = (s.description ?? `${s.title} — eligibility, funding and deadline details with a link to the official source.`).slice(0, 300);
  return {
    title: s.title, description,
    alternates: { canonical: `/scholarships/${s.slug}` },
    openGraph: { title: s.title, description, type: "article", url: `${siteUrl()}/scholarships/${s.slug}` },
  };
}

const NOT_CONFIRMED = "Not confirmed — check the official source";
function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid gap-1 border-b border-navy/10 py-3.5 last:border-0 sm:grid-cols-[200px_1fr]">
      <dt className="text-xs font-semibold uppercase tracking-wider text-navy/55">{label}</dt>
      <dd className="text-[15px] text-navy">{value ?? <span className="text-navy/55">{NOT_CONFIRMED}</span>}</dd>
    </div>
  );
}

export default async function ScholarshipPage({ params }: Props) {
  const { slug } = await params;
  const { scholarship: s, error } = await getScholarshipBySlug(slug);
  if (error) throw new Error(error); // controlled error boundary, not a fake 404
  if (!s) notFound();
  const { sources, eligibility, error: extrasError } = await getScholarshipExtras(s.id);
  const hasOfficialSource = sources.some((src) =>
    ["official", "provider", "university", "government"].includes(src.source_type));
  const stale = isVerificationStale(s.last_verified_at);
  const status = effectiveStatus(s);
  const jsonLd = {
    "@context": "https://schema.org", "@type": "WebPage", name: s.title,
    description: s.description ?? undefined,
    url: `${siteUrl()}/scholarships/${s.slug}`,
    dateModified: s.updated_at,
    about: { "@type": "EducationalOccupationalProgram", name: s.title,
      provider: s.provider ? { "@type": "Organization", name: s.provider.name } : undefined },
  };
  return (
    <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Link href="/scholarships" className="focus-ring inline-flex items-center gap-1.5 rounded text-sm font-semibold text-navy/70 hover:text-navy">
        <ArrowLeft size={16} aria-hidden /> All scholarships
      </Link>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <StatusBadge scholarship={s} />
        {s.country && <Link href={`/scholarships?country=${s.country.slug}`} className="focus-ring rounded text-sm font-semibold text-gold-dark underline decoration-gold underline-offset-4">{s.country.name}</Link>}
      </div>
      <h1 className="mt-3 font-serif text-4xl font-bold leading-tight text-navy">{s.title}</h1>
      {s.provider && <p className="mt-2 text-lg text-navy/65">Offered by {s.provider.name}{s.university ? ` · ${s.university.name}` : ""}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        {s.degree_levels.map((d) => (
          <Link key={d} href={`/scholarships?degree=${d}`} className="focus-ring inline-flex min-h-[36px] items-center rounded-full border border-navy/15 bg-white px-3.5 text-xs font-semibold text-navy hover:border-gold">
            {DEGREE_LABELS[d]} scholarships
          </Link>
        ))}
        <Link href={`/scholarships?funding=${s.funding_type}`} className="focus-ring inline-flex min-h-[36px] items-center rounded-full border border-navy/15 bg-white px-3.5 text-xs font-semibold text-navy hover:border-gold">
          {FUNDING_LABELS[s.funding_type]}
        </Link>
      </div>
      {s.description && <p className="mt-6 leading-relaxed text-navy/85">{s.description}</p>}

      <a href={s.official_url} target="_blank" rel="noopener noreferrer"
        className="focus-ring mt-8 inline-flex items-center gap-2 rounded-md bg-navy px-6 py-3.5 text-sm font-bold text-ivory transition hover:bg-navy-800">
        Apply on the official website <ExternalLink size={16} aria-hidden />
      </a>
      <p className="mt-3 flex items-start gap-1.5 text-sm text-navy/60">
        <BadgeCheck size={16} className="mt-0.5 shrink-0 text-gold-dark" aria-hidden />
        <span>
          {s.last_verified_at && hasOfficialSource
            ? `Last checked against the official source on ${formatDate(s.last_verified_at)}.`
            : s.last_verified_at
              ? `Last checked on ${formatDate(s.last_verified_at)}; no official source record is listed below, so treat details as unconfirmed.`
              : "Verification date not recorded — please confirm all details on the official source."}
          {stale && " This record is due for re-verification (last checked over 90 days ago), so details may have changed."}
        </span>
      </p>
      {extrasError && <div className="mt-6"><ErrorNotice message="Sources and detailed eligibility could not be loaded. Confirm everything on the official provider page." /></div>}

      <section className="mt-10 rounded-xl border border-navy/10 bg-white px-6 py-3 shadow-card" aria-label="Scholarship details">
        <dl>
          <Row label="Country" value={s.country?.name} />
          <Row label="Provider" value={s.provider?.name} />
          <Row label="University" value={s.university?.name} />
          <Row label="Degree level" value={s.degree_levels.length ? s.degree_levels.map((d) => DEGREE_LABELS[d]).join(", ") : null} />
          <Row label="Fields of study" value={s.fields_of_study.length ? s.fields_of_study.join(", ") : null} />
          <Row label="Funding" value={FUNDING_LABELS[s.funding_type]} />
          <Row label="Funding coverage" value={s.funding_details} />
          <Row label="Applications open" value={formatDate(s.application_open_date)} />
          <Row label="Deadline" value={deadlineLabel(s)} />
          <Row label="Current status" value={STATUS_LABELS[status]} />
          <Row label="Last verified" value={formatDate(s.last_verified_at)} />
        </dl>
      </section>

      <section className="mt-10" aria-label="Eligibility">
        <h2 className="font-serif text-2xl font-bold text-navy">Eligibility</h2>
        {s.eligibility_summary
          ? <p className="mt-3 leading-relaxed text-navy/85">{s.eligibility_summary}</p>
          : <p className="mt-3 text-navy/60">{NOT_CONFIRMED}. Eligibility for Pakistani applicants must be confirmed on the official page.</p>}
        {eligibility.length > 0 && (
          <ul className="mt-5 space-y-3">
            {eligibility.map((r) => (
              <li key={r.id} className="rounded-lg border border-navy/10 bg-white px-5 py-4 shadow-card">
                <p className="text-xs font-semibold uppercase tracking-wider text-gold-dark">
                  {r.category}{r.is_mandatory ? " · Required" : " · Preferred"}
                </p>
                <p className="mt-1 text-[15px] text-navy">{r.requirement}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {sources.length > 0 && (
        <section className="mt-10" aria-label="Official sources">
          <h2 className="font-serif text-2xl font-bold text-navy">Official sources</h2>
          <ul className="mt-4 space-y-2.5">
            {sources.map((src) => (
              <li key={src.id} className="text-[15px]">
                <a href={src.url} target="_blank" rel="noopener noreferrer" className="focus-ring rounded font-medium text-navy underline decoration-gold decoration-2 underline-offset-4 hover:text-gold-dark">
                  {src.title}
                </a>
                <span className="text-navy/55"> · {src.source_type}{src.accessed_at ? ` · accessed ${formatDate(src.accessed_at)}` : ""}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-12 rounded-xl border border-gold/60 bg-gold/10 px-6 py-5 text-sm leading-relaxed text-navy">
        Deadlines and requirements can change. Always confirm the latest information on the{" "}
        <a href={s.official_url} target="_blank" rel="noopener noreferrer" className="font-semibold underline decoration-gold decoration-2 underline-offset-4">official provider page</a>{" "}
        before applying. Global Scholarships never charges students to apply.
      </div>
    </article>
  );
}

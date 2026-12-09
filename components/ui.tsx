import Link from "next/link";
import { CalendarDays, GraduationCap, MapPin, Wallet } from "lucide-react";
import { DEGREE_LABELS, FUNDING_LABELS, STATUS_LABELS, type Scholarship, type ScholarshipStatus } from "@/types/scholarship";
import { deadlineLabel, effectiveStatus } from "@/lib/utils";

export function SectionHeading({ eyebrow, title, href, linkLabel }: { eyebrow: string; title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">{eyebrow}</p>
        <h2 className="mt-1.5 font-serif text-3xl font-bold text-navy">{title}</h2>
      </div>
      {href && <Link href={href} className="focus-ring rounded text-sm font-semibold text-navy underline decoration-gold decoration-2 underline-offset-4 hover:text-gold-dark">{linkLabel ?? "View all"} →</Link>}
    </div>
  );
}
const STATUS_STYLE: Record<ScholarshipStatus, string> = {
  open: "bg-emerald-700 text-white", closing_soon: "bg-amber-600 text-white",
  upcoming: "bg-navy text-ivory", closed: "bg-navy/15 text-navy/60",
  rolling: "bg-teal-700 text-white", unknown: "bg-mist text-navy/70",
  awaiting_confirmation: "bg-amber-100 text-amber-900", suspended: "bg-red-800 text-white",
};
export function StatusBadge({ scholarship }: { scholarship: Scholarship }) {
  const s = effectiveStatus(scholarship);
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${STATUS_STYLE[s]}`}>{STATUS_LABELS[s]}</span>;
}
export function ScholarshipCard({ s }: { s: Scholarship }) {
  return (
    <article className="group flex h-full flex-col rounded-xl border border-navy/10 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:border-gold/60">
      <div className="flex items-start justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gold-dark">
          <MapPin size={14} aria-hidden /> {s.country?.name ?? "Country not confirmed"}
        </span>
        <StatusBadge scholarship={s} />
      </div>
      <h3 className="mt-3 font-serif text-lg font-bold leading-snug text-navy">
        <Link href={`/scholarships/${s.slug}`} className="focus-ring rounded group-hover:underline group-hover:decoration-gold group-hover:decoration-2 group-hover:underline-offset-4">{s.title}</Link>
      </h3>
      {s.provider && <p className="mt-1 text-sm text-navy/60">{s.provider.name}</p>}
      <dl className="mt-4 space-y-2 text-sm text-navy/75">
        <div className="flex gap-2"><GraduationCap size={16} className="mt-0.5 shrink-0 text-gold-dark" aria-hidden />
          <dd>{s.degree_levels.length ? s.degree_levels.map((d) => DEGREE_LABELS[d]).join(", ") : "Degree level not confirmed"}</dd></div>
        <div className="flex gap-2"><Wallet size={16} className="mt-0.5 shrink-0 text-gold-dark" aria-hidden />
          <dd>{FUNDING_LABELS[s.funding_type]}</dd></div>
        <div className="flex gap-2"><CalendarDays size={16} className="mt-0.5 shrink-0 text-gold-dark" aria-hidden />
          <dd>{deadlineLabel(s)}</dd></div>
      </dl>
      <Link href={`/scholarships/${s.slug}`} className="focus-ring mt-4 inline-flex min-h-[44px] items-center rounded text-sm font-semibold text-navy underline decoration-gold decoration-2 underline-offset-4 hover:text-gold-dark">
        View details →
      </Link>
    </article>
  );
}
export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-xl border border-dashed border-navy/20 bg-white/60 px-6 py-12 text-center">
      <p className="font-serif text-xl font-bold text-navy">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-navy/65">{body}</p>
    </div>
  );
}
export function SetupNotice() {
  return (
    <div className="rounded-xl border border-gold/60 bg-gold/10 px-6 py-5 text-sm leading-relaxed text-navy" role="status">
      <p className="font-semibold">Database not connected yet.</p>
      <p className="mt-1 text-navy/75">
        No scholarship data is shown until Supabase is configured — we never display invented listings or statistics.
        Add <code className="rounded bg-white px-1 py-0.5 text-xs">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
        <code className="rounded bg-white px-1 py-0.5 text-xs">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> (see README), then run the migrations in <code className="rounded bg-white px-1 py-0.5 text-xs">supabase/migrations/</code>.
      </p>
    </div>
  );
}
export function SampleBanner() {
  return (
    <div className="bg-amber-600 px-4 py-2 text-center text-sm font-semibold text-white" role="status">
      Development preview — sample records only. These are not real scholarships.
    </div>
  );
}

export function ErrorNotice({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-red-300 bg-red-50 px-6 py-5 text-sm leading-relaxed text-red-900" role="alert">
      <p className="font-semibold">Something went wrong loading this section.</p>
      <p className="mt-1">{message}</p>
    </div>
  );
}

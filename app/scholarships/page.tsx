import type { Metadata } from "next";
import { Suspense } from "react";
import Filters from "@/components/Filters";
import Pagination from "@/components/Pagination";
import { EmptyState, ErrorNotice, ScholarshipCard, SetupNotice } from "@/components/ui";
import { getFilterOptions, getScholarships } from "@/lib/data/scholarships";
import { DEGREE_LEVELS, FUNDING_TYPES, STATUSES } from "@/types/scholarship";

export const metadata: Metadata = {
  title: "All Scholarships",
  description: "Browse verified international scholarships for Pakistani students. Filter by country, degree level, field of study, funding and status.",
  alternates: { canonical: "/scholarships" },
  openGraph: { title: "All Scholarships | Global Scholarships", description: "Browse verified international scholarships for Pakistani students.", url: "/scholarships" },
};
type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const valid = (v: string | undefined, allowed: readonly string[]) => (v && allowed.includes(v) ? v : undefined);

export default async function ScholarshipsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const filters = {
    q: one(sp.q)?.slice(0, 120), country: one(sp.country),
    degree: valid(one(sp.degree), DEGREE_LEVELS), field: one(sp.field),
    funding: valid(one(sp.funding), FUNDING_TYPES), status: valid(one(sp.status), STATUSES),
    sort: valid(one(sp.sort), ["deadline", "deadline_desc", "newest", "title"]) ?? "deadline",
    page: Math.max(1, Number(one(sp.page)) || 1),
  };
  const options = await getFilterOptions();
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">Opportunities</p>
      <h1 className="mt-1.5 font-serif text-4xl font-bold text-navy">All scholarships</h1>
      <p className="mt-3 max-w-2xl text-navy/70">
        Verified international opportunities for Pakistani students. Every listing links to its official source.
      </p>
      <div className="mt-9 grid gap-8 lg:grid-cols-[280px_1fr]">
        <aside aria-label="Filters">
          {options.error && <div className="mb-4"><ErrorNotice message="Filter options could not be fully loaded. Search and filters below may be incomplete." /></div>}
          <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-mist" aria-label="Loading filters" />}>
            <Filters countries={options.countries} fields={options.fields} />
          </Suspense>
        </aside>
        <Suspense key={JSON.stringify(filters)} fallback={<ResultsSkeleton />}>
          <Results filters={filters} />
        </Suspense>
      </div>
    </div>
  );
}

async function Results({ filters }: { filters: NonNullable<Parameters<typeof getScholarships>[0]> }) {
  const result = await getScholarships(filters);
  return (
        <section aria-label="Results">
          {!result.configured && !result.sampleMode ? <SetupNotice /> : result.error ? (
            <div className="rounded-xl border border-red-300 bg-red-50 px-6 py-5 text-sm text-red-900" role="alert">{result.error}</div>
          ) : result.data.length === 0 && result.total > 0 ? (
            <EmptyState title="This page is beyond the last result"
              body={`There are ${result.total} matching scholarships, but none on page ${result.page}. Go back to the first page or adjust your filters.`} />
          ) : result.data.length === 0 ? (
            <EmptyState title="No scholarships match your filters"
              body="Try widening your search — clear a filter or two, or check back soon as new verified opportunities are published regularly." />
          ) : (
            <>
              <p className="mb-5 text-sm text-navy/65" role="status">
                Showing <strong className="text-navy">{result.data.length}</strong> of{" "}
                <strong className="text-navy">{result.total}</strong> {result.total === 1 ? "scholarship" : "scholarships"}
              </p>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {result.data.map((s) => <ScholarshipCard key={s.id} s={s} />)}
              </div>
              <Pagination page={result.page} total={result.total} pageSize={result.pageSize}
                searchParams={{ q: filters.q, country: filters.country, degree: filters.degree, field: filters.field, funding: filters.funding, status: filters.status, sort: filters.sort }} />
            </>
          )}
        </section>
  );
}
function ResultsSkeleton() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-label="Loading scholarships">
      {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-56 animate-pulse rounded-xl bg-mist" />)}
    </div>
  );
}

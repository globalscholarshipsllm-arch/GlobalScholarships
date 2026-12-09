import type { Metadata } from "next";
import Link from "next/link";
import { Globe2 } from "lucide-react";
import { EmptyState, ErrorNotice, SetupNotice } from "@/components/ui";
import { getCountriesWithCounts } from "@/lib/data/scholarships";
import { isSampleMode, isSupabaseConfigured } from "@/lib/utils";
export const metadata: Metadata = { title: "Browse by Country", description: "Explore scholarship destination countries for Pakistani students.", alternates: { canonical: "/countries" }, openGraph: { title: "Browse by Country | Global Scholarships", description: "Explore scholarship destination countries for Pakistani students.", url: "/countries" } };
export const revalidate = 900;
export default async function CountriesPage() {
  const countries = await getCountriesWithCounts();
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">Destinations</p>
      <h1 className="mt-1.5 font-serif text-4xl font-bold text-navy">Browse by country</h1>
      <p className="mt-3 max-w-2xl text-navy/70">Counts reflect currently published, verified scholarships only.</p>
      <div className="mt-9">
        {!isSupabaseConfigured() && !isSampleMode() ? <SetupNotice />
        : countries.error ? <ErrorNotice message={countries.error} />
        : countries.data.length === 0 ? <EmptyState title="No destinations yet" body="Countries will appear here as verified scholarships are published." />
        : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {countries.data.map((c) => (
              <Link key={c.slug} href={`/scholarships?country=${c.slug}`}
                className="focus-ring group rounded-xl border border-navy/10 bg-white p-6 shadow-card transition hover:-translate-y-0.5 hover:border-gold/60">
                <Globe2 className="text-gold-dark" size={24} aria-hidden />
                <p className="mt-3 font-serif text-xl font-bold text-navy group-hover:underline group-hover:decoration-gold group-hover:underline-offset-4">{c.name}</p>
                <p className="mt-1 text-sm text-navy/60">{c.scholarship_count} published {c.scholarship_count === 1 ? "scholarship" : "scholarships"}</p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

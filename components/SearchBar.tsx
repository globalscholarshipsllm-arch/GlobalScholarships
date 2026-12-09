import { Search } from "lucide-react";
import { DEGREE_LABELS, DEGREE_LEVELS } from "@/types/scholarship";
import type { CountryWithCount } from "@/lib/data/scholarships";
/** Plain GET form — works without JavaScript, shareable URLs. */
export default function SearchBar({ countries }: { countries: CountryWithCount[] }) {
  return (
    <form action="/scholarships" method="get" role="search"
      className="grid gap-3 rounded-xl bg-white p-3 shadow-card sm:grid-cols-[1fr_180px_180px_auto]">
      <div>
        <label htmlFor="hero-q" className="sr-only">Search scholarships</label>
        <input id="hero-q" name="q" type="search" placeholder="Title, provider, university, field…" className="input border-0 bg-mist/60" />
      </div>
      <div>
        <label htmlFor="hero-country" className="sr-only">Country</label>
        <select id="hero-country" name="country" className="input border-0 bg-mist/60" defaultValue="">
          <option value="">Any country</option>
          {countries.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="hero-degree" className="sr-only">Degree level</label>
        <select id="hero-degree" name="degree" className="input border-0 bg-mist/60" defaultValue="">
          <option value="">Any degree</option>
          {DEGREE_LEVELS.map((d) => <option key={d} value={d}>{DEGREE_LABELS[d]}</option>)}
        </select>
      </div>
      <button type="submit" className="focus-ring inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-navy px-6 py-2.5 text-sm font-semibold text-ivory transition hover:bg-navy-800">
        <Search size={16} aria-hidden /> Search
      </button>
    </form>
  );
}

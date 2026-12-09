"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { DEGREE_LABELS, DEGREE_LEVELS, FUNDING_LABELS, FUNDING_TYPES, STATUS_LABELS, STATUSES } from "@/types/scholarship";
import type { CountryWithCount } from "@/lib/data/scholarships";

export default function Filters({ countries, fields }: { countries: CountryWithCount[]; fields: string[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const get = (k: string) => params.get(k) ?? "";
  function update(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value); else next.delete(key);
    next.delete("page");
    router.push(`/scholarships?${next.toString()}`);
  }
  const hasFilters = ["q","country","degree","field","funding","status"].some((k) => params.get(k));
  return (
    <div className="rounded-xl border border-navy/10 bg-white p-5 shadow-card">
      <form onSubmit={(e) => { e.preventDefault(); update("q", new FormData(e.currentTarget).get("q") as string); }}>
        <label htmlFor="f-q" className="label">Search</label>
        <input id="f-q" name="q" type="search" defaultValue={get("q")} placeholder="Title or description…" className="input" />
      </form>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
        <div><label htmlFor="f-country" className="label">Country</label>
          <select id="f-country" className="input" value={get("country")} onChange={(e) => update("country", e.target.value)}>
            <option value="">All countries</option>
            {countries.map((c) => <option key={c.slug} value={c.slug}>{c.name} ({c.scholarship_count})</option>)}
          </select></div>
        <div><label htmlFor="f-degree" className="label">Degree level</label>
          <select id="f-degree" className="input" value={get("degree")} onChange={(e) => update("degree", e.target.value)}>
            <option value="">All degrees</option>
            {DEGREE_LEVELS.map((d) => <option key={d} value={d}>{DEGREE_LABELS[d]}</option>)}
          </select></div>
        <div><label htmlFor="f-field" className="label">Field of study</label>
          <select id="f-field" className="input" value={get("field")} onChange={(e) => update("field", e.target.value)}>
            <option value="">All fields</option>
            {fields.map((f) => <option key={f} value={f}>{f}</option>)}
          </select></div>
        <div><label htmlFor="f-funding" className="label">Funding</label>
          <select id="f-funding" className="input" value={get("funding")} onChange={(e) => update("funding", e.target.value)}>
            <option value="">Any funding</option>
            {FUNDING_TYPES.map((f) => <option key={f} value={f}>{FUNDING_LABELS[f]}</option>)}
          </select></div>
        <div><label htmlFor="f-status" className="label">Status</label>
          <select id="f-status" className="input" value={get("status")} onChange={(e) => update("status", e.target.value)}>
            <option value="">Any status</option>
            {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
          </select></div>
        <div><label htmlFor="f-sort" className="label">Sort by</label>
          <select id="f-sort" className="input" value={get("sort") || "deadline"} onChange={(e) => update("sort", e.target.value)}>
            <option value="deadline">Deadline (soonest)</option>
            <option value="deadline_desc">Deadline (latest)</option>
            <option value="newest">Newest added</option>
            <option value="title">Title (A–Z)</option>
          </select></div>
      </div>
      {hasFilters && (
        <button onClick={() => router.push("/scholarships")}
          className="focus-ring mt-5 w-full rounded-lg border border-navy/20 py-2.5 text-sm font-semibold text-navy transition hover:border-gold hover:bg-ivory">
          Clear all filters
        </button>
      )}
    </div>
  );
}

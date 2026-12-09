import { effectiveDeadlineMs, effectiveStatus } from "./status.ts";
import type { ScholarshipStatus } from "../types/scholarship";

/** Pure filter/sort/paginate logic for development sample mode.
 *  Production applies the SAME rules in SQL (public.search_scholarships in
 *  migration 202612090002): search covers title, description, provider name,
 *  university name and fields of study; status filtering uses the effective
 *  (date-corrected) status, so expired records never appear as open. */
export interface Filterable {
  id?: string;
  title: string; description: string | null; published: boolean; featured: boolean;
  degree_levels: string[]; fields_of_study: string[]; funding_type: string;
  status: ScholarshipStatus;
  application_open_date: string | null;
  application_deadline: string | null; application_deadline_at?: string | null;
  deadline_type?: string | null;
  created_at: string;
  country: { slug: string } | null;
  provider: { name: string } | null;
  university: { name: string } | null;
}
export interface FilterInput {
  q?: string; country?: string; degree?: string; field?: string; funding?: string;
  status?: string; sort?: string; page?: number; pageSize?: number; featured?: boolean;
}
export function matchesSearch(r: Filterable, q: string): boolean {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  const haystacks = [r.title, r.description ?? "", r.provider?.name ?? "",
    r.university?.name ?? "", ...r.fields_of_study];
  return haystacks.some((h) => h.toLowerCase().includes(needle));
}
export function applyFilters<T extends Filterable>(rows: T[], f: FilterInput, now = new Date()): { data: T[]; total: number } {
  let out = rows.filter((r) => r.published); // unpublished never public
  if (f.featured) out = out.filter((r) => r.featured);
  if (f.q) out = out.filter((r) => matchesSearch(r, f.q!));
  if (f.country) out = out.filter((r) => r.country?.slug === f.country);
  if (f.degree) out = out.filter((r) => r.degree_levels.includes(f.degree!));
  if (f.field) out = out.filter((r) => r.fields_of_study.includes(f.field!));
  if (f.funding) out = out.filter((r) => r.funding_type === f.funding);
  if (f.status) out = out.filter((r) => effectiveStatus(r, now) === f.status);
  const byTitle = (a: T, b: T) => a.title.localeCompare(b.title)
    || (a.id ?? "").localeCompare(b.id ?? ""); // stable tiebreak: no dup/missing across pages
  if (f.sort === "newest") out.sort((a, b) => b.created_at.localeCompare(a.created_at) || byTitle(a, b));
  else if (f.sort === "title") out.sort(byTitle);
  else {
    // Effective deadline: exact cutoff instant when present, else end of
    // the deadline date. Missing/invalid deadlines always sort last, in
    // both directions — they are never treated as imminent.
    const dir = f.sort === "deadline_desc" ? -1 : 1;
    out.sort((a, b) => {
      const da = effectiveDeadlineMs(a), db = effectiveDeadlineMs(b);
      if (da == null && db == null) return byTitle(a, b);
      if (da == null) return 1;
      if (db == null) return -1;
      return dir * (da - db) || byTitle(a, b);
    });
  }
  const total = out.length;
  const page = Math.max(1, f.page ?? 1), size = Math.min(48, Math.max(1, f.pageSize ?? 12));
  return { data: out.slice((page - 1) * size, page * size), total };
}
export function sanitizeSearch(q: string): string {
  return q.replace(/[%_,()\\"]/g, " ").trim().slice(0, 120);
}

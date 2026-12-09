import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { applyFilters } from "@/lib/filters";
import { effectiveStatus } from "@/lib/status";
import { isPubliclyDisplayable } from "@/lib/validation";
import { isSampleMode, isSupabaseConfigured } from "@/lib/utils";
import { sampleScholarships } from "./sample";
import {
  DEGREE_LEVELS, FUNDING_TYPES, STATUSES,
  type Country, type EligibilityRule, type PagedResult, type Scholarship,
  type ScholarshipFilters, type ScholarshipSource,
} from "@/types/scholarship";

/**
 * Data access layer. Production queries run in Postgres via RPCs defined in
 * supabase/migrations/202612090002_corrections.sql (search across title,
 * description, provider, university and fields; effective-status filtering;
 * DB-side aggregation — no single limited query is trusted for totals).
 * Sample mode applies the identical rules in lib/filters.ts.
 *
 * Error contract: failures are returned as `error`, never disguised as
 * empty/zero results. Callers render a controlled error state.
 */
const SELECT = `*, country:countries(id,name,slug,iso_code),
  provider:providers(id,name,slug,website_url),
  university:universities(id,name,slug,website_url)`;
const PAGE_SIZE = 12;
const LOAD_ERROR = "This information could not be loaded right now. Please try again shortly.";

export interface DataResult<T> { data: T; configured: boolean; sampleMode: boolean; error?: string; }
const ok = <T>(data: T): DataResult<T> => ({ data, configured: isSupabaseConfigured(), sampleMode: isSampleMode() });
const fail = <T>(data: T, where: string, e: unknown): DataResult<T> => {
  console.error(`${where} failed:`, e instanceof Error ? e.message : e);
  return { data, configured: true, sampleMode: false, error: LOAD_ERROR };
};
const valid = (v: string | undefined, allowed: readonly string[]) => (v && allowed.includes(v) ? v : null);

function normalize(f: ScholarshipFilters) {
  return {
    q: f.q?.trim().slice(0, 120) || null,
    country: f.country && /^[a-z0-9-]+$/.test(f.country) ? f.country : null,
    degree: valid(f.degree, DEGREE_LEVELS),
    field: f.field?.trim().slice(0, 120) || null,
    funding: valid(f.funding, FUNDING_TYPES),
    status: valid(f.status, STATUSES),
    sort: valid(f.sort, ["deadline", "deadline_desc", "newest", "title"]) ?? "deadline",
    page: Math.max(1, Math.floor(f.page ?? 1) || 1),
    pageSize: Math.min(48, Math.max(1, Math.floor(f.pageSize ?? PAGE_SIZE) || PAGE_SIZE)),
    featured: (f as ScholarshipFilters & { featured?: boolean }).featured ?? null,
  };
}

export async function getScholarships(
  f: ScholarshipFilters & { featured?: boolean } = {},
): Promise<PagedResult<Scholarship>> {
  const n = normalize(f);
  if (isSampleMode()) {
    const r = applyFilters(sampleScholarships, {
      q: n.q ?? undefined, country: n.country ?? undefined, degree: n.degree ?? undefined,
      field: n.field ?? undefined, funding: n.funding ?? undefined, status: n.status ?? undefined,
      sort: n.sort, page: n.page, pageSize: n.pageSize, featured: n.featured ?? undefined,
    });
    return { ...r, page: n.page, pageSize: n.pageSize, configured: false, sampleMode: true };
  }
  if (!isSupabaseConfigured())
    return { data: [], total: 0, page: n.page, pageSize: n.pageSize, configured: false, sampleMode: false };
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("search_scholarships", {
      p_q: n.q, p_country_slug: n.country, p_degree: n.degree, p_field: n.field,
      p_funding: n.funding, p_status: n.status, p_featured: n.featured, p_sort: n.sort,
      p_limit: n.pageSize, p_offset: (n.page - 1) * n.pageSize,
    });
    if (error) throw error;
    // RPC always returns >=1 row: data is null on an out-of-range page,
    // while total_count still reports the true matching total.
    const rows = (data ?? []) as { data: Scholarship | null; total_count: number }[];
    return {
      data: rows.flatMap((r) => (r.data && isPubliclyDisplayable(r.data) ? [r.data] : [])),
      total: Number(rows[0]?.total_count ?? 0),
      page: n.page, pageSize: n.pageSize, configured: true, sampleMode: false,
    };
  } catch (e) {
    console.error("getScholarships failed:", e instanceof Error ? e.message : e);
    return { data: [], total: 0, page: n.page, pageSize: n.pageSize, configured: true, sampleMode: false, error: LOAD_ERROR };
  }
}

async function list(opts: ScholarshipFilters & { featured?: boolean }): Promise<DataResult<Scholarship[]>> {
  const r = await getScholarships({ pageSize: 6, ...opts });
  return { data: r.data, configured: r.configured, sampleMode: r.sampleMode, error: r.error };
}
export const getFeatured = () => list({ featured: true });
export const getLatest = () => list({ sort: "newest" });
export const getFullyFunded = () => list({ funding: "fully_funded" });

// cache(): generateMetadata + page share one query per request.
export const getScholarshipBySlug = cache(async (
  slug: string,
): Promise<{ scholarship: Scholarship | null; error?: string }> => {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return { scholarship: null };
  // Sample mode is banner-labelled fictional preview data (dev builds only,
  // never production), so the verification gate applies to real DB rows.
  if (isSampleMode())
    return { scholarship: sampleScholarships.find((s) => s.slug === slug && s.published) ?? null };
  if (!isSupabaseConfigured()) return { scholarship: null };
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from("scholarships").select(SELECT)
      .eq("slug", slug).eq("published", true).maybeSingle();
    if (error) throw error;
    const row = (data as unknown as Scholarship) ?? null;
    return { scholarship: row && isPubliclyDisplayable(row) ? row : null };
  } catch (e) {
    console.error("getScholarshipBySlug failed:", e instanceof Error ? e.message : e);
    return { scholarship: null, error: LOAD_ERROR };
  }
});

export async function getScholarshipExtras(id: string): Promise<{
  sources: ScholarshipSource[]; eligibility: EligibilityRule[]; error?: string;
}> {
  if (isSampleMode() || !isSupabaseConfigured()) return { sources: [], eligibility: [] };
  try {
    const supabase = await createClient();
    const [sources, eligibility] = await Promise.all([
      supabase.from("scholarship_sources").select("*").eq("scholarship_id", id)
        .order("accessed_at", { ascending: false }),
      supabase.from("scholarship_eligibility").select("*").eq("scholarship_id", id).order("sort_order"),
    ]);
    if (sources.error) throw sources.error;
    if (eligibility.error) throw eligibility.error;
    return {
      sources: (sources.data ?? []) as ScholarshipSource[],
      eligibility: (eligibility.data ?? []) as EligibilityRule[],
    };
  } catch (e) {
    console.error("getScholarshipExtras failed:", e instanceof Error ? e.message : e);
    return { sources: [], eligibility: [], error: LOAD_ERROR };
  }
}

export interface CountryWithCount extends Country { scholarship_count: number; }
export async function getCountriesWithCounts(): Promise<DataResult<CountryWithCount[]>> {
  if (isSampleMode()) {
    const map = new Map<string, CountryWithCount>();
    for (const s of sampleScholarships.filter((x) => x.published && x.country))
      map.set(s.country!.slug, { ...s.country!, scholarship_count: (map.get(s.country!.slug)?.scholarship_count ?? 0) + 1 });
    return ok([...map.values()].sort((a, b) => b.scholarship_count - a.scholarship_count || a.name.localeCompare(b.name)));
  }
  if (!isSupabaseConfigured()) return ok([]);
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("countries_with_counts");
    if (error) throw error;
    return ok((data ?? []) as CountryWithCount[]);
  } catch (e) { return fail([], "getCountriesWithCounts", e); }
}

export async function getFilterOptions(): Promise<{
  countries: CountryWithCount[]; fields: string[]; error?: string;
}> {
  const countries = await getCountriesWithCounts();
  if (isSampleMode()) {
    const fields = [...new Set(sampleScholarships.filter((s) => s.published).flatMap((s) => s.fields_of_study))].sort();
    return { countries: countries.data, fields };
  }
  if (!isSupabaseConfigured()) return { countries: [], fields: [] };
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("distinct_fields");
    if (error) throw error;
    return {
      countries: countries.data,
      fields: ((data ?? []) as { field: string }[]).map((r) => r.field),
      error: countries.error,
    };
  } catch (e) {
    console.error("getFilterOptions failed:", e instanceof Error ? e.message : e);
    return { countries: countries.data, fields: [], error: LOAD_ERROR };
  }
}

export interface Stats { total: number; countries: number; fullyFunded: number; open: number; }
/** Real counts only. `stats: null` + `error` on DB failure — never fake zeros. */
export async function getStats(): Promise<DataResult<Stats | null>> {
  if (isSampleMode()) {
    const pub = sampleScholarships.filter((s) => s.published);
    return ok({
      total: pub.length,
      countries: new Set(pub.map((s) => s.country?.slug).filter(Boolean)).size,
      fullyFunded: pub.filter((s) => s.funding_type === "fully_funded").length,
      open: pub.filter((s) => ["open", "closing_soon", "rolling"].includes(effectiveStatus(s))).length,
    });
  }
  if (!isSupabaseConfigured()) return ok(null);
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("scholarship_stats");
    if (error) throw error;
    const row = (data as { total: number; fully_funded: number; open_count: number; country_count: number }[] | null)?.[0];
    if (!row) throw new Error("scholarship_stats returned no row");
    return ok({ total: Number(row.total), fullyFunded: Number(row.fully_funded),
                open: Number(row.open_count), countries: Number(row.country_count) });
  } catch (e) { return fail(null, "getStats", e); }
}

/** All published slugs for the sitemap — paginated, never a single limited query. */
export async function getAllPublishedSlugs(): Promise<{
  slugs: { slug: string; updated_at: string }[]; error?: string;
}> {
  if (isSampleMode())
    return { slugs: sampleScholarships.filter((s) => s.published)
      .map((s) => ({ slug: s.slug, updated_at: s.updated_at })) };
  if (!isSupabaseConfigured()) return { slugs: [] };
  try {
    const supabase = await createClient();
    const slugs: { slug: string; updated_at: string }[] = [];
    const PAGE = 1000;
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await supabase.from("scholarships")
        .select("slug,updated_at").eq("published", true)
        .order("slug").range(from, from + PAGE - 1);
      if (error) throw error;
      slugs.push(...(data ?? []));
      if (!data || data.length < PAGE) break;
    }
    return { slugs };
  } catch (e) {
    console.error("getAllPublishedSlugs failed:", e instanceof Error ? e.message : e);
    return { slugs: [], error: LOAD_ERROR };
  }
}

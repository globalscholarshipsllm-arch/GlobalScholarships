import type { Scholarship } from "@/types/scholarship";
/**
 * DEVELOPMENT SAMPLE DATA ONLY.
 * These are fictional, clearly-labelled records for previewing the UI before
 * Supabase is connected (NEXT_PUBLIC_USE_SAMPLE_DATA=true, non-production).
 * They are never shown in production and must never be presented as real.
 */
const base = {
  description: "Sample record for development preview only. This is not a real scholarship — connect Supabase and add verified records before launch.",
  provider_id: null, university_id: null, funding_details: null,
  eligibility_summary: null, application_open_date: null,
  application_deadline_at: null, deadline_timezone: null,
  deadline_type: "fixed" as const, official_url: "https://example.org/",
  published: true, last_verified_at: null,
  created_at: "2026-12-01T00:00:00Z", updated_at: "2026-12-01T00:00:00Z",
  provider: { id: "sample-provider", name: "[Sample] Global Education Trust", slug: "sample-provider", website_url: null },
  university: null,
};
const c = (name: string, slug: string) => ({ id: `sample-${slug}`, name, slug, iso_code: null });
export const sampleScholarships: Scholarship[] = [
  { ...base, id: "s1", title: "[Sample] Master's Scholarship — United Kingdom", slug: "sample-masters-uk", country_id: "sample-uk", country: c("United Kingdom", "united-kingdom"), degree_levels: ["masters"], fields_of_study: ["Engineering", "Computer Science"], funding_type: "fully_funded", status: "open", application_deadline: "2027-03-15", featured: true, university: { id: "sample-uni", name: "[Sample] University of Example", slug: "sample-university", website_url: null } },
  { ...base, id: "s2", title: "[Sample] PhD Research Award — Germany", slug: "sample-phd-germany", country_id: "sample-de", country: c("Germany", "germany"), degree_levels: ["phd"], fields_of_study: ["Natural Sciences"], funding_type: "fully_funded", status: "open", application_deadline: "2027-01-20", featured: true },
  { ...base, id: "s3", title: "[Sample] Undergraduate Grant — Canada", slug: "sample-bachelors-canada", country_id: "sample-ca", country: c("Canada", "canada"), degree_levels: ["bachelors"], fields_of_study: ["Business"], funding_type: "partially_funded", status: "upcoming", application_deadline: "2027-06-01", featured: false },
  { ...base, id: "s4", title: "[Sample] Exchange Fellowship — Japan", slug: "sample-exchange-japan", country_id: "sample-jp", country: c("Japan", "japan"), degree_levels: ["exchange", "masters"], fields_of_study: ["Social Sciences"], funding_type: "stipend_only", status: "rolling", application_deadline: null, deadline_type: "rolling", featured: false },
  { ...base, id: "s5", title: "[Sample] Closed Award — Australia", slug: "sample-closed-australia", country_id: "sample-au", country: c("Australia", "australia"), degree_levels: ["masters", "phd"], fields_of_study: ["Medicine"], funding_type: "tuition_only", status: "closed", application_deadline: "2026-10-01", featured: false },
  { ...base, id: "s6", title: "[Sample] Unpublished Draft — Must Never Appear", slug: "sample-unpublished", country_id: "sample-uk", country: c("United Kingdom", "united-kingdom"), degree_levels: ["masters"], fields_of_study: ["Law"], funding_type: "fully_funded", status: "open", application_deadline: "2027-02-01", featured: true, published: false },
];

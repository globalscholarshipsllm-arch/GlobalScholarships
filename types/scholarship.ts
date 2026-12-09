export const DEGREE_LEVELS = ["bachelors","masters","phd","postdoctoral","diploma","certificate","exchange","fellowship"] as const;
export type DegreeLevel = (typeof DEGREE_LEVELS)[number];
export const DEGREE_LABELS: Record<DegreeLevel, string> = {
  bachelors: "Bachelor's", masters: "Master's", phd: "PhD",
  postdoctoral: "Postdoctoral", diploma: "Diploma", certificate: "Certificate",
  exchange: "Exchange", fellowship: "Fellowship",
};
export const FUNDING_TYPES = ["fully_funded","partially_funded","tuition_only","stipend_only","varies","not_specified"] as const;
export type FundingType = (typeof FUNDING_TYPES)[number];
export const FUNDING_LABELS: Record<FundingType, string> = {
  fully_funded: "Fully funded", partially_funded: "Partially funded",
  tuition_only: "Tuition only", stipend_only: "Stipend only",
  varies: "Varies", not_specified: "Not specified",
};
export const STATUSES = ["open","closing_soon","upcoming","closed","rolling","unknown","awaiting_confirmation","suspended"] as const;
export type ScholarshipStatus = (typeof STATUSES)[number];
export const STATUS_LABELS: Record<ScholarshipStatus, string> = {
  open: "Open", closing_soon: "Closing soon", upcoming: "Upcoming",
  closed: "Closed", rolling: "Rolling", unknown: "Status not confirmed",
  awaiting_confirmation: "Awaiting confirmation", suspended: "Suspended",
};
export type DeadlineType = "fixed" | "rolling" | "annual" | "varies_by_program" | "not_announced";

export interface Country { id: string; name: string; slug: string; iso_code: string | null; }
export interface Provider { id: string; name: string; slug: string; website_url: string | null; }
export interface University { id: string; name: string; slug: string; website_url: string | null; }

export interface Scholarship {
  id: string; title: string; slug: string; description: string | null;
  country_id: string | null; provider_id: string | null; university_id: string | null;
  degree_levels: DegreeLevel[]; fields_of_study: string[];
  funding_type: FundingType; funding_details: string | null;
  eligibility_summary: string | null;
  application_open_date: string | null; application_deadline: string | null;
  application_deadline_at: string | null; deadline_timezone: string | null;
  deadline_type: DeadlineType; status: ScholarshipStatus;
  official_url: string; featured: boolean; published: boolean;
  last_verified_at: string | null; created_at: string; updated_at: string;
  country: Country | null; provider: Provider | null; university: University | null;
}
export interface ScholarshipSource {
  id: string; scholarship_id: string; title: string; url: string;
  source_type: string; accessed_at: string | null; notes: string | null;
}
export interface EligibilityRule {
  id: string; scholarship_id: string; category: string; requirement: string;
  is_mandatory: boolean; sort_order: number;
}
export interface ScholarshipFilters {
  q?: string; country?: string; degree?: string; field?: string;
  funding?: string; status?: string; sort?: string; page?: number; pageSize?: number;
}
export interface PagedResult<T> { data: T[]; total: number; page: number; pageSize: number; configured: boolean; sampleMode: boolean; error?: string; }

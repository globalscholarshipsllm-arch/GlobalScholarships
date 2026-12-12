/**
 * INCOMPLETE historical/manual snapshot — do NOT rely on this file as a
 * complete description of the current schema.
 *
 * This hand-maintained snapshot dates from migrations 001–005. It has NOT
 * been regenerated against migrations 006–008 and is missing, among other
 * things, the `contact_messages` table added by migration 008. Columns,
 * functions or policies added/changed by later migrations may also be
 * absent or stale here. No definitions have been invented to fill the gaps.
 *
 * Before relying on these types, regenerate them from the authorized live
 * schema (owner action):
 *   supabase gen types typescript --project-id <ref> > types/database.ts
 */
export interface Database {
  public: {
    Tables: {
      countries: { Row: { id: string; name: string; slug: string; iso_code: string | null; created_at: string; updated_at: string } };
      providers: { Row: { id: string; name: string; slug: string; website_url: string | null; country_id: string | null; created_at: string; updated_at: string } };
      universities: { Row: { id: string; name: string; slug: string; website_url: string | null; country_id: string | null; created_at: string; updated_at: string } };
      scholarships: { Row: {
        id: string; title: string; slug: string; description: string | null;
        country_id: string | null; provider_id: string | null; university_id: string | null;
        degree_levels: string[]; fields_of_study: string[];
        funding_type: string; funding_details: string | null;
        eligibility_summary: string | null;
        application_open_date: string | null; application_deadline: string | null;
        application_deadline_at: string | null; deadline_timezone: string | null;
        deadline_type: string; status: string; official_url: string;
        featured: boolean; published: boolean; last_verified_at: string | null;
        created_at: string; updated_at: string;
      } };
      scholarship_sources: { Row: { id: string; scholarship_id: string; title: string; url: string; source_type: string; accessed_at: string | null; notes: string | null; created_at: string } };
      scholarship_eligibility: { Row: { id: string; scholarship_id: string; category: string; requirement: string; is_mandatory: boolean; sort_order: number; created_at: string } };
    };
    Functions: {
      search_scholarships: { Args: Record<string, unknown>; Returns: unknown };
      scholarship_stats: { Args: Record<string, never>; Returns: unknown };
      country_scholarship_counts: { Args: Record<string, never>; Returns: unknown };
      distinct_fields: { Args: Record<string, never>; Returns: unknown };
      effective_status: { Args: Record<string, unknown>; Returns: string };
      is_admin: { Args: Record<string, never>; Returns: boolean };
    };
  };
}

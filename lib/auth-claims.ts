/** Pure authorization-claim checks (unit-tested, shared server/client). */
export interface UserClaims {
  app_metadata?: Record<string, unknown> | null;
  user_metadata?: Record<string, unknown> | null;
}
/**
 * Admin = app_metadata.role === "admin" ONLY. app_metadata can be set
 * solely by the service role / dashboard SQL; user_metadata is editable by
 * the user and must never grant privileges (mirrors public.is_admin()).
 */
export const isAdminUser = (u: UserClaims | null | undefined): boolean =>
  u?.app_metadata?.role === "admin";

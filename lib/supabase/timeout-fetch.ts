/** Bounded fetch for Supabase: a database/network failure must surface as a
 *  controlled error state within seconds, never hang the page. */
export const timeoutFetch: typeof fetch = (input, init) =>
  fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(5000) });

#!/usr/bin/env node
/**
 * Live Supabase verification — run AFTER applying all eight migrations
 * (001-008) to a real project. Uses ONLY the anon/publishable key, exactly
 * like a public visitor. Never put the service-role key in these variables.
 *
 * Usage:
 *   NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co \
 *   NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key> \
 *   npm run verify:live
 * Optional authenticated checks (a normal, non-admin test user you created):
 *   GS_TEST_EMAIL=... GS_TEST_PASSWORD=... npm run verify:live
 *
 * Exit code 0 = all executed checks passed; 1 = a check failed;
 * 2 = configuration missing/invalid (nothing was verified).
 */
const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
if (!url || !key || key.length < 20) {
  console.error("NOT VERIFIED: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (anon key only).");
  process.exit(2);
}
let pass = 0, fail = 0;
const check = (name, ok, extra = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${extra ? ` — ${extra}` : ""}`);
  if (ok) pass++; else fail++;
};
const headers = (token) => ({
  apikey: key, Authorization: `Bearer ${token || key}`,
  "Content-Type": "application/json",
});
async function req(path, { method = "GET", body, token } = {}) {
  const r = await fetch(`${url}${path}`, {
    method, headers: headers(token),
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  const text = await r.text();
  let json = null; try { json = JSON.parse(text); } catch { /* non-JSON */ }
  return { status: r.status, json, text };
}

try {
  // 1. Connectivity + stats RPC (migration 002+)
  const stats = await req("/rest/v1/rpc/scholarship_stats", { method: "POST", body: {} });
  check("database reachable, scholarship_stats RPC works",
    stats.status === 200 && Array.isArray(stats.json),
    stats.status === 200 ? `total=${stats.json?.[0]?.total}` : `HTTP ${stats.status} (migrations applied?)`);

  // 2. Search RPC + pagination total (migrations 002-004)
  const search = await req("/rest/v1/rpc/search_scholarships", { method: "POST",
    body: { p_q: null, p_country_slug: null, p_degree: null, p_field: null,
            p_funding: null, p_status: null, p_featured: null,
            p_sort: "deadline", p_limit: 12, p_offset: 0 } });
  check("search_scholarships RPC works with pagination total",
    search.status === 200 && Array.isArray(search.json) && search.json.length >= 1
      && "total_count" in (search.json[0] || {}), `HTTP ${search.status}`);

  // 3. Anon sees published only
  const rows = await req("/rest/v1/scholarships?select=slug,published");
  check("anon reads scholarships, published only",
    rows.status === 200 && Array.isArray(rows.json)
      && rows.json.every((r) => r.published === true),
    rows.status === 200 ? `${rows.json.length} published row(s)` : `HTTP ${rows.status}`);

  // 4. Anon cannot write
  const ins = await req("/rest/v1/scholarships", { method: "POST",
    body: { title: "verify-live probe", slug: "verify-live-probe",
            official_url: "https://example.org/" } });
  check("anon INSERT denied by RLS/grants", ins.status >= 400, `HTTP ${ins.status}`);

  // 5. Verification queue is not public (migration 003)
  const queue = await req("/rest/v1/scholarship_verification_queue?select=slug");
  check("anon cannot read verification queue",
    queue.status >= 400 || (Array.isArray(queue.json) && queue.json.length === 0),
    `HTTP ${queue.status}`);

  // 6. Optional: authenticated non-admin cannot write / see queue rows
  const email = process.env.GS_TEST_EMAIL, password = process.env.GS_TEST_PASSWORD;
  if (email && password) {
    const login = await req("/auth/v1/token?grant_type=password",
      { method: "POST", body: { email, password } });
    const token = login.json?.access_token;
    check("test user login works", login.status === 200 && !!token, `HTTP ${login.status}`);
    if (token) {
      const q2 = await req("/rest/v1/scholarship_verification_queue?select=slug", { token });
      check("non-admin gets zero verification-queue rows",
        q2.status >= 400 || (Array.isArray(q2.json) && q2.json.length === 0), `HTTP ${q2.status}`);
      const ins2 = await req("/rest/v1/scholarships", { method: "POST", token,
        body: { title: "verify-live probe", slug: "verify-live-probe-2",
                official_url: "https://example.org/" } });
      check("non-admin INSERT denied", ins2.status >= 400, `HTTP ${ins2.status}`);
      const out = await req("/auth/v1/logout", { method: "POST", token });
      check("logout works", out.status === 200 || out.status === 204, `HTTP ${out.status}`);
    }
  } else {
    console.log("SKIP authenticated checks (set GS_TEST_EMAIL/GS_TEST_PASSWORD for a non-admin test user)");
  }
} catch (e) {
  check("live verification completed without network error", false, String(e?.message || e));
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

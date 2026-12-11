/**
 * Reproducible database security/correctness checks against a throwaway
 * local PostgreSQL with Supabase roles + auth.jwt() stubbed.
 * This is NOT a live Supabase test.
 *
 * Run (Postgres refuses to run as root — use a non-root user):
 *   mkdir /tmp/gs-dbtest && cd /tmp/gs-dbtest && npm init -y
 *   npm i embedded-postgres pg
 *   GS_ROOT=/path/to/global-scholarships node /path/to/supabase/tests/db-checks.mjs
 */
import EmbeddedPostgres from "embedded-postgres";
import pg from "pg";
import { readFileSync, readdirSync } from "node:fs";
const ROOT = process.env.GS_ROOT || process.cwd();
const pgdb = new EmbeddedPostgres({
  databaseDir: process.env.PGDATA || `${process.cwd()}/pgdata-gs`,
  user: "postgres", password: "pw", port: 55433, persistent: false,
});
await pgdb.initialise(); await pgdb.start(); await pgdb.createDatabase("gs");
const db = new pg.Client({ host: "127.0.0.1", port: 55433, user: "postgres", password: "pw", database: "gs" });
await db.connect();
let pass = 0, fail = 0;
const check = (name, cond) => { console.log((cond ? "PASS" : "FAIL"), name); if (cond) pass++; else fail++; };
try {
  await db.query(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create schema auth;
    create function auth.jwt() returns jsonb language sql stable as
      $$ select coalesce(nullif(current_setting('test.jwt', true), ''), '{}')::jsonb $$;
    grant usage on schema public, auth to anon, authenticated;`);
  const migrations = readdirSync(`${ROOT}/supabase/migrations`).filter((f) => f.endsWith(".sql")).sort();
  for (const m of migrations)
    await db.query(readFileSync(`${ROOT}/supabase/migrations/${m}`, "utf8"));
  check(`all ${migrations.length} migrations apply cleanly in order`, true);

  const add = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
  const addTs = (days) => new Date(Date.now() + days * 86400000).toISOString();
  await db.query(`insert into countries(name,slug) values ('United Kingdom','united-kingdom'),('Draftland','draftland')`);
  await db.query(`insert into providers(name,slug) values ('Public Provider','public-provider'),('Draft Only Provider','draft-provider')`);
  await db.query(`insert into universities(name,slug) values ('Public University','public-uni'),('Draft Only University','draft-uni')`);
  const ids = (await db.query(`select (select id from countries where slug='united-kingdom') uk,
    (select id from countries where slug='draftland') dl,
    (select id from providers where slug='public-provider') pp,
    (select id from providers where slug='draft-provider') dp,
    (select id from universities where slug='public-uni') pu,
    (select id from universities where slug='draft-uni') du`)).rows[0];
  const mk = async (slug, o) => (await db.query(
    `insert into scholarships(title,slug,country_id,provider_id,university_id,degree_levels,fields_of_study,
       funding_type,status,deadline_type,application_deadline,application_deadline_at,official_url,published,last_verified_at)
     values ($1,$2,$3,$4,$5,array['masters'],array['Law'],'fully_funded',$6,$7,$8,$9,'https://example.org/',false,now()) returning id`,
    [slug, slug, o.country ?? ids.uk, o.provider ?? ids.pp, o.uni ?? ids.pu,
     o.status, o.dtype ?? "fixed", o.deadline ?? null, o.deadlineAt ?? null])).rows[0].id;
  const publish = async (id) => {
    await db.query(`insert into scholarship_sources(scholarship_id,title,url,source_type) values ($1,'Official','https://example.org/o','official')`, [id]);
    await db.query(`update scholarships set published=true where id=$1`, [id]);
  };
  await publish(await mk("two-days-exact", { status: "open", deadlineAt: addTs(2) }));
  await publish(await mk("forty-days-date", { status: "open", deadline: add(40) }));
  await publish(await mk("rolling-none", { status: "rolling", dtype: "rolling" }));
  await publish(await mk("closing-no-deadline", { status: "closing_soon" }));
  await mk("draft-hidden", { status: "open", deadline: add(30), country: ids.dl, provider: ids.dp, uni: ids.du });
  // Conflicting deadline fields: exact cutoff must win (migration 004).
  await publish(await mk("exact-far-date-near", { status: "open", deadline: add(10), deadlineAt: addTs(60) }));
  await publish(await mk("exact-near-date-far", { status: "open", deadline: add(60), deadlineAt: addTs(10) }));

  const es = async (a) => (await db.query(`select public.effective_status($1,$2,$3,$4,$5) v`, a)).rows[0].v;
  check("SQL closing_soon no deadline -> awaiting_confirmation", await es(["closing_soon", null, null, null, "fixed"]) === "awaiting_confirmation");
  check("SQL open no deadline fixed -> awaiting_confirmation", await es(["open", null, null, null, "fixed"]) === "awaiting_confirmation");
  check("SQL open varies_by_program no deadline -> awaiting_confirmation", await es(["open", null, null, null, "varies_by_program"]) === "awaiting_confirmation");
  check("SQL open annual no deadline -> awaiting_confirmation", await es(["open", null, null, null, "annual"]) === "awaiting_confirmation");
  check("SQL open rolling type no deadline -> open", await es(["open", null, null, null, "rolling"]) === "open");
  check("SQL rolling preserved", await es(["rolling", null, null, null, "rolling"]) === "rolling");
  check("SQL exact far + date near -> open (exact wins)",
    await es(["open", null, add(10), addTs(60), "fixed"]) === "open");
  check("SQL exact near + date far -> closing_soon (exact wins)",
    await es(["open", null, add(60), addTs(10), "fixed"]) === "closing_soon");

  await db.query(`set role anon`);
  const search = async (p = {}) => (await db.query(
    `select data, total_count from public.search_scholarships($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [p.q ?? null, p.country ?? null, p.degree ?? null, p.field ?? null, p.funding ?? null,
     p.status ?? null, p.featured ?? null, p.sort ?? "deadline", p.limit ?? 12, p.offset ?? 0])).rows;
  const slugs = (rows) => rows.filter((r) => r.data).map((r) => r.data.slug);
  const asc = slugs(await search());
  check("deadline sort mixes fields: 2d exact before 40d date, missing last",
    asc[0] === "two-days-exact" && asc[1] === "exact-near-date-far" && asc[2] === "forty-days-date"
    && asc[3] === "exact-far-date-near"
    && ["rolling-none", "closing-no-deadline"].includes(asc.at(-1)));
  const desc = slugs(await search({ sort: "deadline_desc" }));
  check("deadline_desc: exact-far first, missing-deadline last",
    desc[0] === "exact-far-date-near" && desc[1] === "forty-days-date"
    && ["rolling-none", "closing-no-deadline"].includes(desc.at(-1)));
  const p1 = await search({ limit: 2, offset: 0 }), p2 = await search({ limit: 2, offset: 2 }),
        beyond = await search({ limit: 2, offset: 50 }), zero = await search({ q: "no-such-thing", limit: 2, offset: 4 });
  check("first/middle pages + totals", slugs(p1).length === 2 && slugs(p2).length === 2 && Number(p1[0].total_count) === 6);
  check("page beyond last: empty data, true total (not zero)",
    beyond.length === 1 && beyond[0].data === null && Number(beyond[0].total_count) === 6);
  check("zero matches: total 0", zero.length === 1 && zero[0].data === null && Number(zero[0].total_count) === 0);
  const comboBeyond = await search({ funding: "fully_funded", status: "awaiting_confirmation", limit: 1, offset: 10 });
  check("combined filters + beyond page keeps filtered total",
    comboBeyond[0].data === null && Number(comboBeyond[0].total_count) === 1);
  check("status filter follows exact-cutoff priority on conflicting fields",
    slugs(await search({ status: "open" })).includes("exact-far-date-near")
    && !slugs(await search({ status: "closing_soon" })).includes("exact-far-date-near")
    && slugs(await search({ status: "closing_soon" })).includes("exact-near-date-far")
    && !slugs(await search({ status: "open" })).includes("exact-near-date-far"));
  const stats = (await db.query(`select * from public.scholarship_stats()`)).rows[0];
  check("stats consistent with exact-cutoff priority",
    Number(stats.total) === 6 && Number(stats.open_count) === 5 && Number(stats.country_count) === 1);
  check("closing-no-deadline in awaiting filter, not open",
    slugs(await search({ status: "awaiting_confirmation" })).includes("closing-no-deadline")
    && !slugs(await search({ status: "open" })).includes("closing-no-deadline"));
  const provs = (await db.query(`select slug from providers order by slug`)).rows.map((r) => r.slug);
  const unis = (await db.query(`select slug from universities order by slug`)).rows.map((r) => r.slug);
  const ctries = (await db.query(`select slug from countries order by slug`)).rows.map((r) => r.slug);
  check("anon sees only providers of published scholarships", JSON.stringify(provs) === JSON.stringify(["public-provider"]));
  check("anon sees only universities of published scholarships", JSON.stringify(unis) === JSON.stringify(["public-uni"]));
  check("anon sees only countries of published scholarships", JSON.stringify(ctries) === JSON.stringify(["united-kingdom"]));
  let denied = false;
  try { await db.query(`select * from public.scholarship_verification_queue`); } catch { denied = true; }
  check("anon cannot access verification queue", denied);
  let deniedWrite = false;
  try { await db.query(`insert into scholarships(title,slug,official_url) values ('x','x-x','https://example.org/')`); } catch { deniedWrite = true; }
  check("anon cannot insert scholarships", deniedWrite);
  await db.query(`reset role`);

  await db.query(`set role authenticated`);
  await db.query(`select set_config('test.jwt', '{"app_metadata":{},"user_metadata":{"role":"admin"}}', false)`);
  const qNonAdmin = await db.query(`select * from public.scholarship_verification_queue`);
  check("authenticated non-admin gets zero verification-queue rows", qNonAdmin.rowCount === 0);
  const provsNonAdmin = (await db.query(`select slug from providers`)).rows.map((r) => r.slug);
  check("non-admin cannot see draft-only provider", JSON.stringify(provsNonAdmin) === JSON.stringify(["public-provider"]));
  const upd = await db.query(`update scholarships set title='hacked' where slug='two-days-exact'`);
  check("non-admin cannot update scholarships", upd.rowCount === 0);
  await db.query(`select set_config('test.jwt', '{"app_metadata":{"role":"admin"}}', false)`);
  const qAdmin = await db.query(`select slug, needs_recheck from public.scholarship_verification_queue order by slug`);
  check("admin can access verification queue (all records)", qAdmin.rowCount === 7);
  const provsAdmin = (await db.query(`select slug from providers order by slug`)).rows.map((r) => r.slug);
  check("admin sees all providers incl. draft-only", provsAdmin.length === 2);
  await db.query(`reset role`);
  // Migration 005 validation hardening (triggers apply to every role)
  const rejected = async (sql) => { try { await db.query(sql); return false; } catch { return true; } };
  check("invalid IANA timezone rejected",
    await rejected(`update public.scholarships set deadline_timezone='Mars/Olympus' where slug='two-days-exact'`));
  check("valid IANA timezone accepted",
    !(await rejected(`update public.scholarships set deadline_timezone='Europe/London' where slug='two-days-exact'`)));
  check("future last_verified_at rejected",
    await rejected(`update public.scholarships set last_verified_at=now()+interval '30 days' where slug='two-days-exact'`));
  check("http official_url on published record rejected",
    await rejected(`update public.scholarships set official_url='http://example.org/' where slug='two-days-exact'`));
  // Migration 008 contact messages RLS
  await db.query(`set role anon`);
  let anonInsert = true;
  try { await db.query(`insert into public.contact_messages(name,email,subject,message)
    values ('Ayesha Khan','ayesha@example.com','Correction','The deadline differs from the official page.')`); }
  catch { anonInsert = false; }
  check("anon can insert contact message", anonInsert);
  let anonSelectDenied = false;
  try { await db.query(`select * from public.contact_messages`); } catch { anonSelectDenied = true; }
  check("anon cannot select contact messages", anonSelectDenied);
  let anonBadEmail = false;
  try { await db.query(`insert into public.contact_messages(name,email,subject,message)
    values ('Bad Email','not-an-email','Subject','A sufficiently long message body.')`); }
  catch { anonBadEmail = true; }
  check("anon contact insert rejects invalid email", anonBadEmail);
  await db.query(`reset role`);
  await db.query(`set role authenticated`);
  await db.query(`select set_config('test.jwt', '{"app_metadata":{}}', false)`);
  let nonAdminDenied = false;
  try { const r = await db.query(`select * from public.contact_messages`);
    nonAdminDenied = r.rowCount === 0; } catch { nonAdminDenied = true; }
  check("authenticated non-admin cannot read contact messages", nonAdminDenied);
  await db.query(`select set_config('test.jwt', '{"app_metadata":{"role":"admin"}}', false)`);
  const adminMsgs = await db.query(`select email from public.contact_messages`);
  check("admin can read contact messages", adminMsgs.rowCount === 1);
  await db.query(`reset role`);
} catch (err) { console.error("FATAL", err.message); fail++; }
finally {
  console.log(`\n${pass} passed, ${fail} failed`);
  await db.end().catch(() => {}); await pgdb.stop().catch(() => {});
  process.exit(fail ? 1 : 0);
}

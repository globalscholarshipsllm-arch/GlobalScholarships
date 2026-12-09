# Development Seed Data — GLOBAL SCHOLARSHIPS

Two separate things, neither is real data:

1. **Sample-data mode** (`NEXT_PUBLIC_USE_SAMPLE_DATA=true`, development
   builds only): fictional `[Sample]` records rendered by the app with a
   banner. Ignored in production builds. This is the normal UI preview.
2. **`supabase/seed_sample_dev.sql`**: one fictional, **unpublished**
   scholarship + sample country, for verifying schema/RLS behaviour in a
   development database. Idempotent (`on conflict do nothing`).

## Rules
- Never run seed scripts against production.
- Never publish fictional or unverified scholarships.
- Seeds never overwrite existing data (conflict = skip).
- Real records are entered only through the publication workflow
  (unpublished → provider → official source → verified date → publish).

## Safe local reset (development database only)
```sql
-- inspect first
select slug, title from public.scholarships where slug like 'sample-%';
```
Then run `supabase/seed_reset_dev.sql`, which deletes only the two sample
slugs inside a transaction. For a full local reset, recreate the local
database / use `supabase db reset` against a **local** Supabase stack only —
never against a hosted production project.

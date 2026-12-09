import Link from "next/link";
export default function Pagination({ page, total, pageSize, searchParams }: {
  page: number; total: number; pageSize: number; searchParams: Record<string, string | undefined>;
}) {
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return null;
  const href = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(searchParams)) if (v && k !== "page") q.set(k, v);
    q.set("page", String(p));
    return `/scholarships?${q.toString()}`;
  };
  const btn = "focus-ring inline-flex min-h-[44px] items-center rounded-md border border-navy/15 bg-white px-3.5 py-2 text-sm font-medium text-navy hover:border-gold";
  return (
    <nav className="mt-10 flex flex-wrap items-center justify-center gap-2" aria-label="Pagination">
      {page > 1 && <Link className={btn} href={href(page - 1)}>← Previous</Link>}
      {Array.from({ length: pages }, (_, i) => i + 1)
        .filter((p) => p === 1 || p === pages || Math.abs(p - page) <= 2)
        .map((p, i, arr) => (
          <span key={p} className="flex items-center gap-2">
            {i > 0 && arr[i - 1] < p - 1 && <span className="text-navy/40">…</span>}
            <Link href={href(p)} aria-current={p === page ? "page" : undefined}
              className={`${btn} ${p === page ? "border-navy bg-navy text-ivory hover:border-navy" : ""}`}>{p}</Link>
          </span>
        ))}
      {page < pages && <Link className={btn} href={href(page + 1)}>Next →</Link>}
    </nav>
  );
}

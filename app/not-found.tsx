import Link from "next/link";
export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center">
      <p className="font-serif text-6xl font-bold text-gold-dark">404</p>
      <h1 className="mt-3 font-serif text-3xl font-bold text-navy">This page could not be found</h1>
      <p className="mt-3 text-navy/70">The scholarship may have been removed, or the link may be incorrect.</p>
      <Link href="/scholarships" className="focus-ring mt-8 inline-block rounded-md bg-navy px-6 py-3 text-sm font-bold text-ivory hover:bg-navy-800">Browse all scholarships</Link>
    </div>
  );
}

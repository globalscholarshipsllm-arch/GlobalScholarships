import Link from "next/link";
export default function LegalPage({ eyebrow, title, updated, children }: {
  eyebrow: string; title: string; updated: string; children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">{eyebrow}</p>
      <h1 className="mt-1.5 font-serif text-4xl font-bold text-navy">{title}</h1>
      <p className="mt-3 text-sm text-navy/55">Last updated: {updated}</p>
      <div className="mt-8 space-y-7 leading-relaxed text-navy/85 [&_a]:font-semibold [&_a]:text-navy [&_a]:underline [&_a]:decoration-gold [&_a]:decoration-2 [&_a]:underline-offset-4 [&_h2]:font-serif [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-navy [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-2">
        {children}
      </div>
      <p className="mt-12 text-sm text-navy/60">
        See also our <Link href="/privacy" className="font-semibold underline decoration-gold decoration-2 underline-offset-4">Privacy Policy</Link>,{" "}
        <Link href="/terms" className="font-semibold underline decoration-gold decoration-2 underline-offset-4">Terms and Conditions</Link> and{" "}
        <Link href="/disclaimer" className="font-semibold underline decoration-gold decoration-2 underline-offset-4">Disclaimer</Link>.
      </p>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { DEGREE_LABELS, DEGREE_LEVELS, type DegreeLevel } from "@/types/scholarship";
export const metadata: Metadata = { title: "Browse by Degree", description: "Find scholarships by academic level — bachelor's, master's, PhD and more.", alternates: { canonical: "/degrees" }, openGraph: { url: "/degrees" } };
const BLURB: Record<DegreeLevel, string> = {
  bachelors: "Undergraduate study abroad after intermediate / A-levels.",
  masters: "Postgraduate taught and research master's programmes.",
  phd: "Doctoral research with funding for tuition and living costs.",
  postdoctoral: "Research positions after completing a doctorate.",
  diploma: "Shorter diploma programmes with a practical focus.",
  certificate: "Certificate courses for skills and professional development.",
  exchange: "Semester or year-long exchange at a partner institution.",
  fellowship: "Fellowships for research, training or professional exchange.",
};
export default function DegreesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">Academic level</p>
      <h1 className="mt-1.5 font-serif text-4xl font-bold text-navy">Browse by degree</h1>
      <p className="mt-3 max-w-2xl text-navy/70">Choose your academic level to see matching published scholarships.</p>
      <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {DEGREE_LEVELS.map((d) => (
          <Link key={d} href={`/scholarships?degree=${d}`}
            className="focus-ring group rounded-xl border border-navy/10 bg-white p-6 shadow-card transition hover:-translate-y-0.5 hover:border-gold/60">
            <GraduationCap className="text-gold-dark" size={24} aria-hidden />
            <p className="mt-3 font-serif text-xl font-bold text-navy group-hover:underline group-hover:decoration-gold group-hover:underline-offset-4">{DEGREE_LABELS[d]}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-navy/65">{BLURB[d]}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

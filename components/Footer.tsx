import Link from "next/link";
import { Logo } from "./Header";
export default function Footer() {
  return (
    <footer className="mt-20 bg-navy text-mist">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-3 lg:px-8">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-mist/70">
            Helping Pakistani students discover authentic international scholarship opportunities — verified against official sources.
          </p>
        </div>
        <nav aria-label="Explore">
          <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">Explore</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {[["/scholarships","All scholarships"],["/countries","Browse by country"],["/degrees","Browse by degree"],["/about","About us"],["/contact","Contact us"],["/privacy","Privacy Policy"],["/terms","Terms and Conditions"],["/disclaimer","Disclaimer"]].map(([href,label]) => (
              <li key={href}><Link className="focus-ring inline-flex min-h-[36px] items-center rounded text-mist/80 transition hover:text-ivory" href={href}>{label}</Link></li>
            ))}
          </ul>
        </nav>
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">Our accuracy promise</h2>
          <p className="mt-4 text-sm leading-relaxed text-mist/70">
            Every listing links to the official provider page and shows when it was last verified.
            Always confirm deadlines and eligibility on the official source before applying.
          </p>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-2 px-4 py-5 text-xs text-mist/50 sm:px-6 lg:px-8">
          <span>© {new Date().getFullYear()} Global Scholarships. Opportunities Without Borders.</span>
          <span>Not affiliated with any scholarship provider.</span>
        </div>
      </div>
    </footer>
  );
}

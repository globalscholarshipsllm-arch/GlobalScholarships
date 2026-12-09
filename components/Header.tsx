"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
const NAV = [
  { href: "/", label: "Home" }, { href: "/scholarships", label: "Scholarships" },
  { href: "/countries", label: "Countries" }, { href: "/degrees", label: "Degrees" },
  { href: "/about", label: "About" }, { href: "/contact", label: "Contact" },
];
export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="focus-ring flex items-center gap-3 rounded-md" aria-label="Global Scholarships — home">
      <span className="flex h-10 w-10 items-center justify-center rounded-md bg-navy font-serif text-base font-bold tracking-wide text-gold ring-1 ring-gold/60">GS</span>
      <span className="leading-tight">
        <span className={`block font-serif text-[15px] font-bold tracking-[0.14em] ${light ? "text-ivory" : "text-navy"}`}>GLOBAL SCHOLARSHIPS</span>
        <span className={`block text-[11px] tracking-wide ${light ? "text-mist/70" : "text-navy/55"}`}>Opportunities Without Borders</span>
      </span>
    </Link>
  );
}
export default function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => href === "/" ? pathname === "/" : pathname.startsWith(href);
  return (
    <header className="sticky top-0 z-40 border-b border-navy/10 bg-ivory/95 backdrop-blur">
      <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Logo />
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined}
              className={`focus-ring rounded-md px-3.5 py-2 text-sm font-medium transition hover:text-navy ${active(n.href) ? "text-navy underline decoration-gold decoration-2 underline-offset-8" : "text-navy/65"}`}>
              {n.label}
            </Link>
          ))}
          <Link href="/scholarships" className="focus-ring ml-3 rounded-md bg-navy px-4 py-2.5 text-sm font-semibold text-ivory transition hover:bg-navy-800">Find a scholarship</Link>
        </nav>
        <button className="focus-ring flex h-11 w-11 items-center justify-center rounded-md text-navy lg:hidden" aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>
      {open && (
        <nav className="border-t border-navy/10 bg-ivory px-4 py-3 lg:hidden" aria-label="Mobile">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setOpen(false)}
              className={`flex min-h-[44px] items-center rounded-md px-3 py-2.5 text-[15px] font-medium ${active(n.href) ? "bg-mist text-navy" : "text-navy/70"}`}>{n.label}</Link>
          ))}
        </nav>
      )}
    </header>
  );
}

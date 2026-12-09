import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { SampleBanner } from "@/components/ui";
import { isSampleMode, siteUrl } from "@/lib/utils";
import "@/styles/globals.css";

const serif = Fraunces({ subsets: ["latin"], variable: "--font-serif", display: "swap" });
const sans = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Global Scholarships — Opportunities Without Borders", template: "%s | Global Scholarships" },
  description: "Discover verified international scholarships available to Pakistani students. Explore eligibility, funding and deadlines, with links to official sources.",
  openGraph: { type: "website", siteName: "Global Scholarships", title: "Global Scholarships — Opportunities Without Borders",
    description: "Verified international scholarship opportunities for Pakistani students." },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-navy focus:px-4 focus:py-2 focus:text-ivory">Skip to content</a>
        {isSampleMode() && <SampleBanner />}
        <Header />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}

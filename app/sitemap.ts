import type { MetadataRoute } from "next";
import { getAllPublishedSlugs } from "@/lib/data/scholarships";
import { siteUrl } from "@/lib/utils";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const staticPages = ["", "/scholarships", "/countries", "/degrees", "/about", "/contact", "/privacy", "/terms", "/disclaimer"]
    .map((p) => ({ url: `${base}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.8 }));
  const { slugs, error } = await getAllPublishedSlugs();
  if (error) console.error("Sitemap: scholarship slugs unavailable:", error);
  const scholarships = slugs.map((s) => ({
    url: `${base}/scholarships/${s.slug}`, lastModified: s.updated_at,
    changeFrequency: "weekly" as const, priority: 0.9,
  }));
  return [...staticPages, ...scholarships];
}

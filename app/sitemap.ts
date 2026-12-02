import type { MetadataRoute } from "next";
import { getAllCaseStudies, sortCaseStudies } from "@/lib/cms-store";
import { getSiteUrl } from "@/lib/site-url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const allStudies = await getAllCaseStudies();
  const activeStudies = sortCaseStudies(Object.values(allStudies)).filter(
    (study) => study.active !== false && study.clickable !== false
  );

  const studyEntries: MetadataRoute.Sitemap = activeStudies.map((study) => ({
    url: `${siteUrl}/case-study/${study.slug}`,
    lastModified: new Date(),
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  return [
    {
      url: siteUrl,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
    ...studyEntries,
  ];
}

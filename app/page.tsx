import { getAllCaseStudies, sortCaseStudies } from "@/lib/cms-store";
import PortfolioHome from "@/components/PortfolioHome";
import ArchiveContent from "@/components/home/ArchiveContent";
import AboutContent from "@/components/home/AboutContent";
import ExperienceContent from "@/components/home/ExperienceContent";

// Use ISR (1 hour) and invalidate on-demand via revalidatePath("/") from CMS mutations
export const revalidate = 3600;

export default async function Page() {
  const allStudies = await getAllCaseStudies();
  const sortedStudies = sortCaseStudies(Object.values(allStudies));

  // Send only the summary fields needed by the landing page panels (avoids serializing full article bodies)
  const summaryStudies = sortedStudies.map((study) => {
    let summary = study.summary?.trim() || "";
    if (!summary) {
      const raw =
        study.sections?.[1]?.markdown ||
        study.sections?.[0]?.markdown ||
        "";
      const clean = raw
        .replace(/<[^>]*>/g, " ")
        .replace(/[#*_`]/g, "")
        .trim();
      summary = clean ? `${clean.slice(0, 110)}...` : study.title;
    }

    return {
      slug: study.slug,
      title: study.title,
      summary,
      overline: study.overline,
      thumbnailUrl: study.thumbnailUrl,
      active: study.active,
      clickable: study.clickable,
    };
  });

  return (
    <PortfolioHome
      initialStudies={summaryStudies}
      archiveContent={<ArchiveContent />}
      aboutContent={<AboutContent />}
      experienceContent={<ExperienceContent />}
    />
  );
}


import type { Metadata, ResolvingMetadata } from "next";
import { notFound } from "next/navigation";
import CaseStudyArticle from "@/components/case-study/CaseStudyArticle";
import { caseStudies } from "@/data/caseStudies";
import { getCaseStudy } from "@/lib/cms-store";

// Use ISR (1 hour) and invalidate on-demand via revalidatePath("/") from CMS mutations
export const revalidate = 3600;

export function generateStaticParams() {
  return Object.keys(caseStudies).map((slug) => ({ slug }));
}

type CaseStudyPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata(
  { params }: CaseStudyPageProps,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const { slug } = await params;
  const study = await getCaseStudy(slug);
  if (!study) return {};

  const title = `${study.title} | Karenina`;
  const description =
    study.summary?.trim() ||
    `${study.title} — case study by Karenina, Product Designer.`;
  const resolvedParent = await parent;
  const studyImage = study.heroImageUrl || study.thumbnailUrl;
  const ogImages = studyImage
    ? [{ url: studyImage, alt: study.title }]
    : resolvedParent.openGraph?.images;
  const twitterImages = studyImage
    ? [studyImage]
    : resolvedParent.twitter?.images;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `/case-study/${slug}`,
      type: "article",
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: twitterImages,
    },
  };
}

export default async function CaseStudyPage({ params }: CaseStudyPageProps) {
  const { slug } = await params;
  const study = await getCaseStudy(slug);

  if (!study) {
    notFound();
  }

  const { getAllCaseStudies } = await import("@/lib/cms-store");
  const allStudies = await getAllCaseStudies();

  return <CaseStudyArticle study={study} allStudies={allStudies} />;
}

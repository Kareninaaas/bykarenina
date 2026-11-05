import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CaseStudyArticle from "@/components/case-study/CaseStudyArticle";
import { caseStudies } from "@/data/caseStudies";
import { getCaseStudy } from "@/lib/cms-store";

// Enable dynamic rendering so edits made via CMS are immediately reflected on refresh
export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return Object.keys(caseStudies).map((slug) => ({ slug }));
}

type CaseStudyPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: CaseStudyPageProps): Promise<Metadata> {
  const { slug } = await params;
  const study = await getCaseStudy(slug);
  if (!study) return {};
  return { title: `${study.title} | Karenina` };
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

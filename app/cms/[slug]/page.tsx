import { notFound } from "next/navigation";
import { caseStudies } from "@/data/caseStudies";
import { getCaseStudy } from "@/lib/cms-store";
import CaseStudyEditor from "@/components/cms/CaseStudyEditor";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return Object.keys(caseStudies).map((slug) => ({ slug }));
}

export default async function CMSEditPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = getCaseStudy(slug);

  if (!item) {
    notFound();
  }

  return <CaseStudyEditor initialData={item} />;
}

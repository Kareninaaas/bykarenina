import { notFound } from "next/navigation";
import { caseStudies } from "@/data/caseStudies";
import { getCaseStudy } from "@/lib/cms-store";
import CaseStudyEditor from "@/components/cms/CaseStudyEditor";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function CMSEditPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = await getCaseStudy(slug);

  if (!item) {
    notFound();
  }

  return <CaseStudyEditor initialData={item} />;
}

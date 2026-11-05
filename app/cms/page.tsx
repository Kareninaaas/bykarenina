import { getAllCaseStudies, sortCaseStudies } from "@/lib/cms-store";
import CMSCaseStudyTable from "@/components/cms/CMSCaseStudyTable";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function CMSPage() {
  const allStudies = await getAllCaseStudies();
  const studies = sortCaseStudies(Object.values(allStudies));

  return (
    <div className="space-y-8">
      {/* Page Title & Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
            Case Studies Management
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            Manage, review, and curate your portfolio case studies and dynamic content.
          </p>
        </div>
      </div>

      <CMSCaseStudyTable initialStudies={studies} />
    </div>
  );
}

import Link from "next/link";
import Image from "next/image";
import type { CaseStudy } from "@/types/case-study";

interface NextCaseStudyProps {
  currentSlug: string;
  allStudies: Record<string, CaseStudy>;
}

export default function NextCaseStudyRecommendations({
  currentSlug,
  allStudies,
}: NextCaseStudyProps) {
  const studiesList = Object.values(allStudies);
  if (studiesList.length <= 1) return null;

  // Rolling index: pick the immediate next case study in the loop
  const currentIndex = studiesList.findIndex((s) => s.slug === currentSlug);
  const nextIdx = (currentIndex + 1) % studiesList.length;
  const nextItem = studiesList[nextIdx];

  if (!nextItem) return null;

  return (
    <nav aria-label="Next case study" className="mt-10 pt-6">
      <span className="mb-3 block font-mono text-[11px] uppercase tracking-wider text-neutral-400">
        Next Project
      </span>

      {/* Compact single card with 1:1 square thumbnail */}
      <Link
        href={`/case-study/${nextItem.slug}`}
        className="group flex flex-row items-center gap-4 overflow-hidden rounded-lg border border-black/10 bg-white p-3 no-underline transition hover:border-black/30 hover:bg-neutral-50/60"
      >
        <div className="relative aspect-square h-20 w-20 shrink-0 overflow-hidden rounded-md bg-[#F6F6F6]">
          {nextItem.heroImageUrl || nextItem.thumbnailUrl ? (
            <Image
              src={nextItem.thumbnailUrl || nextItem.heroImageUrl}
              alt={nextItem.title}
              fill
              className="object-cover transition duration-300 group-hover:scale-105"
              sizes="80px"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center font-mono text-[10px] text-neutral-400">
              No visual
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col justify-center space-y-1 min-w-0">
          <span className="truncate font-mono text-[11px] font-medium uppercase tracking-wide text-neutral-400">
            {nextItem.client?.name} • {nextItem.overline}
          </span>
          <h4 className="font-mono text-sm font-semibold text-neutral-900 no-underline leading-snug">
            {nextItem.title}
          </h4>
        </div>
      </Link>
    </nav>
  );
}

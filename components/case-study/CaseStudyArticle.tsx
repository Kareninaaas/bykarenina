import type { CaseStudy } from "@/types/case-study";
import CaseStudyNav from "@/components/CaseStudyNav";
import NextCaseStudyRecommendations from "./NextCaseStudyRecommendations";
import CaseStudyMarkdown from "./CaseStudyMarkdown";

export default function CaseStudyArticle({
  study,
  allStudies = {},
}: {
  study: CaseStudy;
  allStudies?: Record<string, CaseStudy>;
}) {
  return (
    <div className="case-study-root min-h-screen bg-white font-sans text-[#363636] antialiased">
      {/* Restored Original Case Study Navigation Header with [back] and [index] drawer */}
      <CaseStudyNav sections={study.sections} />

      {/* Hero Showcase Banner: Full width edge-to-edge covering without outer margin */}
      <section className="w-full bg-[#f6f6f6]" aria-label="Project showcase">
        {study.heroImageUrl ? (
          <div className="w-full">
            <img
              src={study.heroImageUrl}
              alt={`${study.title} product showcase`}
              className="w-full h-auto object-cover object-center block"
            />
          </div>
        ) : null}
      </section>

      <article className="mx-auto max-w-[640px] space-y-8 px-4 py-8 md:py-12">
        <header>
          <div className="flex items-center gap-3">
            {study.client.logoUrl ? (
              <img
                src={study.client.logoUrl}
                alt={study.client.name}
                className="h-8 w-auto"
              />
            ) : (
              <span className="text-base font-semibold leading-6 text-[#363636]">
                {study.client.name}
              </span>
            )}
            <p className="max-w-none text-sm leading-5 tracking-[0.4px] text-[#363636]">
              {study.overline}
            </p>
          </div>
          <h1 className="mt-8 font-sans text-[28px] font-semibold leading-9 tracking-[-0.3px] text-[#363636] md:text-[32px] md:leading-10">
            {study.title}
          </h1>
        </header>

        {study.sections.map((section) => (
          <section key={section.id} id={section.id} className="scroll-mt-24 space-y-5 border-b border-black/10 pb-8">
            <h2 className="font-sans text-base font-semibold leading-6 text-[#363636]">
              {section.title}
            </h2>
            <CaseStudyMarkdown markdown={section.markdown} />
          </section>
        ))}

        {/* Rolling Case Study Recommendations (replaces Back to top) */}
        <NextCaseStudyRecommendations
          currentSlug={study.slug}
          allStudies={allStudies}
        />
      </article>
    </div>
  );
}

import Image from "next/image";
import type { CaseStudy } from "@/types/case-study";
import CaseStudyNav from "@/components/CaseStudyNav";
import NextCaseStudyRecommendations from "./NextCaseStudyRecommendations";
import CaseStudyMarkdown from "./CaseStudyMarkdown";
import CaseStudyPreloaderShell from "./CaseStudyPreloaderShell";

export default function CaseStudyArticle({
  study,
  allStudies = {},
}: {
  study: CaseStudy;
  allStudies?: Record<string, CaseStudy>;
}) {
  const isLocalHero = study.heroImageUrl?.startsWith("/");
  const isLocalLogo = study.client.logoUrl?.startsWith("/");

  return (
    <CaseStudyPreloaderShell key={study.slug}>
      <div className="case-study-root min-h-screen bg-white font-sans text-[#363636] antialiased">
      {/* Restored Original Case Study Navigation Header with [back] and [index] drawer */}
      <CaseStudyNav sections={study.sections} />

      {/* Hero Showcase Banner: Full width edge-to-edge covering without outer margin */}
      <section className="w-full bg-[#f6f6f6]" aria-label="Project showcase">
        {study.heroImageUrl ? (
          <div className="w-full">
            {isLocalHero ? (
              <Image
                src={study.heroImageUrl}
                alt={`${study.title} product showcase`}
                width={1600}
                height={900}
                sizes="100vw"
                preload
                className="w-full h-auto object-cover object-center block"
              />
            ) : (
              <img
                src={study.heroImageUrl}
                alt={`${study.title} product showcase`}
                className="w-full h-auto object-cover object-center block"
              />
            )}
          </div>
        ) : null}
      </section>

      <article className="mx-auto max-w-[640px] space-y-8 px-5 py-8 md:py-12 md:px-4">
        <header>
          <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3">
            {study.client.logoUrl ? (
              isLocalLogo ? (
                <Image
                  src={study.client.logoUrl}
                  alt={study.client.name}
                  width={180}
                  height={48}
                  sizes="180px"
                  preload
                  className="max-h-8 max-w-[180px] w-auto object-contain shrink-0"
                />
              ) : (
                <img
                  src={study.client.logoUrl}
                  alt={study.client.name}
                  className="max-h-8 max-w-[180px] w-auto object-contain shrink-0"
                />
              )
            ) : (
              <span className="text-base font-semibold leading-6 text-[#363636]">
                {study.client.name}
              </span>
            )}
            <p className="max-w-none text-sm leading-5 tracking-[0.4px] text-[#363636]">
              {study.overline}
            </p>
          </div>
          <h1 className="mt-6 font-sans text-[28px] font-semibold leading-9 tracking-[-0.3px] text-[#363636] md:text-[32px] md:leading-10">
            {study.title}
          </h1>

          {/* Optional Live Product Button */}
          {study.liveUrl && (
            <div className="mt-4">
              <a
                href={study.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-black/15 bg-neutral-900 px-4 py-2 font-mono text-xs font-medium text-white transition hover:bg-neutral-800 hover:border-black/30 shadow-xs"
              >
                <span>Live Product</span>
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M7 17l9.2-9.2M17 17V7H7" />
                </svg>
              </a>
            </div>
          )}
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
    </CaseStudyPreloaderShell>
  );
}

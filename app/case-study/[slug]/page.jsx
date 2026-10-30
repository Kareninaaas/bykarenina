import Link from "next/link";
import { notFound } from "next/navigation";
import { caseStudies } from "@/data/caseStudies";
import CaseStudyNav from "@/components/CaseStudyNav";

export function generateStaticParams() {
  return Object.keys(caseStudies).map((slug) => ({ slug }));
}

export default async function CaseStudyPage({ params }) {
  const { slug } = await params;
  const project = caseStudies[slug];

  if (!project) {
    notFound();
  }

  return (
    <div className="case-study-page">
      {/* Sticky Navigation Bar with TOC Hamburger Menu */}
      <CaseStudyNav sections={project.sections} />

      {/* Hero Intro */}
      <main className="case-main">
        <div className="case-hero">
          <span className="case-tagline">{project.tagline}</span>
          <h1 className="case-title">{project.title}</h1>
          <p className="case-summary">{project.summary}</p>

          {/* Project Meta Facts */}
          <div className="case-meta-grid">
            {project.meta.map((item, idx) => (
              <div key={idx} className="case-meta-item">
                <span className="case-meta-label">{item.label}</span>
                <span className="case-meta-val">{item.value}</span>
              </div>
            ))}
          </div>

          {/* Project Hero Mockup Image */}
          {project.image && (
            <div className="case-hero-image-wrap">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={project.image}
                alt={`${project.title} interface preview`}
                className="case-hero-image"
              />
            </div>
          )}
        </div>

        {/* Section Cards */}
        <section className="case-sections-container">
          <div className="case-sections-list">
            {project.sections.map((sec) => (
              <article key={sec.id} id={sec.id} className="case-card">
                <div className="case-card-header">
                  <span className="case-indicator">{sec.indicator}</span>
                </div>
                <h2 className="case-card-title">{sec.title}</h2>
                <p className="case-card-body">{sec.body}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Bottom Pagination / Back */}
        <footer className="case-footer">
          <Link href="/" className="case-footer-link">
            [back]
          </Link>
        </footer>
      </main>
    </div>
  );
}


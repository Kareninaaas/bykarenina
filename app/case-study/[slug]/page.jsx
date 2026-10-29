import Link from "next/link";
import { notFound } from "next/navigation";
import { caseStudies } from "@/data/caseStudies";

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
      {/* Minimal Top Header */}
      <header className="case-header">
        <Link href="/" className="case-back-link">
          [back]
        </Link>
        <span className="case-number-badge">Case {project.number}</span>
      </header>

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
        </div>

        {/* Section Cards */}
        <section className="case-sections-container">
          <div className="case-sections-list">
            {project.sections.map((sec, idx) => (
              <article key={sec.id} className="case-card">
                <div className="case-card-header">
                  <span className="case-indicator">{sec.indicator}</span>
                  <span className="case-card-index">0{idx + 1}</span>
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


/** One modular section of a case study, authored as Markdown. */
export interface CaseStudySection {
  id: string;
  title: string;
  markdown: string;
}

export interface CaseStudyClient {
  name: string;
  /** Optional wordmark. The name is used when no logo is available. */
  logoUrl?: string;
}

/**
 * Portfolio case study.
 * `thumbnailUrl` is only the landing-page card preview.
 * `heroImageUrl` is only the full-width showcase on the detail page.
 */
export interface CaseStudy {
  slug: string;
  thumbnailUrl: string;
  heroImageUrl: string;
  client: CaseStudyClient;
  /** Small label beside the client mark, above the title. */
  overline: string;
  title: string;
  /** Short summary or teaser shown below the title on the landing page card. */
  summary?: string;
  /** Optional external link to live product/website */
  liveUrl?: string;
  sections: CaseStudySection[];
  /** Whether the case study is displayed on the landing page. Defaults to true. */
  active?: boolean;
  /** Whether the case study card can be clicked to open its full detail page. Defaults to true. */
  clickable?: boolean;
  /** Display sorting order / rank (lower number appears first). */
  order?: number;
  /** Whether the case study has been deleted via CMS. */
  deleted?: boolean;
}

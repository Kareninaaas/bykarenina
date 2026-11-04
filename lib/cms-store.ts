import fs from "fs";
import path from "path";
import type { CaseStudy } from "@/types/case-study";
import { caseStudies as defaultCaseStudies } from "@/data/caseStudies";

const CMS_STORAGE_DIR = path.join(process.cwd(), "data", ".cms_store");

/**
 * Gets a case study with saved CMS edits if available,
 * otherwise falls back to the default static data file.
 */
export function getCaseStudy(slug: string): CaseStudy | null {
  const defaultStudy = defaultCaseStudies[slug];

  try {
    const savedFilePath = path.join(CMS_STORAGE_DIR, `${slug}.json`);
    if (fs.existsSync(savedFilePath)) {
      const content = fs.readFileSync(savedFilePath, "utf8");
      return JSON.parse(content) as CaseStudy;
    }
  } catch (e) {
    console.error(`Failed to read CMS override for ${slug}:`, e);
  }

  return defaultStudy || null;
}

/**
 * Gets all case studies including CMS updates
 */
export function getAllCaseStudies(): Record<string, CaseStudy> {
  const result = { ...defaultCaseStudies };

  try {
    if (fs.existsSync(CMS_STORAGE_DIR)) {
      const files = fs.readdirSync(CMS_STORAGE_DIR);
      for (const file of files) {
        if (file.endsWith(".json")) {
          const slug = file.replace(/\.json$/, "");
          const content = fs.readFileSync(path.join(CMS_STORAGE_DIR, file), "utf8");
          result[slug] = JSON.parse(content) as CaseStudy;
        }
      }
    }
  } catch (e) {
    console.error("Failed to read CMS storage dir:", e);
  }

  return result;
}


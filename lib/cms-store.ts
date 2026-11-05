import fs from "fs";
import path from "path";
import type { CaseStudy } from "@/types/case-study";
import { caseStudies as defaultCaseStudies } from "@/data/caseStudies";
import { db } from "./firebase";
import { doc, getDoc, collection, getDocs } from "firebase/firestore";

const CMS_STORAGE_DIR = path.join(process.cwd(), "data", ".cms_store");

export const DEFAULT_CASE_STUDY_ORDER: string[] = [
  "quranic-on-the-go",
  "quranic-gamification",
  "todoima",
  "serina-ai",
  "quranic-monthly-challenge",
];

/**
 * Sort helper: sorts case studies based on their explicit `order` number,
 * falling back to DEFAULT_CASE_STUDY_ORDER index, then title.
 */
export function sortCaseStudies(studies: CaseStudy[]): CaseStudy[] {
  return [...studies].sort((a, b) => {
    const aHasOrder = typeof a.order === "number";
    const bHasOrder = typeof b.order === "number";

    if (aHasOrder && bHasOrder) {
      return (a.order as number) - (b.order as number);
    }
    if (aHasOrder) return -1;
    if (bHasOrder) return 1;

    const aIndex = DEFAULT_CASE_STUDY_ORDER.indexOf(a.slug);
    const bIndex = DEFAULT_CASE_STUDY_ORDER.indexOf(b.slug);

    if (aIndex !== -1 && bIndex !== -1) {
      return aIndex - bIndex;
    }
    if (aIndex !== -1) return -1;
    if (bIndex !== -1) return 1;

    return a.title.localeCompare(b.title);
  });
}

/**
 * Gets a case study with saved edits from Firestore first,
 * then local file backup, then static fallback.
 */
export async function getCaseStudy(slug: string): Promise<CaseStudy | null> {
  let studyData: CaseStudy | null = null;

  // 1. Read base data from Cloud Firestore if available
  try {
    const docRef = doc(db, "case-studies", slug);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const data = snap.data() as CaseStudy;
      if (data.deleted) return null;
      studyData = data;
    }
  } catch (e) {
    console.warn(`Firestore read failed for ${slug}:`, e);
  }

  // 2. Merge local .cms_store JSON file (contains newest edits, local updates, order)
  try {
    const savedFilePath = path.join(CMS_STORAGE_DIR, `${slug}.json`);
    if (fs.existsSync(savedFilePath)) {
      const content = fs.readFileSync(savedFilePath, "utf8");
      const localData = JSON.parse(content) as CaseStudy;
      if (localData.deleted) return null;
      studyData = {
        ...(studyData || {}),
        ...localData,
      } as CaseStudy;
    }
  } catch (e) {
    console.error(`Failed to read local CMS override for ${slug}:`, e);
  }

  if (studyData) {
    return studyData;
  }

  const defaultStudy = defaultCaseStudies[slug] || null;
  return defaultStudy;
}

/**
 * Gets all case studies including CMS updates from Cloud Firestore
 */
export async function getAllCaseStudies(): Promise<Record<string, CaseStudy>> {
  const result: Record<string, CaseStudy> = { ...defaultCaseStudies };

  // 1. Read real-time records from Cloud Firestore
  try {
    const snap = await getDocs(collection(db, "case-studies"));
    snap.forEach((docItem) => {
      const data = docItem.data() as CaseStudy;
      if (data && data.slug) {
        if (data.deleted) {
          delete result[data.slug];
        } else {
          result[data.slug] = data;
        }
      }
    });
  } catch (e) {
    console.warn("Firestore getAllCaseStudies failed, returning local/fallback:", e);
  }

  // 2. Merge local storage backup (.cms_store) with priority for fields updated locally
  try {
    if (fs.existsSync(CMS_STORAGE_DIR)) {
      const files = fs.readdirSync(CMS_STORAGE_DIR);
      for (const file of files) {
        if (file.endsWith(".json")) {
          const slug = file.replace(/\.json$/, "");
          const content = fs.readFileSync(path.join(CMS_STORAGE_DIR, file), "utf8");
          const localData = JSON.parse(content) as CaseStudy;
          if (localData.deleted) {
            delete result[slug];
          } else {
            // Merge existing result with local file, preserving local updates (like order or offline edits)
            result[slug] = {
              ...(result[slug] || {}),
              ...localData,
            };
          }
        }
      }
    }
  } catch (e) {
    console.warn("Failed to read local CMS storage dir:", e);
  }

  return result;
}


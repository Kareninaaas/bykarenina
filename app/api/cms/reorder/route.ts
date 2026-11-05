import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { getCaseStudy } from "@/lib/cms-store";
import { db } from "@/lib/firebase";
import { doc, setDoc } from "firebase/firestore";

const CMS_STORAGE_DIR = path.join(process.cwd(), "data", ".cms_store");

async function ensureDir() {
  try {
    await fs.mkdir(CMS_STORAGE_DIR, { recursive: true });
  } catch {}
}

export async function POST(request: Request) {
  try {
    const { orderedSlugs } = await request.json();

    if (!Array.isArray(orderedSlugs) || orderedSlugs.length === 0) {
      return NextResponse.json(
        { error: "Invalid payload, required: orderedSlugs (string[])" },
        { status: 400 }
      );
    }

    await ensureDir();

    // Update each case study with its new 0-indexed order
    const updatePromises = orderedSlugs.map(async (slug: string, index: number) => {
      // 1. Update Firestore
      if (db) {
        try {
          const docRef = doc(db, "case-studies", slug);
          await setDoc(docRef, { order: index }, { merge: true });
        } catch (err) {
          console.error(`Failed to update order in Firestore for ${slug}:`, err);
        }
      }

      // 2. Update local file backup
      try {
        const filePath = path.join(CMS_STORAGE_DIR, `${slug}.json`);
        let studyData: any = null;
        try {
          const content = await fs.readFile(filePath, "utf8");
          studyData = JSON.parse(content);
        } catch {
          // If no local file yet, fetch from existing store
          studyData = await getCaseStudy(slug);
        }

        if (studyData) {
          studyData.order = index;
          await fs.writeFile(filePath, JSON.stringify(studyData, null, 2), "utf8");
        }
      } catch (err) {
        console.error(`Failed to update local backup for ${slug}:`, err);
      }
    });

    await Promise.all(updatePromises);

    return NextResponse.json({ success: true, orderedSlugs });
  } catch (error: any) {
    console.error("Reorder case studies error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to reorder case studies" },
      { status: 500 }
    );
  }
}


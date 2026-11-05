import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { getCaseStudy } from "@/lib/cms-store";
import type { CaseStudy } from "@/types/case-study";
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
    const { updates } = await request.json();

    if (!Array.isArray(updates) || updates.length === 0) {
      return NextResponse.json(
        { error: "Invalid payload, required: updates array [{ slug, active?, clickable?, order? }]" },
        { status: 400 }
      );
    }

    await ensureDir();

    const savePromises = updates.map(async (item: { slug: string; active?: boolean; clickable?: boolean; order?: number }) => {
      const { slug, active, clickable, order } = item;
      if (!slug) return;

      const currentStudy = await getCaseStudy(slug);
      if (!currentStudy) return;

      const updatedStudy: CaseStudy = {
        ...currentStudy,
      };

      if (typeof active === "boolean") updatedStudy.active = active;
      if (typeof clickable === "boolean") updatedStudy.clickable = clickable;
      if (typeof order === "number") updatedStudy.order = order;

      // 1. Sync to Cloud Firestore
      if (db) {
        try {
          const docRef = doc(db, "case-studies", slug);
          const patch: any = {};
          if (typeof active === "boolean") patch.active = active;
          if (typeof clickable === "boolean") patch.clickable = clickable;
          if (typeof order === "number") patch.order = order;
          await setDoc(docRef, patch, { merge: true });
        } catch (fsErr) {
          console.error(`Firestore save-all-settings error for ${slug}:`, fsErr);
        }
      }

      // 2. Sync to local backup
      try {
        const filePath = path.join(CMS_STORAGE_DIR, `${slug}.json`);
        await fs.writeFile(filePath, JSON.stringify(updatedStudy, null, 2), "utf8");
      } catch (localErr) {
        console.warn(`Local save-all-settings write failed for ${slug}:`, localErr);
      }
    });

    await Promise.all(savePromises);

    return NextResponse.json({ success: true, count: updates.length });
  } catch (error: any) {
    console.error("Batch save settings error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to batch save settings" },
      { status: 500 }
    );
  }
}


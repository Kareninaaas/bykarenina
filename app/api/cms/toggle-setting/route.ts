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
    const { slug, field, value } = await request.json();
    if (!slug || (field !== "active" && field !== "clickable") || typeof value !== "boolean") {
      return NextResponse.json(
        { error: "Invalid payload, required: slug, field ('active' | 'clickable'), and boolean value" },
        { status: 400 }
      );
    }

    const currentStudy = await getCaseStudy(slug);
    if (!currentStudy) {
      return NextResponse.json({ error: "Case study not found" }, { status: 404 });
    }

    const updatedStudy: CaseStudy = {
      ...currentStudy,
      [field]: value,
    };

    // 1. Sync to Cloud Firestore
    try {
      const docRef = doc(db, "case-studies", slug);
      await setDoc(docRef, { [field]: value }, { merge: true });
    } catch (fsErr) {
      console.error("Firestore toggle-setting error:", fsErr);
    }

    // 2. Sync to local backup
    try {
      await ensureDir();
      const filePath = path.join(CMS_STORAGE_DIR, `${slug}.json`);
      await fs.writeFile(filePath, JSON.stringify(updatedStudy, null, 2), "utf8");
    } catch (localErr) {
      console.warn("Local toggle backup write failed:", localErr);
    }

    return NextResponse.json({ success: true, study: updatedStudy });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to toggle setting" },
      { status: 500 }
    );
  }
}


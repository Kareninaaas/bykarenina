import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { getCaseStudy } from "@/lib/cms-store";
import { db } from "@/lib/firebase";
import { doc, setDoc } from "firebase/firestore";
import type { CaseStudy } from "@/types/case-study";

const CMS_STORAGE_DIR = path.join(process.cwd(), "data", ".cms_store");

async function ensureDir() {
  try {
    await fs.mkdir(CMS_STORAGE_DIR, { recursive: true });
  } catch {}
}

export async function POST(request: Request) {
  try {
    const { slug, active } = await request.json();
    if (!slug || typeof active !== "boolean") {
      return NextResponse.json(
        { error: "Invalid payload, required: slug and active (boolean)" },
        { status: 400 }
      );
    }

    const currentStudy = await getCaseStudy(slug);
    if (!currentStudy) {
      return NextResponse.json({ error: "Case study not found" }, { status: 404 });
    }

    const updatedStudy: CaseStudy = {
      ...currentStudy,
      active,
    };

    if (db) {
      try {
        const docRef = doc(db, "case-studies", slug);
        await setDoc(docRef, { active }, { merge: true });
      } catch (firestoreErr) {
        console.error("Firestore toggle-active update error:", firestoreErr);
      }
    }

    await ensureDir();
    const filePath = path.join(CMS_STORAGE_DIR, `${slug}.json`);
    await fs.writeFile(filePath, JSON.stringify(updatedStudy, null, 2), "utf8");

    return NextResponse.json({ success: true, study: updatedStudy });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to toggle status" },
      { status: 500 }
    );
  }
}



import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { db } from "@/lib/firebase";
import { doc, setDoc, deleteDoc } from "firebase/firestore";
import { caseStudies as defaultCaseStudies } from "@/data/caseStudies";

const CMS_STORAGE_DIR = path.join(process.cwd(), "data", ".cms_store");

export async function POST(request: Request) {
  try {
    const { slug } = await request.json();
    if (!slug || typeof slug !== "string") {
      return NextResponse.json(
        { error: "Invalid payload, required: slug (string)" },
        { status: 400 }
      );
    }

    const isHardcodedDefault = Boolean(defaultCaseStudies[slug]);

    // 1. Handle Firestore
    if (db) {
      try {
        const docRef = doc(db, "case-studies", slug);
        if (isHardcodedDefault) {
          // If it's a default built-in case study, mark as deleted so it won't resurrect
          await setDoc(docRef, { deleted: true }, { merge: true });
        } else {
          // If it's a CMS-created document, delete it completely
          await deleteDoc(docRef);
        }
      } catch (firestoreErr) {
        console.error(`Firestore delete error for ${slug}:`, firestoreErr);
      }
    }

    // 2. Handle local JSON backup
    try {
      const filePath = path.join(CMS_STORAGE_DIR, `${slug}.json`);
      if (isHardcodedDefault) {
        let existingData: any = { slug };
        try {
          const content = await fs.readFile(filePath, "utf8");
          existingData = JSON.parse(content);
        } catch {}
        existingData.deleted = true;
        await fs.writeFile(filePath, JSON.stringify(existingData, null, 2), "utf8");
      } else {
        try {
          await fs.unlink(filePath);
        } catch {}
      }
    } catch (fsErr) {
      console.error(`Local file delete error for ${slug}:`, fsErr);
    }

    return NextResponse.json({ success: true, slug });
  } catch (error: any) {
    console.error("Delete case study API error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to delete case study" },
      { status: 500 }
    );
  }
}


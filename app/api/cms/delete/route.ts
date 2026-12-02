import { promises as fs } from "fs";
import path from "path";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { db } from "@/lib/firebase";
import {
  CMS_STORAGE_DIR,
  deleteLocalCmsBackup,
  writeLocalCmsBackup,
} from "@/lib/cms-media";
import { doc, setDoc, deleteDoc } from "firebase/firestore";
import { caseStudies as defaultCaseStudies } from "@/data/caseStudies";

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
    let firestoreSaved = false;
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
        firestoreSaved = true;
      } catch (firestoreErr) {
        console.error(`Firestore delete error for ${slug}:`, firestoreErr);
      }
    }

    if (!firestoreSaved && process.env.VERCEL === "1") {
      return NextResponse.json(
        { error: "Failed to delete case study in Firestore." },
        { status: 500 }
      );
    }

    // 2. Handle local JSON backup (skipped automatically on Vercel)
    if (isHardcodedDefault) {
      let existingData: any = { slug };
      try {
        const filePath = path.join(CMS_STORAGE_DIR, `${slug}.json`);
        const content = await fs.readFile(filePath, "utf8");
        existingData = JSON.parse(content);
      } catch {}
      existingData.deleted = true;
      await writeLocalCmsBackup(slug, existingData);
    } else {
      await deleteLocalCmsBackup(slug);
    }

    revalidatePath("/");
    revalidatePath(`/case-study/${slug}`);

    return NextResponse.json({ success: true, slug });
  } catch (error: any) {
    console.error("Delete case study API error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to delete case study" },
      { status: 500 }
    );
  }
}


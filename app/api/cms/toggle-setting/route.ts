import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getCaseStudy } from "@/lib/cms-store";
import { writeLocalCmsBackup } from "@/lib/cms-media";
import type { CaseStudy } from "@/types/case-study";
import { db } from "@/lib/firebase";
import { doc, setDoc } from "firebase/firestore";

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

    // 2. Sync to local backup (skipped automatically on Vercel)
    await writeLocalCmsBackup(slug, updatedStudy);

    revalidatePath("/");
    revalidatePath(`/case-study/${slug}`);

    return NextResponse.json({ success: true, study: updatedStudy });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to toggle setting" },
      { status: 500 }
    );
  }
}


import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getCaseStudy } from "@/lib/cms-store";
import { writeLocalCmsBackup } from "@/lib/cms-media";
import { db } from "@/lib/firebase";
import { doc, setDoc } from "firebase/firestore";
import type { CaseStudy } from "@/types/case-study";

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

    let firestoreSaved = false;
    if (db) {
      try {
        const docRef = doc(db, "case-studies", slug);
        await setDoc(docRef, { active }, { merge: true });
        firestoreSaved = true;
      } catch (firestoreErr) {
        console.error("Firestore toggle-active update error:", firestoreErr);
      }
    }

    const localSaved = await writeLocalCmsBackup(slug, updatedStudy);

    if (!firestoreSaved && !localSaved) {
      return NextResponse.json(
        { error: "Failed to update active status in Firestore or local backup." },
        { status: 500 }
      );
    }

    revalidatePath("/");
    revalidatePath(`/case-study/${slug}`);

    return NextResponse.json({ success: true, study: updatedStudy });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to toggle status" },
      { status: 500 }
    );
  }
}



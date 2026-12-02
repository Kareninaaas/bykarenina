import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getCaseStudy } from "@/lib/cms-store";
import { writeLocalCmsBackup } from "@/lib/cms-media";
import type { CaseStudy } from "@/types/case-study";
import { db } from "@/lib/firebase";
import { doc, setDoc } from "firebase/firestore";

export async function POST(request: Request) {
  try {
    const { updates } = await request.json();

    if (!Array.isArray(updates) || updates.length === 0) {
      return NextResponse.json(
        { error: "Invalid payload, required: updates array [{ slug, active?, clickable?, order? }]" },
        { status: 400 }
      );
    }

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

      // 2. Sync to local backup (skipped automatically on Vercel)
      await writeLocalCmsBackup(slug, updatedStudy);
    });

    await Promise.all(savePromises);

    revalidatePath("/");
    revalidatePath("/case-study/[slug]", "page");

    return NextResponse.json({ success: true, count: updates.length });
  } catch (error: any) {
    console.error("Batch save settings error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to batch save settings" },
      { status: 500 }
    );
  }
}


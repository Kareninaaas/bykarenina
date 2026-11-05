import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import type { CaseStudy } from "@/types/case-study";
import { db } from "@/lib/firebase";
import { doc, setDoc, getDoc } from "firebase/firestore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Directory to store local CMS changes backup
const CMS_STORAGE_DIR = path.join(process.cwd(), "data", ".cms_store");

async function ensureDir() {
  try {
    await fs.mkdir(CMS_STORAGE_DIR, { recursive: true });
  } catch {}
}

export async function POST(request: Request) {
  try {
    let rawText: string;
    try {
      rawText = await request.text();
    } catch (readErr: any) {
      console.error("Failed to read save request stream:", readErr);
      return NextResponse.json({ error: "Failed to read request body: " + readErr.message }, { status: 400 });
    }

    if (!rawText || rawText.trim() === "") {
      return NextResponse.json({ error: "Empty request payload" }, { status: 400 });
    }

    let study: CaseStudy;
    try {
      study = JSON.parse(rawText);
    } catch (parseErr: any) {
      console.error("JSON parse error on save payload:", parseErr);
      return NextResponse.json({ error: "Invalid JSON format: " + parseErr.message }, { status: 400 });
    }

    if (!study || !study.slug) {
      return NextResponse.json({ error: "Missing study slug in payload" }, { status: 400 });
    }

    // Sanitize slug to prevent path traversal
    const safeSlug = study.slug.toLowerCase().replace(/[^a-z0-9_-]/g, "");
    if (!safeSlug) {
      return NextResponse.json({ error: "Invalid slug name" }, { status: 400 });
    }

    // Preserve existing order or settings if not provided in the payload
    await ensureDir();
    const filePath = path.join(CMS_STORAGE_DIR, `${safeSlug}.json`);
    let existingLocal: any = {};
    try {
      const existingContent = await fs.readFile(filePath, "utf8");
      existingLocal = JSON.parse(existingContent);
    } catch {}

    const payloadToSave: CaseStudy = {
      ...existingLocal,
      ...study,
      // If the incoming payload does not have 'order', keep the current order
      order: typeof study.order === "number" ? study.order : existingLocal.order,
      // If the incoming payload does not have 'active', keep current active
      active: typeof study.active === "boolean" ? study.active : existingLocal.active,
      // If the incoming payload does not have 'clickable', keep current clickable
      clickable: typeof study.clickable === "boolean" ? study.clickable : existingLocal.clickable,
    };

    // 1. Primary Save: Cloud Firestore
    try {
      const docRef = doc(db, "case-studies", safeSlug);
      await setDoc(docRef, payloadToSave, { merge: true });
    } catch (fsErr) {
      console.error("Firestore save error:", fsErr);
    }

    // 2. Secondary Local Backup: .cms_store
    try {
      await fs.writeFile(filePath, JSON.stringify(payloadToSave, null, 2), "utf8");
    } catch (localErr) {
      console.warn("Local disk backup save skipped or failed:", localErr);
    }

    return NextResponse.json({ success: true, slug: safeSlug });
  } catch (error: any) {
    console.error("Save API unhandled error:", error);
    return NextResponse.json(
      { error: error?.message || "Internal server error while saving" },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug");
  if (!slug) {
    return NextResponse.json({ error: "Slug is required" }, { status: 400 });
  }

  // Use the unified getCaseStudy from cms-store which merges Firestore and local backup
  const { getCaseStudy } = await import("@/lib/cms-store");
  const study = await getCaseStudy(slug);
  if (study) {
    return NextResponse.json(study);
  }

  return NextResponse.json({ found: false }, { status: 404 });
}


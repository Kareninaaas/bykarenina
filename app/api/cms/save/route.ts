import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import type { CaseStudy } from "@/types/case-study";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Directory to store saved CMS changes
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

    await ensureDir();
    const filePath = path.join(CMS_STORAGE_DIR, `${safeSlug}.json`);
    await fs.writeFile(filePath, JSON.stringify(study, null, 2), "utf8");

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

  try {
    const filePath = path.join(CMS_STORAGE_DIR, `${slug}.json`);
    const content = await fs.readFile(filePath, "utf8");
    return NextResponse.json(JSON.parse(content));
  } catch {
    return NextResponse.json({ found: false }, { status: 404 });
  }
}


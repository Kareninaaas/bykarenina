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
    const study: CaseStudy = await request.json();
    if (!study || !study.slug) {
      return NextResponse.json({ error: "Invalid case study payload" }, { status: 400 });
    }

    await ensureDir();
    const filePath = path.join(CMS_STORAGE_DIR, `${study.slug}.json`);
    await fs.writeFile(filePath, JSON.stringify(study, null, 2), "utf8");

    return NextResponse.json({ success: true, slug: study.slug });
  } catch (error: any) {
    console.error("Save API error:", error);
    return NextResponse.json({ error: error.message || "Failed to save" }, { status: 500 });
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


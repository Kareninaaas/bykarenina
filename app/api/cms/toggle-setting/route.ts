import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { getCaseStudy } from "@/lib/cms-store";
import type { CaseStudy } from "@/types/case-study";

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

    const currentStudy = getCaseStudy(slug);
    if (!currentStudy) {
      return NextResponse.json({ error: "Case study not found" }, { status: 404 });
    }

    const updatedStudy: CaseStudy = {
      ...currentStudy,
      [field]: value,
    };

    await ensureDir();
    const filePath = path.join(CMS_STORAGE_DIR, `${slug}.json`);
    await fs.writeFile(filePath, JSON.stringify(updatedStudy, null, 2), "utf8");

    return NextResponse.json({ success: true, study: updatedStudy });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to toggle setting" },
      { status: 500 }
    );
  }
}


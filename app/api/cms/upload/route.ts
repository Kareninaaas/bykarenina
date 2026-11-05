import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";

const UPLOADS_DIR = path.join(process.cwd(), "public", "uploads");

// Set max duration and config for large body uploads (up to 25MB)
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function ensureDir() {
  try {
    await fs.mkdir(UPLOADS_DIR, { recursive: true });
  } catch {}
}

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get("content-type") || "";
    await ensureDir();

    // Support 1: Multipart form data (direct binary file streaming - handles large files efficiently)
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file") as File | null;
      if (!file) {
        return NextResponse.json({ error: "No file uploaded in form data" }, { status: 400 });
      }

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      const originalName = file.name || "media";
      const ext = path.extname(originalName).replace(".", "") || "png";
      const baseName = path.basename(originalName, path.extname(originalName))
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, "-")
        .slice(0, 40);

      const uniqueFileName = `${baseName}-${Date.now()}.${ext}`;
      const filePath = path.join(UPLOADS_DIR, uniqueFileName);

      await fs.writeFile(filePath, buffer);
      const publicUrl = `/uploads/${uniqueFileName}`;
      return NextResponse.json({ success: true, url: publicUrl });
    }

    // Support 2: JSON base64 body (for backward compatibility)
    const body = await request.json();
    const { imageBase64, filename } = body;

    if (!imageBase64) {
      return NextResponse.json({ error: "Missing imageBase64" }, { status: 400 });
    }

    // Remove data:image/...;base64, header if present
    const matches = imageBase64.match(/^data:image\/([A-Za-z-+\/]+);base64,(.+)$/);
    let buffer: Buffer;
    let ext = "png";

    if (matches && matches.length === 3) {
      ext = matches[1] === "jpeg" ? "jpg" : matches[1];
      buffer = Buffer.from(matches[2], "base64");
    } else {
      buffer = Buffer.from(imageBase64, "base64");
    }

    const safeName = (filename || "image")
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "-")
      .slice(0, 40);
    const uniqueFileName = `${safeName}-${Date.now()}.${ext}`;
    const filePath = path.join(UPLOADS_DIR, uniqueFileName);

    await fs.writeFile(filePath, buffer);

    const publicUrl = `/uploads/${uniqueFileName}`;
    return NextResponse.json({ success: true, url: publicUrl });
  } catch (error: any) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: error.message || "Upload failed" }, { status: 500 });
  }
}


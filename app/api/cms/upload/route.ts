import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import sharp from "sharp";

const UPLOADS_DIR = path.join(process.cwd(), "public", "uploads");
const MAX_FILE_SIZE = 1 * 1024 * 1024; // 1MB in bytes

// Set max duration and config for large body uploads (up to 25MB)
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function ensureDir() {
  try {
    await fs.mkdir(UPLOADS_DIR, { recursive: true });
  } catch {}
}

/**
 * Automatically compress image buffer to stay under 1MB (MAX_FILE_SIZE).
 * Preserves animation frames if it's an animated GIF.
 */
async function autoCompressImage(
  inputBuffer: Buffer,
  ext: string
): Promise<{ buffer: Buffer; ext: string }> {
  // If already under 1MB, no compression required
  if (inputBuffer.length <= MAX_FILE_SIZE) {
    return { buffer: inputBuffer, ext };
  }

  const normalizedExt = ext.toLowerCase();

  try {
    // 1. Animated GIF Compression
    if (normalizedExt === "gif") {
      let compressed = await sharp(inputBuffer, { animated: true })
        .gif({ colours: 128, effort: 7 })
        .toBuffer();

      if (compressed.length > MAX_FILE_SIZE) {
        // Resize dimensions proportionately if still over 1MB
        compressed = await sharp(inputBuffer, { animated: true })
          .resize({ width: 800, withoutEnlargement: true })
          .gif({ colours: 96, effort: 8 })
          .toBuffer();
      }
      return { buffer: compressed, ext: "gif" };
    }

    // 2. PNG Compression & WebP fallback if needed
    if (normalizedExt === "png") {
      let compressed = await sharp(inputBuffer)
        .resize({ width: 1920, withoutEnlargement: true })
        .png({ compressionLevel: 9, quality: 85 })
        .toBuffer();

      // If a large PNG is still > 1MB, optimize to high-quality WebP
      if (compressed.length > MAX_FILE_SIZE) {
        compressed = await sharp(inputBuffer)
          .resize({ width: 1800, withoutEnlargement: true })
          .webp({ quality: 80 })
          .toBuffer();
        return { buffer: compressed, ext: "webp" };
      }
      return { buffer: compressed, ext: "png" };
    }

    // 3. JPEG / JPG / WebP Compression
    let quality = 80;
    let compressed = await sharp(inputBuffer)
      .resize({ width: 1920, withoutEnlargement: true })
      .jpeg({ quality, mozjpeg: true })
      .toBuffer();

    while (compressed.length > MAX_FILE_SIZE && quality > 40) {
      quality -= 10;
      compressed = await sharp(inputBuffer)
        .resize({ width: 1600, withoutEnlargement: true })
        .jpeg({ quality, mozjpeg: true })
        .toBuffer();
    }

    return { buffer: compressed, ext: "jpg" };
  } catch (err) {
    console.warn("Auto-compression fallback to original buffer:", err);
    return { buffer: inputBuffer, ext };
  }
}

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get("content-type") || "";
    await ensureDir();

    let rawBuffer: Buffer;
    let originalExt = "png";
    let baseFileName = "media";

    // Support 1: Multipart form data (direct binary file streaming)
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file") as File | null;
      if (!file) {
        return NextResponse.json({ error: "No file uploaded in form data" }, { status: 400 });
      }

      const bytes = await file.arrayBuffer();
      rawBuffer = Buffer.from(bytes);

      const originalName = file.name || "media";
      originalExt = path.extname(originalName).replace(".", "") || "png";
      baseFileName = path.basename(originalName, path.extname(originalName))
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, "-")
        .slice(0, 40);
    } else {
      // Support 2: JSON base64 body (for backward compatibility)
      const body = await request.json();
      const { imageBase64, filename } = body;

      if (!imageBase64) {
        return NextResponse.json({ error: "Missing imageBase64" }, { status: 400 });
      }

      const matches = imageBase64.match(/^data:image\/([A-Za-z-+\/]+);base64,(.+)$/);
      if (matches && matches.length === 3) {
        originalExt = matches[1] === "jpeg" ? "jpg" : matches[1];
        rawBuffer = Buffer.from(matches[2], "base64");
      } else {
        rawBuffer = Buffer.from(imageBase64, "base64");
      }

      baseFileName = (filename || "image")
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, "-")
        .slice(0, 40);
    }

    // Auto compress if image exceeds 1MB limit
    const { buffer: finalBuffer, ext: finalExt } = await autoCompressImage(
      rawBuffer,
      originalExt
    );

    const uniqueFileName = `${baseFileName}-${Date.now()}.${finalExt}`;
    const filePath = path.join(UPLOADS_DIR, uniqueFileName);

    await fs.writeFile(filePath, finalBuffer);
    const publicUrl = `/uploads/${uniqueFileName}`;
    return NextResponse.json({ success: true, url: publicUrl });
  } catch (error: any) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: error.message || "Upload failed" }, { status: 500 });
  }
}


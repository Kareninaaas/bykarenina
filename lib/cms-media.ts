import { promises as fs } from "fs";
import path from "path";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { app } from "@/lib/firebase";

export const CMS_STORAGE_DIR = path.join(process.cwd(), "data", ".cms_store");
const UPLOADS_DIR = path.join(process.cwd(), "public", "uploads");
const IS_VERCEL = process.env.VERCEL === "1";

const MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

/**
 * Uploads an image buffer to Firebase Storage so CMS uploads work on Vercel's
 * read-only runtime filesystem. Falls back to public/uploads only in local dev.
 */
export async function uploadCmsMedia(
  buffer: Buffer,
  baseFileName: string,
  ext: string
): Promise<string> {
  const safeBase = baseFileName
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-")
    .slice(0, 40) || "media";
  const safeExt = ext.toLowerCase().replace(/[^a-z0-9]/g, "") || "png";
  const uniqueFileName = `${safeBase}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${safeExt}`;
  const contentType = MIME_BY_EXT[safeExt] || "application/octet-stream";

  try {
    const storage = getStorage(app);
    const storageRef = ref(storage, `uploads/${uniqueFileName}`);
    await uploadBytes(storageRef, new Uint8Array(buffer), {
      contentType,
      cacheControl: "public, max-age=31536000, immutable",
    });
    return await getDownloadURL(storageRef);
  } catch (storageErr: any) {
    if (IS_VERCEL) {
      throw new Error(
        `Firebase Storage upload failed on Vercel: ${storageErr?.message || storageErr}`
      );
    }

    console.warn("Firebase Storage upload failed locally, falling back to public/uploads:", storageErr);
    await fs.mkdir(UPLOADS_DIR, { recursive: true });
    await fs.writeFile(path.join(UPLOADS_DIR, uniqueFileName), buffer);
    return `/uploads/${uniqueFileName}`;
  }
}

/**
 * Writes a local JSON backup in development. Skipped on Vercel where runtime FS is read-only.
 */
export async function writeLocalCmsBackup(slug: string, data: unknown): Promise<boolean> {
  if (IS_VERCEL) return false;
  try {
    await fs.mkdir(CMS_STORAGE_DIR, { recursive: true });
    await fs.writeFile(
      path.join(CMS_STORAGE_DIR, `${slug}.json`),
      JSON.stringify(data, null, 2),
      "utf8"
    );
    return true;
  } catch (err) {
    console.warn(`Local CMS backup skipped for ${slug}:`, err);
    return false;
  }
}

/**
 * Deletes a local JSON backup in development. Skipped on Vercel where runtime FS is read-only.
 */
export async function deleteLocalCmsBackup(slug: string): Promise<void> {
  if (IS_VERCEL) return;
  try {
    await fs.unlink(path.join(CMS_STORAGE_DIR, `${slug}.json`));
  } catch {}
}

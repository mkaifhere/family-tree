"use server";

import { db, schema } from "@/db";
import { and, eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { assertPermission } from "@/lib/permissions";
import { revalidatePath } from "next/cache";
import { logAudit } from "./family";
import { nanoid } from "nanoid";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10MB
const MAX_VIDEO_BYTES = 200 * 1024 * 1024; // 200MB
const MAX_DOC_BYTES = 25 * 1024 * 1024; // 25MB
const ALLOWED_IMAGE = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const ALLOWED_VIDEO = ["video/mp4", "video/webm", "video/quicktime"];
const ALLOWED_DOC = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "text/plain"];

function classify(mime: string): "photo" | "video" | "document" | null {
  if (ALLOWED_IMAGE.includes(mime)) return "photo";
  if (ALLOWED_VIDEO.includes(mime)) return "video";
  if (ALLOWED_DOC.includes(mime)) return "document";
  return null;
}

async function storeFile(familyId: string, file: File, storedName: string): Promise<string> {
  // On Vercel, BLOB_READ_WRITE_TOKEN is set automatically once Blob storage is connected —
  // upload there since Vercel's servers don't keep local disk files between requests.
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import("@vercel/blob");
    const blob = await put(`${familyId}/${storedName}`, file, { access: "public" });
    return blob.url;
  }
  // Locally (no Blob token), just write to disk as before, served via our access-controlled route.
  const familyDir = path.join(process.cwd(), "storage", "media", familyId);
  await mkdir(familyDir, { recursive: true });
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(familyDir, storedName), buffer);
  return `/api/media/${familyId}/${storedName}`;
}

export async function uploadMediaAction(_prev: unknown, formData: FormData) {
  const user = await requireUser();
  const familyId = String(formData.get("familyId"));
  const file = formData.get("file") as File | null;
  const title = (formData.get("title") as string) || undefined;
  const description = (formData.get("description") as string) || undefined;
  const location = (formData.get("location") as string) || undefined;
  const albumId = (formData.get("albumId") as string) || undefined;
  const takenAt = (formData.get("takenAt") as string) || undefined;

  if (!file || file.size === 0) return { error: "Please choose a file to upload." };

  await assertPermission(user.id, familyId, "media.upload");

  const type = classify(file.type);
  if (!type) return { error: `Unsupported file type: ${file.type}` };

  const maxBytes = type === "photo" ? MAX_IMAGE_BYTES : type === "video" ? MAX_VIDEO_BYTES : MAX_DOC_BYTES;
  if (file.size > maxBytes) return { error: `File exceeds the ${Math.round(maxBytes / (1024 * 1024))}MB limit for ${type}s.` };

  const ext = path.extname(file.name) || "";
  const storedName = `${nanoid(16)}${ext}`;
  const url = await storeFile(familyId, file, storedName);

  const [record] = await db
    .insert(schema.media)
    .values({
      familyId,
      albumId: albumId || null,
      type,
      url,
      fileName: file.name,
      fileSizeBytes: file.size,
      mimeType: file.type,
      title,
      description,
      location,
      takenAt,
      uploadedById: user.id,
    })
    .returning();

  await logAudit(familyId, user.id, "media.upload", "media", record.id, { fileName: file.name });
  revalidatePath(`/families/${familyId}/media`);
  return { error: undefined, mediaId: record.id };
}

export async function deleteMediaAction(familyId: string, mediaId: string) {
  const user = await requireUser();
  await assertPermission(user.id, familyId, "media.delete");
  await db.delete(schema.media).where(and(eq(schema.media.id, mediaId), eq(schema.media.familyId, familyId)));
  await logAudit(familyId, user.id, "media.delete", "media", mediaId);
  revalidatePath(`/families/${familyId}/media`);
}

export async function createAlbumAction(_prev: unknown, formData: FormData) {
  const user = await requireUser();
  const familyId = String(formData.get("familyId"));
  const title = String(formData.get("title") || "").trim();
  if (!title) return { error: "Album title is required." };

  await assertPermission(user.id, familyId, "media.upload");

  const [album] = await db.insert(schema.albums).values({ familyId, title, createdById: user.id }).returning();
  revalidatePath(`/families/${familyId}/media`);
  return { error: undefined, albumId: album.id };
}

export async function tagMemberInMediaAction(familyId: string, mediaId: string, memberId: string) {
  const user = await requireUser();
  await assertPermission(user.id, familyId, "media.upload");
  await db.insert(schema.mediaTags).values({ mediaId, memberId }).onConflictDoNothing();
  revalidatePath(`/families/${familyId}/media`);
}

export async function addCommentAction(familyId: string, mediaId: string, body: string) {
  const user = await requireUser();
  await assertPermission(user.id, familyId, "media.upload"); // any active member can comment
  if (!body.trim()) return { error: "Comment cannot be empty." };
  await db.insert(schema.comments).values({ familyId, mediaId, authorId: user.id, body: body.trim() });
  revalidatePath(`/families/${familyId}/media`);
  return { error: undefined };
}

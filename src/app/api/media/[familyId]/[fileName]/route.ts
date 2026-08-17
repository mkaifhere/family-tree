import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getMembership } from "@/lib/permissions";
import { readFile } from "fs/promises";
import path from "path";
import { db, schema } from "@/db";
import { eq } from "drizzle-orm";

export async function GET(req: NextRequest, { params }: { params: Promise<{ familyId: string; fileName: string }> }) {
  const { familyId, fileName } = await params;

  const user = await getCurrentUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  const membership = await getMembership(user.id, familyId);
  if (!membership) return new NextResponse("Forbidden", { status: 403 });

  // prevent path traversal
  const safeName = path.basename(fileName);
  const filePath = path.join(process.cwd(), "storage", "media", familyId, safeName);

  const record = await db.query.media.findFirst({ where: eq(schema.media.url, `/api/media/${familyId}/${safeName}`) });
  if (!record) return new NextResponse("Not found", { status: 404 });

  try {
    const buffer = await readFile(filePath);
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": record.mimeType,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}

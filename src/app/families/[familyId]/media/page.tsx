import { db, schema } from "@/db";
import { eq, desc } from "drizzle-orm";
import { UploadMediaPanel } from "@/components/upload-media-panel";

export default async function MediaPage({ params }: { params: Promise<{ familyId: string }> }) {
  const { familyId } = await params;
  const [media, albums, members] = await Promise.all([
    db.query.media.findMany({ where: eq(schema.media.familyId, familyId), orderBy: desc(schema.media.createdAt) }),
    db.query.albums.findMany({ where: eq(schema.albums.familyId, familyId) }),
    db.query.familyMembers.findMany({ where: eq(schema.familyMembers.familyId, familyId) }),
  ]);
  const albumTitle = new Map(albums.map((a) => [a.id, a.title]));

  return (
    <div className="px-6 py-10 sm:px-10">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-medium text-ink">Media & memories</h1>
        <UploadMediaPanel familyId={familyId} albums={albums} members={members} />
      </div>

      {media.length === 0 ? (
        <p className="mt-10 text-sm text-ink/50">No photos, videos, or documents uploaded yet. Start your family's shared gallery.</p>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {media.map((m) => (
            <figure key={m.id} className="paper-card overflow-hidden">
              <div className="aspect-square bg-line">
                {m.type === "photo" && <img src={m.url} alt={m.title ?? m.fileName} className="h-full w-full object-cover" />}
                {m.type === "video" && <video src={m.url} controls className="h-full w-full object-cover" />}
                {m.type === "document" && (
                  <a href={m.url} target="_blank" className="flex h-full w-full items-center justify-center text-3xl text-ink/40">📄</a>
                )}
              </div>
              <figcaption className="p-2.5">
                <p className="truncate text-xs font-medium text-ink">{m.title || m.fileName}</p>
                {m.albumId && <p className="truncate text-[11px] text-ink/40">{albumTitle.get(m.albumId)}</p>}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}

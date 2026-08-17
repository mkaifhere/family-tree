"use client";
import { useActionState } from "react";
import { uploadMediaAction, createAlbumAction } from "@/lib/actions/media";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Album = { id: string; title: string };
type Member = { id: string; firstName: string; lastName: string | null };

export function UploadMediaForm({ familyId, albums, members, onDone }: { familyId: string; albums: Album[]; members: Member[]; onDone?: () => void }) {
  const router = useRouter();
  const [fileName, setFileName] = useState<string | null>(null);
  const [state, formAction, pending] = useActionState(async (prev: unknown, fd: FormData) => {
    const res = await uploadMediaAction(prev, fd);
    if (!res?.error) { router.refresh(); onDone?.(); }
    return res;
  }, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="familyId" value={familyId} />
      <Field label="File" htmlFor="file" hint="Images up to 10MB, videos up to 200MB, documents up to 25MB">
        <input
          id="file" name="file" type="file" required
          accept="image/*,video/mp4,video/webm,video/quicktime,application/pdf,.doc,.docx,.txt"
          onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
          className="w-full rounded-md border border-line bg-white px-3 py-2 text-sm"
        />
        {fileName && <span className="text-xs text-ink/50">Selected: {fileName}</span>}
      </Field>
      <Field label="Title" htmlFor="title"><Input id="title" name="title" /></Field>
      <Field label="Description" htmlFor="description"><Textarea id="description" name="description" rows={2} /></Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Date taken" htmlFor="takenAt"><Input id="takenAt" name="takenAt" type="date" /></Field>
        <Field label="Location" htmlFor="location"><Input id="location" name="location" /></Field>
      </div>
      {albums.length > 0 && (
        <Field label="Album" htmlFor="albumId">
          <Select id="albumId" name="albumId" defaultValue="">
            <option value="">No album</option>
            {albums.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
          </Select>
        </Field>
      )}

      {state?.error && <p className="text-sm text-danger" role="alert">{state.error}</p>}
      <Button type="submit" disabled={pending}>{pending ? "Uploading…" : "Upload"}</Button>
    </form>
  );
}

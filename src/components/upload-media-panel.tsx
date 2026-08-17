"use client";
import { Panel } from "@/components/panel";
import { UploadMediaForm } from "@/components/upload-media-form";
import { Button } from "@/components/ui/button";

type Album = { id: string; title: string };
type Member = { id: string; firstName: string; lastName: string | null };

export function UploadMediaPanel({ familyId, albums, members }: { familyId: string; albums: Album[]; members: Member[] }) {
  return (
    <Panel title="Upload a memory" trigger={<Button>+ Upload</Button>}>
      {(close) => <UploadMediaForm familyId={familyId} albums={albums} members={members} onDone={close} />}
    </Panel>
  );
}

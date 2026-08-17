import { db, schema } from "@/db";
import { eq } from "drizzle-orm";
import { UpdateFamilyForm } from "@/components/update-family-form";

export default async function SettingsPage({ params }: { params: Promise<{ familyId: string }> }) {
  const { familyId } = await params;
  const family = await db.query.families.findFirst({ where: eq(schema.families.id, familyId) });
  if (!family) return null;

  return (
    <div className="px-6 py-10 sm:px-10">
      <h1 className="font-display text-3xl font-medium text-ink">Family settings</h1>
      <div className="mt-8 max-w-md paper-card p-5">
        <UpdateFamilyForm family={family} />
      </div>
    </div>
  );
}

import { FavoritesGrid } from "@/components/dashboard/favorites-grid";
import { PageHeader } from "@/components/ui/display";
import { privatePage } from "@/lib/metadata";
import { requireUser } from "@/server/auth";
import { getCatalog } from "@/server/content";
import { getFavoriteIds } from "@/server/user-data";

export const metadata = privatePage("Favorites");

export default async function FavoritesPage() {
  const user = await requireUser("/favorites");
  const [ids, catalog] = await Promise.all([getFavoriteIds(user.uid), getCatalog()]);
  const byId = new Map(catalog.map((m) => [m.id, m]));
  return (
    <>
      <PageHeader title="Favorites">Sessions you&apos;ve saved, newest first.</PageHeader>
      <div className="mt-8">
        <FavoritesGrid meditations={ids.flatMap((id) => byId.get(id) ?? [])} />
      </div>
    </>
  );
}

import { CategoryManager } from "@/components/admin/category-manager";
import { privatePage } from "@/lib/metadata";
import { getFormOptions } from "@/server/admin";
import { requireAdmin } from "@/server/auth";

export const metadata = privatePage("Manage categories");

export default async function AdminCategoriesPage() {
  await requireAdmin();
  const { categories } = await getFormOptions();
  return <CategoryManager categories={categories} />;
}

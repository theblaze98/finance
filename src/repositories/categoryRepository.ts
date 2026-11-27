import { getDatabase } from '@/database/connection';
import type { DbTransaction } from '@/database/types';
import type { Category, CategoryKind, CategoryRow } from '@/types/finance';

function mapCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    kind: row.kind,
    icon: row.icon,
    color: row.color,
    isSystem: row.is_system === 1,
    createdAt: row.created_at,
  };
}

export async function listCategories(ctx?: DbTransaction): Promise<Category[]> {
  const db = ctx ?? (await getDatabase());
  const rows = await db.query<CategoryRow>(
    'SELECT * FROM categories ORDER BY kind ASC, name ASC',
  );
  return rows.map(mapCategory);
}

export async function listCategoriesByKind(
  kind: CategoryKind,
  ctx?: DbTransaction,
): Promise<Category[]> {
  const db = ctx ?? (await getDatabase());
  const rows = await db.query<CategoryRow>(
    'SELECT * FROM categories WHERE kind = ? ORDER BY name ASC',
    [kind],
  );
  return rows.map(mapCategory);
}

export async function insertCategory(category: Category, ctx?: DbTransaction): Promise<void> {
  const db = ctx ?? (await getDatabase());
  await db.execute(
    `INSERT INTO categories (id, name, kind, icon, color, is_system, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      category.id,
      category.name,
      category.kind,
      category.icon,
      category.color,
      category.isSystem ? 1 : 0,
      category.createdAt,
    ],
  );
}

export async function updateCategory(category: Category, ctx?: DbTransaction): Promise<void> {
  const db = ctx ?? (await getDatabase());
  await db.execute(
    'UPDATE categories SET name = ?, icon = ?, color = ? WHERE id = ?',
    [category.name, category.icon, category.color, category.id],
  );
}

export async function deleteCategory(id: string, ctx?: DbTransaction): Promise<void> {
  const db = ctx ?? (await getDatabase());
  await db.execute('DELETE FROM categories WHERE id = ?', [id]);
}

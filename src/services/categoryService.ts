import { getDatabase } from '@/database/connection';
import {
  deleteCategory,
  insertCategory,
  listCategories as listCategoryRows,
  updateCategory,
} from '@/repositories/categoryRepository';
import { categoryInputSchema, type CategoryInput } from '@/schemas/finance';
import type { Category } from '@/types/finance';
import { newId } from '@/utils/id';
import { nowIso } from '@/utils/dates';

export async function listCategories(): Promise<Category[]> {
  return listCategoryRows();
}

export async function createCategory(input: CategoryInput): Promise<Category> {
  const data = categoryInputSchema.parse(input);
  const category: Category = {
    id: newId(),
    name: data.name,
    kind: data.kind,
    icon: data.icon,
    color: data.color,
    isSystem: false,
    createdAt: nowIso(),
  };
  await insertCategory(category);
  return category;
}

export async function editCategory(id: string, input: CategoryInput): Promise<void> {
  const data = categoryInputSchema.parse(input);
  const database = await getDatabase();
  await database.transaction(async (tx) => {
    const rows = await tx.query<{ id: string; is_system: number; kind: string }>(
      'SELECT id, is_system, kind FROM categories WHERE id = ?',
      [id],
    );
    const current = rows[0];
    if (!current) throw new Error('La categoría no existe');
    if (current.kind !== data.kind) throw new Error('No se puede cambiar el tipo de una categoría');
    await updateCategory(
      {
        id,
        name: data.name,
        kind: data.kind,
        icon: data.icon,
        color: data.color,
        isSystem: current.is_system === 1,
        createdAt: nowIso(),
      },
      tx,
    );
  });
}

export async function removeCategory(id: string): Promise<void> {
  const database = await getDatabase();
  await database.transaction(async (tx) => {
    const rows = await tx.query<{ is_system: number }>(
      'SELECT is_system FROM categories WHERE id = ?',
      [id],
    );
    if (rows[0]?.is_system === 1) throw new Error('Las categorías predeterminadas no se pueden eliminar');
    const usage = await tx.query<{ count: number }>(
      'SELECT COUNT(*) AS count FROM transactions WHERE category_id = ?',
      [id],
    );
    if ((usage[0]?.count ?? 0) > 0) {
      throw new Error('La categoría tiene movimientos asociados');
    }
    await deleteCategory(id, tx);
  });
}

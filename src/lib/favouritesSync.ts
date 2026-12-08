// Favourites kept in the account (spec 5.6): moving the phone's old favourites
// over, and saving changes with an undo when the server refuses.
// Storage and server are passed in, so this runs under `node --test`.

import type { MealSummary } from '../services/mealdb.ts';

/** Global key used before favourites moved to the account. */
export const LEGACY_FAVOURITES_KEY = '@speedymeal_favourites';

const MIGRATION_FAILED = 'Não foi possível guardar os favoritos na conta. Tenta de novo mais tarde.';

const SAVE_FAILED = 'Não foi possível guardar. Verifica a ligação e tenta de novo.';

type ServerError = { message: string } | null;

export interface KeyValueStorage {
  getItem(key: string): Promise<string | null>;
  removeItem(key: string): Promise<void>;
}

export async function migrateLegacyFavourites(
  storage: KeyValueStorage,
  upload: (meals: MealSummary[]) => Promise<{ error: ServerError }>,
): Promise<string | null> {
  const raw = await storage.getItem(LEGACY_FAVOURITES_KEY);
  if (raw === null) return null;
  let meals: MealSummary[];
  try {
    meals = JSON.parse(raw);
    if (!Array.isArray(meals)) throw new Error('not a list');
  } catch {
    // Left in place: deleting it could lose favourites a later version can read.
    return MIGRATION_FAILED;
  }
  if (meals.length > 0) {
    const { error } = await upload(meals);
    if (error) return MIGRATION_FAILED;
  }
  // Deleted only after the account has them, so nothing is lost (spec 5.6).
  await storage.removeItem(LEGACY_FAVOURITES_KEY);
  return null;
}

export interface FavouriteChange {
  tipo: 'adicionar' | 'remover';
  meal: MealSummary;
}

type ListUpdate = (fn: (list: MealSummary[]) => MealSummary[]) => void;

export async function saveFavouriteChange(
  change: FavouriteChange,
  update: ListUpdate,
  save: (change: FavouriteChange) => Promise<{ error: ServerError }>,
): Promise<string | null> {
  const { tipo, meal } = change;
  const id = meal.idMeal;
  const without = (list: MealSummary[]) => list.filter((m) => m.idMeal !== id);
  let position = -1;

  // Shown at once; the server answer only matters if it refuses (spec 5.6).
  update((list) => {
    if (tipo === 'adicionar') return list.some((m) => m.idMeal === id) ? list : [...list, meal];
    position = list.findIndex((m) => m.idMeal === id);
    return without(list);
  });

  const { error } = await save(change);
  if (!error) return null;

  // Undo only this change, so changes made meanwhile stay as they are.
  update((list) => {
    if (tipo === 'adicionar') return without(list);
    if (list.some((m) => m.idMeal === id)) return list;
    const at = position < 0 ? list.length : Math.min(position, list.length);
    return [...list.slice(0, at), meal, ...list.slice(at)];
  });
  return SAVE_FAILED;
}

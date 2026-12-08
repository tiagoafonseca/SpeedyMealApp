// Favourites in the account (spec 5.6): the `favoritos` table and a local copy per account.
// The Supabase client and storage are passed in, so this runs under `node --test`.

import type { SupabaseClient } from '@supabase/supabase-js';
import type { MealSummary } from '../services/mealdb.ts';
import { LEGACY_FAVOURITES_KEY, migrateLegacyFavourites, type FavouriteChange, type KeyValueStorage } from './favouritesSync.ts';

type ServerError = { message: string } | null;

export interface FavouritesServer {
  list(): Promise<{ data: MealSummary[] | null; error: ServerError }>;
  upload(meals: MealSummary[]): Promise<{ error: ServerError }>;
  save(change: FavouriteChange): Promise<{ error: ServerError }>;
}

export interface FavouritesStorage extends KeyValueStorage {
  setItem(key: string, value: string): Promise<void>;
}

/** Local copy of one account's favourites; deleted when that account signs out. */
export function favouritesKey(userId: string): string {
  return `${LEGACY_FAVOURITES_KEY}:${userId}`;
}

function parseList(raw: string | null): MealSummary[] | null {
  if (raw === null) return null;
  try {
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : null;
  } catch {
    return null;
  }
}

/**
 * Shows the local copy at once, moves the phone's old favourites to the account,
 * then shows (and keeps) the account list. Without network the local copy stays.
 * Returns a message for the user, or null.
 */
export async function refreshFavourites(options: {
  userId: string;
  storage: FavouritesStorage;
  server: FavouritesServer;
  show: (list: MealSummary[]) => void;
}): Promise<string | null> {
  const { userId, storage, server, show } = options;
  const key = favouritesKey(userId);

  const local = parseList(await storage.getItem(key));
  if (local) show(local);

  const message = await migrateLegacyFavourites(storage, server.upload);

  const { data, error } = await server.list();
  if (!error && data) {
    show(data);
    await storage.setItem(key, JSON.stringify(data));
  }
  return message;
}

interface FavoritoRow {
  id_meal: string;
  nome: string;
  imagem: string;
  categoria: string | null;
}

function toMeal(row: FavoritoRow): MealSummary {
  const meal: MealSummary = { idMeal: row.id_meal, strMeal: row.nome, strMealThumb: row.imagem };
  if (row.categoria) meal.strCategory = row.categoria;
  return meal;
}

function toRow(userId: string, meal: MealSummary) {
  return {
    user_id: userId,
    id_meal: meal.idMeal,
    nome: meal.strMeal,
    imagem: meal.strMealThumb,
    categoria: meal.strCategory ?? null,
  };
}

// Adding is idempotent: a favourite the account already has keeps its date and place.
const ADD = { onConflict: 'user_id,id_meal', ignoreDuplicates: true };

export function createFavouritesServer(client: Pick<SupabaseClient, 'from'>, userId: string): FavouritesServer {
  const table = () => client.from('favoritos');
  return {
    async list() {
      const { data, error } = await table()
        .select('id_meal, nome, imagem, categoria')
        .order('criado_em', { ascending: true });
      return { data: data ? (data as FavoritoRow[]).map(toMeal) : null, error };
    },
    async upload(meals) {
      const { error } = await table().upsert(meals.map((meal) => toRow(userId, meal)), ADD);
      return { error };
    },
    async save({ tipo, meal }) {
      const { error } =
        tipo === 'adicionar'
          ? await table().upsert([toRow(userId, meal)], ADD)
          : await table().delete().eq('user_id', userId).eq('id_meal', meal.idMeal);
      return { error };
    },
  };
}

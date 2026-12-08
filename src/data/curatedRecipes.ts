// Curated recipe metadata (spec 5.1, 5.7). Only entries the author marked
// `revisto: true` count; every other recipe shows without time or storage info.
// In development, EXPO_PUBLIC_MOSTRAR_RASCUNHOS=1 (in .env.local, which git ignores) also shows the drafts,
// so Rápidas and the Speedy chip can be tried before the review.

import { curate, type RecipeMeta } from '../lib/recipeMeta.ts';
import receitas from './receitas.json';

const rascunhos = __DEV__ && process.env.EXPO_PUBLIC_MOSTRAR_RASCUNHOS === '1';

// JSON infers plain strings; test/receitasData.test.mjs checks the values against RecipeMeta.
export const curatedRecipes = curate(receitas as RecipeMeta[], { rascunhos });

export function getRecipeMeta(idMeal: string): RecipeMeta | undefined {
  return curatedRecipes.get(idMeal);
}

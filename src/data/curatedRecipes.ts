// Curated recipe metadata (spec 5.1, 5.7). Only entries the author marked
// `revisto: true` count; every other recipe shows without time or storage info.

import { curate, type RecipeMeta } from '../lib/recipeMeta.ts';
import receitas from './receitas.json';

// JSON infers plain strings; test/receitasData.test.mjs checks the values against RecipeMeta.
export const curatedRecipes = curate(receitas as RecipeMeta[]);

export function getRecipeMeta(idMeal: string): RecipeMeta | undefined {
  return curatedRecipes.get(idMeal);
}

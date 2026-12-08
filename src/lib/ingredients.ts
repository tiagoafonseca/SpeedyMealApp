// Curated ingredient dictionary (spec 5.1, 5.4): PT-PT name and shopping category
// for each TheMealDB ingredient. Pure module, runs under `node --test`.

import { ingredientKey } from './quantities.ts';

export type Categoria = 'talho' | 'peixe' | 'frescos' | 'laticinios' | 'mercearia' | 'outros';

export interface IngredientInfo {
  nome: string;
  categoria: Categoria;
}

export function createIngredientLookup(
  dictionary: Record<string, IngredientInfo>,
): (name: string) => IngredientInfo {
  const byKey = new Map(Object.entries(dictionary).map(([name, info]) => [ingredientKey(name), info]));
  // Unknown ingredients stay in English rather than get a guessed translation.
  return (name) => byKey.get(ingredientKey(name)) ?? { nome: name.trim(), categoria: 'outros' };
}

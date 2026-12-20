// From the week's plan to the recipes the shopping list is built from (spec 5.2).
// The API call is passed in, so this runs under `node --test`.

import { getIngredients, type Meal } from '../services/mealdb.ts';
import type { PlanEntry } from './plan.ts';
import type { PlannedRecipe } from './shoppingList.ts';

type GetMeal = (idMeal: string) => Promise<Meal | null>;

/** Asks for each recipe once; failures and recipes not found are asked again. */
export function createMealCache(getMeal: GetMeal): GetMeal {
  const meals = new Map<string, Promise<Meal | null>>();
  return (idMeal) => {
    const known = meals.get(idMeal);
    if (known) return known;
    const asking = getMeal(idMeal).then(
      (meal) => {
        if (!meal) meals.delete(idMeal);
        return meal;
      },
      (error) => {
        meals.delete(idMeal);
        throw error;
      },
    );
    meals.set(idMeal, asking);
    return asking;
  };
}

/**
 * The recipes of the plan with their ingredients. `emFalta` names the ones the
 * API no longer has. A network failure rejects: a shorter list would look complete.
 */
export async function loadPlannedRecipes(
  entries: PlanEntry[],
  getMeal: GetMeal,
  porcoesBase: (idMeal: string) => number | null,
): Promise<{ recipes: PlannedRecipe[]; emFalta: string[] }> {
  const meals = await Promise.all(entries.map((e) => getMeal(e.idMeal)));
  const recipes: PlannedRecipe[] = [];
  const emFalta: string[] = [];
  entries.forEach(({ idMeal, nome, porcoes }, i) => {
    const meal = meals[i];
    if (meal) recipes.push({ ingredients: getIngredients(meal), porcoes, porcoesBase: porcoesBase(idMeal) });
    else emFalta.push(nome);
  });
  return { recipes, emFalta };
}

// The weekly plan (spec 5.1, 5.2): one recipe per day and meal.
// Pure module: no React Native imports, so it runs under `node --test`.

import type { MealSummary } from '../services/mealdb.ts';
import type { PlannedMeal, Refeicao } from './notificationPlan.ts';
import { filterRecipes, sortForMealPrep, type RecipeMeta } from './recipeMeta.ts';
import { localDate } from './week.ts';

export type { Refeicao };

/** `porcoes` is null for recipes without curated meta (spec 5.3). */
export interface PlanEntry extends PlannedMeal {
  idMeal: string;
  imagem: string;
}

export type PlanChange =
  | { tipo: 'definir'; entrada: PlanEntry }
  | { tipo: 'remover'; data: string; refeicao: Refeicao };

export const REFEICOES: { refeicao: Refeicao; nome: string }[] = [
  { refeicao: 'almoco', nome: 'Almoço' },
  { refeicao: 'jantar', nome: 'Jantar' },
];

export function refeicaoNome(refeicao: Refeicao): string {
  return REFEICOES.find((r) => r.refeicao === refeicao)!.nome;
}

export function entryAt(plan: PlanEntry[], data: string, refeicao: Refeicao): PlanEntry | undefined {
  return plan.find((e) => e.data === data && e.refeicao === refeicao);
}

export function applyPlanChange(plan: PlanEntry[], change: PlanChange): PlanEntry[] {
  const { data, refeicao } = change.tipo === 'definir' ? change.entrada : change;
  const others = plan.filter((e) => e.data !== data || e.refeicao !== refeicao);
  return change.tipo === 'definir' ? [...others, change.entrada] : others;
}

/**
 * What the recipe picker lists: the search results (`found`), or favourites and
 * curated recipes before any search. Good-for-meal-prep ones come first, and
 * none is dropped for not being so.
 */
export function pickerRecipes({ found, favourites, curated, speedy }: {
  found: MealSummary[] | null;
  favourites: MealSummary[];
  curated: Map<string, RecipeMeta>;
  speedy: boolean;
}): MealSummary[] {
  let list = found;
  if (list === null) {
    const saved = new Set(favourites.map((m) => m.idMeal));
    const others = [...curated.values()].filter((m) => !saved.has(m.idMeal));
    list = [
      ...favourites,
      ...others.map((m) => ({ idMeal: m.idMeal, strMeal: m.nome, strMealThumb: m.imagem })),
    ];
  }
  return sortForMealPrep(filterRecipes(list, curated, { speedy }), curated);
}

// Hour after which planning today's meal no longer makes sense.
const MEAL_OVER: Record<Refeicao, number> = { almoco: 15, jantar: 22 };

export interface Slot {
  data: string;
  refeicao: Refeicao;
}

/** Slot suggested when adding a recipe: the first free one in `days` still to come. */
export function firstFreeSlot(plan: PlanEntry[], days: string[], now: Date): Slot {
  const today = localDate(now);
  const slots = days
    .flatMap((data) => REFEICOES.map(({ refeicao }) => ({ data, refeicao })))
    .filter(({ data, refeicao }) => data !== today || now.getHours() < MEAL_OVER[refeicao]);
  return slots.find((s) => !entryAt(plan, s.data, s.refeicao)) ?? slots[0] ?? { data: days[0], refeicao: 'jantar' };
}

// The Rápidas tab and the Speedy feed (spec 5.2): curated recipes of at most
// SPEEDY_MAX_MIN minutes, built from the curated snapshot without API calls.
// Pure module: no React Native imports, so it runs under `node --test`.

import { filterRecipes, SPEEDY_MAX_MIN, TAGS, type Filtros, type RecipeMeta } from './recipeMeta.ts';

/** Curated recipes of at most 20 minutes, quickest first, then by name. */
export function speedyList(curated: Map<string, RecipeMeta>): RecipeMeta[] {
  return [...curated.values()]
    .filter((m) => m.tempoMin <= SPEEDY_MAX_MIN)
    .sort((a, b) => a.tempoMin - b.tempoMin || a.nome.localeCompare(b.nome));
}

/** Tags used by the list, in the order of TAGS, so the filter shows only useful chips. */
export function availableTags(list: RecipeMeta[]): string[] {
  const used = new Set(list.flatMap((m) => m.tags));
  return TAGS.filter((tag) => used.has(tag));
}

/**
 * What Rápidas shows. `matchIds` are the ids an API search returned, in ranked
 * order, or null when there is no search; the filters then narrow the result.
 */
export function rapidasView(list: RecipeMeta[], filtros: Filtros, matchIds: string[] | null): RecipeMeta[] {
  const byId = new Map(list.map((m) => [m.idMeal, m]));
  const found = matchIds === null
    ? list
    : matchIds.flatMap((id) => byId.get(id) ?? []);
  return filterRecipes(found, byId, filtros);
}

export interface SpeedySummary {
  idMeal: string;
  strMeal: string;
  strMealThumb: string;
}

/** The Rápidas list as API-like summaries, for the Home feed with the Speedy chip on. */
export function speedyFeed(curated: Map<string, RecipeMeta>): SpeedySummary[] {
  return speedyList(curated).map((m) => ({ idMeal: m.idMeal, strMeal: m.nome, strMealThumb: m.imagem }));
}

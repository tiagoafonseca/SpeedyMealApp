// Portuguese search (spec 5.2): each term becomes TheMealDB requests by name,
// ingredient, category or cuisine; recipes matching more terms come first.
// Shared by the Home search and the Rápidas tab.

import { getSearchVocabulary } from '../data/searchVocabulary';
import { parseQuery, runSearch } from '../lib/ptSearch';
import { createSearchApi } from '../lib/searchApi';
import {
  MealSummary,
  getMealsByArea,
  getMealsByCategory,
  getMealsByIngredient,
  searchMeals,
} from './mealdb';

const searchApi = createSearchApi({ searchMeals, getMealsByIngredient, getMealsByCategory, getMealsByArea });

export function searchRecipes(query: string): Promise<MealSummary[]> {
  return runSearch(parseQuery(query, getSearchVocabulary()), searchApi);
}

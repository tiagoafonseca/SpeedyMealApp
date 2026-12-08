import type { MealSummary } from '../services/mealdb.ts';
import type { Consulta } from './ptSearch.ts';

export interface MealDbSearchServices {
  searchMeals(query: string): Promise<MealSummary[]>;
  getMealsByIngredient(ingredient: string): Promise<MealSummary[]>;
  getMealsByCategory(category: string): Promise<MealSummary[]>;
  getMealsByArea(area: string): Promise<MealSummary[]>;
}

export function createSearchApi(services: MealDbSearchServices): (consulta: Consulta) => Promise<MealSummary[]> {
  return async ({ tipo, en }) => {
    switch (tipo) {
      case 'nome':
        return services.searchMeals(en);
      case 'ingrediente':
        return services.getMealsByIngredient(en);
      case 'categoria':
        return (await services.getMealsByCategory(en)).map((meal) => ({ ...meal, strCategory: en }));
      case 'area':
        return services.getMealsByArea(en);
    }
  };
}

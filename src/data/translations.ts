// PT-PT names for what TheMealDB writes in English (spec 5.1, 5.4).

import { createIngredientLookup, type IngredientInfo } from '../lib/ingredients.ts';
import { displayName } from '../lib/recipeLabels.ts';
import categorias from './categorias.json';
import cozinhas from './cozinhas.json';
import ingredientes from './ingredientes.json';

/** Ingredient name and shopping category; unknown ingredients keep the English name. */
export const ingredientInfo = createIngredientLookup(ingredientes as Record<string, IngredientInfo>);

export const categoriaNome = (en: string) => displayName(categorias, en);

export const cozinhaNome = (en: string) => displayName(cozinhas, en);

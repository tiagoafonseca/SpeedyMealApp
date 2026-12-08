// Portuguese search vocabulary (spec 5.2), built from the curated files in this folder.
// Built on the first search, not at startup: the ingredient dictionary has ~1000 entries.

import type { IngredientInfo } from '../lib/ingredients.ts';
import { buildSearchVocabulary, type SearchVocabulary } from '../lib/ptSearch.ts';
import categorias from './categorias.json';
import cozinhas from './cozinhas.json';
import ingredientes from './ingredientes.json';
import pratos from './pratos.json';

let vocabulary: SearchVocabulary | null = null;

export function getSearchVocabulary(): SearchVocabulary {
  vocabulary ??= buildSearchVocabulary({
    // JSON infers `categoria: string`; test/searchData.test.mjs checks every value is a Categoria.
    ingredientes: ingredientes as Record<string, IngredientInfo>,
    categorias,
    areas: cozinhas,
    pratos,
  });
  return vocabulary;
}

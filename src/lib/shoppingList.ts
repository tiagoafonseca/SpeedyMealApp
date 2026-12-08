// Weekly shopping list derived from the plan (spec 5.2, 5.3).
// Pure module: no React Native imports, so it runs under `node --test`.

import type { Categoria, IngredientInfo } from './ingredients.ts';
import { formatQuantity, ingredientKey, parseMeasure, translateMeasure, type Quantity } from './quantities.ts';

/** Order the groups appear in, roughly the walk through a shop. */
const CATEGORY_ORDER: Categoria[] = ['talho', 'peixe', 'frescos', 'laticinios', 'mercearia', 'outros'];

export interface PlannedRecipe {
  ingredients: { ingredient: string; measure: string }[];
  /** Portions planned; null for recipes without curated meta. */
  porcoes: number | null;
  /** Portions the API quantities are written for; null without meta. */
  porcoesBase: number | null;
}

export interface ShoppingItem {
  /** Stable key for the checkbox state (`compras_marcadas.chave_ingrediente`). */
  chave: string;
  nome: string;
  quantidade: string;
}

export interface ShoppingGroup {
  categoria: Categoria;
  itens: ShoppingItem[];
}

interface Line {
  chave: string;
  nome: string;
  categoria: Categoria;
  /** Summed metric quantity, or null when the line keeps its original text. */
  quantity: Quantity | null;
  texto: string;
}

export function buildShoppingList(
  recipes: PlannedRecipe[],
  lookup: (ingredient: string) => IngredientInfo,
): ShoppingGroup[] {
  const lines = new Map<string, Line>();
  for (const recipe of recipes) {
    const factor = recipe.porcoes && recipe.porcoesBase ? recipe.porcoes / recipe.porcoesBase : 1;
    for (const { ingredient, measure } of recipe.ingredients) {
      const key = ingredientKey(ingredient);
      const { nome, categoria } = lookup(ingredient);
      const quantity = parseMeasure(measure);
      if (!quantity) {
        // Never summed: each occurrence is its own line (spec 5.3).
        // The occurrence number keeps identical texts apart with stable keys.
        // Keyed by the original text, so editing a translation keeps ticked boxes.
        const original = measure.trim().toLowerCase();
        let n = 1;
        while (lines.has(`${key}|${original}|${n}`)) n++;
        const chave = `${key}|${original}|${n}`;
        lines.set(chave, { chave, nome, categoria, quantity: null, texto: translateMeasure(measure.trim()) });
        continue;
      }
      const chave = `${key}|${quantity.unit}`;
      const qty = quantity.qty * factor;
      const line = lines.get(chave);
      if (line?.quantity) line.quantity.qty += qty;
      else lines.set(chave, { chave, nome, categoria, quantity: { qty, unit: quantity.unit }, texto: '' });
    }
  }

  const groups = new Map<Categoria, ShoppingItem[]>(CATEGORY_ORDER.map((c) => [c, []]));
  for (const { chave, nome, categoria, quantity, texto } of lines.values()) {
    groups.get(categoria)!.push({ chave, nome, quantidade: quantity ? formatQuantity(quantity) : texto });
  }
  return [...groups]
    .filter(([, itens]) => itens.length > 0)
    .map(([categoria, itens]) => ({ categoria, itens }));
}

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createIngredientLookup } from '../src/lib/ingredients.ts';
import { buildShoppingList } from '../src/lib/shoppingList.ts';

// A planned recipe as the list receives it: API ingredients plus the plan's portions.
function recipe(ingredients, porcoes = null, porcoesBase = null) {
  return {
    ingredients: ingredients.map(([ingredient, measure]) => ({ ingredient, measure })),
    porcoes,
    porcoesBase,
  };
}

// A slice of the curated dictionary; Saffron is left out on purpose.
const lookup = createIngredientLookup({
  Chicken: { nome: 'Frango', categoria: 'talho' },
  'Chicken Breast': { nome: 'Peito de frango', categoria: 'talho' },
  Carrot: { nome: 'Cenoura', categoria: 'frescos' },
  Thyme: { nome: 'Tomilho', categoria: 'frescos' },
  Milk: { nome: 'Leite', categoria: 'laticinios' },
  Salt: { nome: 'Sal', categoria: 'mercearia' },
  Rice: { nome: 'Arroz', categoria: 'mercearia' },
  'Soy Sauce': { nome: 'Molho de soja', categoria: 'mercearia' },
});

// Flattens the groups to "categoria: nome quantidade" lines for easy comparison.
function lines(groups) {
  return groups.flatMap((g) => g.itens.map((i) => `${g.categoria}: ${i.nome} ${i.quantidade}`));
}

test('sums the same ingredient across recipes after scaling each to its portions', () => {
  const list = buildShoppingList(
    [
      recipe([['Chicken', '200g']], 4, 2), // doubled → 400 g
      recipe([['chicken', '400g']], 2, 4), // halved → 200 g
    ],
    lookup,
  );

  assert.deepEqual(lines(list), ['talho: Frango 600 g']);
});

test('keeps measures it cannot parse on their own lines, unscaled and only translated', () => {
  const list = buildShoppingList(
    [
      recipe([['Salt', 'Pinch'], ['Thyme', '2 sprigs of fresh']], 4, 2),
      recipe([['Salt', 'Pinch']], 1, 1),
    ],
    lookup,
  );

  assert.deepEqual(lines(list).sort(), [
    'frescos: Tomilho 2 sprigs of fresh',
    'mercearia: Sal Pitada',
    'mercearia: Sal Pitada',
  ]);
});

test('groups by category in shop order, with ingredients missing from the dictionary under outros', () => {
  const list = buildShoppingList(
    [recipe([['Milk', '200ml'], ['Saffron', '1 tsp'], ['Chicken Breasts', '2'], ['Carrot', '1']])],
    lookup,
  );

  assert.deepEqual(lines(list), [
    'talho: Peito de frango 2',
    'frescos: Cenoura 1',
    'laticinios: Leite 200 ml',
    'outros: Saffron 1 colher de chá',
  ]);
});

test('never sums the same ingredient across different units', () => {
  const list = buildShoppingList([recipe([['Milk', '1 cup']]), recipe([['Milk', '100g']])], lookup);

  assert.deepEqual(lines(list).sort(), ['laticinios: Leite 1 chávena', 'laticinios: Leite 100 g']);
});

test('never converts between units to sum them', () => {
  const list = buildShoppingList(
    [recipe([['Chicken', '1kg']]), recipe([['Chicken', '200g']]), recipe([['Chicken', '1 lb']])],
    lookup,
  );

  assert.deepEqual(lines(list).sort(), ['talho: Frango 1 kg', 'talho: Frango 1 libra', 'talho: Frango 200 g']);
});

test('sums kitchen measures in their own unit', () => {
  const list = buildShoppingList([recipe([['Soy Sauce', '2 tbsp']], 3, 2), recipe([['soy sauce', '1 tbsp']])], lookup);

  assert.deepEqual(lines(list), ['mercearia: Molho de soja 4 colheres de sopa']);
});

test('uses the quantities as written for recipes without portions', () => {
  const list = buildShoppingList(
    [
      recipe([['Rice', '200g']], null, null), // no curated meta
      recipe([['Rice', '100g']], 2, 1), // doubled → 200 g
    ],
    lookup,
  );

  assert.deepEqual(lines(list), ['mercearia: Arroz 400 g']);
});

test('gives each line a unique checkbox key that survives reordering the plan', () => {
  const a = recipe([['Egg', '2'], ['Salt', 'Pinch']]);
  const b = recipe([['Eggs', '3'], ['Salt', 'Pinch'], ['Salt', 'to taste']]);
  const keys = (recipes) =>
    buildShoppingList(recipes, lookup).flatMap((g) => g.itens.map((i) => i.chave)).sort();

  const forward = keys([a, b]);

  assert.equal(new Set(forward).size, 4);
  assert.deepEqual(keys([b, a]), forward);
});

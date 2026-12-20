import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMealCache, loadPlannedRecipes } from '../src/lib/weekShopping.ts';

const meal = (idMeal, ingredient, measure) => ({ idMeal, strMeal: `Meal ${idMeal}`, strIngredient1: ingredient, strMeasure1: measure });
const entry = (idMeal, porcoes) => ({ data: '2026-12-21', refeicao: 'almoco', idMeal, nome: `Meal ${idMeal}`, imagem: '', porcoes });

test('the cache asks for each recipe once, even while the first request is running', async () => {
  const asked = [];
  const getMeal = createMealCache(async (id) => (asked.push(id), meal(id, 'Egg', '2')));
  const [a, b] = await Promise.all([getMeal('1'), getMeal('1')]);
  await getMeal('1');
  assert.equal(a, b);
  assert.deepEqual(asked, ['1']);
});

test('the cache asks again after a failure or a recipe that was not found', async () => {
  const answers = [async () => { throw new Error('offline'); }, async () => null, async () => meal('1', 'Egg', '2')];
  const getMeal = createMealCache(() => answers.shift()());
  await assert.rejects(getMeal('1'), /offline/);
  assert.equal(await getMeal('1'), null);
  assert.equal((await getMeal('1')).idMeal, '1');
});

test('planned recipes carry their ingredients, planned portions and base portions', async () => {
  const meals = { 1: meal('1', 'Egg', '2'), 2: meal('2', 'Rice', '200g') };
  const result = await loadPlannedRecipes([entry('1', 4), entry('2', null)], async (id) => meals[id], (id) => (id === '1' ? 2 : null));
  assert.deepEqual(result, {
    recipes: [
      { ingredients: [{ ingredient: 'Egg', measure: '2' }], porcoes: 4, porcoesBase: 2 },
      { ingredients: [{ ingredient: 'Rice', measure: '200g' }], porcoes: null, porcoesBase: null },
    ],
    emFalta: [],
  });
});

test('a recipe the API no longer has is named as missing', async () => {
  const result = await loadPlannedRecipes([entry('9', 2)], async () => null, () => null);
  assert.deepEqual(result, { recipes: [], emFalta: ['Meal 9'] });
});

// A shorter list would look complete in the shop.
test('a network failure in one recipe fails the whole list', async () => {
  const getMeal = async (id) => { if (id === '2') throw new Error('offline'); return meal(id, 'Egg', '1'); };
  await assert.rejects(loadPlannedRecipes([entry('1', 2), entry('2', 2)], getMeal, () => 2), /offline/);
});

import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { getMealsByArea, getMealsByIngredient } from '../src/services/mealdb.ts';

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

function stubFetch(body) {
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return { ok: true, status: 200, json: async () => body };
  };
  return urls;
}

test('getMealsByIngredient asks TheMealDB with underscores for spaces', async () => {
  const urls = stubFetch({ meals: [{ idMeal: '1', strMeal: 'Pie', strMealThumb: 't' }] });

  const meals = await getMealsByIngredient('Chicken Breast');

  assert.equal(urls[0], 'https://www.themealdb.com/api/json/v1/1/filter.php?i=Chicken_Breast');
  assert.deepEqual(meals, [{ idMeal: '1', strMeal: 'Pie', strMealThumb: 't' }]);
});

test('getMealsByArea asks by cuisine and treats "no meals" as an empty list', async () => {
  const urls = stubFetch({ meals: null });

  assert.deepEqual(await getMealsByArea('Saudi Arabian'), []);
  assert.equal(urls[0], 'https://www.themealdb.com/api/json/v1/1/filter.php?a=Saudi%20Arabian');
});

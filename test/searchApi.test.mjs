import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSearchApi } from '../src/lib/searchApi.ts';

const meal = (id) => ({ idMeal: id, strMeal: id, strMealThumb: '' });

function fakeServices() {
  const calls = [];
  const record = (name) => async (arg) => (calls.push(`${name} ${arg}`), [meal(`${name}:${arg}`)]);
  return {
    calls,
    services: {
      searchMeals: record('nome'),
      getMealsByIngredient: record('ingrediente'),
      getMealsByCategory: record('categoria'),
      getMealsByArea: record('area'),
    },
  };
}

test('createSearchApi sends each query type to its TheMealDB request', async () => {
  const { services, calls } = fakeServices();
  const api = createSearchApi(services);

  await api({ tipo: 'nome', en: 'curry' });
  await api({ tipo: 'ingrediente', en: 'Chicken' });
  await api({ tipo: 'categoria', en: 'Seafood' });
  await api({ tipo: 'area', en: 'Portuguese' });

  assert.deepEqual(calls, ['nome curry', 'ingrediente Chicken', 'categoria Seafood', 'area Portuguese']);
});

test('createSearchApi tags category results with their category, as the category chips do', async () => {
  const { services } = fakeServices();

  const [found] = await createSearchApi(services)({ tipo: 'categoria', en: 'Seafood' });

  assert.equal(found.strCategory, 'Seafood');
});

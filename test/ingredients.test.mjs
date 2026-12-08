import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createIngredientLookup } from '../src/lib/ingredients.ts';

const lookup = createIngredientLookup({
  Egg: { nome: 'Ovos', categoria: 'laticinios' },
  'Chicken Breast': { nome: 'Peito de frango', categoria: 'talho' },
  'Olive Oil': { nome: 'Azeite', categoria: 'mercearia' },
});

test('the lookup gives the PT-PT name and category, whatever the case, spacing or plural', () => {
  assert.deepEqual(lookup('eggs'), { nome: 'Ovos', categoria: 'laticinios' });
  assert.deepEqual(lookup('Chicken Breasts'), { nome: 'Peito de frango', categoria: 'talho' });
  assert.deepEqual(lookup('  olive  oil '), { nome: 'Azeite', categoria: 'mercearia' });
});

test('an ingredient missing from the dictionary keeps its written name under outros', () => {
  assert.deepEqual(lookup(' Saffron '), { nome: 'Saffron', categoria: 'outros' });
});

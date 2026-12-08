import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PORCOES_MAX, PORCOES_MIN, measureLines, porcoesLabel, stepPorcoes } from '../src/lib/porcoes.ts';

test('stepPorcoes adds or removes one serving, within the limits', () => {
  assert.equal(stepPorcoes(4, 1), 5);
  assert.equal(stepPorcoes(4, -1), 3);
  assert.equal(stepPorcoes(PORCOES_MIN, -1), PORCOES_MIN);
  assert.equal(stepPorcoes(PORCOES_MAX, 1), PORCOES_MAX);
  assert.equal(PORCOES_MIN, 1);
});

test('porcoesLabel writes the servings in PT-PT, singular and plural', () => {
  assert.equal(porcoesLabel(1), '1 porção');
  assert.equal(porcoesLabel(6), '6 porções');
});

const ingredients = [
  { ingredient: 'Eggs', measure: '3' },
  { ingredient: 'Olive Oil', measure: '2 tbsp' },
  { ingredient: 'Salt', measure: 'Pinch' },
  { ingredient: 'Parsley', measure: '' },
];

test('measureLines scales each measure by servings over base servings, in its unit', () => {
  assert.deepEqual(measureLines(ingredients, 4, 2), ['6', '4 colheres de sopa', 'Pitada', '']);
  assert.deepEqual(measureLines(ingredients, 3, 2), ['4 ½', '3 colheres de sopa', 'Pitada', '']);
});

test('measureLines at the base servings only translates', () => {
  assert.deepEqual(measureLines(ingredients, 2, 2), ['3', '2 colheres de sopa', 'Pitada', '']);
});

test('measureLines without base servings (recipe without meta) shows the measures as written, translated', () => {
  assert.deepEqual(measureLines(ingredients, null, null), ['3', '2 colheres de sopa', 'Pitada', '']);
});

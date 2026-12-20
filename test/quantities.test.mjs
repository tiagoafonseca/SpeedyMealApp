import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  formatQuantity,
  ingredientKey,
  parseMeasure,
  scaleMeasure,
  translateMeasure,
} from '../src/lib/quantities.ts';

test('parseMeasure keeps the written unit without converting it', () => {
  const cases = [
    ['200g', { qty: 200, unit: 'g' }],
    ['250 grams', { qty: 250, unit: 'g' }],
    ['1kg', { qty: 1, unit: 'kg' }],
    ['500ml', { qty: 500, unit: 'ml' }],
    ['1 litre', { qty: 1, unit: 'l' }],
    ['2 tbsp', { qty: 2, unit: 'tbsp' }],
    ['2 Tablespoons', { qty: 2, unit: 'tbsp' }],
    ['1 tsp', { qty: 1, unit: 'tsp' }],
    ['2 cups', { qty: 2, unit: 'cup' }],
    ['1 lb', { qty: 1, unit: 'lb' }],
    ['8 oz', { qty: 8, unit: 'oz' }],
    ['3 cloves', { qty: 3, unit: 'clove' }],
    ['1 tin', { qty: 1, unit: 'tin' }],
  ];
  for (const [text, want] of cases) {
    assert.deepEqual(parseMeasure(text), want, text);
  }
});

test('parseMeasure reads a bare number as a count and keeps size words', () => {
  const cases = [
    ['2', { qty: 2, unit: 'un' }],
    ['0.5', { qty: 0.5, unit: 'un' }],
    ['3 large', { qty: 3, unit: 'large' }],
  ];
  for (const [text, want] of cases) {
    assert.deepEqual(parseMeasure(text), want, text);
  }
});

test('parseMeasure reads written and unicode fractions', () => {
  const cases = [
    ['1/2', { qty: 0.5, unit: 'un' }],
    ['1 1/2 cups', { qty: 1.5, unit: 'cup' }],
    ['½ tsp', { qty: 0.5, unit: 'tsp' }],
    ['1¼ kg', { qty: 1.25, unit: 'kg' }],
  ];
  for (const [text, want] of cases) {
    assert.deepEqual(parseMeasure(text), want, text);
  }
});

test('parseMeasure refuses measures without a number or with an unknown unit', () => {
  for (const text of ['', 'Pinch', 'to taste', '1/0', '2 chopped', '1 (400g) tin']) {
    assert.equal(parseMeasure(text), null, JSON.stringify(text));
  }
});

test('formatQuantity writes the unit in European Portuguese, singular or plural', () => {
  const cases = [
    [{ qty: 200, unit: 'g' }, '200 g'],
    [{ qty: 312.4, unit: 'g' }, '312 g'],
    [{ qty: 1.5, unit: 'kg' }, '1,5 kg'],
    [{ qty: 1, unit: 'cup' }, '1 chávena'],
    [{ qty: 2, unit: 'cup' }, '2 chávenas'],
    [{ qty: 3, unit: 'tbsp' }, '3 colheres de sopa'],
    [{ qty: 1, unit: 'tsp' }, '1 colher de chá'],
    [{ qty: 2, unit: 'lb' }, '2 libras'],
    [{ qty: 3, unit: 'clove' }, '3 dentes'],
    [{ qty: 3, unit: 'large' }, '3 grandes'],
    [{ qty: 2, unit: 'un' }, '2'],
  ];
  for (const [quantity, want] of cases) {
    assert.equal(formatQuantity(quantity), want, JSON.stringify(quantity));
  }
});

test('formatQuantity writes kitchen fractions as fractions and the rest with a decimal comma', () => {
  const cases = [
    [{ qty: 0.5, unit: 'cup' }, '½ chávena'],
    [{ qty: 1.5, unit: 'cup' }, '1 ½ chávenas'],
    [{ qty: 0.25, unit: 'tsp' }, '¼ colher de chá'],
    [{ qty: 2 / 3, unit: 'un' }, '⅔'],
    [{ qty: 1.25, unit: 'kg' }, '1,25 kg'],
  ];
  for (const [quantity, want] of cases) {
    assert.equal(formatQuantity(quantity), want, JSON.stringify(quantity));
  }
});

// Scaling gives amounts like 0,06 or 1,13 cups; a kitchen measure is read in fractions.
test('formatQuantity rounds kitchen measures to the nearest kitchen fraction', () => {
  const cases = [
    [{ qty: 0.4, unit: 'cup' }, '⅓ chávena'],
    [{ qty: 0.1 + 0.2, unit: 'un' }, '⅓'],
    [{ qty: 0.42, unit: 'tsp' }, '½ colher de chá'],
    [{ qty: 0.83, unit: 'cup' }, '¾ chávena'],
    [{ qty: 1.17, unit: 'cup' }, '1 ¼ chávenas'],
    [{ qty: 2.97, unit: 'clove' }, '3 dentes'],
  ];
  for (const [quantity, want] of cases) {
    assert.equal(formatQuantity(quantity), want, JSON.stringify(quantity));
  }
});

test('formatQuantity picks singular or plural from the rounded amount', () => {
  assert.equal(formatQuantity({ qty: 1.1, unit: 'tbsp' }), '1 colher de sopa');
  assert.equal(formatQuantity({ qty: 0.97, unit: 'cup' }), '1 chávena');
});

test('formatQuantity never rounds a small kitchen amount down to nothing', () => {
  assert.equal(formatQuantity({ qty: 0.06, unit: 'tsp' }), '⅛ colher de chá');
  assert.equal(formatQuantity({ qty: 0.1, unit: 'cup' }), '⅛ chávena');
});

test('translateMeasure translates known measures and leaves unknown text as written', () => {
  const cases = [
    ['2 tbsp', '2 colheres de sopa'],
    ['Pinch', 'Pitada'],
    ['to taste', 'q.b.'],
    ['To serve', 'Para servir'],
    ['Handful', 'Mão-cheia'],
    ['2 sprigs of fresh', '2 sprigs of fresh'],
    ['', ''],
  ];
  for (const [text, want] of cases) {
    assert.equal(translateMeasure(text), want, JSON.stringify(text));
  }
});

test('scaleMeasure scales in the written unit, never converting it', () => {
  assert.equal(scaleMeasure('2 tbsp', 1.5), '3 colheres de sopa');
  assert.equal(scaleMeasure('1 cup', 0.5), '½ chávena');
  assert.equal(scaleMeasure('1kg', 1.5), '1,5 kg');
  assert.equal(scaleMeasure('1 lb', 2), '2 libras');
});

test('scaleMeasure leaves measures it cannot parse unscaled, only translated', () => {
  assert.equal(scaleMeasure('Pinch', 2), 'Pitada');
  assert.equal(scaleMeasure('2 sprigs of fresh', 2), '2 sprigs of fresh');
});

test('ingredientKey treats case, spacing and simple plurals as the same ingredient', () => {
  const same = [
    ['Egg', 'eggs'],
    ['  Olive   Oil ', 'olive oil'],
    ['Tomatoes', 'tomato'],
    ['Red Onions', 'red onion'],
  ];
  for (const [a, b] of same) {
    assert.equal(ingredientKey(a), ingredientKey(b), `${a} / ${b}`);
  }
});

test('ingredientKey keeps different ingredients apart', () => {
  const different = [
    ['Egg', 'Egg White'],
    ['Onion', 'Red Onion'],
    ['Butter', 'Peanut Butter'],
  ];
  for (const [a, b] of different) {
    assert.notEqual(ingredientKey(a), ingredientKey(b), `${a} / ${b}`);
  }
});

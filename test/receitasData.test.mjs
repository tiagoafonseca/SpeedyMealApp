// Checks the curated recipe file (spec 5.1, 5.7) the author reviews.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import receitas from '../src/data/receitas.json' with { type: 'json' };
import { SPEEDY_MAX_MIN, TAGS, validateMeta } from '../src/lib/recipeMeta.ts';

test('every curated entry would be valid once the author marks it reviewed', () => {
  assert.deepEqual(validateMeta(receitas.map((r) => ({ ...r, revisto: true }))), []);
});

test('the draft has around 60 recipes, at least 25 of them quick (spec 5.7)', () => {
  assert.ok(receitas.length >= 55, `${receitas.length} receitas`);
  const rapidas = receitas.filter((r) => r.tempoMin <= SPEEDY_MAX_MIN).length;
  assert.ok(rapidas >= 25, `${rapidas} rápidas`);
});

test('curated tags come from one vocabulary, so the filters group them', () => {
  const unknown = receitas.flatMap((r) => r.tags.filter((t) => !TAGS.includes(t)).map((t) => `${r.idMeal}: ${t}`));
  assert.deepEqual(unknown, []);
});

test('each entry carries the API snapshot so Rápidas shows cards without API calls', () => {
  for (const r of receitas) {
    assert.ok(r.nome.trim(), `${r.idMeal}: nome`);
    assert.match(r.imagem, /^https:\/\/www\.themealdb\.com\//, `${r.idMeal}: imagem`);
  }
});

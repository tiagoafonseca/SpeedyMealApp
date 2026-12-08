import assert from 'node:assert/strict';
import { test } from 'node:test';
import { curate, filterRecipes, sortForMealPrep, validateMeta } from '../src/lib/recipeMeta.ts';

// A complete curated entry; override fields per test.
function meta(idMeal, overrides = {}) {
  return {
    idMeal,
    nome: `Meal ${idMeal}`,
    imagem: `https://www.themealdb.com/images/media/meals/${idMeal}.jpg`,
    revisto: true,
    tempoMin: 15,
    dificuldade: 'facil',
    tags: ['vegetariano'],
    porcoesBase: 2,
    boaParaMealPrep: false,
    conservacao: [{ local: 'frigorifico', dias: 3 }],
    ...overrides,
  };
}

test('curate keeps only entries the author has reviewed', () => {
  const curated = curate([meta('1'), meta('2', { revisto: false }), meta('3')]);

  assert.deepEqual([...curated.keys()], ['1', '3']);
  assert.equal(curated.get('3').tempoMin, 15);
});

// API search results: summaries only, some of them outside the curated set.
const results = ['10', '20', '21', '99'].map((idMeal) => ({ idMeal, strMeal: `Meal ${idMeal}`, strMealThumb: '' }));
const curated = curate([
  meta('10', { tempoMin: 10, dificuldade: 'facil', tags: ['vegetariano', 'sem gluten'] }),
  meta('20', { tempoMin: 20, dificuldade: 'media', tags: ['vegetariano'] }),
  meta('21', { tempoMin: 21, dificuldade: 'facil', tags: ['alto em proteina'] }),
]);
const ids = (list) => list.map((r) => r.idMeal);

test('filterRecipes with no filters keeps every result, curated or not', () => {
  assert.deepEqual(ids(filterRecipes(results, curated, {})), ['10', '20', '21', '99']);
});

test('the Speedy filter keeps only curated recipes of 20 minutes or less', () => {
  assert.deepEqual(ids(filterRecipes(results, curated, { speedy: true })), ['10', '20']);
});

test('the difficulty filter keeps curated recipes of the chosen difficulties', () => {
  assert.deepEqual(ids(filterRecipes(results, curated, { dificuldade: ['facil'] })), ['10', '21']);
});

test('the tag filter keeps curated recipes that have every chosen tag', () => {
  assert.deepEqual(ids(filterRecipes(results, curated, { tags: ['vegetariano'] })), ['10', '20']);
  assert.deepEqual(ids(filterRecipes(results, curated, { tags: ['vegetariano', 'sem gluten'] })), ['10']);
});

test('the time filter keeps curated recipes up to the chosen minutes', () => {
  assert.deepEqual(ids(filterRecipes(results, curated, { tempoMax: 10 })), ['10']);
});

test('filters combine, and empty choices do not filter', () => {
  const list = filterRecipes(results, curated, { speedy: true, dificuldade: ['media'], tags: [] });
  assert.deepEqual(ids(list), ['20']);
  assert.deepEqual(ids(filterRecipes(results, curated, { dificuldade: [], tags: [] })), ['10', '20', '21', '99']);
});

test('sortForMealPrep puts good-for-meal-prep recipes first without dropping any', () => {
  const prep = curate([
    meta('a'),
    meta('b', { boaParaMealPrep: true }),
    meta('c'),
    meta('d', { boaParaMealPrep: true }),
  ]);
  const list = ['a', 'b', 'x', 'c', 'd'].map((idMeal) => ({ idMeal }));

  assert.deepEqual(ids(sortForMealPrep(list, prep)), ['b', 'd', 'a', 'x', 'c']);
});

test('validateMeta accepts complete reviewed entries', () => {
  const frozen = meta('2', { conservacao: [{ local: 'frigorifico', dias: 3 }, { local: 'congelador', dias: 30 }] });
  assert.deepEqual(validateMeta([meta('1'), frozen]), []);
});

test('validateMeta names each missing or invalid field of a reviewed entry', () => {
  const broken = meta('7');
  delete broken.tempoMin;
  broken.dificuldade = 'easy';
  broken.porcoesBase = 0;
  broken.conservacao = [{ local: 'despensa', dias: 2 }];

  assert.deepEqual(validateMeta([broken]), [
    '7: tempoMin',
    '7: dificuldade',
    '7: porcoesBase',
    '7: conservacao',
  ]);
});

test('validateMeta skips entries that are still drafts', () => {
  assert.deepEqual(validateMeta([{ idMeal: '8', revisto: false }]), []);
});

test('validateMeta rejects the same recipe listed twice', () => {
  assert.deepEqual(validateMeta([meta('5'), meta('5')]), ['5: idMeal repetido']);
});

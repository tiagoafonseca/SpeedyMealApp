import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildSearchVocabulary, parseQuery, runSearch } from '../src/lib/ptSearch.ts';

const vocab = buildSearchVocabulary({
  ingredientes: {
    Chicken: { nome: 'Frango', categoria: 'talho' },
    'Chicken Breast': { nome: 'Peito de frango', categoria: 'talho' },
    Lemon: { nome: 'Limão', categoria: 'frescos' },
    Onion: { nome: 'Cebola', categoria: 'frescos' },
  },
  categorias: { Chicken: ['Frango'], Seafood: ['Peixe e marisco', 'Marisco'] },
  areas: { Italian: ['Italiana', 'Italiano'] },
  pratos: { caril: ['curry'], tarte: ['tart', 'pie'] },
});

// "texto: tipo en | tipo en" per term, queries sorted, for readable comparisons.
const simple = (terms) =>
  terms.map((t) => `${t.texto}: ${t.consultas.map((c) => `${c.tipo} ${c.en}`).sort().join(' | ')}`);

test('parseQuery turns Portuguese words into English API queries and skips filler words', () => {
  assert.deepEqual(simple(parseQuery('Frango com caril', vocab)), [
    'frango: categoria Chicken | ingrediente Chicken | nome Chicken',
    'caril: nome curry',
  ]);
});

test('parseQuery ignores accents, case and Portuguese plurals', () => {
  for (const query of ['LIMÕES', 'limoes', 'Limão']) {
    assert.deepEqual(simple(parseQuery(query, vocab)), ['limao: ingrediente Lemon | nome Lemon'], query);
  }
  assert.deepEqual(simple(parseQuery('cebolas', vocab)), ['cebola: ingrediente Onion | nome Onion']);
});

test('parseQuery prefers the longest known phrase', () => {
  assert.deepEqual(simple(parseQuery('peito de frango', vocab)), [
    'peito de frango: ingrediente Chicken Breast | nome Chicken Breast',
  ]);
});

test('parseQuery understands cuisines and dish words with several English names', () => {
  assert.deepEqual(simple(parseQuery('comida italiana', vocab)), ['italiana: area Italian']);
  assert.deepEqual(simple(parseQuery('prato italiano', vocab)), ['italiano: area Italian']);
  assert.deepEqual(simple(parseQuery('mariscos', vocab)), ['marisco: categoria Seafood']);
  assert.deepEqual(simple(parseQuery('tartes', vocab)), ['tarte: nome pie | nome tart']);
});

test('parseQuery passes unknown words on as name searches, so English still works', () => {
  assert.deepEqual(simple(parseQuery('Beef Wellington', vocab)), ['beef: nome beef', 'wellington: nome wellington']);
});

test('parseQuery returns nothing for an empty query or filler words only', () => {
  assert.deepEqual(parseQuery('   ', vocab), []);
  assert.deepEqual(parseQuery('com de', vocab), []);
});

const meal = (idMeal) => ({ idMeal, strMeal: `Meal ${idMeal}`, strMealThumb: '' });

// Stands in for TheMealDB: answers each query from a table, recording the calls.
function fakeApi(answers) {
  const calls = [];
  const api = async ({ tipo, en }) => {
    calls.push(`${tipo} ${en}`);
    return (answers[`${tipo} ${en}`] ?? []).map(meal);
  };
  return { api, calls };
}

const ids = (list) => list.map((m) => m.idMeal);

test('runSearch puts recipes that answer more terms first, without duplicates', async () => {
  const { api } = fakeApi({
    'ingrediente Chicken': ['pie', 'curry'],
    'nome Chicken': ['curry', 'soup'],
    'categoria Chicken': ['pie'],
    'nome curry': ['lamb', 'curry'],
  });

  const found = await runSearch(parseQuery('frango com caril', vocab), api);

  assert.deepEqual(ids(found), ['curry', 'pie', 'soup', 'lamb']);
});

test('runSearch makes no calls for an empty query', async () => {
  const { api, calls } = fakeApi({});

  assert.deepEqual(await runSearch(parseQuery('com', vocab), api), []);
  assert.deepEqual(calls, []);
});

test('runSearch keeps the results of the requests that worked when another one fails', async () => {
  const api = async (consulta) => {
    if (consulta.tipo === 'nome' && consulta.en === 'curry') throw new Error('MealDB error: 429');
    return [{ idMeal: `${consulta.tipo}:${consulta.en}` }];
  };

  const found = await runSearch(parseQuery('frango com caril', vocab), api);

  assert.ok(found.length > 0);
  assert.ok(found.every((m) => !m.idMeal.includes('curry')));
});

test('runSearch fails when every request fails, instead of showing "no results"', async () => {
  const api = async () => {
    throw new Error('Network request failed');
  };

  await assert.rejects(runSearch(parseQuery('frango com caril', vocab), api), /Network request failed/);
});

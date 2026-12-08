import assert from 'node:assert/strict';
import { test } from 'node:test';
import { curate } from '../src/lib/recipeMeta.ts';
import { availableTags, rapidasView, speedyFeed, speedyList } from '../src/lib/rapidas.ts';

function meta(idMeal, overrides = {}) {
  return {
    idMeal,
    nome: `Meal ${idMeal}`,
    imagem: `https://www.themealdb.com/images/media/meals/${idMeal}.jpg`,
    revisto: true,
    tempoMin: 15,
    dificuldade: 'facil',
    tags: [],
    porcoesBase: 2,
    boaParaMealPrep: false,
    conservacao: [{ local: 'frigorifico', dias: 2 }],
    ...overrides,
  };
}
const ids = (list) => list.map((r) => r.idMeal);

const curated = curate([
  meta('a', { nome: 'Omelette', tempoMin: 15, tags: ['vegetariano', 'sem gluten'] }),
  meta('b', { nome: 'Lasagne', tempoMin: 75, tags: ['massa'] }),
  meta('c', { nome: 'Chilli prawns', tempoMin: 10, dificuldade: 'media', tags: ['marisco', 'picante'] }),
  meta('d', { nome: 'Apple salad', tempoMin: 15, tags: ['salada', 'vegetariano'] }),
  meta('e', { nome: 'Fish tacos', tempoMin: 20, tags: ['peixe'] }),
]);

test('curate shows drafts only when asked to, for testing before the review', () => {
  const entries = [meta('1'), meta('2', { revisto: false })];

  assert.deepEqual([...curate(entries).keys()], ['1']);
  assert.deepEqual([...curate(entries, { rascunhos: true }).keys()], ['1', '2']);
});

test('speedyList keeps curated recipes of 20 minutes or less, quickest first, then by name', () => {
  assert.deepEqual(ids(speedyList(curated)), ['c', 'd', 'a', 'e']);
});

test('availableTags lists the tags in use, in the order of TAGS', () => {
  assert.deepEqual(availableTags(speedyList(curated)), [
    'vegetariano',
    'sem gluten',
    'picante',
    'salada',
    'peixe',
    'marisco',
  ]);
});

test('rapidasView with no search and no filters shows the whole list', () => {
  const list = speedyList(curated);
  assert.deepEqual(ids(rapidasView(list, {}, null)), ['c', 'd', 'a', 'e']);
});

test('rapidasView keeps only search matches, in the order the search ranked them', () => {
  const list = speedyList(curated);
  // The API search found 'e', a recipe outside Rápidas ('b'), one outside the curation ('x'), then 'a'.
  assert.deepEqual(ids(rapidasView(list, {}, ['e', 'b', 'x', 'a'])), ['e', 'a']);
});

test('rapidasView with a search that found nothing shows nothing', () => {
  assert.deepEqual(rapidasView(speedyList(curated), {}, []), []);
});

test('rapidasView applies time, difficulty and tag filters on top of the search', () => {
  const list = speedyList(curated);
  assert.deepEqual(ids(rapidasView(list, { tempoMax: 10 }, null)), ['c']);
  assert.deepEqual(ids(rapidasView(list, { dificuldade: ['facil'] }, null)), ['d', 'a', 'e']);
  assert.deepEqual(ids(rapidasView(list, { tags: ['vegetariano'] }, ['a', 'd', 'c'])), ['a', 'd']);
});

test('speedyFeed turns the Rápidas list into API-like summaries for the Home feed', () => {
  assert.deepEqual(speedyFeed(curated).slice(0, 1), [
    { idMeal: 'c', strMeal: 'Chilli prawns', strMealThumb: 'https://www.themealdb.com/images/media/meals/c.jpg' },
  ]);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGetJson, describeChanges, formatDataFile, proposalsFromItems, readApiLists, syncMealDb } from '../scripts/lib/mealdbSync.ts';

const current = () => ({
  ingredientes: {
    Chicken: { nome: 'Frango', categoria: 'talho' },
    Eggs: { nome: 'Ovos', categoria: 'laticinios' },
  },
  categorias: { Beef: ['Vaca'] },
  areas: { Italian: ['Italiana', 'Italiano'] },
});

// Answers like Claude would, recording what it was asked.
function fakeTranslator(answers = {}) {
  const asked = [];
  return {
    asked,
    ingredientes: async (names) => {
      asked.push(['ingredientes', names]);
      return answers.ingredientes ?? {};
    },
    nomes: async (kind, names) => {
      asked.push([kind, names]);
      return answers[kind] ?? {};
    },
  };
}

test('syncMealDb adds only the API ingredients the dictionary lacks, after the existing ones', async () => {
  const translator = fakeTranslator({ ingredientes: { Quince: { nome: 'Marmelo', categoria: 'frescos' } } });

  const { data, novos } = await syncMealDb(
    current(),
    { ingredientes: ['chicken', 'Egg', 'Quince'], categorias: ['Beef'], areas: ['Italian'] },
    translator,
  );

  assert.deepEqual(novos.ingredientes, ['Quince']);
  assert.deepEqual(translator.asked, [['ingredientes', ['Quince']]]);
  assert.deepEqual(Object.entries(data.ingredientes), [
    ['Chicken', { nome: 'Frango', categoria: 'talho' }],
    ['Eggs', { nome: 'Ovos', categoria: 'laticinios' }],
    ['Quince', { nome: 'Marmelo', categoria: 'frescos' }],
  ]);
});

test('syncMealDb adds new categories and cuisines with their Portuguese names', async () => {
  const translator = fakeTranslator({
    categorias: { Soup: ['Sopa'] },
    areas: { Peruvian: ['Peruana', 'Peruano'] },
  });

  const { data, novos } = await syncMealDb(
    current(),
    { ingredientes: [], categorias: ['Beef', 'Soup'], areas: ['Italian', 'Peruvian'] },
    translator,
  );

  assert.deepEqual(novos, { ingredientes: [], categorias: ['Soup'], areas: ['Peruvian'] });
  assert.deepEqual(data.categorias, { Beef: ['Vaca'], Soup: ['Sopa'] });
  assert.deepEqual(data.areas, { Italian: ['Italiana', 'Italiano'], Peruvian: ['Peruana', 'Peruano'] });
});

test('syncMealDb keeps the English name when a translation is missing or invalid', async () => {
  const translator = fakeTranslator({
    ingredientes: {
      Quince: { nome: 'Marmelo', categoria: 'fruta' }, // not a shopping category
      Sumac: { nome: '  ', categoria: 'mercearia' }, // empty name
      Extra: { nome: 'Extra', categoria: 'outros' }, // not asked for
    },
    categorias: { Soup: [] },
  });

  const { data } = await syncMealDb(
    current(),
    { ingredientes: ['Quince', 'Sumac', 'Yuzu'], categorias: ['Soup'], areas: [] },
    translator,
  );

  assert.deepEqual(data.ingredientes.Quince, { nome: 'Marmelo', categoria: 'outros' });
  assert.deepEqual(data.ingredientes.Sumac, { nome: 'Sumac', categoria: 'mercearia' });
  assert.deepEqual(data.ingredientes.Yuzu, { nome: 'Yuzu', categoria: 'outros' });
  assert.equal(data.ingredientes.Extra, undefined);
  assert.deepEqual(data.categorias.Soup, ['Soup']);
});

test('syncMealDb does not call the translator when nothing is new', async () => {
  const translator = fakeTranslator();

  const { novos } = await syncMealDb(
    current(),
    { ingredientes: ['Chicken'], categorias: ['Beef'], areas: ['Italian'] },
    translator,
  );

  assert.deepEqual(novos, { ingredientes: [], categorias: [], areas: [] });
  assert.deepEqual(translator.asked, []);
});

test('describeChanges lists every new entry with its proposed name', () => {
  const body = describeChanges(
    { ingredientes: ['Quince'], categorias: ['Soup'], areas: ['Peruvian'] },
    {
      ingredientes: { Quince: { nome: 'Marmelo', categoria: 'frescos' } },
      categorias: { Soup: ['Sopa'] },
      areas: { Peruvian: ['Peruana', 'Peruano'] },
    },
  );

  for (const text of ['Quince', 'Marmelo', 'frescos', 'Soup', 'Sopa', 'Peruvian', 'Peruana']) {
    assert.ok(body.includes(text), `${text} missing from:\n${body}`);
  }
});

test('readApiLists reads ingredients and categories from the lists, one request at a time', async () => {
  const responses = {
    'list.php?i=list': { meals: [{ strIngredient: 'Chicken' }, { strIngredient: 'Quince' }] },
    'list.php?c=list': { meals: [{ strCategory: 'Beef' }] },
    'search.php?f=a': { meals: [{ strArea: 'Italian' }] },
  };
  const asked = [];
  let open = 0;
  const getJson = async (path) => {
    open++;
    assert.equal(open, 1, 'requests must not overlap (TheMealDB answers 429)');
    await new Promise((r) => setTimeout(r, 1));
    open--;
    asked.push(path);
    return responses[path] ?? { meals: null };
  };

  const lists = await readApiLists(getJson);

  assert.deepEqual(lists.ingredientes, ['Chicken', 'Quince']);
  assert.deepEqual(lists.categorias, ['Beef']);
  assert.equal(asked.includes('list.php?a=list'), false);
});

// The area list says "American" and "Norwegian", but recipes (and filter.php?a=) use
// "United States" and "Norway": only the names on the recipes find anything.
test('readApiLists takes the cuisines from the recipes themselves, once each', async () => {
  const responses = {
    'list.php?i=list': { meals: [{ strIngredient: 'Chicken' }] },
    'list.php?c=list': { meals: [{ strCategory: 'Beef' }] },
    'search.php?f=a': { meals: [{ strArea: 'Italian' }, { strArea: 'Norway' }, { strArea: '' }] },
    'search.php?f=z': { meals: [{ strArea: 'Italian' }, { strArea: 'Unknown' }, { strArea: null }] },
  };
  const asked = [];
  const getJson = async (path) => (asked.push(path), responses[path] ?? { meals: null });

  const { areas } = await readApiLists(getJson);

  assert.deepEqual(areas, ['Italian', 'Norway']);
  assert.equal(asked.filter((p) => p.startsWith('search.php?f=')).length, 26);
});

test('readApiLists refuses an empty list instead of treating it as "nothing new"', async () => {
  const getJson = async (path) => (path === 'list.php?c=list' ? { meals: null } : { meals: [{ strIngredient: 'X', strArea: 'Y' }] });

  await assert.rejects(readApiLists(getJson), /list\.php\?c=list/);
});

test('readApiLists refuses when no recipe has a cuisine', async () => {
  const getJson = async (path) =>
    path.startsWith('search.php') ? { meals: null } : { meals: [{ strIngredient: 'X', strCategory: 'Y' }] };

  await assert.rejects(readApiLists(getJson), /search\.php/);
});

test('proposalsFromItems turns the structured answer into a lookup by English name', () => {
  assert.deepEqual(
    proposalsFromItems([
      { en: 'Quince', nome: 'Marmelo', categoria: 'frescos' },
      { en: 'Sumac', nome: 'Sumagre', categoria: 'mercearia' },
    ]),
    {
      Quince: { nome: 'Marmelo', categoria: 'frescos' },
      Sumac: { nome: 'Sumagre', categoria: 'mercearia' },
    },
  );
});

const reply = (status, body = {}) => ({ ok: status < 400, status, json: async () => body });

test('createGetJson waits and tries again when TheMealDB answers 429 or 5xx', async () => {
  const statuses = [429, 503, 200];
  const urls = [];
  const waits = [];
  const getJson = createGetJson({
    base: 'https://api.test/v1/',
    fetch: async (url) => {
      urls.push(url);
      return reply(statuses.shift(), { meals: [] });
    },
    sleep: async (ms) => waits.push(ms),
  });

  assert.deepEqual(await getJson('list.php?i=list'), { meals: [] });
  assert.equal(urls.length, 3);
  assert.equal(urls[0], 'https://api.test/v1/list.php?i=list');
  assert.equal(waits.length, 2);
  assert.ok(waits[1] > waits[0], 'waits grow between attempts');
});

test('createGetJson gives up after the last attempt, and at once on other errors', async () => {
  let calls = 0;
  const always429 = createGetJson({ base: 'b/', fetch: async () => (calls++, reply(429)), sleep: async () => {}, attempts: 4 });
  await assert.rejects(always429('x'), /429/);
  assert.equal(calls, 4);

  calls = 0;
  const notFound = createGetJson({ base: 'b/', fetch: async () => (calls++, reply(404)), sleep: async () => {} });
  await assert.rejects(notFound('x'), /404/);
  assert.equal(calls, 1);
});

test('formatDataFile rewrites the current data files byte for byte, so the PR shows only new lines', async () => {
  const { readFile } = await import('node:fs/promises');
  for (const [kind, file] of [['ingredientes', 'ingredientes'], ['categorias', 'categorias'], ['areas', 'cozinhas']]) {
    const text = await readFile(new URL(`../src/data/${file}.json`, import.meta.url), 'utf8');
    assert.equal(formatDataFile(kind, JSON.parse(text)), text, file);
  }
});

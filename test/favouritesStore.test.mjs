import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFavouritesServer, favouritesKey, refreshFavourites } from '../src/lib/favouritesStore.ts';
import { LEGACY_FAVOURITES_KEY } from '../src/lib/favouritesSync.ts';

const pie = { idMeal: '1', strMeal: 'Pie', strMealThumb: 'pie.jpg' };
const soup = { idMeal: '2', strMeal: 'Soup', strMealThumb: 'soup.jpg', strCategory: 'Starter' };

function memoryStorage(initial = {}) {
  const items = new Map(Object.entries(initial));
  return {
    items,
    getItem: async (key) => items.get(key) ?? null,
    setItem: async (key, value) => void items.set(key, value),
    removeItem: async (key) => void items.delete(key),
  };
}

function fakeServer({ list = { data: [], error: null }, upload = { error: null } } = {}) {
  const calls = [];
  return {
    calls,
    list: async () => (calls.push('list'), list),
    upload: async (meals) => (calls.push(['upload', meals]), upload),
    save: async () => ({ error: null }),
  };
}

test('favouritesKey keeps one local copy per account', () => {
  assert.notEqual(favouritesKey('ana'), favouritesKey('rui'));
  assert.notEqual(favouritesKey('ana'), LEGACY_FAVOURITES_KEY);
});

test('refreshFavourites shows the local copy first, then the account list, and keeps it locally', async () => {
  const storage = memoryStorage({ [favouritesKey('ana')]: JSON.stringify([pie]) });
  const shown = [];

  const message = await refreshFavourites({
    userId: 'ana',
    storage,
    server: fakeServer({ list: { data: [pie, soup], error: null } }),
    show: (list) => shown.push(list),
  });

  assert.equal(message, null);
  assert.deepEqual(shown, [[pie], [pie, soup]]);
  assert.deepEqual(JSON.parse(storage.items.get(favouritesKey('ana'))), [pie, soup]);
});

test('refreshFavourites sends the phone\'s old favourites before reading the account list', async () => {
  const storage = memoryStorage({ [LEGACY_FAVOURITES_KEY]: JSON.stringify([soup]) });
  const server = fakeServer({ list: { data: [soup], error: null } });

  await refreshFavourites({ userId: 'ana', storage, server, show: () => {} });

  assert.deepEqual(server.calls, [['upload', [soup]], 'list']);
  assert.equal(storage.items.has(LEGACY_FAVOURITES_KEY), false);
});

test('refreshFavourites keeps the local copy when the account cannot be read (no network)', async () => {
  const storage = memoryStorage({ [favouritesKey('ana')]: JSON.stringify([pie]) });
  const shown = [];

  const message = await refreshFavourites({
    userId: 'ana',
    storage,
    server: fakeServer({ list: { data: null, error: { message: 'Network request failed' } } }),
    show: (list) => shown.push(list),
  });

  assert.equal(message, null);
  assert.deepEqual(shown, [[pie]]);
  assert.deepEqual(JSON.parse(storage.items.get(favouritesKey('ana'))), [pie]);
});

test('refreshFavourites ignores an unreadable local copy and still reads the account', async () => {
  const shown = [];

  await refreshFavourites({
    userId: 'ana',
    storage: memoryStorage({ [favouritesKey('ana')]: '{oops' }),
    server: fakeServer({ list: { data: [soup], error: null } }),
    show: (list) => shown.push(list),
  });

  assert.deepEqual(shown, [[soup]]);
});

test('refreshFavourites reports a failed move of the old favourites and still reads the account', async () => {
  const storage = memoryStorage({ [LEGACY_FAVOURITES_KEY]: JSON.stringify([soup]) });
  const server = fakeServer({ upload: { error: { message: 'boom' } }, list: { data: [pie], error: null } });
  const shown = [];

  const message = await refreshFavourites({ userId: 'ana', storage, server, show: (l) => shown.push(l) });

  assert.match(message, /favoritos/);
  assert.deepEqual(shown, [[pie]]);
  assert.equal(storage.items.has(LEGACY_FAVOURITES_KEY), true);
});

// Records the query builder chain supabase-js would see, and answers with `result`.
function fakeClient(result) {
  const chains = [];
  const builder = (chain) =>
    new Proxy(
      {},
      {
        get(_, prop) {
          if (prop === 'then') return (resolve) => resolve(result);
          return (...args) => {
            chain.push([prop, ...args]);
            return builder(chain);
          };
        },
      },
    );
  return {
    chains,
    from(table) {
      const chain = [['from', table]];
      chains.push(chain);
      return builder(chain);
    },
  };
}

test('createFavouritesServer reads the account list in the order it was saved', async () => {
  const client = fakeClient({
    data: [
      { id_meal: '1', nome: 'Pie', imagem: 'pie.jpg', categoria: null },
      { id_meal: '2', nome: 'Soup', imagem: 'soup.jpg', categoria: 'Starter' },
    ],
    error: null,
  });

  const { data, error } = await createFavouritesServer(client, 'ana').list();

  assert.equal(error, null);
  assert.deepEqual(data, [pie, soup]);
  assert.deepEqual(client.chains[0], [
    ['from', 'favoritos'],
    ['select', 'id_meal, nome, imagem, categoria'],
    ['order', 'criado_em', { ascending: true }],
  ]);
});

test('createFavouritesServer adds without overwriting favourites the account already has', async () => {
  const client = fakeClient({ error: null });
  const server = createFavouritesServer(client, 'ana');

  await server.upload([pie, soup]);
  await server.save({ tipo: 'adicionar', meal: pie });

  const rows = [
    { user_id: 'ana', id_meal: '1', nome: 'Pie', imagem: 'pie.jpg', categoria: null },
    { user_id: 'ana', id_meal: '2', nome: 'Soup', imagem: 'soup.jpg', categoria: 'Starter' },
  ];
  const options = { onConflict: 'user_id,id_meal', ignoreDuplicates: true };
  assert.deepEqual(client.chains, [
    [['from', 'favoritos'], ['upsert', rows, options]],
    [['from', 'favoritos'], ['upsert', [rows[0]], options]],
  ]);
});

test('createFavouritesServer removes only that recipe from that account', async () => {
  const client = fakeClient({ error: null });

  const { error } = await createFavouritesServer(client, 'ana').save({ tipo: 'remover', meal: pie });

  assert.equal(error, null);
  assert.deepEqual(client.chains[0], [
    ['from', 'favoritos'],
    ['delete'],
    ['eq', 'user_id', 'ana'],
    ['eq', 'id_meal', '1'],
  ]);
});

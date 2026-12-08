import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEGACY_FAVOURITES_KEY, migrateLegacyFavourites, saveFavouriteChange } from '../src/lib/favouritesSync.ts';

const meal = (idMeal) => ({
  idMeal,
  strMeal: `Meal ${idMeal}`,
  strMealThumb: `https://www.themealdb.com/images/media/meals/${idMeal}.jpg`,
  strCategory: 'Chicken',
});

// In-memory stand-in for AsyncStorage, recording every call.
function fakeStorage(items = {}) {
  const calls = [];
  return {
    calls,
    items,
    getItem: async (key) => { calls.push(['getItem', key]); return items[key] ?? null; },
    removeItem: async (key) => { calls.push(['removeItem', key]); delete items[key]; },
  };
}

// Stands in for the account's favourites table.
function fakeUpload(error = null) {
  const uploads = [];
  return { uploads, upload: async (meals) => { uploads.push(meals); return { error }; } };
}

test('migrateLegacyFavourites uploads the phone favourites, then deletes the old key', async () => {
  const storage = fakeStorage({ [LEGACY_FAVOURITES_KEY]: JSON.stringify([meal('1'), meal('2')]) });
  const server = fakeUpload();

  const error = await migrateLegacyFavourites(storage, server.upload);

  assert.equal(error, null);
  assert.deepEqual(server.uploads, [[meal('1'), meal('2')]]);
  assert.equal(storage.items[LEGACY_FAVOURITES_KEY], undefined);
});

test('migrateLegacyFavourites keeps the old key when the upload fails', async () => {
  const saved = JSON.stringify([meal('1')]);
  const storage = fakeStorage({ [LEGACY_FAVOURITES_KEY]: saved });
  const server = fakeUpload({ message: 'Network request failed' });

  const error = await migrateLegacyFavourites(storage, server.upload);

  assert.equal(error, 'Não foi possível guardar os favoritos na conta. Tenta de novo mais tarde.');
  assert.equal(storage.items[LEGACY_FAVOURITES_KEY], saved);
});

test('migrateLegacyFavourites leaves unreadable data in place without uploading', async () => {
  const storage = fakeStorage({ [LEGACY_FAVOURITES_KEY]: '{not json' });
  const server = fakeUpload();

  const error = await migrateLegacyFavourites(storage, server.upload);

  assert.notEqual(error, null);
  assert.deepEqual(server.uploads, []);
  assert.equal(storage.items[LEGACY_FAVOURITES_KEY], '{not json');
});

test('migrateLegacyFavourites clears an empty list without calling the server', async () => {
  const storage = fakeStorage({ [LEGACY_FAVOURITES_KEY]: '[]' });
  const server = fakeUpload();

  const error = await migrateLegacyFavourites(storage, server.upload);

  assert.equal(error, null);
  assert.deepEqual(server.uploads, []);
  assert.equal(storage.items[LEGACY_FAVOURITES_KEY], undefined);
});

test('migrateLegacyFavourites does nothing when the phone has no old favourites', async () => {
  const storage = fakeStorage();
  const server = fakeUpload();

  assert.equal(await migrateLegacyFavourites(storage, server.upload), null);
  assert.deepEqual(server.uploads, []);
  assert.deepEqual(storage.calls, [['getItem', LEGACY_FAVOURITES_KEY]]);
});

// Holds the favourites list the way React state does: updated through functions.
function listState(initial) {
  const state = { list: initial };
  return { state, update: (fn) => { state.list = fn(state.list); } };
}

// A server whose answers the test releases one by one.
function pendingServer() {
  const pending = [];
  const save = (change) => new Promise((resolve) => pending.push({ change, resolve }));
  const answer = (index, error = null) => pending[index].resolve({ error });
  return { pending, save, answer };
}

const ids = (list) => list.map((m) => m.idMeal);

test('saveFavouriteChange shows the change before the server answers', async () => {
  const { state, update } = listState([meal('1')]);
  const server = pendingServer();

  const saving = saveFavouriteChange({ tipo: 'adicionar', meal: meal('2') }, update, server.save);

  assert.deepEqual(ids(state.list), ['1', '2']);
  server.answer(0);
  assert.equal(await saving, null);
  assert.deepEqual(ids(state.list), ['1', '2']);
});

test('saveFavouriteChange undoes an add the server refuses', async () => {
  const { state, update } = listState([meal('1')]);
  const server = pendingServer();

  const saving = saveFavouriteChange({ tipo: 'adicionar', meal: meal('2') }, update, server.save);
  server.answer(0, { message: 'Network request failed' });

  assert.equal(await saving, 'Não foi possível guardar. Verifica a ligação e tenta de novo.');
  assert.deepEqual(ids(state.list), ['1']);
});

test('saveFavouriteChange puts back a removed favourite the server refuses to delete', async () => {
  const { state, update } = listState([meal('1'), meal('2'), meal('3')]);
  const server = pendingServer();

  const saving = saveFavouriteChange({ tipo: 'remover', meal: meal('2') }, update, server.save);
  assert.deepEqual(ids(state.list), ['1', '3']);
  server.answer(0, { message: 'permission denied' });

  assert.notEqual(await saving, null);
  assert.deepEqual(ids(state.list).sort(), ['1', '2', '3']);
});

test('a refused change does not undo a later change that was saved', async () => {
  const { state, update } = listState([]);
  const server = pendingServer();

  const first = saveFavouriteChange({ tipo: 'adicionar', meal: meal('A') }, update, server.save);
  const second = saveFavouriteChange({ tipo: 'adicionar', meal: meal('B') }, update, server.save);
  server.answer(1);
  server.answer(0, { message: 'timeout' });
  await Promise.all([first, second]);

  assert.deepEqual(ids(state.list), ['B']);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAccountStore } from '../src/lib/accountStore.ts';

function memoryStorage(initial = {}) {
  const items = new Map(Object.entries(initial));
  return {
    items,
    getItem: async (key) => items.get(key) ?? null,
    setItem: async (key, value) => void items.set(key, value),
  };
}

// The account as a list of words; every load and save waits until the test answers it.
function setup({ local } = {}) {
  const storage = memoryStorage(local === undefined ? {} : { copy: local });
  const states = [];
  const loads = [];
  const saves = [];
  const wait = (list, extra) => new Promise((resolve) => list.push({ ...extra, resolve }));
  const store = createAccountStore({
    key: 'copy',
    storage,
    empty: [],
    load: () => wait(loads),
    save: (change) => wait(saves, { change }),
    apply: (list, { add, remove }) => [...list.filter((w) => w !== add && w !== remove), ...(add ? [add] : [])],
    onChange: (state) => states.push(state),
  });
  return { storage, store, states, loads, saves, last: () => states.at(-1) };
}

const tick = () => new Promise((resolve) => setImmediate(resolve));
const ok = (data) => ({ data, error: null });
const refused = { data: null, error: { message: 'Network request failed' } };

async function opened(options, list) {
  const s = setup(options);
  const opening = s.store.open();
  await tick();
  s.loads[0].resolve(ok(list));
  await opening;
  return s;
}

test('open shows the local copy first, then the account, and keeps the account copy', async () => {
  const s = setup({ local: '["a"]' });
  const opening = s.store.open();
  await tick();
  assert.deepEqual(s.states, [{ status: 'ready', value: ['a'] }]);

  s.loads[0].resolve(ok(['a', 'b']));
  await opening;

  assert.deepEqual(s.last(), { status: 'ready', value: ['a', 'b'] });
  assert.equal(s.storage.items.get('copy'), '["a","b"]');
});

test('open without network keeps showing the local copy', async () => {
  const s = setup({ local: '["a"]' });
  const opening = s.store.open();
  await tick();
  s.loads[0].resolve(refused);
  await opening;
  assert.deepEqual(s.last(), { status: 'ready', value: ['a'] });
});

// An empty list would look like "nothing planned" when it is really "not known".
test('open without network and without a readable local copy is an error, not an empty list', async () => {
  for (const local of [undefined, '{oops', '"text"']) {
    const s = setup({ local });
    const opening = s.store.open();
    await tick();
    s.loads[0].resolve(refused);
    await opening;
    assert.equal(s.last().status, 'error', String(local));
  }
});

test('refresh after an error shows loading again and then the account', async () => {
  const s = setup();
  const opening = s.store.open();
  await tick();
  s.loads[0].resolve(refused);
  await opening;

  const refreshing = s.store.refresh();
  assert.equal(s.last().status, 'loading');
  s.loads[1].resolve(ok(['a']));
  await refreshing;
  assert.deepEqual(s.last(), { status: 'ready', value: ['a'] });
});

test('a change shows before the server answers and is kept locally once saved', async () => {
  const s = await opened({}, ['a']);
  const changing = s.store.change({ add: 'b' });
  await tick();
  assert.deepEqual(s.last().value, ['a', 'b']);
  assert.equal(s.storage.items.get('copy'), '["a"]');

  s.saves[0].resolve({ error: null });
  assert.equal(await changing, null);
  assert.deepEqual(s.last().value, ['a', 'b']);
  assert.equal(s.storage.items.get('copy'), '["a","b"]');
});

test('a refused change is undone with a message, and later changes stay', async () => {
  const s = await opened({}, ['a']);
  const first = s.store.change({ remove: 'a' });
  const second = s.store.change({ add: 'b' });
  await tick();
  s.saves[0].resolve({ error: { message: 'permission denied' } });
  assert.equal(await first, 'Não foi possível guardar. Verifica a ligação e tenta de novo.');
  await tick();
  s.saves[1].resolve({ error: null });
  assert.equal(await second, null);
  assert.deepEqual(s.last().value, ['a', 'b']);
});

test('a save that throws counts as refused', async () => {
  const s = await opened({}, ['a']);
  const changing = s.store.change({ add: 'b' });
  await tick();
  s.saves[0].resolve(Promise.reject(new Error('boom')));
  assert.notEqual(await changing, null);
  assert.deepEqual(s.last().value, ['a']);
});

// Two quick taps must reach the server in order, or the first would win.
test('changes are sent one at a time, in order', async () => {
  const s = await opened({}, []);
  const first = s.store.change({ add: 'a' });
  const second = s.store.change({ remove: 'a' });
  await tick();
  assert.deepEqual(s.saves.map((x) => x.change), [{ add: 'a' }]);
  s.saves[0].resolve({ error: null });
  await first;
  await tick();
  assert.deepEqual(s.saves.map((x) => x.change), [{ add: 'a' }, { remove: 'a' }]);
  s.saves[1].resolve({ error: null });
  await second;
  assert.deepEqual(s.last().value, []);
});

test('a refresh that started before a change was saved reads the account again', async () => {
  const s = await opened({}, ['a']);
  const refreshing = s.store.refresh();
  const changing = s.store.change({ add: 'b' });
  await tick();
  s.saves[0].resolve({ error: null });
  await changing;
  s.loads[1].resolve(ok(['a'])); // read before `b` was saved
  await tick();
  assert.deepEqual(s.last().value, ['a', 'b']);
  s.loads[2].resolve(ok(['a', 'b']));
  await refreshing;
  assert.deepEqual(s.last().value, ['a', 'b']);
});

test('a refresh keeps showing a change that is still being saved', async () => {
  const s = await opened({}, ['a']);
  const changing = s.store.change({ add: 'b' });
  const refreshing = s.store.refresh();
  await tick();
  s.loads[1].resolve(ok(['a', 'c']));
  await refreshing;
  assert.deepEqual(s.last().value, ['a', 'c', 'b']);
  s.saves[0].resolve({ error: null });
  await changing;
});

test('a change is refused while the account is not known yet', async () => {
  const s = setup();
  const opening = s.store.open();
  assert.equal(await s.store.change({ add: 'b' }), 'Não foi possível guardar. Verifica a ligação e tenta de novo.');
  await tick();
  assert.deepEqual(s.saves, []);
  s.loads[0].resolve(ok([]));
  await opening;
});

test('after close, late answers are neither shown nor kept on the phone', async () => {
  const s = await opened({}, ['a']);
  const refreshing = s.store.refresh();
  const changing = s.store.change({ add: 'b' });
  await tick();
  s.store.close();
  s.storage.items.clear(); // signing out deletes the copy
  const shown = s.states.length;
  s.saves[0].resolve({ error: null });
  s.loads[1].resolve(ok(['x']));
  await Promise.all([refreshing, changing]);
  assert.equal(s.states.length, shown);
  assert.equal(s.storage.items.size, 0);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyTick, createPlanServer, createTicksServer, localCopyKeys, planKey, ticksKey } from '../src/lib/mealPrepStore.ts';

// Records the query builder chain supabase-js would see, and answers with `result`.
function fakeClient(result) {
  const chains = [];
  const builder = (chain) =>
    new Proxy({}, {
      get(_, prop) {
        if (prop === 'then') return (resolve) => resolve(result);
        return (...args) => (chain.push([prop, ...args]), builder(chain));
      },
    });
  return { chains, from: (table) => { const chain = [['from', table]]; chains.push(chain); return builder(chain); } };
}

const lunch = { data: '2026-12-21', refeicao: 'almoco', idMeal: '1', nome: 'Pie', imagem: 'pie.jpg', porcoes: null };
const lunchRow = { data: '2026-12-21', refeicao: 'almoco', id_meal: '1', nome: 'Pie', imagem: 'pie.jpg', porcoes: null };

// Newest first: the API cuts long answers, and old weeks are the ones to lose.
test('the plan is read newest day first', async () => {
  const client = fakeClient({ data: [lunchRow], error: null });
  assert.deepEqual(await createPlanServer(client, 'ana').load(), { data: [lunch], error: null });
  assert.deepEqual(client.chains[0], [
    ['from', 'plano'],
    ['select', 'data, refeicao, id_meal, nome, imagem, porcoes'],
    ['order', 'data', { ascending: false }],
  ]);
});

test('a plan that cannot be read is an error, not an empty plan', async () => {
  const error = { message: 'relation "plano" does not exist' };
  assert.deepEqual(await createPlanServer(fakeClient({ data: null, error }), 'ana').load(), { data: null, error });
});

test('planning a slot overwrites the slot in that account', async () => {
  const client = fakeClient({ error: null });
  await createPlanServer(client, 'ana').save({ tipo: 'definir', entrada: lunch });
  assert.deepEqual(client.chains[0], [
    ['from', 'plano'],
    ['upsert', { user_id: 'ana', ...lunchRow }, { onConflict: 'user_id,data,refeicao' }],
  ]);
});

test('removing a slot deletes only that slot of that account', async () => {
  const client = fakeClient({ error: null });
  await createPlanServer(client, 'ana').save({ tipo: 'remover', data: '2026-12-21', refeicao: 'almoco' });
  assert.deepEqual(client.chains[0], [
    ['from', 'plano'], ['delete'],
    ['eq', 'user_id', 'ana'], ['eq', 'data', '2026-12-21'], ['eq', 'refeicao', 'almoco'],
  ]);
});

test('ticked items are read for one week', async () => {
  const client = fakeClient({ data: [{ chave_ingrediente: 'egg|un' }], error: null });
  assert.deepEqual(await createTicksServer(client, 'ana', '2026-12-21').load(), { data: ['egg|un'], error: null });
  assert.deepEqual(client.chains[0], [
    ['from', 'compras_marcadas'], ['select', 'chave_ingrediente'], ['eq', 'semana', '2026-12-21'],
  ]);
});

test('ticking adds the row of that week and unticking deletes it', async () => {
  const client = fakeClient({ error: null });
  const server = createTicksServer(client, 'ana', '2026-12-21');
  await server.save({ chave: 'egg|un', marcado: true });
  await server.save({ chave: 'egg|un', marcado: false });
  assert.deepEqual(client.chains, [
    [
      ['from', 'compras_marcadas'],
      [
        'upsert',
        { user_id: 'ana', semana: '2026-12-21', chave_ingrediente: 'egg|un' },
        { onConflict: 'user_id,semana,chave_ingrediente', ignoreDuplicates: true },
      ],
    ],
    [
      ['from', 'compras_marcadas'], ['delete'],
      ['eq', 'user_id', 'ana'], ['eq', 'semana', '2026-12-21'], ['eq', 'chave_ingrediente', 'egg|un'],
    ],
  ]);
});

test('applyTick adds a key once and removes it', () => {
  assert.deepEqual(applyTick(['a'], { chave: 'b', marcado: true }), ['a', 'b']);
  assert.deepEqual(applyTick(['a'], { chave: 'a', marcado: true }), ['a']);
  assert.deepEqual(applyTick(['a', 'b'], { chave: 'a', marcado: false }), ['b']);
});

test('signing out finds every local copy of that account and nothing else', () => {
  const ana = [planKey('ana'), ticksKey('ana', '2026-12-21'), ticksKey('ana', '2026-12-28')];
  const others = [planKey('rui'), ticksKey('rui', '2026-12-21'), '@speedymeal_favourites:ana', 'sb-auth-token'];
  assert.deepEqual(localCopyKeys([...others, ...ana], 'ana').sort(), ana.sort());
});

// Checks the curated search data files and runs real Portuguese queries through them.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import areas from '../src/data/cozinhas.json' with { type: 'json' };
import categorias from '../src/data/categorias.json' with { type: 'json' };
import ingredientes from '../src/data/ingredientes.json' with { type: 'json' };
import pratos from '../src/data/pratos.json' with { type: 'json' };
import { buildSearchVocabulary, parseQuery } from '../src/lib/ptSearch.ts';

const CATEGORIAS = ['talho', 'peixe', 'frescos', 'laticinios', 'mercearia', 'outros'];

test('every dictionary entry has a Portuguese name and a valid category', () => {
  const bad = Object.entries(ingredientes).filter(
    ([, info]) => typeof info.nome !== 'string' || !info.nome.trim() || !CATEGORIAS.includes(info.categoria),
  );
  assert.deepEqual(bad, []);
  assert.ok(Object.keys(ingredientes).length >= 990, 'covers the TheMealDB ingredient list');
});

test('every TheMealDB category has a Portuguese name', () => {
  const api = ['Beef', 'Breakfast', 'Chicken', 'Dessert', 'Goat', 'Lamb', 'Miscellaneous', 'Pasta', 'Pork',
    'Seafood', 'Side', 'Starter', 'Vegan', 'Vegetarian'];
  assert.deepEqual(api.filter((c) => !categorias[c]?.[0]?.trim()), []);
});

test('every cuisine with recipes has a Portuguese name', () => {
  const api = ['Algerian', 'Australian', 'British', 'Canadian', 'Chinese', 'Croatian', 'Egyptian', 'Filipino',
    'Greek', 'Irish', 'Italian', 'Jamaican', 'Japanese', 'Kenyan', 'Malaysian', 'Mexican', 'Moroccan', 'Polish',
    'Portuguese', 'Russian', 'Saudi Arabian', 'Spanish', 'Syrian', 'Thai', 'Tunisian', 'Turkish', 'Ukrainian',
    'Uruguayan', 'Vietnamese'];
  assert.deepEqual(api.filter((a) => !areas[a]?.[0]?.trim()), []);
});

const vocab = buildSearchVocabulary({ ingredientes, categorias, areas, pratos });
// The English API queries a Portuguese search turns into, as "tipo en".
const queries = (q) => parseQuery(q, vocab).flatMap((t) => t.consultas.map((c) => `${c.tipo} ${c.en}`));

test('real Portuguese searches reach the right API queries', () => {
  const cases = [
    ['frango com caril', ['ingrediente Chicken', 'categoria Chicken', 'nome curry']],
    ['bacalhau', ['ingrediente Salt Cod']],
    ['peito de frango', ['ingrediente Chicken Breast']],
    ['grão-de-bico', ['ingrediente Chickpeas']],
    ['sobremesas', ['categoria Dessert']],
    ['comida portuguesa', ['area Portuguese']],
    // Recipes use country names for these (filter.php?a=American finds nothing).
    ['comida americana', ['area United States']],
    ['cozinha francesa', ['area France']],
    ['caril indiano', ['area India', 'nome curry']],
    ['receita norueguesa', ['area Norway']],
    ['comida holandesa', ['area Netherlands']],
    ['empanadas argentinas', ['area Argentina']],
    ['comida venezuelana', ['area Venezuela']],
    ['cozinha eslovaca', ['area Slovakia']],
    ['sopa de lentilhas', ['nome soup', 'ingrediente Lentils']],
    ['massa com cogumelos', ['categoria Pasta', 'ingrediente Mushrooms']],
  ];
  for (const [q, want] of cases) {
    const got = queries(q);
    assert.deepEqual(want.filter((w) => !got.includes(w)), [], `${q} → ${got.join(', ')}`);
  }
});

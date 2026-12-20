import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyPlanChange, entryAt, firstFreeSlot, pickerRecipes } from '../src/lib/plan.ts';

const entry = (data, refeicao, idMeal, porcoes = 2) => ({
  data, refeicao, idMeal, nome: `Meal ${idMeal}`, imagem: `${idMeal}.jpg`, porcoes,
});

test('entryAt finds the recipe of one day and meal', () => {
  const plan = [entry('2026-12-21', 'almoco', '1'), entry('2026-12-21', 'jantar', '2')];
  assert.equal(entryAt(plan, '2026-12-21', 'jantar').idMeal, '2');
  assert.equal(entryAt(plan, '2026-12-22', 'jantar'), undefined);
});

test('planning a slot replaces what it had and leaves the others', () => {
  const lunch = entry('2026-12-21', 'almoco', '1');
  const dinner = entry('2026-12-21', 'jantar', '2');
  const other = entry('2026-12-21', 'almoco', '3', null);
  const plan = applyPlanChange([lunch, dinner], { tipo: 'definir', entrada: other });
  assert.equal(plan.length, 2);
  assert.deepEqual(entryAt(plan, '2026-12-21', 'almoco'), other);
  assert.deepEqual(entryAt(plan, '2026-12-21', 'jantar'), dinner);
});

test('removing a slot leaves the other meal of that day', () => {
  const plan = [entry('2026-12-21', 'almoco', '1'), entry('2026-12-21', 'jantar', '2')];
  assert.deepEqual(applyPlanChange(plan, { tipo: 'remover', data: '2026-12-21', refeicao: 'almoco' }), [plan[1]]);
});

const meta = (idMeal, tempoMin, boaParaMealPrep) => [
  idMeal,
  { idMeal, nome: `Curada ${idMeal}`, imagem: `${idMeal}.jpg`, tempoMin, boaParaMealPrep, dificuldade: 'facil', tags: [] },
];
const summary = (idMeal) => ({ idMeal, strMeal: `Meal ${idMeal}`, strMealThumb: `${idMeal}.jpg` });
const curated = new Map([meta('10', 15, false), meta('11', 45, true), meta('12', 20, true)]);
const ids = (list) => list.map((r) => r.idMeal);

test('the picker puts good-for-meal-prep results first without dropping any', () => {
  const found = [summary('1'), summary('10'), summary('11')];
  assert.deepEqual(ids(pickerRecipes({ found, favourites: [], curated, speedy: false })), ['11', '1', '10']);
});

test('the picker keeps only Speedy recipes when the chip is on', () => {
  const found = [summary('1'), summary('10'), summary('11'), summary('12')];
  assert.deepEqual(ids(pickerRecipes({ found, favourites: [], curated, speedy: true })), ['12', '10']);
});

test('before a search the picker suggests favourites and curated recipes, once each', () => {
  const list = pickerRecipes({ found: null, favourites: [summary('1'), summary('10')], curated, speedy: false });
  assert.deepEqual(ids(list), ['11', '12', '1', '10']);
  assert.deepEqual(list[0], { idMeal: '11', strMeal: 'Curada 11', strMealThumb: '11.jpg' });
});

test('a search with no results shows none, not the suggestions', () => {
  assert.deepEqual(pickerRecipes({ found: [], favourites: [summary('1')], curated, speedy: false }), []);
});

test('the suggested slot is the first free one whose meal time has not passed', () => {
  const days = ['2026-12-21', '2026-12-22'];
  const at = (hour) => new Date(2026, 11, 21, hour, 0);
  const lunch = entry('2026-12-21', 'almoco', '1');
  const dinner = entry('2026-12-21', 'jantar', '2');
  const cases = [
    [[], at(9), '2026-12-21', 'almoco'],
    [[lunch], at(9), '2026-12-21', 'jantar'],
    [[], at(16), '2026-12-21', 'jantar'],
    [[dinner], at(16), '2026-12-22', 'almoco'],
    [[], at(23), '2026-12-22', 'almoco'],
  ];
  for (const [plan, now, data, refeicao] of cases) {
    assert.deepEqual(firstFreeSlot(plan, days, now), { data, refeicao }, `${now.getHours()}h, ${plan.length}`);
  }
});

test('with every slot taken the suggestion is still a slot that can be replaced', () => {
  const plan = [entry('2026-12-21', 'almoco', '1'), entry('2026-12-21', 'jantar', '2')];
  assert.deepEqual(firstFreeSlot(plan, ['2026-12-21'], new Date(2026, 11, 21, 9)), { data: '2026-12-21', refeicao: 'almoco' });
});

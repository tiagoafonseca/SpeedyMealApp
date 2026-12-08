import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planNotifications } from '../src/lib/notificationPlan.ts';

// A zone far from UTC, so a local-vs-UTC mix-up moves the hour or the day.
process.env.TZ = 'Asia/Tokyo';

// "YYYY-MM-DD HH:MM" in the phone's local time.
function local(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

test('schedules the next 14 lunch and dinner slots after now, in local time', () => {
  const now = new Date(2026, 11, 7, 15, 0); // Monday 15:00, lunch already past

  const slots = planNotifications([], now).map((n) => local(n.quando));

  assert.deepEqual(slots, [
    '2026-12-07 20:00',
    '2026-12-08 13:00', '2026-12-08 20:00',
    '2026-12-09 13:00', '2026-12-09 20:00',
    '2026-12-10 13:00', '2026-12-10 20:00',
    '2026-12-11 13:00', '2026-12-11 20:00',
    '2026-12-12 13:00', '2026-12-12 20:00',
    '2026-12-13 13:00', '2026-12-13 20:00',
    '2026-12-14 13:00',
  ]);
});

test('a slot at exactly the current time is not scheduled', () => {
  const now = new Date(2026, 11, 7, 13, 0);

  assert.equal(local(planNotifications([], now)[0].quando), '2026-12-07 20:00');
});

test('a planned slot names the recipe and its portions', () => {
  const now = new Date(2026, 11, 7, 9, 0);
  const plan = [
    { data: '2026-12-07', refeicao: 'almoco', nome: 'Teriyaki Chicken', porcoes: 2 },
    { data: '2026-12-07', refeicao: 'jantar', nome: 'Shakshuka', porcoes: 1 },
    { data: '2026-12-08', refeicao: 'almoco', nome: 'Pad Thai', porcoes: null }, // no curated meta
  ];

  const [almoco, jantar, amanha] = planNotifications(plan, now).map((n) => n.corpo);

  assert.equal(almoco, 'Almoço de hoje: Teriyaki Chicken (2 porções)');
  assert.equal(jantar, 'Jantar de hoje: Shakshuka (1 porção)');
  assert.equal(amanha, 'Almoço de hoje: Pad Thai');
});

test('an unplanned slot gets the generic text for its meal', () => {
  const now = new Date(2026, 11, 7, 9, 0);
  const plan = [{ data: '2026-12-08', refeicao: 'jantar', nome: 'Pad Thai', porcoes: 2 }];

  const [almoco, jantar] = planNotifications(plan, now);

  assert.equal(almoco.refeicao, 'almoco');
  assert.match(almoco.corpo, /almoço/i);
  assert.match(jantar.corpo, /jantar/i);
  for (const n of [almoco, jantar]) assert.doesNotMatch(n.corpo, /Pad Thai/);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayLabel, isEditable, localDate, weekDays, weekLabel, weekStart } from '../src/lib/week.ts';

// A zone far from UTC, so a local-vs-UTC mix-up changes the day.
process.env.TZ = 'Asia/Tokyo';

test('weekStart returns the Monday of the week, Sunday included', () => {
  const cases = [
    ['2026-12-07', '2026-12-07'], // Monday
    ['2026-12-09', '2026-12-07'], // Wednesday
    ['2026-12-13', '2026-12-07'], // Sunday stays in the same week
    ['2027-01-01', '2026-12-28'], // Friday, week starts in the previous year
    ['2026-03-01', '2026-02-23'], // Sunday after February
  ];
  for (const [date, monday] of cases) {
    assert.equal(weekStart(date), monday, date);
  }
});

test('weekDays lists Monday to Sunday across a month boundary', () => {
  assert.deepEqual(weekDays('2026-11-30'), [
    '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06',
  ]);
});

test('localDate uses the phone calendar, not UTC', () => {
  const justAfterMidnight = new Date(2026, 11, 7, 0, 30); // 7 Dec 00:30 in Tokyo = 6 Dec in UTC
  assert.equal(localDate(justAfterMidnight), '2026-12-07');
});

test('isEditable allows today and future days, not past ones', () => {
  assert.equal(isEditable('2026-12-05', '2026-12-06'), false);
  assert.equal(isEditable('2026-12-06', '2026-12-06'), true);
  assert.equal(isEditable('2027-01-02', '2026-12-06'), true);
});

test('dayLabel names the day in PT-PT', () => {
  assert.equal(dayLabel('2026-12-21'), 'Segunda, 21 dez');
  assert.equal(dayLabel('2026-12-27'), 'Domingo, 27 dez');
  assert.equal(dayLabel('2027-03-02'), 'Terça, 2 mar');
});

test('weekLabel writes the month once, or both when the week crosses months', () => {
  assert.equal(weekLabel('2026-12-21'), '21 – 27 dez');
  assert.equal(weekLabel('2026-12-28'), '28 dez – 3 jan');
});

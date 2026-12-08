import assert from 'node:assert/strict';
import { test } from 'node:test';
import { conservacaoText, dificuldadeLabel, displayName, formatTempo, tagLabel } from '../src/lib/recipeLabels.ts';
import { TAGS } from '../src/lib/recipeMeta.ts';

test('formatTempo writes minutes, and hours past the hour', () => {
  assert.equal(formatTempo(15), '15 min');
  assert.equal(formatTempo(60), '1 h');
  assert.equal(formatTempo(90), '1 h 30 min');
  assert.equal(formatTempo(225), '3 h 45 min');
});

test('dificuldadeLabel writes the PT-PT word with its accent', () => {
  assert.equal(dificuldadeLabel('facil'), 'Fácil');
  assert.equal(dificuldadeLabel('media'), 'Média');
  assert.equal(dificuldadeLabel('dificil'), 'Difícil');
});

test('tagLabel shows every curated tag with capital and accents', () => {
  assert.equal(tagLabel('sem gluten'), 'Sem glúten');
  assert.equal(tagLabel('alto em proteina'), 'Alto em proteína');
  for (const tag of TAGS) {
    const label = tagLabel(tag);
    assert.equal(label[0], label[0].toUpperCase(), tag);
  }
});

test('tagLabel leaves an unknown tag readable instead of failing', () => {
  assert.equal(tagLabel('sem lactose'), 'Sem lactose');
});

test('conservacaoText says where and for how long, in days or months', () => {
  assert.equal(conservacaoText({ local: 'frigorifico', dias: 1 }), 'Frigorífico: até 1 dia');
  assert.equal(conservacaoText({ local: 'frigorifico', dias: 3 }), 'Frigorífico: até 3 dias');
  assert.equal(conservacaoText({ local: 'congelador', dias: 30 }), 'Congelador: até 1 mês');
  assert.equal(conservacaoText({ local: 'congelador', dias: 90 }), 'Congelador: até 3 meses');
  assert.equal(conservacaoText({ local: 'congelador', dias: 45 }), 'Congelador: até 45 dias');
});

test('displayName shows the first PT-PT name of a category or cuisine, or the API name', () => {
  const names = { Seafood: ['Peixe e marisco', 'Marisco'], Portuguese: ['Portuguesa', 'Português'] };
  assert.equal(displayName(names, 'Seafood'), 'Peixe e marisco');
  assert.equal(displayName(names, 'Portuguese'), 'Portuguesa');
  assert.equal(displayName(names, 'Goat'), 'Goat');
});

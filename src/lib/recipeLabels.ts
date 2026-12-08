// PT-PT text for curated recipe metadata (spec 5.1, 5.4).

import type { Conservacao, Dificuldade } from './recipeMeta.ts';

export function formatTempo(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

const DIFICULDADE: Record<Dificuldade, string> = { facil: 'Fácil', media: 'Média', dificil: 'Difícil' };

export function dificuldadeLabel(d: Dificuldade): string {
  return DIFICULDADE[d];
}

// The file stores tags without accents (spec 5.1); the screen shows them properly written.
const TAG_LABELS: Record<string, string> = {
  'sem gluten': 'Sem glúten',
  'alto em proteina': 'Alto em proteína',
};

export function tagLabel(tag: string): string {
  return TAG_LABELS[tag] ?? tag.charAt(0).toUpperCase() + tag.slice(1);
}

const LOCAL = { frigorifico: 'Frigorífico', congelador: 'Congelador' } as const;

export function conservacaoText({ local, dias }: Conservacao): string {
  const meses = dias / 30;
  const prazo = Number.isInteger(meses)
    ? `${meses} ${meses === 1 ? 'mês' : 'meses'}`
    : `${dias} ${dias === 1 ? 'dia' : 'dias'}`;
  return `${LOCAL[local]}: até ${prazo}`;
}

/** First PT-PT name from categorias.json / cozinhas.json; the API name when there is none. */
export function displayName(names: Record<string, string[]>, en: string): string {
  return names[en]?.[0] ?? en;
}

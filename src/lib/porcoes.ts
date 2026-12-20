// Servings selector in the recipe detail (spec 5.2, 5.3). Only recipes with
// meta have base servings; the others show their measures as written.
// Pure module: no React Native imports, so it runs under `node --test`.

import { scaleMeasure, translateMeasure } from './quantities.ts';

export const PORCOES_MIN = 1;
export const PORCOES_MAX = 20;

/** Servings after pressing − (delta -1) or + (delta 1), kept within the limits. */
export function stepPorcoes(current: number, delta: number): number {
  return Math.min(PORCOES_MAX, Math.max(PORCOES_MIN, current + delta));
}

export function porcoesLabel(n: number): string {
  return `${n} ${n === 1 ? 'porção' : 'porções'}`;
}

/**
 * The measure of each ingredient in PT-PT, scaled by porcoes / porcoesBase in
 * its written unit. Without base servings (no meta) nothing is scaled.
 */
export function measureLines(
  ingredients: { measure: string }[],
  porcoes: number | null,
  porcoesBase: number | null,
): string[] {
  return ingredients.map(({ measure }) => {
    if (!measure) return '';
    if (porcoes === null || !porcoesBase) return translateMeasure(measure);
    return scaleMeasure(measure, porcoes / porcoesBase);
  });
}

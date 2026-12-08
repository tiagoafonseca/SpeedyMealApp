// Curated recipe metadata layered over TheMealDB (spec 5.1, 5.2, 5.7).
// Pure module: no React Native imports, so it runs under `node --test`.

export type Dificuldade = 'facil' | 'media' | 'dificil';

export interface Conservacao {
  local: 'frigorifico' | 'congelador';
  dias: number;
}

export interface RecipeMeta {
  idMeal: string;
  /** Snapshot of the API name and image, so Rápidas renders without API calls. */
  nome: string;
  imagem: string;
  /** Only reviewed entries appear in the app. */
  revisto: boolean;
  tempoMin: number;
  dificuldade: Dificuldade;
  tags: string[];
  porcoesBase: number;
  boaParaMealPrep: boolean;
  conservacao: Conservacao[];
}

/**
 * Reviewed entries by idMeal; unreviewed ones behave as recipes without meta.
 * `rascunhos` also keeps drafts, so the screens can be tried before the review.
 */
export function curate(entries: RecipeMeta[], { rascunhos = false } = {}): Map<string, RecipeMeta> {
  return new Map(entries.filter((e) => rascunhos || e.revisto).map((e) => [e.idMeal, e]));
}

/** Tags the curated file may use (PT-PT, no accents as in spec 5.1), so filters group them. */
export const TAGS = [
  'vegetariano',
  'vegano',
  'sem gluten',
  'alto em proteina',
  'picante',
  'sopa',
  'salada',
  'massa',
  'arroz',
  'peixe',
  'marisco',
] as const;

/** Rápidas and the Speedy chip: curated recipes of at most this many minutes. */
export const SPEEDY_MAX_MIN = 20;

export interface Filtros {
  speedy?: boolean;
  dificuldade?: Dificuldade[];
  tags?: string[];
  tempoMax?: number;
}

export function filterRecipes<T extends { idMeal: string }>(
  recipes: T[],
  curated: Map<string, RecipeMeta>,
  filtros: Filtros,
): T[] {
  const { speedy, dificuldade = [], tags = [], tempoMax } = filtros;
  const active = speedy || dificuldade.length > 0 || tags.length > 0 || tempoMax !== undefined;
  if (!active) return recipes;
  // Every filter reads meta, so recipes without it drop out (spec 5.2).
  return recipes.filter((recipe) => {
    const meta = curated.get(recipe.idMeal);
    if (!meta) return false;
    if (speedy && meta.tempoMin > SPEEDY_MAX_MIN) return false;
    if (tempoMax !== undefined && meta.tempoMin > tempoMax) return false;
    if (dificuldade.length > 0 && !dificuldade.includes(meta.dificuldade)) return false;
    return tags.every((tag) => meta.tags.includes(tag));
  });
}

export function sortForMealPrep<T extends { idMeal: string }>(
  recipes: T[],
  curated: Map<string, RecipeMeta>,
): T[] {
  const good = (r: T) => curated.get(r.idMeal)?.boaParaMealPrep === true;
  return [...recipes.filter(good), ...recipes.filter((r) => !good(r))];
}

const DIFICULDADES: Dificuldade[] = ['facil', 'media', 'dificil'];
const LOCAIS: Conservacao['local'][] = ['frigorifico', 'congelador'];

const isText = (v: unknown) => typeof v === 'string' && v.trim() !== '';
const isPositive = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v > 0;

// Required fields of a reviewed entry, in the order errors are reported.
const CHECKS: [keyof RecipeMeta, (v: unknown) => boolean][] = [
  ['nome', isText],
  ['imagem', isText],
  ['tempoMin', isPositive],
  ['dificuldade', (v) => DIFICULDADES.includes(v as Dificuldade)],
  ['tags', (v) => Array.isArray(v) && v.every(isText)],
  ['porcoesBase', isPositive],
  ['boaParaMealPrep', (v) => typeof v === 'boolean'],
  [
    'conservacao',
    (v) =>
      Array.isArray(v) &&
      v.length > 0 &&
      v.every((c) => LOCAIS.includes(c?.local) && isPositive(c?.dias)),
  ],
];

/** Errors as "<idMeal>: <field>"; drafts (revisto false) are not checked (spec 5.7). */
export function validateMeta(entries: RecipeMeta[]): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const entry of entries) {
    if (seen.has(entry.idMeal)) errors.push(`${entry.idMeal}: idMeal repetido`);
    seen.add(entry.idMeal);
    if (entry.revisto !== true) continue;
    for (const [field, valid] of CHECKS) {
      if (!valid(entry[field])) errors.push(`${entry.idMeal}: ${field}`);
    }
  }
  return errors;
}

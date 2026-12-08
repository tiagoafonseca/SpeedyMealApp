// Search that understands Portuguese (spec 5.2, 5.4): turns a PT-PT query into
// TheMealDB queries in English. Pure module, runs under `node --test`.

import type { IngredientInfo } from './ingredients.ts';

export type ConsultaTipo = 'nome' | 'ingrediente' | 'categoria' | 'area';

/** One API call: search by name, or filter by ingredient, category or cuisine. */
export interface Consulta {
  tipo: ConsultaTipo;
  en: string;
}

/** A word or phrase of the query and the API calls that answer it. */
export interface Termo {
  texto: string;
  consultas: Consulta[];
}

export interface VocabularySources {
  /** Ingredient dictionary: English name → PT-PT name. */
  ingredientes: Record<string, IngredientInfo>;
  /** API category → PT-PT names; the first is the one shown. */
  categorias: Record<string, string[]>;
  /** API cuisine (strArea) → PT-PT names; the first is the one shown. */
  areas: Record<string, string[]>;
  /** PT-PT dish word → English words used in recipe names. */
  pratos: Record<string, string[]>;
}

export type SearchVocabulary = Map<string, Consulta[]>;

// Words that carry no search meaning ("frango com caril", "comida italiana").
const FILLER = new Set([
  'a', 'o', 'os', 'as', 'e', 'de', 'do', 'da', 'dos', 'das', 'com', 'em', 'no', 'na', 'nos', 'nas',
  'ao', 'para', 'por', 'um', 'uma', 'receita', 'comida', 'prato',
]);

// Simple Portuguese plurals, applied the same way to the query and the vocabulary.
function singularPt(word: string): string {
  if (word.length <= 3) return word;
  if (word.endsWith('oes') || word.endsWith('aes')) return `${word.slice(0, -3)}ao`;
  if (word.endsWith('res') || word.endsWith('zes') || word.endsWith('ses')) return word.slice(0, -2);
  if (word.endsWith('ns')) return `${word.slice(0, -2)}m`;
  if (word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

/** Lower case, no accents or punctuation, singular words. */
function tokens(text: string): string[] {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map(singularPt);
}

export function buildSearchVocabulary(sources: VocabularySources): SearchVocabulary {
  const vocab: SearchVocabulary = new Map();
  const add = (pt: string, consulta: Consulta) => {
    const key = tokens(pt).join(' ');
    if (!key) return;
    const list = vocab.get(key) ?? [];
    if (!list.some((c) => c.tipo === consulta.tipo && c.en === consulta.en)) list.push(consulta);
    vocab.set(key, list);
  };
  for (const [en, { nome }] of Object.entries(sources.ingredientes)) {
    // Spec 5.2: an ingredient is found by filter and by recipe name.
    add(nome, { tipo: 'ingrediente', en });
    add(nome, { tipo: 'nome', en });
  }
  for (const [en, pts] of Object.entries(sources.categorias)) {
    for (const pt of pts) add(pt, { tipo: 'categoria', en });
  }
  for (const [en, pts] of Object.entries(sources.areas)) {
    for (const pt of pts) add(pt, { tipo: 'area', en });
  }
  for (const [pt, ens] of Object.entries(sources.pratos)) {
    for (const en of ens) add(pt, { tipo: 'nome', en });
  }
  return vocab;
}

export function parseQuery(query: string, vocab: SearchVocabulary): Termo[] {
  const words = tokens(query);
  let longest = 1;
  for (const key of vocab.keys()) longest = Math.max(longest, key.split(' ').length);

  const termos: Termo[] = [];
  for (let i = 0; i < words.length; ) {
    let matched = false;
    // Longest phrase first, so "peito de frango" wins over "frango".
    for (let size = Math.min(longest, words.length - i); size >= 1 && !matched; size--) {
      const texto = words.slice(i, i + size).join(' ');
      const consultas = vocab.get(texto);
      if (consultas) {
        termos.push({ texto, consultas });
        i += size;
        matched = true;
      }
    }
    if (matched) continue;
    const word = words[i++];
    // Unknown words are searched by recipe name, so English queries still work.
    if (!FILLER.has(word)) termos.push({ texto: word, consultas: [{ tipo: 'nome', en: word }] });
  }
  return termos;
}

export async function runSearch<T extends { idMeal: string }>(
  termos: Termo[],
  api: (consulta: Consulta) => Promise<T[]>,
): Promise<T[]> {
  // One failed request (a 429, say) only loses its own results; all failing is an error.
  const settled = await Promise.all(termos.map((termo) => Promise.allSettled(termo.consultas.map(api))));
  const outcomes = settled.flat();
  const failure = outcomes.find((o): o is PromiseRejectedResult => o.status === 'rejected');
  if (failure && outcomes.every((o) => o.status === 'rejected')) throw failure.reason;
  const perTerm = settled.map((results) =>
    results.flatMap((o) => (o.status === 'fulfilled' ? o.value : [])),
  );
  // First-seen order, and how many terms each recipe answers.
  const found = new Map<string, { meal: T; terms: number }>();
  for (const meals of perTerm) {
    for (const id of new Set(meals.map((m) => m.idMeal))) {
      const entry = found.get(id);
      if (entry) entry.terms++;
      else found.set(id, { meal: meals.find((m) => m.idMeal === id)!, terms: 1 });
    }
  }
  // Array sort is stable, so ties keep the API order.
  return [...found.values()].sort((a, b) => b.terms - a.terms).map((e) => e.meal);
}

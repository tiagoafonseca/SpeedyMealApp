// Daily sync of the curated search data with TheMealDB (spec 5.9): finds the
// ingredients, categories and cuisines the API has gained and adds draft entries
// for review. Network and translation are passed in, so this runs under `node --test`.

import type { Categoria, IngredientInfo } from '../../src/lib/ingredients.ts';
import { ingredientKey } from '../../src/lib/quantities.ts';

const CATEGORIAS: Categoria[] = ['talho', 'peixe', 'frescos', 'laticinios', 'mercearia', 'outros'];

export interface SearchData {
  ingredientes: Record<string, IngredientInfo>;
  categorias: Record<string, string[]>;
  areas: Record<string, string[]>;
}

/** Names as TheMealDB lists them today. */
export interface ApiLists {
  ingredientes: string[];
  categorias: string[];
  areas: string[];
}

export interface Novos {
  ingredientes: string[];
  categorias: string[];
  areas: string[];
}

/** Proposes PT-PT names; may answer only some names, or nothing. */
export interface Translator {
  ingredientes(names: string[]): Promise<Record<string, IngredientInfo>>;
  nomes(kind: 'categorias' | 'areas', names: string[]): Promise<Record<string, string[]>>;
}

/** API names missing from `known`, once each, in API order. */
function missing(apiNames: string[], known: Record<string, unknown>, key: (name: string) => string): string[] {
  const seen = new Set(Object.keys(known).map(key));
  const result: string[] = [];
  for (const raw of apiNames) {
    const name = raw.trim();
    if (!name || seen.has(key(name))) continue;
    seen.add(key(name));
    result.push(name);
  }
  return result;
}

const exact = (name: string) => name.trim();

// Only answers for names that were asked, with a usable name; otherwise the English name.
function ingredientDraft(name: string, proposal: IngredientInfo | undefined): IngredientInfo {
  const nome = typeof proposal?.nome === 'string' && proposal.nome.trim() ? proposal.nome.trim() : name;
  const categoria = CATEGORIAS.includes(proposal?.categoria as Categoria) ? proposal!.categoria : 'outros';
  return { nome, categoria };
}

function namesDraft(name: string, proposal: string[] | undefined): string[] {
  const nomes = (Array.isArray(proposal) ? proposal : [])
    .filter((n) => typeof n === 'string' && n.trim())
    .map((n) => n.trim());
  return nomes.length > 0 ? nomes : [name];
}

export async function syncMealDb(
  current: SearchData,
  api: ApiLists,
  translator: Translator,
): Promise<{ data: SearchData; novos: Novos }> {
  const novos: Novos = {
    ingredientes: missing(api.ingredientes, current.ingredientes, ingredientKey),
    categorias: missing(api.categorias, current.categorias, exact),
    areas: missing(api.areas, current.areas, exact),
  };

  const ingredientes = { ...current.ingredientes };
  if (novos.ingredientes.length > 0) {
    const proposals = await translator.ingredientes(novos.ingredientes);
    for (const name of novos.ingredientes) ingredientes[name] = ingredientDraft(name, proposals[name]);
  }

  const withNames = async (kind: 'categorias' | 'areas') => {
    const result = { ...current[kind] };
    if (novos[kind].length === 0) return result;
    const proposals = await translator.nomes(kind, novos[kind]);
    for (const name of novos[kind]) result[name] = namesDraft(name, proposals[name]);
    return result;
  };

  return {
    data: { ingredientes, categorias: await withNames('categorias'), areas: await withNames('areas') },
    novos,
  };
}

/** Pull request description (PT-PT) listing each new entry and its proposed name. */
export function describeChanges(novos: Novos, data: SearchData): string {
  const lines = [
    'A TheMealDB tem entradas novas. Revê os nomes propostos (e as categorias dos ingredientes)',
    'e corrige-os neste PR antes de fazer merge: o que estiver aqui é o que a app mostra.',
    '',
  ];
  if (novos.ingredientes.length > 0) {
    lines.push(`## Ingredientes (${novos.ingredientes.length})`, '', '| TheMealDB | Nome | Categoria |', '| --- | --- | --- |');
    for (const name of novos.ingredientes) {
      const { nome, categoria } = data.ingredientes[name];
      lines.push(`| ${name} | ${nome} | ${categoria} |`);
    }
    lines.push('');
  }
  for (const [kind, title] of [['categorias', 'Categorias'], ['areas', 'Cozinhas']] as const) {
    if (novos[kind].length === 0) continue;
    lines.push(`## ${title} (${novos[kind].length})`, '', '| TheMealDB | Nomes |', '| --- | --- |');
    for (const name of novos[kind]) lines.push(`| ${name} | ${data[kind][name].join(', ')} |`);
    lines.push('');
  }
  return lines.join('\n');
}

export type GetJson = (path: string) => Promise<any>;

// "Unknown" is a placeholder area in TheMealDB, not a cuisine.
const NOT_A_CUISINE = new Set(['Unknown']);

const LISTS = [
  ['ingredientes', 'list.php?i=list', 'strIngredient'],
  ['categorias', 'list.php?c=list', 'strCategory'],
] as const;

function names(body: any, field: string): string[] {
  return (Array.isArray(body?.meals) ? body.meals : [])
    .map((row: Record<string, unknown>) => row?.[field])
    .filter((name: unknown): name is string => typeof name === 'string' && name.trim() !== '')
    .map((name: string) => name.trim());
}

/**
 * Reads everything one request at a time. An empty list is an error: syncing it would hide a broken API.
 * Cuisines come from the recipes, not from list.php?a=list: that list says "American" or "Norwegian",
 * but recipes and filter.php?a= use "United States" or "Norway".
 */
export async function readApiLists(getJson: GetJson): Promise<ApiLists> {
  const lists: ApiLists = { ingredientes: [], categorias: [], areas: [] };
  for (const [kind, path, field] of LISTS) {
    lists[kind] = names(await getJson(path), field);
    if (lists[kind].length === 0) throw new Error(`TheMealDB devolveu uma lista vazia em ${path}`);
  }

  const areas = new Set<string>();
  for (const letter of 'abcdefghijklmnopqrstuvwxyz') {
    for (const area of names(await getJson(`search.php?f=${letter}`), 'strArea')) {
      if (!NOT_A_CUISINE.has(area)) areas.add(area);
    }
  }
  if (areas.size === 0) throw new Error('TheMealDB não devolveu cozinhas nas receitas (search.php?f=a…z)');
  lists.areas = [...areas];
  return lists;
}

export function proposalsFromItems(items: { en: string; nome: string; categoria: Categoria }[]): Record<string, IngredientInfo> {
  return Object.fromEntries(items.map(({ en, nome, categoria }) => [en, { nome, categoria }]));
}

interface FetchLike {
  (url: string): Promise<{ ok: boolean; status: number; json(): Promise<any> }>;
}

export function createGetJson(options: { base: string; fetch: FetchLike; sleep: (ms: number) => Promise<void>; attempts?: number }): GetJson {
  const { base, fetch, sleep, attempts = 5 } = options;
  return async (path) => {
    for (let attempt = 1; ; attempt++) {
      const response = await fetch(base + path);
      if (response.ok) return response.json();
      const retryable = response.status === 429 || response.status >= 500;
      if (!retryable || attempt >= attempts) throw new Error(`TheMealDB respondeu ${response.status} em ${path}`);
      await sleep(1000 * 2 ** (attempt - 1));
    }
  };
}

/** Same layout as the files in src/data: ingredients indented, name lists one entry per line. */
export function formatDataFile(kind: keyof SearchData, value: SearchData[keyof SearchData]): string {
  if (kind === 'ingredientes') return JSON.stringify(value, null, 2) + '\n';
  const lines = Object.entries(value).map(
    ([key, names]) => `  ${JSON.stringify(key)}: ${JSON.stringify(names).replaceAll('","', '", "')}`,
  );
  return `{\n${lines.join(',\n')}\n}\n`;
}

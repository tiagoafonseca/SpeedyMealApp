// Daily job (spec 5.9): node scripts/sync-mealdb.ts
// Compares TheMealDB's ingredient, category and cuisine lists with src/data, adds the new
// entries as drafts (PT-PT names proposed by Claude) and writes the pull request text.
// The workflow in .github/workflows/sync-mealdb.yml opens the PR; nothing reaches the app
// until the author reviews and merges it.
//
// Needs ANTHROPIC_API_KEY (a repository secret in CI). Without it, new entries keep their
// English names and the PR says so.

import { readFile, writeFile } from 'node:fs/promises';
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import * as z from 'zod/v4';
import {
  createGetJson,
  describeChanges,
  formatDataFile,
  proposalsFromItems,
  readApiLists,
  syncMealDb,
  type SearchData,
  type Translator,
} from './lib/mealdbSync.ts';

const FILES = {
  ingredientes: 'src/data/ingredientes.json',
  categorias: 'src/data/categorias.json',
  areas: 'src/data/cozinhas.json',
} as const;

const PR_BODY = process.env.SYNC_PR_BODY ?? 'sync-mealdb-pr.md';
const MODEL = 'claude-opus-5-5';
const CHUNK = 100;

const SYSTEM = `Traduzes nomes da TheMealDB para português europeu (Portugal), para uma app de receitas.
Usa os nomes que se veem num supermercado ou numa receita em Portugal, nunca formas do Brasil
(ex.: "natas" e não "creme de leite", "fiambre" e não "presunto cozido", "ananás" e não "abacaxi").
Mantém marcas e nomes sem tradução corrente como estão. Responde só com o JSON pedido.`;

const CATEGORIAS = `Categoria de supermercado de cada ingrediente:
- talho: carne e charcutaria
- peixe: peixe e marisco
- frescos: fruta, legumes e ervas frescas
- laticinios: leite, queijo, natas, manteiga, iogurte e ovos
- mercearia: tudo o que está na prateleira (farinhas, massas, enlatados, especiarias, molhos, óleos)
- outros: o que não cabe em nenhuma das anteriores`;

const IngredientItems = z.object({
  itens: z.array(
    z.object({
      en: z.string(),
      nome: z.string(),
      categoria: z.enum(['talho', 'peixe', 'frescos', 'laticinios', 'mercearia', 'outros']),
    }),
  ),
});

const NameItems = z.object({
  itens: z.array(z.object({ en: z.string(), nomes: z.array(z.string()) })),
});

function chunks<T>(items: T[]): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < items.length; i += CHUNK) result.push(items.slice(i, i + CHUNK));
  return result;
}

async function ask<T>(client: Anthropic, schema: z.ZodType<T>, prompt: string): Promise<T | null> {
  const response = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'medium', format: betaZodOutputFormat(schema) },
    system: SYSTEM,
    messages: [{ role: 'user', content: prompt }],
  });
  if (response.stop_reason === 'refusal' || response.stop_reason === 'max_tokens') {
    console.warn(`Claude não terminou a tradução (${response.stop_reason}); ficam os nomes em inglês.`);
    return null;
  }
  return response.parsed_output ?? null;
}

function claudeTranslator(client: Anthropic): Translator {
  return {
    async ingredientes(names) {
      const proposals = {};
      for (const part of chunks(names)) {
        const answer = await ask(
          client,
          IngredientItems,
          `${CATEGORIAS}\n\nPara cada ingrediente, dá "en" igual ao nome recebido, o "nome" em português e a "categoria".\n\n${part.join('\n')}`,
        );
        Object.assign(proposals, proposalsFromItems(answer?.itens ?? []));
      }
      return proposals;
    },
    async nomes(kind, names) {
      const what =
        kind === 'categorias'
          ? 'categorias de receitas. Em "nomes" dá o nome principal e sinónimos que alguém escreveria numa pesquisa'
          : 'cozinhas de países. Em "nomes" dá o adjetivo no feminino e no masculino (ex.: "Portuguesa", "Português")';
      const answer = await ask(client, NameItems, `Traduz estas ${what}. Dá "en" igual ao nome recebido.\n\n${names.join('\n')}`);
      return Object.fromEntries((answer?.itens ?? []).map(({ en, nomes }) => [en, nomes]));
    },
  };
}

// Without a key the sync still runs: the PR lists the new entries with their English names.
const englishOnly: Translator = { ingredientes: async () => ({}), nomes: async () => ({}) };

async function readData(): Promise<SearchData> {
  const read = async (path: string) => JSON.parse(await readFile(path, 'utf8'));
  return { ingredientes: await read(FILES.ingredientes), categorias: await read(FILES.categorias), areas: await read(FILES.areas) };
}

async function main() {
  const getJson = createGetJson({
    base: 'https://www.themealdb.com/api/json/v1/1/',
    fetch: (url) => fetch(url),
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  });
  const api = await readApiLists(getJson);

  const hasKey = Boolean(process.env.ANTHROPIC_API_KEY);
  const translator = hasKey ? claudeTranslator(new Anthropic()) : englishOnly;
  const temReceitas = async (area: string) => {
    const body = await getJson(`filter.php?a=${encodeURIComponent(area)}`);
    return Array.isArray(body?.meals) && body.meals.length > 0;
  };
  const { data, novos } = await syncMealDb(await readData(), api, translator, temReceitas);

  const total = novos.ingredientes.length + novos.categorias.length + novos.areas.length;
  if (total === 0) {
    console.log('Sem novidades na TheMealDB.');
    return;
  }

  for (const kind of ['ingredientes', 'categorias', 'areas'] as const) {
    if (novos[kind].length > 0) await writeFile(FILES[kind], formatDataFile(kind, data[kind]));
  }
  const note = hasKey ? '' : '\n> Sem ANTHROPIC_API_KEY: as entradas novas ficaram com o nome em inglês.\n';
  await writeFile(PR_BODY, describeChanges(novos, data) + note);
  console.log(`${total} entradas novas. Texto do PR em ${PR_BODY}.`);
}

await main();

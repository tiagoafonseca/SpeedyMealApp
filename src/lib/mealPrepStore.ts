// Plan and ticked shopping items in the account (spec 5.6): tables `plano` and
// `compras_marcadas`, and the keys of their local copies.
// The Supabase client is passed in, so this runs under `node --test`.

import type { SupabaseClient } from '@supabase/supabase-js';
import type { AccountServer } from './accountStore.ts';
import type { PlanChange, PlanEntry, Refeicao } from './plan.ts';

type Client = Pick<SupabaseClient, 'from'>;

const PLAN_KEY = '@speedymeal_plano';
const TICKS_KEY = '@speedymeal_compras';

export function planKey(userId: string): string {
  return `${PLAN_KEY}:${userId}`;
}

/** `semana` is the Monday of the week. */
export function ticksKey(userId: string, semana: string): string {
  return `${TICKS_KEY}:${userId}:${semana}`;
}

/** The local copies of one account among all stored keys, to delete at sign out. */
export function localCopyKeys(keys: readonly string[], userId: string): string[] {
  return keys.filter((k) => k === planKey(userId) || k.startsWith(ticksKey(userId, '')));
}

interface PlanoRow {
  data: string;
  refeicao: Refeicao;
  id_meal: string;
  nome: string;
  imagem: string;
  porcoes: number | null;
}

export function createPlanServer(client: Client, userId: string): AccountServer<PlanEntry, PlanChange> {
  const table = () => client.from('plano');
  return {
    async load() {
      // Newest first: the API cuts long answers, and that must only lose old weeks.
      const { data, error } = await table()
        .select('data, refeicao, id_meal, nome, imagem, porcoes')
        .order('data', { ascending: false });
      const plan = (data as PlanoRow[] | null)?.map(({ id_meal, ...row }) => ({ ...row, idMeal: id_meal }));
      return { data: plan ?? null, error };
    },
    async save(change) {
      if (change.tipo === 'remover') {
        const { error } = await table()
          .delete().eq('user_id', userId).eq('data', change.data).eq('refeicao', change.refeicao);
        return { error };
      }
      const { idMeal, ...entrada } = change.entrada;
      const { error } = await table().upsert(
        { user_id: userId, id_meal: idMeal, ...entrada },
        { onConflict: 'user_id,data,refeicao' },
      );
      return { error };
    },
  };
}

/** A ticked item is a row; unticking deletes it. */
export interface TickChange {
  chave: string;
  marcado: boolean;
}

export function applyTick(ticked: string[], { chave, marcado }: TickChange): string[] {
  if (!marcado) return ticked.filter((c) => c !== chave);
  return ticked.includes(chave) ? ticked : [...ticked, chave];
}

export function createTicksServer(client: Client, userId: string, semana: string): AccountServer<string, TickChange> {
  const table = () => client.from('compras_marcadas');
  return {
    async load() {
      const { data, error } = await table().select('chave_ingrediente').eq('semana', semana);
      const rows = data as { chave_ingrediente: string }[] | null;
      return { data: rows?.map((r) => r.chave_ingrediente) ?? null, error };
    },
    async save({ chave, marcado }) {
      const { error } = marcado
        ? await table().upsert(
            { user_id: userId, semana, chave_ingrediente: chave },
            { onConflict: 'user_id,semana,chave_ingrediente', ignoreDuplicates: true },
          )
        : await table().delete().eq('user_id', userId).eq('semana', semana).eq('chave_ingrediente', chave);
      return { error };
    },
  };
}

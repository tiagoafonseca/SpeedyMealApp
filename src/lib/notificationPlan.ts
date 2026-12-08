// Which local notifications to schedule and what they say (spec 5.5).
// Pure module: no React Native imports, so it runs under `node --test`.

import { addDays, localDate } from './week.ts';

/** Notifications scheduled ahead: 7 days of lunch and dinner. */
export const NOTIFICATION_COUNT = 14;

const SLOTS: { refeicao: Refeicao; hora: number; nome: string; generico: string }[] = [
  {
    refeicao: 'almoco',
    hora: 13,
    nome: 'Almoço',
    generico: 'Ainda sem plano para o almoço? Há receitas prontas em 20 minutos nas Rápidas.',
  },
  {
    refeicao: 'jantar',
    hora: 20,
    nome: 'Jantar',
    generico: 'Hora de pensar no jantar. Vê as Rápidas ou planeia a semana no Meal Prep.',
  },
];

function plannedText(nomeRefeicao: string, meal: PlannedMeal): string {
  const porcoes = meal.porcoes === null ? '' : ` (${meal.porcoes} ${meal.porcoes === 1 ? 'porção' : 'porções'})`;
  return `${nomeRefeicao} de hoje: ${meal.nome}${porcoes}`;
}

export type Refeicao = 'almoco' | 'jantar';

export interface PlannedMeal {
  data: string;
  refeicao: Refeicao;
  nome: string;
  porcoes: number | null;
}

export interface ScheduledNotification {
  quando: Date;
  refeicao: Refeicao;
  titulo: string;
  corpo: string;
}

/** Local time `hora`:00 on `date`, in the phone's time zone. */
function at(date: string, hora: number): Date {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d, hora, 0);
}

export function planNotifications(plan: PlannedMeal[], now: Date): ScheduledNotification[] {
  const result: ScheduledNotification[] = [];
  for (let date = localDate(now); result.length < NOTIFICATION_COUNT; date = addDays(date, 1)) {
    for (const { refeicao, hora, nome, generico } of SLOTS) {
      const quando = at(date, hora);
      if (quando > now && result.length < NOTIFICATION_COUNT) {
        const meal = plan.find((m) => m.data === date && m.refeicao === refeicao);
        const corpo = meal ? plannedText(nome, meal) : generico;
        result.push({ quando, refeicao, titulo: 'SpeedyMeal', corpo });
      }
    }
  }
  return result;
}

import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState } from 'react-native';
import { createAccountStore, type AccountState } from '../lib/accountStore';
import {
  applyTick,
  createPlanServer,
  createTicksServer,
  localCopyKeys,
  planKey,
  ticksKey,
  type TickChange,
} from '../lib/mealPrepStore';
import { applyPlanChange, type PlanChange, type PlanEntry } from '../lib/plan';
import { supabase } from '../lib/supabase';
import { localDate } from '../lib/week';
import { useAuth } from './AuthContext';
import { useAccountStore, type CreateStore } from './useAccountStore';

interface MealPrepValue {
  /** Today in the phone's calendar; updated when the app comes back to the foreground. */
  today: string;
  plan: PlanEntry[];
  planStatus: AccountState<PlanEntry>['status'];
  refreshPlan: () => void;
  /** Shows the change at once; false (after a message) when it was not saved. */
  changePlan: (change: PlanChange) => Promise<boolean>;
  /** Keys of the ticked items of the week opened with `openTicks`. */
  ticked: string[];
  ticksStatus: AccountState<string>['status'];
  openTicks: (semana: string) => void;
  refreshTicks: () => void;
  tick: (change: TickChange) => void;
}

const MealPrepContext = createContext<MealPrepValue | null>(null);

async function deleteLocalCopies(userId: string) {
  const keys = await AsyncStorage.getAllKeys();
  await AsyncStorage.multiRemove(localCopyKeys(keys, userId));
}

// The weekly plan and the ticked shopping items live in the account (spec 5.6).
export function MealPrepProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [today, setToday] = useState(() => localDate(new Date()));
  // Kept here and not in the shopping list screen, so leaving the screen does
  // not drop a tick that is still being saved.
  const [semana, setSemana] = useState<string | null>(null);

  const createPlan = useMemo<CreateStore<PlanEntry, PlanChange> | null>(
    () =>
      userId
        ? (onChange) =>
            createAccountStore<PlanEntry, PlanChange>({
              ...createPlanServer(supabase, userId),
              key: planKey(userId),
              storage: AsyncStorage,
              empty: [],
              apply: applyPlanChange,
              onChange,
            })
        : null,
    [userId],
  );
  const createTicks = useMemo<CreateStore<string, TickChange> | null>(
    () =>
      userId && semana
        ? (onChange) =>
            createAccountStore<string, TickChange>({
              ...createTicksServer(supabase, userId, semana),
              key: ticksKey(userId, semana),
              storage: AsyncStorage,
              empty: [],
              apply: applyTick,
              onChange,
            })
        : null,
    [userId, semana],
  );
  const plano = useAccountStore(createPlan);
  const compras = useAccountStore(createTicks);

  // Runs after the stores above were closed, so nothing writes the copies again.
  const previousUser = useRef<string | null>(null);
  useEffect(() => {
    const before = previousUser.current;
    previousUser.current = userId;
    if (before && before !== userId) {
      setSemana(null);
      deleteLocalCopies(before).catch(() => {});
    }
  }, [userId]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setToday(localDate(new Date()));
    });
    return () => subscription.remove();
  }, []);

  const { change: savePlan } = plano;
  const changePlan = useCallback(
    async (change: PlanChange) => {
      const message = await savePlan(change);
      if (message) Alert.alert('Meal Prep', message);
      return message === null;
    },
    [savePlan],
  );

  const { change: saveTick } = compras;
  const tick = useCallback(
    (change: TickChange) => {
      saveTick(change).then((message) => {
        if (message) Alert.alert('Lista de compras', message);
      });
    },
    [saveTick],
  );

  return (
    <MealPrepContext.Provider
      value={{
        today,
        plan: plano.value,
        planStatus: plano.status,
        refreshPlan: plano.refresh,
        changePlan,
        ticked: compras.value,
        ticksStatus: compras.status,
        openTicks: setSemana,
        refreshTicks: compras.refresh,
        tick,
      }}
    >
      {children}
    </MealPrepContext.Provider>
  );
}

export function useMealPrep() {
  const ctx = useContext(MealPrepContext);
  if (!ctx) throw new Error('useMealPrep must be used inside MealPrepProvider');
  return ctx;
}

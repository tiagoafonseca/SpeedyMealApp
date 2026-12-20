import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { AccountState, AccountStore } from '../lib/accountStore';

export type CreateStore<T, C> = (onChange: (state: AccountState<T>) => void) => AccountStore<C>;

const NOT_OPEN = 'Entra na tua conta para guardar.';

/**
 * Keeps a list of the account on screen (spec 5.6): opens the store `create`
 * makes, reads it again when the app comes back to the foreground, and closes it
 * when `create` changes. `create` must be memoised; null means there is no list.
 */
export function useAccountStore<T, C>(create: CreateStore<T, C> | null) {
  const [state, setState] = useState<AccountState<T>>({ status: 'loading', value: [] });
  const storeRef = useRef<AccountStore<C> | null>(null);

  useEffect(() => {
    setState({ status: 'loading', value: [] });
    if (!create) return;
    const store = create(setState);
    storeRef.current = store;
    store.open();
    const subscription = AppState.addEventListener('change', (appState) => {
      if (appState === 'active') store.refresh();
    });
    return () => {
      subscription.remove();
      store.close();
      storeRef.current = null;
    };
  }, [create]);

  const change = useCallback(
    (c: C): Promise<string | null> => storeRef.current?.change(c) ?? Promise.resolve(NOT_OPEN),
    [],
  );
  const refresh = useCallback(() => {
    storeRef.current?.refresh();
  }, []);

  return { ...state, change, refresh };
}

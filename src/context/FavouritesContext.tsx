import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState } from 'react-native';
import { saveFavouriteChange } from '../lib/favouritesSync';
import { createFavouritesServer, favouritesKey, refreshFavourites } from '../lib/favouritesStore';
import { supabase } from '../lib/supabase';
import { MealSummary } from '../services/mealdb';
import { useAuth } from './AuthContext';

interface FavouritesState {
  favourites: MealSummary[];
  isFavourite: (id: string) => boolean;
}

interface FavouritesActions {
  toggleFavourite: (meal: MealSummary) => void;
}

const FavouritesContext = createContext<(FavouritesState & FavouritesActions) | null>(null);

function warn(message: string | null) {
  if (message) Alert.alert('Favoritos', message);
}

// Favourites live in the account (spec 5.6); AsyncStorage keeps a copy per account.
export function FavouritesProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [favourites, setFavourites] = useState<MealSummary[]>([]);
  // Account whose list is on screen; the local copy is only written for it.
  const [shownFor, setShownFor] = useState<string | null>(null);
  const previousUser = useRef<string | null>(null);
  const favouritesRef = useRef(favourites);
  favouritesRef.current = favourites;

  const server = useMemo(() => (userId ? createFavouritesServer(supabase, userId) : null), [userId]);

  const refresh = useCallback(async () => {
    if (!userId || !server) return;
    const message = await refreshFavourites({
      userId,
      storage: AsyncStorage,
      server,
      show: (list) => {
        // A late answer for an account that already signed out is dropped.
        if (previousUser.current !== userId) return;
        setFavourites(list);
        setShownFor(userId);
      },
    });
    warn(message);
  }, [userId, server]);

  // Sign in, sign out, or another account.
  useEffect(() => {
    const before = previousUser.current;
    previousUser.current = userId;
    setFavourites([]);
    setShownFor(null);
    if (before && before !== userId) AsyncStorage.removeItem(favouritesKey(before));
    refresh();
  }, [userId, refresh]);

  // Back to the foreground: read the account again (another phone may have changed it).
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => subscription.remove();
  }, [refresh]);

  useEffect(() => {
    if (shownFor && shownFor === userId) {
      AsyncStorage.setItem(favouritesKey(shownFor), JSON.stringify(favourites));
    }
  }, [favourites, shownFor, userId]);

  const isFavourite = useCallback(
    (id: string) => favourites.some((m) => m.idMeal === id),
    [favourites],
  );

  const toggleFavourite = useCallback(
    (meal: MealSummary) => {
      if (!server) {
        warn('Entra na tua conta para guardar favoritos.');
        return;
      }
      const saved = favouritesRef.current.some((m) => m.idMeal === meal.idMeal);
      saveFavouriteChange({ tipo: saved ? 'remover' : 'adicionar', meal }, setFavourites, server.save).then(warn);
    },
    [server],
  );

  return (
    <FavouritesContext.Provider value={{ favourites, isFavourite, toggleFavourite }}>
      {children}
    </FavouritesContext.Provider>
  );
}

export function useFavourites() {
  const ctx = useContext(FavouritesContext);
  if (!ctx) throw new Error('useFavourites must be used inside FavouritesProvider');
  return ctx;
}

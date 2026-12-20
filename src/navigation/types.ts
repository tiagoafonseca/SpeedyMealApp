import type { Refeicao } from '../lib/plan';

/** `porcoes`: servings to open with, when the recipe comes from the plan. */
export type DetailParams = { id: string; title: string; porcoes?: number };

export type AuthStackParamList = {
  Onboarding: undefined;
  Auth: { mode: 'login' | 'signup' };
  ForgotPassword: undefined;
  /** `login`: second step of signing in; otherwise it confirms a new account. */
  VerifyCode: { email: string; sendOnOpen?: boolean; mode?: 'login' };
};

// Profile has no tab: it opens from the icon in the Home header (spec 5.2).
export type HomeStackParamList = {
  Home: undefined;
  Results: { query: string };
  Detail: DetailParams;
  Profile: undefined;
};

export type RapidasStackParamList = {
  Rapidas: undefined;
  Detail: DetailParams;
};

export type MealPrepStackParamList = {
  MealPrep: undefined;
  /** Chooses the recipe of one slot of the plan. */
  PickRecipe: { data: string; refeicao: Refeicao };
  /** `semana` is the Monday of the week. */
  ShoppingList: { semana: string };
  Detail: DetailParams;
};

export type FavouritesStackParamList = {
  Favourites: undefined;
  Detail: DetailParams;
};

export type TabParamList = {
  HomeTab: undefined;
  RapidasTab: undefined;
  MealPrepTab: undefined;
  FavouritesTab: undefined;
};

// Backwards compat alias used inside screens
export type RootStackParamList = HomeStackParamList;

export type AuthStackParamList = {
  Onboarding: undefined;
  Auth: { mode: 'login' | 'signup' };
  ForgotPassword: undefined;
  VerifyCode: { email: string; sendOnOpen?: boolean };
};

// Profile has no tab: it opens from the icon in the Home header (spec 5.2).
export type HomeStackParamList = {
  Home: undefined;
  Results: { query: string };
  Detail: { id: string; title: string };
  Profile: undefined;
};

export type RapidasStackParamList = {
  Rapidas: undefined;
  Detail: { id: string; title: string };
};

export type MealPrepStackParamList = {
  MealPrep: undefined;
};

export type FavouritesStackParamList = {
  Favourites: undefined;
  Detail: { id: string; title: string };
};

export type TabParamList = {
  HomeTab: undefined;
  RapidasTab: undefined;
  MealPrepTab: undefined;
  FavouritesTab: undefined;
};

// Backwards compat alias used inside screens
export type RootStackParamList = HomeStackParamList;

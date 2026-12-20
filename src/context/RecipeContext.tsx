import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import {
  Category,
  Meal,
  MealSummary,
  getCategories,
  getMealsByCategory,
  getRandomMeal,
} from '../services/mealdb';

interface RecipeState {
  results: MealSummary[];
  categories: Category[];
  activeCategory: string;
  isLoading: boolean;
  error: string | null;
  /** Speedy chip (spec 5.2): only curated recipes of at most 20 minutes. */
  speedy: boolean;
}

interface RecipeActions {
  selectCategory: (cat: string) => Promise<void>;
  fetchCategories: () => Promise<void>;
  surprise: () => Promise<Meal | null>;
  setSpeedy: (on: boolean) => void;
}

const RecipeContext = createContext<(RecipeState & RecipeActions) | null>(null);

export function RecipeProvider({ children }: { children: React.ReactNode }) {
  const [results, setResults] = useState<MealSummary[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [speedy, setSpeedy] = useState(false);

  const loadId = useRef(0);

  const withLoading = useCallback(async (fn: () => Promise<void>) => {
    setIsLoading(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError('Não foi possível carregar as receitas. Verifica a ligação e tenta de novo.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const selectCategory = useCallback(async (cat: string) => {
    setActiveCategory(cat);
    // Quick taps overlap: a late answer for an older category is dropped.
    const id = ++loadId.current;
    if (cat === 'All') {
      await withLoading(async () => {
        const diverseCategories = ['Beef', 'Chicken', 'Seafood', 'Vegetarian', 'Pasta', 'Dessert'];
        const buckets = await Promise.all(
          diverseCategories.map((c) => getMealsByCategory(c)),
        );
        // Interleave: take 2 from each category round-robin for a varied grid
        const interleaved: MealSummary[] = [];
        for (let i = 0; i < 2; i++) {
          for (let j = 0; j < buckets.length; j++) {
            const item = buckets[j][i];
            if (item) interleaved.push({ ...item, strCategory: diverseCategories[j] });
          }
        }
        if (id === loadId.current) setResults(interleaved);
      });
      return;
    }
    await withLoading(async () => {
      const meals = await getMealsByCategory(cat);
      if (id === loadId.current) setResults(meals.map((m) => ({ ...m, strCategory: cat })));
    });
  }, [withLoading]);

  const fetchCategories = useCallback(async () => {
    await withLoading(async () => {
      const cats = await getCategories();
      setCategories(cats);
    });
  }, [withLoading]);

  const surprise = useCallback(async (): Promise<Meal | null> => {
    setIsLoading(true);
    setError(null);
    try {
      return await getRandomMeal();
    } catch (e) {
      setError('Não foi possível carregar as receitas. Verifica a ligação e tenta de novo.');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return (
    <RecipeContext.Provider
      value={{
        results, categories, activeCategory,
        isLoading, error, speedy,
        selectCategory, fetchCategories, surprise, setSpeedy,
      }}
    >
      {children}
    </RecipeContext.Provider>
  );
}

export function useRecipes() {
  const ctx = useContext(RecipeContext);
  if (!ctx) throw new Error('useRecipes must be used inside RecipeProvider');
  return ctx;
}

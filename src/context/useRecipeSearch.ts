import { useRef, useState } from 'react';
import { searchRecipes } from '../services/search';
import type { MealSummary } from '../services/mealdb';

/**
 * Search field over the whole API (it understands Portuguese), for screens that
 * list something else until the user searches. The newest search wins.
 * With `initialQuery` it starts as searching: the screen calls `submit` on mount.
 */
export function useRecipeSearch(initialQuery = '') {
  const [query, setQuery] = useState(initialQuery);
  /** What the search found, in ranked order; null when there is no search. */
  const [found, setFound] = useState<MealSummary[] | null>(null);
  const [searching, setSearching] = useState(initialQuery.trim() !== '');
  const [error, setError] = useState<string | null>(null);
  const searchId = useRef(0);

  function clear() {
    searchId.current++;
    setFound(null);
    setSearching(false);
    setError(null);
  }

  async function submit() {
    const q = query.trim();
    if (!q) {
      clear();
      return;
    }
    const id = ++searchId.current;
    setError(null);
    setSearching(true);
    try {
      const meals = await searchRecipes(q);
      if (id === searchId.current) setFound(meals);
    } catch {
      if (id === searchId.current) setError('Não foi possível pesquisar. Verifica a ligação e tenta de novo.');
    } finally {
      if (id === searchId.current) setSearching(false);
    }
  }

  function changeText(text: string) {
    setQuery(text);
    // Clearing the field shows the whole list again.
    if (!text.trim()) clear();
  }

  return { query, found, searching, error, submit, changeText };
}

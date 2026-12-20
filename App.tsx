import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { FavouritesProvider } from './src/context/FavouritesContext';
import { MealPrepProvider } from './src/context/MealPrepContext';
import { RecipeProvider } from './src/context/RecipeContext';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <FavouritesProvider>
          <MealPrepProvider>
            <RecipeProvider>
              <AppNavigator />
            </RecipeProvider>
          </MealPrepProvider>
        </FavouritesProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BackHeader from '../components/BackHeader';
import EmptyState from '../components/EmptyState';
import RecipeCard from '../components/RecipeCard';
import SearchBar from '../components/SearchBar';
import SpeedyChip from '../components/SpeedyChip';
import { Colors } from '../constants/theme';
import { useFavourites } from '../context/FavouritesContext';
import { useMealPrep } from '../context/MealPrepContext';
import { useRecipeSearch } from '../context/useRecipeSearch';
import { curatedRecipes, getRecipeMeta } from '../data/curatedRecipes';
import { pickerRecipes, refeicaoNome } from '../lib/plan';
import { dayLabel } from '../lib/week';
import { MealPrepStackParamList } from '../navigation/types';
import type { MealSummary } from '../services/mealdb';

type Props = NativeStackScreenProps<MealPrepStackParamList, 'PickRecipe'>;

// Chooses the recipe of one slot: search over the whole API, with the Speedy
// filter; good-for-meal-prep recipes come first (spec 5.2).
export default function PickRecipeScreen({ route, navigation }: Props) {
  const { data, refeicao } = route.params;
  const { favourites } = useFavourites();
  const { changePlan } = useMealPrep();
  const { query, found, searching, error, submit, changeText } = useRecipeSearch();
  const [speedy, setSpeedy] = useState(false);

  const recipes = useMemo(
    () => pickerRecipes({ found, favourites, curated: curatedRecipes, speedy }),
    [found, favourites, speedy],
  );

  function choose({ idMeal, strMeal, strMealThumb }: MealSummary) {
    // Starts with the recipe's own servings; they can be changed in the plan.
    const porcoes = getRecipeMeta(idMeal)?.porcoesBase ?? null;
    changePlan({
      tipo: 'definir',
      entrada: { data, refeicao, idMeal, nome: strMeal, imagem: strMealThumb, porcoes },
    });
    navigation.goBack();
  }

  let empty: React.ReactElement;
  if (searching) {
    empty = <ActivityIndicator color={Colors.accent} style={{ marginTop: 32 }} />;
  } else if (error) {
    empty = (
      <EmptyState title="Algo correu mal" text={error} action={{ label: 'Tentar de novo', onPress: submit }} />
    );
  } else if (found === null && !speedy) {
    empty = <EmptyState title="Pesquisa uma receita" text="Por exemplo: frango, massa ou caril de legumes." />;
  } else {
    empty = (
      <EmptyState
        title="Nenhuma receita encontrada"
        text={speedy ? 'Experimenta desligar o filtro Speedy.' : 'Experimenta outro ingrediente ou nome de prato.'}
      />
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="dark-content" />
      <FlatList
        data={searching || error ? [] : recipes}
        keyExtractor={(item) => item.idMeal}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={empty}
        ListHeaderComponent={
          <View>
            <BackHeader
              title="Escolher receita"
              subtitle={`${dayLabel(data)} · ${refeicaoNome(refeicao)}`}
              onBack={() => navigation.goBack()}
            />
            <SearchBar value={query} onChangeText={changeText} onSubmit={submit} />
            <View style={styles.filters}>
              <SpeedyChip active={speedy} onPress={() => setSpeedy(!speedy)} />
              {found === null && recipes.length > 0 ? <Text style={styles.hint}>Sugestões para ti</Text> : null}
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <RecipeCard id={item.idMeal} title={item.strMeal} thumb={item.strMealThumb} onPress={() => choose(item)} />
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  list: { paddingHorizontal: 24, paddingBottom: 40 },
  row: { justifyContent: 'space-between' },
  filters: { flexDirection: 'row', alignItems: 'center', marginVertical: 14 },
  hint: { fontSize: 13, color: Colors.t2 },
});

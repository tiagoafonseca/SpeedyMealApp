import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useMemo } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import EmptyState from '../components/EmptyState';
import RecipeCard from '../components/RecipeCard';
import SearchBar from '../components/SearchBar';
import SpeedyChip from '../components/SpeedyChip';
import { Colors } from '../constants/theme';
import { useRecipes } from '../context/RecipeContext';
import { useRecipeSearch } from '../context/useRecipeSearch';
import { curatedRecipes } from '../data/curatedRecipes';
import { categoriaNome } from '../data/translations';
import { filterRecipes } from '../lib/recipeMeta';
import { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Results'>;

export default function ResultsScreen({ route, navigation }: Props) {
  const { speedy, setSpeedy } = useRecipes();
  // Its own search, so the Home feed is still there when the user goes back.
  const { query, found, searching, error, submit, changeText } = useRecipeSearch(route.params.query);
  const allResults = found ?? [];
  // Speedy: the API results that are curated and take 20 minutes or less (spec 5.2).
  const results = useMemo(
    () => (speedy ? filterRecipes(allResults, curatedRecipes, { speedy: true }) : allResults),
    [found, speedy],
  );

  useEffect(() => {
    submit();
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      {/* Header row */}
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn} hitSlop={12}>
          <Text style={styles.backArrow}>←</Text>
        </Pressable>
        <View style={styles.searchWrap}>
          <SearchBar
            value={query}
            onChangeText={changeText}
            onSubmit={submit}
            autoFocus={false}
          />
        </View>
      </View>

      {/* Speedy + count */}
      <View style={styles.filterRow}>
        <SpeedyChip active={speedy} onPress={() => setSpeedy(!speedy)} />
        {!searching && found !== null && (
          <Text style={styles.count}>
            {results.length} {results.length === 1 ? 'receita encontrada' : 'receitas encontradas'}
          </Text>
        )}
      </View>

      {searching ? (
        <ActivityIndicator color={Colors.accent} style={{ marginTop: 40 }} />
      ) : error ? (
        <View style={styles.list}>
          <EmptyState title="Algo correu mal" text={error} action={{ label: 'Tentar de novo', onPress: submit }} />
        </View>
      ) : found === null ? (
        <View style={styles.list}>
          <EmptyState title="Pesquisa uma receita" text="Por exemplo: frango, massa ou caril de legumes." />
        </View>
      ) : results.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>Nenhuma receita encontrada</Text>
          <Text style={styles.emptySubtitle}>
            {speedy && allResults.length > 0
              ? `Há ${allResults.length} ${allResults.length === 1 ? 'receita' : 'receitas'} sem o Speedy. Desliga-o para as veres.`
              : 'Experimenta outro ingrediente ou nome de prato'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.idMeal}
          numColumns={2}
          contentContainerStyle={styles.list}
          columnWrapperStyle={styles.row}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <RecipeCard
              id={item.idMeal}
              title={item.strMeal}
              thumb={item.strMealThumb}
              category={item.strCategory && categoriaNome(item.strCategory)}
              onPress={() =>
                navigation.navigate('Detail', { id: item.idMeal, title: item.strMeal })
              }
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 12,
    gap: 12,
  },
  backBtn: { justifyContent: 'center' },
  backArrow: { fontSize: 22, color: Colors.t1 },
  searchWrap: { flex: 1 },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 12,
  },
  count: {
    fontSize: 13,
    color: Colors.t2,
  },
  list: { paddingHorizontal: 24, paddingBottom: 40 },
  row: { justifyContent: 'space-between' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: Colors.t1, marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: Colors.t2, textAlign: 'center' },
});

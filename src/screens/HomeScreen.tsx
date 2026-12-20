import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import CategoryChip from '../components/CategoryChip';
import RecipeCard from '../components/RecipeCard';
import SearchBar from '../components/SearchBar';
import SpeedyChip from '../components/SpeedyChip';
import { Colors, Radius } from '../constants/theme';
import { useRecipes } from '../context/RecipeContext';
import { curatedRecipes } from '../data/curatedRecipes';
import { categoriaNome } from '../data/translations';
import { speedyFeed } from '../lib/rapidas';
import { filterRecipes } from '../lib/recipeMeta';
import { RootStackParamList } from '../navigation/types';
import type { MealSummary } from '../services/mealdb';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

const STATIC_CATEGORIES = ['All', 'Beef', 'Chicken', 'Seafood', 'Vegetarian', 'Pasta', 'Dessert'];

// The curated set only changes with a new build, so this is computed once.
const SPEEDY_FEED = speedyFeed(curatedRecipes);

export default function HomeScreen({ navigation }: Props) {
  const { results, selectCategory, activeCategory, isLoading, speedy, setSpeedy } = useRecipes();
  const [query, setQuery] = useState('');

  // Load a diverse mix on mount
  useEffect(() => {
    selectCategory('All');
  }, []);

  // With Speedy on, "Todas" shows every quick curated recipe (the varied mix is
  // only a dozen, so its intersection with the curated set would be nearly empty);
  // a category shows its API recipes that are curated and quick (spec 5.2).
  const popularMeals = useMemo<MealSummary[]>(() => {
    if (!speedy) return activeCategory === 'All' ? results.slice(0, 12) : results;
    if (activeCategory === 'All') return SPEEDY_FEED;
    return filterRecipes(results, curatedRecipes, { speedy: true });
  }, [results, activeCategory, speedy]);

  function handleSearch() {
    if (!query.trim()) return;
    navigation.navigate('Results', { query: query.trim() });
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="dark-content" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Greeting */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greetLine1}>O que te apetece</Text>
            <Text style={styles.greetLine2}>comer hoje?</Text>
          </View>
          <Pressable
            onPress={() => navigation.navigate('Profile')}
            style={({ pressed }) => [styles.profileBtn, pressed && { opacity: 0.7 }]}
            accessibilityRole="button"
            accessibilityLabel="Perfil"
            hitSlop={8}
          >
            <Ionicons name="person" size={20} color={Colors.t1} />
          </Pressable>
        </View>

        {/* Search */}
        <View style={styles.section}>
          <SearchBar
            value={query}
            onChangeText={setQuery}
            onSubmit={handleSearch}
          />
        </View>

        {/* Quick recipes for today → Rápidas tab */}
        {SPEEDY_FEED.length > 0 && !speedy ? (
          <Pressable
            onPress={() => navigation.getParent()?.navigate('RapidasTab')}
            style={({ pressed }) => [styles.banner, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
          >
            <Ionicons name="flash" size={18} color={Colors.accent} />
            <View style={{ flex: 1 }}>
              <Text style={styles.bannerTitle}>Rápidas para hoje</Text>
              <Text style={styles.bannerSub}>
                {SPEEDY_FEED.length} receitas em 20 minutos ou menos
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.t2} />
          </Pressable>
        ) : null}

        {/* Speedy + categories */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          <SpeedyChip active={speedy} onPress={() => setSpeedy(!speedy)} />
          {STATIC_CATEGORIES.map((cat) => (
            <CategoryChip
              key={cat}
              label={cat === 'All' ? 'Todas' : categoriaNome(cat)}
              active={activeCategory === cat}
              // Tapping the selected category clears it, back to "Todas".
              onPress={() => selectCategory(activeCategory === cat ? 'All' : cat)}
            />
          ))}
        </ScrollView>

        {/* Popular */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {activeCategory === 'All' ? 'Populares esta semana' : categoriaNome(activeCategory)}
          </Text>
        </View>

        {isLoading ? (
          <ActivityIndicator color={Colors.accent} style={{ marginTop: 32 }} />
        ) : speedy && popularMeals.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Sem receitas Speedy aqui</Text>
            <Text style={styles.emptySub}>Desliga o Speedy para veres todas as receitas.</Text>
          </View>
        ) : (
          <FlatList
            data={popularMeals}
            keyExtractor={(item) => item.idMeal}
            numColumns={2}
            columnWrapperStyle={styles.row}
            scrollEnabled={false}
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

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  scroll: { paddingHorizontal: 24, paddingBottom: 40 },
  header: {
    marginTop: 16,
    marginBottom: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  profileBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.divider,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.divider,
  },
  bannerTitle: { fontSize: 14, fontWeight: '600', color: Colors.t1 },
  bannerSub: { fontSize: 12, color: Colors.t2, marginTop: 2 },
  empty: { alignItems: 'center', paddingVertical: 40 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: Colors.t1, marginBottom: 6 },
  emptySub: { fontSize: 13, color: Colors.t2, textAlign: 'center' },
  greetLine1: { fontSize: 30, fontWeight: '700', color: Colors.t1 },
  greetLine2: { fontSize: 30, fontWeight: '700', color: Colors.accent },
  section: { marginBottom: 16 },
  chips: { paddingBottom: 16 },
  sectionHeader: { marginBottom: 14 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: Colors.t1 },
  row: { justifyContent: 'space-between' },
});

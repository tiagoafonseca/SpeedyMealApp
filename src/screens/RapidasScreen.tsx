import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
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
import EmptyState from '../components/EmptyState';
import RecipeCard from '../components/RecipeCard';
import SearchBar from '../components/SearchBar';
import { Colors } from '../constants/theme';
import { useRecipeSearch } from '../context/useRecipeSearch';
import { curatedRecipes } from '../data/curatedRecipes';
import { availableTags, rapidasView, speedyList } from '../lib/rapidas';
import { dificuldadeLabel, tagLabel } from '../lib/recipeLabels';
import type { Dificuldade } from '../lib/recipeMeta';
import { RapidasStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RapidasStackParamList, 'Rapidas'>;

// The curated set only changes with a new build, so these are computed once.
const LIST = speedyList(curatedRecipes);
const TAG_OPTIONS = availableTags(LIST);
const TEMPOS = [10, 15];
const DIFICULDADES: Dificuldade[] = ['facil', 'media', 'dificil'];

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

export default function RapidasScreen({ navigation }: Props) {
  // Searches the whole API and keeps the recipes of this list.
  const { query, found, searching, error, submit, changeText } = useRecipeSearch();
  const [tempoMax, setTempoMax] = useState<number | undefined>();
  const [dificuldade, setDificuldade] = useState<Dificuldade[]>([]);
  const [tags, setTags] = useState<string[]>([]);

  const recipes = useMemo(
    () => rapidasView(LIST, { tempoMax, dificuldade, tags }, found?.map((m) => m.idMeal) ?? null),
    [tempoMax, dificuldade, tags, found],
  );
  const hasFilters = tempoMax !== undefined || dificuldade.length > 0 || tags.length > 0;

  function clearFilters() {
    setTempoMax(undefined);
    setDificuldade([]);
    setTags([]);
  }

  const header = (
    <View>
      <View style={styles.header}>
        <Text style={styles.title}>Rápidas</Text>
        <Text style={styles.subtitle}>Receitas em 20 minutos ou menos</Text>
      </View>

      <View style={styles.section}>
        <SearchBar
          value={query}
          onChangeText={changeText}
          onSubmit={submit}
          placeholder="Pesquisa nas rápidas…"
        />
      </View>

      {LIST.length > 0 ? (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
            keyboardShouldPersistTaps="handled"
          >
            {TEMPOS.map((min) => (
              <CategoryChip
                key={min}
                label={`Até ${min} min`}
                active={tempoMax === min}
                onPress={() => setTempoMax(tempoMax === min ? undefined : min)}
              />
            ))}
            {DIFICULDADES.map((d) => (
              <CategoryChip
                key={d}
                label={dificuldadeLabel(d)}
                active={dificuldade.includes(d)}
                onPress={() => setDificuldade(toggle(dificuldade, d))}
              />
            ))}
          </ScrollView>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
            keyboardShouldPersistTaps="handled"
          >
            {TAG_OPTIONS.map((tag) => (
              <CategoryChip
                key={tag}
                label={tagLabel(tag)}
                active={tags.includes(tag)}
                onPress={() => setTags(toggle(tags, tag))}
              />
            ))}
          </ScrollView>

          <View style={styles.countRow}>
            <Text style={styles.count}>
              {searching
                ? 'A pesquisar…'
                : `${recipes.length} ${recipes.length === 1 ? 'receita' : 'receitas'}`}
            </Text>
            {hasFilters ? (
              <Pressable onPress={clearFilters} hitSlop={8}>
                <Text style={styles.clear}>Limpar filtros</Text>
              </Pressable>
            ) : null}
          </View>
        </>
      ) : null}
    </View>
  );

  let empty: React.ReactElement;
  if (searching) {
    empty = <ActivityIndicator color={Colors.accent} style={{ marginTop: 32 }} />;
  } else if (error) {
    empty = <EmptyState title="Algo correu mal" text={error} />;
  } else if (LIST.length === 0) {
    empty = (
      <EmptyState
        title="Ainda não há receitas rápidas"
        text="As receitas aparecem aqui depois de revistas. Entretanto, pesquisa no Início."
      />
    );
  } else {
    empty = (
      <EmptyState
        title="Nenhuma receita rápida encontrada"
        text={hasFilters ? 'Experimenta tirar alguns filtros.' : 'Experimenta outro ingrediente ou nome de prato.'}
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
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <RecipeCard
            id={item.idMeal}
            title={item.nome}
            thumb={item.imagem}
            meta={item}
            category={item.tags.length > 0 ? item.tags.slice(0, 2).map(tagLabel).join(' · ') : undefined}
            onPress={() => navigation.navigate('Detail', { id: item.idMeal, title: item.nome })}
          />
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  list: { paddingHorizontal: 24, paddingBottom: 40 },
  header: { marginTop: 16, marginBottom: 20 },
  title: { fontSize: 30, fontWeight: '700', color: Colors.t1 },
  subtitle: { fontSize: 14, color: Colors.t2, marginTop: 4 },
  section: { marginBottom: 16 },
  chips: { paddingBottom: 12 },
  countRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 14,
  },
  count: { fontSize: 13, color: Colors.t2 },
  clear: { fontSize: 13, fontWeight: '600', color: Colors.accent },
  row: { justifyContent: 'space-between' },
});

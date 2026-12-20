import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BackHeader from '../components/BackHeader';
import EmptyState from '../components/EmptyState';
import { Colors, Radius } from '../constants/theme';
import { useMealPrep } from '../context/MealPrepContext';
import { getRecipeMeta } from '../data/curatedRecipes';
import { ingredientInfo } from '../data/translations';
import type { Categoria } from '../lib/ingredients';
import { buildShoppingList, type ShoppingGroup, type ShoppingItem } from '../lib/shoppingList';
import { weekDays, weekLabel } from '../lib/week';
import { createMealCache, loadPlannedRecipes } from '../lib/weekShopping';
import { MealPrepStackParamList } from '../navigation/types';
import { getMealById } from '../services/mealdb';

type Props = NativeStackScreenProps<MealPrepStackParamList, 'ShoppingList'>;

const CATEGORIAS: Record<Categoria, string> = {
  talho: 'Talho',
  peixe: 'Peixaria',
  frescos: 'Frescos',
  laticinios: 'Laticínios',
  mercearia: 'Mercearia',
  outros: 'Outros',
};

// Kept while the app is open, so going back to the list does not download it again.
const getMeal = createMealCache(getMealById);

interface Lista {
  grupos: ShoppingGroup[];
  emFalta: string[];
}

// The week's ingredients, summed and grouped, with a checkbox each (spec 5.2).
export default function ShoppingListScreen({ route, navigation }: Props) {
  const { semana } = route.params;
  const { plan, planStatus, refreshPlan, ticked, ticksStatus, openTicks, refreshTicks, tick } = useMealPrep();
  const [lista, setLista] = useState<Lista | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => openTicks(semana), [openTicks, semana]);

  const entries = useMemo(() => {
    const days = weekDays(semana);
    return plan.filter((e) => days.includes(e.data));
  }, [plan, semana]);

  useEffect(() => {
    if (planStatus !== 'ready') return;
    let current = true;
    loadPlannedRecipes(entries, getMeal, (id) => getRecipeMeta(id)?.porcoesBase ?? null)
      .then(({ recipes, emFalta }) => {
        if (!current) return;
        setLista({ grupos: buildShoppingList(recipes, ingredientInfo), emFalta });
        setFailed(false);
      })
      .catch(() => {
        if (current) setFailed(true);
      });
    return () => {
      current = false;
    };
  }, [entries, planStatus, attempt]);

  function retry() {
    setFailed(false);
    setLista(null);
    if (planStatus === 'error') refreshPlan();
    setAttempt(attempt + 1);
  }

  const itens = lista?.grupos.flatMap((g) => g.itens) ?? [];
  const marcados = itens.filter((i) => ticked.includes(i.chave)).length;

  let body: React.ReactNode;
  if (failed || planStatus === 'error') {
    body = (
      <EmptyState
        title="Não foi possível fazer a lista"
        text="Verifica a ligação e tenta de novo."
        action={{ label: 'Tentar de novo', onPress: retry }}
      />
    );
  } else if (!lista || ticksStatus === 'loading') {
    body = <ActivityIndicator color={Colors.accent} style={{ marginTop: 40 }} />;
  } else {
    body = (
      <>
        {ticksStatus === 'error' ? (
          <Pressable onPress={refreshTicks} style={styles.notice} accessibilityRole="button">
            <Text style={styles.noticeTxt}>
              Não foi possível carregar o que já marcaste. Toca para tentar de novo.
            </Text>
          </Pressable>
        ) : null}
        {lista.emFalta.length > 0 ? (
          <View style={styles.notice}>
            <Text style={styles.noticeTxt}>
              Faltam os ingredientes de receitas que já não estão disponíveis: {lista.emFalta.join(', ')}.
            </Text>
          </View>
        ) : null}
        {itens.length === 0 && lista.emFalta.length === 0 ? (
          <EmptyState title="Nada para comprar" text="Adiciona receitas ao plano desta semana." />
        ) : null}
        {lista.grupos.map((grupo) => (
          <View key={grupo.categoria} style={styles.group}>
            <Text style={styles.groupTitle}>{CATEGORIAS[grupo.categoria]}</Text>
            {grupo.itens.map((item) => (
              <ItemRow
                key={item.chave}
                item={item}
                marcado={ticked.includes(item.chave)}
                disabled={ticksStatus !== 'ready'}
                onPress={(marcado) => tick({ chave: item.chave, marcado })}
              />
            ))}
          </View>
        ))}
      </>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <BackHeader
          title="Lista de compras"
          subtitle={itens.length > 0 ? `${weekLabel(semana)} · ${marcados} de ${itens.length}` : weekLabel(semana)}
          onBack={() => navigation.goBack()}
        />
        {body}
      </ScrollView>
    </SafeAreaView>
  );
}

function ItemRow({ item, marcado, disabled, onPress }: {
  item: ShoppingItem;
  marcado: boolean;
  disabled: boolean;
  onPress: (marcado: boolean) => void;
}) {
  const done = useRef(new Animated.Value(marcado ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(done, { toValue: marcado ? 1 : 0, duration: 180, useNativeDriver: true }).start();
  }, [done, marcado]);

  return (
    <Pressable
      onPress={() => onPress(!marcado)}
      disabled={disabled}
      style={styles.item}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: marcado, disabled }}
    >
      <View style={styles.box}>
        <Animated.View style={[styles.boxOn, { opacity: done, transform: [{ scale: done }] }]}>
          <Ionicons name="checkmark" size={16} color={Colors.white} />
        </Animated.View>
      </View>
      <Animated.View
        style={[styles.itemTexts, { opacity: done.interpolate({ inputRange: [0, 1], outputRange: [1, 0.55] }) }]}
      >
        <Text style={[styles.itemName, marcado && styles.itemDone]}>{item.nome}</Text>
        {item.quantidade ? <Text style={styles.itemQty}>{item.quantidade}</Text> : null}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  content: { paddingHorizontal: 24, paddingBottom: 40 },
  notice: { backgroundColor: Colors.white, borderRadius: Radius.md, padding: 14, marginBottom: 12 },
  noticeTxt: { fontSize: 13, color: Colors.t1, lineHeight: 18 },
  group: { backgroundColor: Colors.white, borderRadius: Radius.lg, padding: 16, paddingBottom: 6, marginBottom: 12 },
  groupTitle: { fontSize: 14, fontWeight: '600', color: Colors.accent, marginBottom: 4 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  box: {
    width: 24, height: 24, borderRadius: 8, borderWidth: 1.5, borderColor: Colors.t3,
    alignItems: 'center', justifyContent: 'center',
  },
  boxOn: {
    width: 24, height: 24, borderRadius: 8, backgroundColor: Colors.accent,
    alignItems: 'center', justifyContent: 'center',
  },
  itemTexts: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  itemName: { flex: 1, fontSize: 15, color: Colors.t1 },
  itemDone: { textDecorationLine: 'line-through' },
  itemQty: { maxWidth: '50%', fontSize: 14, color: Colors.t2, textAlign: 'right' },
});

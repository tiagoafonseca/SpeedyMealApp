import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AddToPlanSheet from '../components/AddToPlanSheet';
import PorcoesStepper from '../components/PorcoesStepper';
import PrimaryButton from '../components/PrimaryButton';
import { Colors, Radius } from '../constants/theme';
import { useFavourites } from '../context/FavouritesContext';
import { getRecipeMeta } from '../data/curatedRecipes';
import { categoriaNome, cozinhaNome, ingredientInfo } from '../data/translations';
import { measureLines, porcoesLabel } from '../lib/porcoes';
import { conservacaoText, dificuldadeLabel, formatTempo, tagLabel } from '../lib/recipeLabels';
import { Meal, getIngredients, getMealById } from '../services/mealdb';
import { HomeStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<HomeStackParamList, 'Detail'>;

function parseSteps(instructions: string): string[] {
  // Some recipes use double newlines as paragraph breaks — prefer those
  let chunks = instructions.split(/\r?\n\r?\n/).map((s) => s.trim()).filter(Boolean);

  // If no paragraph breaks, fall back to single newlines
  if (chunks.length <= 1) {
    chunks = instructions.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  }

  return chunks
    // Drop standalone step labels: "STEP 1", "Step 2", "1.", "2" alone on a line
    .filter((s) => !/^(step\s*)?\d+\.?\s*$/i.test(s))
    // Strip leading "1. " or "Step 1: " prefixes from steps that have real content
    .map((s) => s.replace(/^(step\s*\d+\s*[.:]?\s*|\d+\.\s*)/i, '').trim())
    .filter(Boolean);
}

export default function DetailScreen({ route, navigation }: Props) {
  const { id, porcoes: porcoesPlaneadas } = route.params;
  const [meal, setMeal] = useState<Meal | null>(null);
  const [loading, setLoading] = useState(true);
  const { isFavourite, toggleFavourite } = useFavourites();
  const meta = getRecipeMeta(id);
  // Only recipes with meta have base servings to scale from (spec 5.3).
  // Opened from the plan, it starts with the planned servings.
  const porcoesIniciais = meta ? porcoesPlaneadas ?? meta.porcoesBase : null;
  const [porcoes, setPorcoes] = useState<number | null>(porcoesIniciais);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    // The same screen can be reused for another recipe (the 🎲 button): start again.
    setLoading(true);
    setPorcoes(porcoesIniciais);
    getMealById(id)
      .then(setMeal)
      .catch(() => setMeal(null))
      .finally(() => setLoading(false));
  }, [id, porcoesIniciais]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={Colors.accent} size="large" />
      </View>
    );
  }

  if (!meal) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Não foi possível abrir a receita.</Text>
        <Text style={styles.errorHint}>Verifica a ligação e tenta de novo.</Text>
        <Pressable onPress={() => navigation.goBack()} style={styles.errorBtn} hitSlop={8}>
          <Text style={styles.errorBtnTxt}>Voltar</Text>
        </Pressable>
      </View>
    );
  }

  const saved = isFavourite(meal.idMeal);
  const ingredients = getIngredients(meal);
  const measures = measureLines(ingredients, porcoes, meta?.porcoesBase ?? null);
  const steps = parseSteps(meal.strInstructions);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* Hero image */}
      <Image source={{ uri: meal.strMealThumb }} style={styles.hero} resizeMode="cover" />

      {/* Dark overlay */}
      <View style={styles.heroOverlay} />

      {/* Floating controls */}
      <SafeAreaView style={styles.controls} edges={['top']}>
        <Pressable onPress={() => navigation.goBack()} style={styles.iconBtn} hitSlop={8}>
          <Text style={styles.iconBtnTxt}>←</Text>
        </Pressable>
        <Pressable onPress={() => toggleFavourite({ idMeal: meal.idMeal, strMeal: meal.strMeal, strMealThumb: meal.strMealThumb })} style={styles.iconBtn} hitSlop={8}>
          <Text style={[styles.iconBtnTxt, saved && { color: Colors.accent }]}>
            {saved ? '♥' : '♡'}
          </Text>
        </Pressable>
      </SafeAreaView>

      {/* Content sheet */}
      <ScrollView
        style={styles.sheet}
        contentContainerStyle={styles.sheetContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Title + meta */}
        <Text style={styles.title}>{meal.strMeal}</Text>
        <View style={styles.metaRow}>
          {meta ? <MetaChip label={`⏱ ${formatTempo(meta.tempoMin)}`} strong /> : null}
          {meta ? <MetaChip label={dificuldadeLabel(meta.dificuldade)} strong /> : null}
          {meal.strCategory ? <MetaChip label={`🍽 ${categoriaNome(meal.strCategory)}`} /> : null}
          {meal.strArea ? <MetaChip label={`🌍 ${cozinhaNome(meal.strArea)}`} /> : null}
          <MetaChip label={`${ingredients.length} ${ingredients.length === 1 ? 'ingrediente' : 'ingredientes'}`} />
        </View>
        {meta && meta.tags.length > 0 ? (
          <View style={[styles.metaRow, styles.tagRow]}>
            {meta.tags.map((tag) => <MetaChip key={tag} label={tagLabel(tag)} />)}
          </View>
        ) : null}

        <View style={styles.addToPlan}>
          <PrimaryButton label="Adicionar ao plano" onPress={() => setAdding(true)} />
        </View>

        <View style={styles.divider} />

        {/* Ingredients, in PT-PT (spec 5.4); measures keep their unit (5.3) */}
        <Text style={styles.sectionTitle}>Ingredientes</Text>
        {meta && porcoes !== null ? (
          <ServingsStepper
            porcoes={porcoes}
            porcoesBase={meta.porcoesBase}
            onChange={setPorcoes}
          />
        ) : null}
        {ingredients.map(({ ingredient }, i) => (
          <View key={i} style={styles.ingredientRow}>
            <View style={styles.dot} />
            <Text style={styles.ingredientText}>
              {measures[i] ? <Text style={styles.measure}>{measures[i]} </Text> : null}
              {ingredientInfo(ingredient).nome}
            </Text>
          </View>
        ))}

        {meta ? (
          <>
            <View style={styles.divider} />
            <Text style={styles.sectionTitle}>Conservação</Text>
            <View style={styles.storageBox}>
              {meta.conservacao.map((c) => (
                <Text key={c.local} style={styles.storageText}>
                  {c.local === 'frigorifico' ? '🧊 ' : '❄️ '}
                  {conservacaoText(c)}
                </Text>
              ))}
              {meta.boaParaMealPrep ? (
                <Text style={styles.storageNote}>Boa para meal prep: aguenta bem de um dia para o outro.</Text>
              ) : null}
            </View>
          </>
        ) : null}

        <View style={styles.divider} />

        {/* Steps stay in English in the MVP (spec 5.4) */}
        <Text style={styles.sectionTitle}>Passos</Text>
        {steps.map((step, i) => (
          <View key={i} style={styles.stepRow}>
            <View style={styles.stepNum}>
              <Text style={styles.stepNumTxt}>{i + 1}</Text>
            </View>
            <Text style={styles.stepText}>{step}</Text>
          </View>
        ))}

        {/* CTA */}
        <Pressable
          style={({ pressed }) => [styles.ctaBtn, pressed && { opacity: 0.85 }]}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.ctaTxt}>Voltar às receitas</Text>
        </Pressable>
      </ScrollView>

      <AddToPlanSheet
        visible={adding}
        recipe={{ idMeal: meal.idMeal, nome: meal.strMeal, imagem: meal.strMealThumb }}
        porcoes={porcoes}
        onClose={() => setAdding(false)}
      />
    </View>
  );
}

// Servings selector (spec 5.2): rescales the quantities in their written unit.
function ServingsStepper({
  porcoes,
  porcoesBase,
  onChange,
}: {
  porcoes: number;
  porcoesBase: number;
  onChange: (porcoes: number) => void;
}) {
  return (
    <View style={styles.stepperWrap}>
      <View style={styles.stepperRow}>
        <Text style={styles.stepperLabel}>Quantidades para</Text>
        <PorcoesStepper porcoes={porcoes} onChange={onChange} />
      </View>
      {porcoes !== porcoesBase ? (
        <Text style={styles.sectionNote}>
          A receita original é para {porcoesLabel(porcoesBase)}. Medidas como "q.b." ou "Pitada" não mudam.
        </Text>
      ) : null}
    </View>
  );
}

function MetaChip({ label, strong }: { label: string; strong?: boolean }) {
  return (
    <View style={[styles.metaChip, strong && styles.metaChipStrong]}>
      <Text style={[styles.metaChipTxt, strong && styles.metaChipTxtStrong]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.bg },
  errorText: { fontSize: 16, fontWeight: '600', color: Colors.t1 },
  errorHint: { fontSize: 13, color: Colors.t2, marginTop: 6 },
  errorBtn: {
    marginTop: 20, paddingHorizontal: 24, paddingVertical: 12,
    borderRadius: Radius.lg, backgroundColor: Colors.accent,
  },
  errorBtnTxt: { fontSize: 14, fontWeight: '600', color: Colors.white },

  hero: { position: 'absolute', top: 0, left: 0, right: 0, height: 310 },
  heroOverlay: {
    position: 'absolute', top: 190, left: 0, right: 0, height: 120,
    backgroundColor: '#000', opacity: 0.2,
  },

  controls: {
    position: 'absolute', top: 0, left: 0, right: 0,
    flexDirection: 'row', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 8,
  },
  iconBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center', justifyContent: 'center',
  },
  iconBtnTxt: { fontSize: 17, color: Colors.t1 },

  sheet: { marginTop: 288, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: Colors.white },
  sheetContent: { paddingHorizontal: 24, paddingTop: 28, paddingBottom: 48 },

  title: { fontSize: 26, fontWeight: '700', color: Colors.t1, marginBottom: 14 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
  metaChip: {
    backgroundColor: '#F5F5F5', borderRadius: Radius.sm,
    paddingHorizontal: 10, paddingVertical: 6,
  },
  metaChipTxt: { fontSize: 12, fontWeight: '500', color: Colors.t2 },
  metaChipStrong: { backgroundColor: Colors.accent },
  metaChipTxtStrong: { color: Colors.white, fontWeight: '600' },
  tagRow: { marginTop: 8 },
  addToPlan: { marginTop: 20 },

  sectionNote: { fontSize: 12, color: Colors.t2, marginTop: 8, lineHeight: 17 },

  stepperWrap: { marginTop: -4, marginBottom: 18 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepperLabel: { fontSize: 13, color: Colors.t2 },

  storageBox: { backgroundColor: '#F5F5F5', borderRadius: Radius.lg, padding: 14, gap: 6 },
  storageText: { fontSize: 14, color: Colors.t1 },
  storageNote: { fontSize: 12, color: Colors.t2, marginTop: 4 },

  divider: { height: 1, backgroundColor: Colors.divider, marginVertical: 20 },

  sectionTitle: { fontSize: 17, fontWeight: '600', color: Colors.t1, marginBottom: 14 },

  ingredientRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  dot: {
    width: 6, height: 6, borderRadius: 3,
    backgroundColor: Colors.accent, marginTop: 6, marginRight: 12,
  },
  ingredientText: { flex: 1, fontSize: 14, color: Colors.t1, lineHeight: 20 },
  measure: { fontWeight: '600', color: Colors.t1 },

  stepRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 16 },
  stepNum: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: Colors.accent,
    alignItems: 'center', justifyContent: 'center',
    marginRight: 12, marginTop: 1, flexShrink: 0,
  },
  stepNumTxt: { fontSize: 11, fontWeight: '600', color: Colors.white },
  stepText: { flex: 1, fontSize: 13, color: Colors.t2, lineHeight: 20 },

  ctaBtn: {
    backgroundColor: Colors.accent, borderRadius: Radius.lg,
    paddingVertical: 16, alignItems: 'center', marginTop: 24,
  },
  ctaTxt: { fontSize: 15, fontWeight: '600', color: Colors.white },
});

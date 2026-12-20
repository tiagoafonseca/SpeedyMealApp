import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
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
import EmptyState from '../components/EmptyState';
import PlanEntrySheet from '../components/PlanEntrySheet';
import PrimaryButton from '../components/PrimaryButton';
import { Colors, Radius } from '../constants/theme';
import { useMealPrep } from '../context/MealPrepContext';
import { REFEICOES, entryAt, type PlanEntry } from '../lib/plan';
import { porcoesLabel } from '../lib/porcoes';
import { addDays, dayLabel, isEditable, weekDays, weekLabel, weekStart } from '../lib/week';
import { MealPrepStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<MealPrepStackParamList, 'MealPrep'>;

// The plan of one week, Monday to Sunday: lunch and dinner (spec 5.2).
export default function MealPrepScreen({ navigation }: Props) {
  const { today, plan, planStatus, refreshPlan } = useMealPrep();
  // null follows the current week, also when a new week starts with the app open.
  const [chosenWeek, setChosenWeek] = useState<string | null>(null);
  const [editing, setEditing] = useState<PlanEntry | null>(null);

  const thisWeek = weekStart(today);
  const monday = chosenWeek ?? thisWeek;
  const days = weekDays(monday);
  const isEmpty = !plan.some((e) => days.includes(e.data));

  function goToWeek(week: string) {
    setChosenWeek(week === thisWeek ? null : week);
  }

  function openRecipe({ idMeal, nome, porcoes }: PlanEntry) {
    navigation.navigate('Detail', { id: idMeal, title: nome, porcoes: porcoes ?? undefined });
  }

  let body: React.ReactNode;
  if (planStatus === 'loading') {
    body = <ActivityIndicator color={Colors.accent} style={{ marginTop: 40 }} />;
  } else if (planStatus === 'error') {
    body = (
      <EmptyState
        title="Não foi possível carregar o plano"
        text="Verifica a ligação e tenta de novo."
        action={{ label: 'Tentar de novo', onPress: refreshPlan }}
      />
    );
  } else {
    body = (
      <>
        <PrimaryButton
          label="Lista de compras"
          disabled={isEmpty}
          onPress={() => navigation.navigate('ShoppingList', { semana: monday })}
        />
        {days.map((data) => (
          <View key={data} style={[styles.day, data === today && styles.dayToday]}>
            <Text style={[styles.dayTitle, data === today && styles.dayTitleToday]}>
              {data === today ? `Hoje · ${dayLabel(data)}` : dayLabel(data)}
            </Text>
            {REFEICOES.map(({ refeicao, nome }) => {
              const entry = entryAt(plan, data, refeicao);
              const editable = isEditable(data, today);
              return (
                <SlotRow
                  key={refeicao}
                  nome={nome}
                  entry={entry}
                  editable={editable}
                  onPress={() => {
                    if (!entry) navigation.navigate('PickRecipe', { data, refeicao });
                    else if (editable) setEditing(entry);
                    else openRecipe(entry);
                  }}
                />
              );
            })}
          </View>
        ))}
      </>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Meal Prep</Text>
          <Text style={styles.subtitle}>O plano da tua semana</Text>
        </View>

        <View style={styles.weekRow}>
          <WeekButton icon="chevron-back" label="Semana anterior" onPress={() => goToWeek(addDays(monday, -7))} />
          <Pressable
            style={styles.weekCenter}
            onPress={() => setChosenWeek(null)}
            disabled={monday === thisWeek}
            accessibilityRole="button"
          >
            <Text style={styles.weekTitle}>{weekLabel(monday)}</Text>
            <Text style={[styles.weekHint, monday !== thisWeek && styles.weekHintLink]}>
              {monday === thisWeek ? 'Esta semana' : 'Voltar a esta semana'}
            </Text>
          </Pressable>
          <WeekButton icon="chevron-forward" label="Semana seguinte" onPress={() => goToWeek(addDays(monday, 7))} />
        </View>

        {body}
      </ScrollView>

      <PlanEntrySheet
        entry={editing}
        onClose={() => setEditing(null)}
        onOpenRecipe={openRecipe}
        onSwap={({ data, refeicao }) => navigation.navigate('PickRecipe', { data, refeicao })}
      />
    </SafeAreaView>
  );
}

function WeekButton({ icon, label, onPress }: {
  icon: 'chevron-back' | 'chevron-forward';
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.weekBtn} accessibilityRole="button" accessibilityLabel={label}>
      <Ionicons name={icon} size={20} color={Colors.t1} />
    </Pressable>
  );
}

function SlotRow({ nome, entry, editable, onPress }: {
  nome: string;
  entry: PlanEntry | undefined;
  editable: boolean;
  onPress: () => void;
}) {
  // Past days are read-only: a planned recipe still opens, an empty slot does nothing.
  if (!entry && !editable) {
    return (
      <View style={styles.slot}>
        <Text style={styles.slotName}>{nome}</Text>
        <Text style={styles.slotEmpty}>Nada planeado</Text>
      </View>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.slot, pressed && { opacity: 0.7 }]}
    >
      <Text style={styles.slotName}>{nome}</Text>
      {entry ? (
        <>
          <Image source={{ uri: entry.imagem }} style={styles.thumb} />
          <View style={styles.slotInfo}>
            <Text style={styles.slotTitle} numberOfLines={2}>{entry.nome}</Text>
            <Text style={styles.slotPorcoes}>
              {entry.porcoes === null ? 'Porções não indicadas' : porcoesLabel(entry.porcoes)}
            </Text>
          </View>
        </>
      ) : (
        <Text style={styles.slotAdd}>+ Adicionar receita</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  // Room below the last day for the floating 🎲 button.
  content: { paddingHorizontal: 24, paddingBottom: 100 },
  header: { marginTop: 16, marginBottom: 16 },
  title: { fontSize: 30, fontWeight: '700', color: Colors.t1 },
  subtitle: { fontSize: 14, color: Colors.t2, marginTop: 4 },

  weekRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  weekBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: Colors.white, alignItems: 'center', justifyContent: 'center',
  },
  weekCenter: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  weekTitle: { fontSize: 16, fontWeight: '600', color: Colors.t1 },
  weekHint: { fontSize: 12, color: Colors.t2, marginTop: 2 },
  weekHintLink: { color: Colors.accent, fontWeight: '600' },

  day: {
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: 'transparent',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 6,
    marginTop: 12,
  },
  dayToday: { borderColor: Colors.accent },
  dayTitle: { fontSize: 14, fontWeight: '600', color: Colors.t1, marginBottom: 4 },
  dayTitleToday: { color: Colors.accent },
  slot: { flexDirection: 'row', alignItems: 'center', minHeight: 52, gap: 10 },
  slotName: { width: 58, fontSize: 13, color: Colors.t2 },
  slotEmpty: { fontSize: 13, color: Colors.t2 },
  slotAdd: { fontSize: 14, fontWeight: '600', color: Colors.accent },
  thumb: { width: 40, height: 40, borderRadius: Radius.sm, backgroundColor: Colors.divider },
  slotInfo: { flex: 1, paddingVertical: 6 },
  slotTitle: { fontSize: 14, fontWeight: '500', color: Colors.t1 },
  slotPorcoes: { fontSize: 12, color: Colors.t2, marginTop: 2 },
});

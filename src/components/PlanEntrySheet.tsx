import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors } from '../constants/theme';
import { useMealPrep } from '../context/MealPrepContext';
import { getRecipeMeta } from '../data/curatedRecipes';
import type { PlanEntry } from '../lib/plan';
import BottomSheet from './BottomSheet';
import PorcoesStepper from './PorcoesStepper';
import PrimaryButton from './PrimaryButton';

interface Props {
  /** The planned recipe being edited; null keeps the panel closed. */
  entry: PlanEntry | null;
  onClose: () => void;
  onOpenRecipe: (entry: PlanEntry) => void;
  onSwap: (entry: PlanEntry) => void;
}

/** Edit servings, open, swap or remove a planned recipe (spec 5.2). */
export default function PlanEntrySheet({ entry, onClose, onOpenRecipe, onSwap }: Props) {
  const { changePlan } = useMealPrep();
  const [porcoes, setPorcoes] = useState<number | null>(null);
  // Still shown while the panel slides away, after `entry` is already null.
  const [shown, setShown] = useState<PlanEntry | null>(null);

  useEffect(() => {
    if (!entry) return;
    setShown(entry);
    // A recipe planned before it had meta can get servings now.
    setPorcoes(entry.porcoes ?? getRecipeMeta(entry.idMeal)?.porcoesBase ?? null);
  }, [entry]);

  function leave(then: (entry: PlanEntry) => void) {
    onClose();
    if (entry) then(entry);
  }

  return (
    <BottomSheet visible={entry !== null} title={(entry ?? shown)?.nome ?? ''} onClose={onClose}>
      {porcoes === null ? (
        <Text style={styles.note}>
          Porções não indicadas: na lista de compras entram as quantidades como estão na receita.
        </Text>
      ) : (
        <>
          <View style={styles.row}>
            <Text style={styles.label}>Porções</Text>
            <PorcoesStepper porcoes={porcoes} onChange={setPorcoes} />
          </View>
          <PrimaryButton
            label="Guardar porções"
            disabled={porcoes === (entry ?? shown)?.porcoes}
            onPress={() => leave((e) => changePlan({ tipo: 'definir', entrada: { ...e, porcoes } }))}
          />
        </>
      )}
      <View style={styles.actions}>
        <Action label="Ver receita" onPress={() => leave(onOpenRecipe)} />
        <Action label="Trocar" onPress={() => leave(onSwap)} />
        <Action
          label="Remover"
          onPress={() => leave(({ data, refeicao }) => changePlan({ tipo: 'remover', data, refeicao }))}
        />
      </View>
    </BottomSheet>
  );
}

function Action({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.action, pressed && { opacity: 0.6 }]}
    >
      <Text style={styles.actionTxt}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  label: { fontSize: 14, color: Colors.t2 },
  note: { fontSize: 13, color: Colors.t2, lineHeight: 18 },
  actions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  action: { minHeight: 44, paddingHorizontal: 8, justifyContent: 'center' },
  actionTxt: { fontSize: 14, fontWeight: '600', color: Colors.accent },
});

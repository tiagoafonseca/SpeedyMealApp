import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors } from '../constants/theme';
import { useMealPrep } from '../context/MealPrepContext';
import { REFEICOES, entryAt, firstFreeSlot, refeicaoNome, type Slot } from '../lib/plan';
import { addDays, dayLabel } from '../lib/week';
import BottomSheet from './BottomSheet';
import CategoryChip from './CategoryChip';
import PorcoesStepper from './PorcoesStepper';
import PrimaryButton from './PrimaryButton';

const DAYS_AHEAD = 14;

interface Props {
  visible: boolean;
  recipe: { idMeal: string; nome: string; imagem: string };
  /** Servings on the recipe screen; null for recipes without meta. */
  porcoes: number | null;
  onClose: () => void;
}

/** "Adicionar ao plano" from the recipe: day, meal and servings (spec 5.2). */
export default function AddToPlanSheet({ visible, recipe, porcoes: porcoesIniciais, onClose }: Props) {
  const { today, plan, planStatus, refreshPlan, changePlan } = useMealPrep();
  const [chosen, setChosen] = useState<Slot | null>(null);
  const [porcoes, setPorcoes] = useState(porcoesIniciais);
  const days = Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i));

  useEffect(() => {
    if (!visible) return;
    setChosen(null);
    setPorcoes(porcoesIniciais);
  }, [visible, porcoesIniciais]);

  const slot = chosen ?? firstFreeSlot(plan, days, new Date());
  const current = entryAt(plan, slot.data, slot.refeicao);
  const refeicao = refeicaoNome(slot.refeicao);

  async function save() {
    onClose();
    const saved = await changePlan({ tipo: 'definir', entrada: { ...slot, ...recipe, porcoes } });
    if (saved) Alert.alert('Adicionada ao plano', `${dayLabel(slot.data)} · ${refeicao}`);
  }

  function confirm() {
    if (!current) {
      save();
      return;
    }
    Alert.alert(
      'Substituir a receita?',
      `${dayLabel(slot.data)}, ${refeicao.toLowerCase()}: já tens "${current.nome}".`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Substituir', style: 'destructive', onPress: save },
      ],
    );
  }

  return (
    <BottomSheet visible={visible} title="Adicionar ao plano" onClose={onClose}>
      {planStatus !== 'ready' ? (
        <>
          <Text style={styles.note}>
            {planStatus === 'loading'
              ? 'A carregar o teu plano…'
              : 'Não foi possível carregar o teu plano. Verifica a ligação e tenta de novo.'}
          </Text>
          <PrimaryButton label="Tentar de novo" disabled={planStatus === 'loading'} onPress={refreshPlan} />
        </>
      ) : (
        <>
          <Text style={styles.label}>Dia</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {days.map((data) => (
              <CategoryChip
                key={data}
                label={data === today ? 'Hoje' : dayLabel(data)}
                active={data === slot.data}
                onPress={() => setChosen({ ...slot, data })}
              />
            ))}
          </ScrollView>
          <Text style={styles.label}>Refeição</Text>
          <View style={styles.chips}>
            {REFEICOES.map((r) => (
              <CategoryChip
                key={r.refeicao}
                label={r.nome}
                active={r.refeicao === slot.refeicao}
                onPress={() => setChosen({ ...slot, refeicao: r.refeicao })}
              />
            ))}
          </View>
          {porcoes === null ? (
            <Text style={styles.note}>Esta receita não indica porções: entra com as quantidades como estão.</Text>
          ) : (
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Porções</Text>
              <PorcoesStepper porcoes={porcoes} onChange={setPorcoes} />
            </View>
          )}
          {current ? <Text style={styles.note}>Já tens "{current.nome}" nesta refeição.</Text> : null}
          <PrimaryButton label={current ? 'Substituir' : 'Adicionar'} onPress={confirm} />
        </>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 13, color: Colors.t2, marginBottom: 8 },
  chips: { flexDirection: 'row', paddingBottom: 16 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  rowLabel: { fontSize: 13, color: Colors.t2 },
  note: { fontSize: 13, color: Colors.t2, lineHeight: 18, marginBottom: 16 },
});

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, Radius } from '../constants/theme';
import { PORCOES_MAX, PORCOES_MIN, porcoesLabel, stepPorcoes } from '../lib/porcoes';

interface Props {
  porcoes: number;
  onChange: (porcoes: number) => void;
}

/** "[−] 4 porções [+]", within the limits of spec 5.3. */
export default function PorcoesStepper({ porcoes, onChange }: Props) {
  return (
    <View style={styles.stepper}>
      <StepButton
        sign="−"
        label="Menos uma porção"
        enabled={porcoes > PORCOES_MIN}
        onPress={() => onChange(stepPorcoes(porcoes, -1))}
      />
      <Text style={styles.value} accessibilityLiveRegion="polite">{porcoesLabel(porcoes)}</Text>
      <StepButton
        sign="+"
        label="Mais uma porção"
        enabled={porcoes < PORCOES_MAX}
        onPress={() => onChange(stepPorcoes(porcoes, 1))}
      />
    </View>
  );
}

function StepButton({ sign, label, enabled, onPress }: {
  sign: string;
  label: string;
  enabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!enabled}
      style={({ pressed }) => [styles.btn, !enabled && styles.btnOff, pressed && { opacity: 0.7 }]}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Text style={[styles.btnTxt, !enabled && styles.btnTxtOff]}>{sign}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stepper: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#F5F5F5', borderRadius: Radius.full, padding: 4,
  },
  btn: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: Colors.white, alignItems: 'center', justifyContent: 'center',
  },
  btnOff: { backgroundColor: 'transparent' },
  btnTxt: { fontSize: 18, fontWeight: '600', color: Colors.accent, lineHeight: 20 },
  btnTxtOff: { color: Colors.t3 },
  value: { fontSize: 14, fontWeight: '600', color: Colors.t1, minWidth: 76, textAlign: 'center' },
});

import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { Colors, Radius } from '../constants/theme';

interface Props {
  active: boolean;
  onPress: () => void;
}

/** Toggle for the Speedy filter (spec 5.2): curated recipes of 20 minutes or less. */
export default function SpeedyChip({ active, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="switch"
      accessibilityState={{ checked: active }}
      accessibilityLabel="Speedy: só receitas de 20 minutos ou menos"
      style={({ pressed }) => [styles.chip, active && styles.active, pressed && { opacity: 0.75 }]}
    >
      <Ionicons name="flash" size={14} color={active ? Colors.white : Colors.accent} />
      <Text style={[styles.label, active && styles.labelActive]}>Speedy</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    borderColor: Colors.accent,
    backgroundColor: Colors.white,
    marginRight: 8,
  },
  active: { backgroundColor: Colors.accent },
  label: { fontSize: 13, fontWeight: '600', color: Colors.accent },
  labelActive: { color: Colors.white },
});

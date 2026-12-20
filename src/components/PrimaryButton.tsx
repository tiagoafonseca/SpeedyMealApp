import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { Colors, Radius } from '../constants/theme';

interface Props {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}

export default function PrimaryButton({ label, onPress, disabled = false }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [styles.button, disabled && styles.off, pressed && { opacity: 0.85 }]}
    >
      <Text style={[styles.label, disabled && styles.labelOff]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    paddingHorizontal: 24,
    borderRadius: Radius.lg,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  off: { backgroundColor: Colors.divider },
  label: { fontSize: 15, fontWeight: '600', color: Colors.white },
  labelOff: { color: Colors.t2 },
});

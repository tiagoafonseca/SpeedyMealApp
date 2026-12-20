import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors } from '../constants/theme';

interface Props {
  title: string;
  subtitle: string;
  onBack: () => void;
}

export default function BackHeader({ title, subtitle, onBack }: Props) {
  return (
    <View style={styles.header}>
      <Pressable onPress={onBack} style={styles.back} accessibilityRole="button" accessibilityLabel="Voltar">
        <Ionicons name="arrow-back" size={22} color={Colors.t1} />
      </Pressable>
      <View style={styles.texts}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12, marginBottom: 16 },
  back: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: Colors.white, alignItems: 'center', justifyContent: 'center',
  },
  texts: { flex: 1 },
  title: { fontSize: 22, fontWeight: '700', color: Colors.t1 },
  subtitle: { fontSize: 13, color: Colors.t2, marginTop: 2 },
});

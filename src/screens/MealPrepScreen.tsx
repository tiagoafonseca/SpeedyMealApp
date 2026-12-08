import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Radius } from '../constants/theme';

// Placeholder until phase 5 (weekly plan, servings and shopping list; spec 5.2).
export default function MealPrepScreen() {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <Text style={styles.title}>Meal Prep</Text>
        <Text style={styles.subtitle}>O plano da tua semana</Text>
      </View>
      <View style={styles.card}>
        <Ionicons name="calendar-outline" size={36} color={Colors.accent} />
        <Text style={styles.cardTitle}>Em breve</Text>
        <Text style={styles.cardText}>
          Vais poder planear os almoços e jantares da semana, escolher as porções e
          ter a lista de compras feita automaticamente.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg, paddingHorizontal: 24 },
  header: { marginTop: 16, marginBottom: 24 },
  title: { fontSize: 30, fontWeight: '700', color: Colors.t1 },
  subtitle: { fontSize: 14, color: Colors.t2, marginTop: 4 },
  card: {
    alignItems: 'center',
    gap: 10,
    padding: 28,
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
  },
  cardTitle: { fontSize: 18, fontWeight: '600', color: Colors.t1 },
  cardText: { fontSize: 14, color: Colors.t2, textAlign: 'center', lineHeight: 20 },
});

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, Radius } from '../constants/theme';
import PrimaryButton from './PrimaryButton';

interface Props {
  title: string;
  text: string;
  action?: { label: string; onPress: () => void };
}

export default function EmptyState({ title, text, action }: Props) {
  return (
    <View style={styles.empty}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.text}>{text}</Text>
      {action ? (
        <View style={styles.action}>
          <PrimaryButton label={action.label} onPress={action.onPress} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 16,
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
  },
  title: { fontSize: 16, fontWeight: '600', color: Colors.t1, marginBottom: 6, textAlign: 'center' },
  text: { fontSize: 13, color: Colors.t2, textAlign: 'center' },
  action: { marginTop: 20 },
});

import React from 'react';
import {
  Dimensions,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Colors, Radius, Shadow } from '../constants/theme';
import { getRecipeMeta } from '../data/curatedRecipes';
import { dificuldadeLabel, formatTempo } from '../lib/recipeLabels';
import type { RecipeMeta } from '../lib/recipeMeta';

const CARD_WIDTH = (Dimensions.get('window').width - 24 * 2 - 16) / 2;

interface Props {
  id: string;
  title: string;
  thumb: string;
  category?: string;
  /** Curated metadata; looked up by id when not given. Recipes without it show no time. */
  meta?: RecipeMeta;
  onPress: () => void;
}

export default function RecipeCard({ id, title, thumb, category, meta = getRecipeMeta(id), onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
    >
      <Image source={{ uri: thumb }} style={styles.image} resizeMode="cover" />
      {meta?.boaParaMealPrep ? (
        <View style={styles.badge}>
          <Text style={styles.badgeTxt}>Meal prep</Text>
        </View>
      ) : null}
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={2}>{title}</Text>
        {meta ? (
          <Text style={styles.time}>
            ⏱ {formatTempo(meta.tempoMin)} · {dificuldadeLabel(meta.dificuldade)}
          </Text>
        ) : null}
        {category ? (
          <Text style={styles.meta}>{category}</Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    overflow: 'hidden',
    marginBottom: 16,
    ...Shadow.card,
  },
  image: {
    width: '100%',
    height: 114,
  },
  badge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: Radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeTxt: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.accent,
  },
  info: {
    padding: 12,
    paddingBottom: 14,
  },
  title: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.t1,
    lineHeight: 18,
    marginBottom: 4,
  },
  time: {
    fontSize: 11,
    fontWeight: '500',
    color: Colors.t1,
    marginTop: 2,
  },
  meta: {
    fontSize: 11,
    color: Colors.t2,
    marginTop: 2,
  },
});

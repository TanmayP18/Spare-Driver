import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { AppText as Text } from './AppText';
import { theme } from '../theme';

interface RatingInputProps {
  value: number;
  onChange: (rating: number) => void;
}

export const RatingInput: React.FC<RatingInputProps> = ({ value, onChange }) => {
  return (
    <View style={styles.container}>
      {[1, 2, 3, 4, 5].map((star) => (
        <TouchableOpacity key={star} onPress={() => onChange(star)} activeOpacity={0.7} style={styles.starBtn}>
          <Text style={[styles.star, star <= value && styles.filled]}>★</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flexDirection: 'row', marginVertical: theme.spacing.md, justifyContent: 'center' },
  starBtn: { padding: theme.spacing.sm },
  star: { fontSize: 40, color: theme.colors.border },
  filled: { color: theme.colors.secondary }
});

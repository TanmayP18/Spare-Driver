import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Star } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { theme } from '../theme';

interface RatingInputProps {
  value: number;
  onChange: (rating: number) => void;
}

export const RatingInput: React.FC<RatingInputProps> = ({ value, onChange }) => {
  const { colors } = useAppTheme();
  return (
    <View style={styles.container}>
      {[1, 2, 3, 4, 5].map((star) => {
        const tint = star <= value ? colors.starActive : colors.starInactive;
        return (
          <TouchableOpacity
            key={star}
            onPress={() => onChange(star)}
            activeOpacity={0.7}
            style={styles.starBtn}
            accessibilityRole="button"
            accessibilityLabel={`${star}/5`}
            accessibilityState={{ selected: star === value }}
          >
            <Star size={36} color={tint} fill={star <= value ? tint : 'transparent'} />
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flexDirection: 'row', marginVertical: theme.spacing.md, justifyContent: 'center' },
  starBtn: { padding: theme.spacing.sm },
});

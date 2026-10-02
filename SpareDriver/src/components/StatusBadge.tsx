import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../theme';

interface StatusBadgeProps {
  status: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  let bgColor = theme.colors.border;
  let textColor = theme.colors.textSecondary;
  let label = status.toUpperCase();

  switch (status) {
    case 'requested':
      bgColor = '#E0E7FF'; // Light Indigo
      textColor = '#4338CA';
      break;
    case 'accepted':
    case 'in_progress':
      bgColor = '#D1FAE5'; // Light Green
      textColor = '#059669';
      label = status === 'in_progress' ? 'IN PROGRESS' : 'ACCEPTED';
      break;
    case 'completed':
      bgColor = '#F3F4F6';
      textColor = '#374151';
      break;
    case 'cancelled':
    case 'rejected':
      bgColor = '#FEE2E2'; // Light Red
      textColor = theme.colors.danger;
      break;
  }

  return (
    <View style={[styles.badge, { backgroundColor: bgColor }]}>
      <Text style={[styles.text, { color: textColor }]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: theme.radii.pill,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 10,
    fontWeight: 'bold',
  }
});

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../theme';
import { useLanguage } from '../context/LanguageContext';
import { useAppTheme } from '../context/ThemeContext';

interface StatusBadgeProps {
  status: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const { t } = useLanguage();
  const { isDark } = useAppTheme();

  let bgColor = isDark ? '#334155' : '#E2E8F0';
  let textColor = isDark ? '#E2E8F0' : '#475569';
  let label = status.toUpperCase().replace(/_/g, ' ');

  switch (status) {
    case 'requested':
      bgColor = isDark ? '#78350F' : '#FEF3C7';
      textColor = isDark ? '#FDE68A' : '#B45309';
      label = t('status_requested');
      break;
    case 'negotiating':
      bgColor = isDark ? '#581C87' : '#EDE9FE';
      textColor = isDark ? '#DDD6FE' : '#6D28D9';
      label = t('status_negotiating');
      break;
    case 'accepted':
      bgColor = isDark ? '#065F46' : '#D1FAE5';
      textColor = isDark ? '#A7F3D0' : '#047857';
      label = t('status_accepted');
      break;
    case 'in_progress':
      bgColor = isDark ? '#1E40AF' : '#DBEAFE';
      textColor = isDark ? '#BFDBFE' : '#1D4ED8';
      label = t('status_in_progress');
      break;
    case 'completed':
      bgColor = isDark ? '#1E293B' : '#F1F5F9';
      textColor = isDark ? '#94A3B8' : '#334155';
      label = t('status_completed');
      break;
    case 'cancelled_by_customer':
    case 'cancelled_by_driver':
    case 'cancelled':
      bgColor = isDark ? '#7F1D1D' : '#FEE2E2';
      textColor = isDark ? '#FECACA' : '#B91C1C';
      label = status === 'cancelled_by_driver' ? t('status_cancelled_by_driver') : t('status_cancelled_by_customer');
      break;
    case 'rejected':
      bgColor = isDark ? '#7F1D1D' : '#FEE2E2';
      textColor = isDark ? '#FECACA' : '#B91C1C';
      label = t('status_rejected');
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
    fontSize: 11,
    fontWeight: '700',
  },
});

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../theme';
import { useLanguage } from '../context/LanguageContext';
import { useAppTheme } from '../context/ThemeContext';

interface StatusBadgeProps {
  status: string;
  booking?: {
    agreedPrice?: number;
    escrowStatus?: string;
    currentOffer?: { status?: string };
    startConfirmation?: { status?: string };
    completionConfirmation?: { status?: string };
  };
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, booking }) => {
  const { t } = useLanguage();
  const { isDark } = useAppTheme();

  // Enforce canonical status if price has been agreed or offer accepted
  let effectiveStatus = status;
  if (
    effectiveStatus === 'negotiating' &&
    (booking?.agreedPrice !== undefined && booking?.agreedPrice !== null || booking?.currentOffer?.status === 'accepted')
  ) {
    effectiveStatus =
      booking?.escrowStatus === 'pending_payment'
        ? 'awaiting_confirmation_payment'
        : 'accepted';
  }

  let bgColor = isDark ? '#334155' : '#E2E8F0';
  let textColor = isDark ? '#E2E8F0' : '#475569';
  let label = effectiveStatus.toUpperCase().replace(/_/g, ' ');

  switch (effectiveStatus) {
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
    case 'awaiting_confirmation_payment':
      bgColor = isDark ? '#78350F' : '#FEF3C7';
      textColor = isDark ? '#FCD34D' : '#B45309';
      label = t('status_awaiting_payment');
      break;
    case 'accepted':
      if (booking?.startConfirmation?.status === 'pending') {
        bgColor = isDark ? '#1E3A8A' : '#DBEAFE';
        textColor = isDark ? '#93C5FD' : '#1D4ED8';
        label = t('status_driver_arrived');
      } else if (booking?.startConfirmation?.status === 'safety_concern') {
        bgColor = isDark ? '#7F1D1D' : '#FEE2E2';
        textColor = isDark ? '#FCA5A5' : '#B91C1C';
        label = t('status_safety_paused');
      } else {
        bgColor = isDark ? '#065F46' : '#D1FAE5';
        textColor = isDark ? '#A7F3D0' : '#047857';
        label = t('status_accepted');
      }
      break;
    case 'in_progress':
      if (booking?.completionConfirmation?.status === 'pending') {
        bgColor = isDark ? '#064E3B' : '#D1FAE5';
        textColor = isDark ? '#6EE7B7' : '#047857';
        label = t('status_confirm_arrival');
      } else {
        bgColor = isDark ? '#1E40AF' : '#DBEAFE';
        textColor = isDark ? '#BFDBFE' : '#1D4ED8';
        label = t('status_in_progress');
      }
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

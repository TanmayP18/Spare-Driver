import React from 'react';
import { View, StyleSheet } from 'react-native';
import { AppText as Text } from './AppText';
import {
  Ban,
  CircleCheck,
  CircleCheckBig,
  CircleDot,
  CircleX,
  Clock,
  CreditCard,
  Flag,
  Handshake,
  Hourglass,
  MapPin,
  Navigation,
  ShieldAlert,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { theme } from '../theme';
import { useLanguage } from '../context/LanguageContext';
import { useAppTheme } from '../context/ThemeContext';
import { resolveTone, IconBadgeTone } from './IconBadge';
import { isBookingExpired, isBookingOverdueInProgress } from '../utils/bookingLifecycleUtils';

interface StatusBadgeProps {
  status: string;
  booking?: {
    agreedPrice?: number;
    escrowStatus?: string;
    currentOffer?: { status?: string };
    startConfirmation?: { status?: string };
    completionConfirmation?: { status?: string } | null;
    date?: string;
    startDate?: string;
    endDate?: string;
  };
  /** sm for dense list rows, md (default) for detail headers. */
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  booking,
  size = 'md',
}) => {
  const { t } = useLanguage();
  const { colors } = useAppTheme();

  // Enforce canonical status if price has been agreed or offer accepted
  let effectiveStatus = status;
  if (
    effectiveStatus === 'negotiating' &&
    ((booking?.agreedPrice !== undefined && booking?.agreedPrice !== null) ||
      booking?.currentOffer?.status === 'accepted')
  ) {
    effectiveStatus =
      booking?.escrowStatus === 'pending_payment'
        ? 'awaiting_confirmation_payment'
        : 'accepted';
  }

  let tone: IconBadgeTone = 'neutral';
  let Icon: LucideIcon = CircleDot;
  let label = effectiveStatus.toUpperCase().replace(/_/g, ' ');

  switch (effectiveStatus) {
    case 'requested':
      tone = 'warning';
      Icon = Clock;
      label = t('status_requested');
      break;
    case 'negotiating':
      tone = 'accent';
      Icon = Handshake;
      label = t('status_negotiating');
      break;
    case 'awaiting_confirmation_payment':
      tone = 'warning';
      Icon = CreditCard;
      label = t('status_awaiting_payment');
      break;
    case 'accepted':
      if (booking?.startConfirmation?.status === 'pending') {
        tone = 'info';
        Icon = MapPin;
        label = t('status_driver_arrived');
      } else if (booking?.startConfirmation?.status === 'safety_concern') {
        tone = 'danger';
        Icon = ShieldAlert;
        label = t('status_safety_paused');
      } else {
        tone = 'success';
        Icon = CircleCheck;
        label = t('status_accepted');
      }
      break;
    case 'in_progress':
      if (booking?.completionConfirmation?.status === 'pending') {
        tone = 'success';
        Icon = Flag;
        label = t('status_confirm_arrival');
      } else {
        tone = 'primary';
        Icon = Navigation;
        label = t('status_in_progress');
      }
      break;
    case 'completed':
      tone = 'neutral';
      Icon = CircleCheckBig;
      label = t('status_completed');
      break;
    case 'cancelled_by_customer':
    case 'cancelled_by_driver':
    case 'cancelled':
      tone = 'danger';
      Icon = Ban;
      label =
        status === 'cancelled_by_driver'
          ? t('status_cancelled_by_driver')
          : t('status_cancelled_by_customer');
      break;
    case 'rejected':
      tone = 'danger';
      Icon = CircleX;
      label = t('status_rejected');
      break;
  }

  // Date-aware lifecycle overrides: a pre-trip booking whose date has passed
  // is Expired; an in-progress trip past its last day is Overdue.
  if (booking) {
    const lifecycle = { status, date: booking.date, startDate: booking.startDate, endDate: booking.endDate };
    if (isBookingExpired(lifecycle)) {
      tone = 'neutral';
      Icon = Clock;
      label = t('status_expired');
    } else if (
      isBookingOverdueInProgress(lifecycle) &&
      booking.completionConfirmation?.status !== 'pending'
    ) {
      tone = 'warning';
      Icon = Hourglass;
      label = t('status_overdue');
    }
  }

  const { bg, fg } = resolveTone(colors, tone, false);
  const small = size === 'sm';

  return (
    <View
      style={[
        styles.badge,
        small ? styles.badgeSm : styles.badgeMd,
        { backgroundColor: bg },
      ]}
      accessibilityRole="text"
      accessibilityLabel={label}
    >
      <Icon size={small ? 12 : 14} color={fg} strokeWidth={2.4} />
      <Text
        style={[styles.text, small && styles.textSm, { color: fg }]}
      >
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: theme.radii.pill,
    alignSelf: 'flex-start',
    flexShrink: 1,
  },
  badgeMd: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    gap: 6,
  },
  badgeSm: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    gap: 4,
  },
  text: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    flexShrink: 1,
  },
  textSm: {
    fontSize: 11,
    lineHeight: 14,
  },
});

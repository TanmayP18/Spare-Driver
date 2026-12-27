import React, { useCallback } from 'react';
import { BackHandler, View, StyleSheet, ScrollView } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Home,
  LockOpen,
  MapPin,
  UserCheck,
  Wallet,
} from 'lucide-react-native';
import { useFocusEffect } from '@react-navigation/native';
import { theme } from '../../theme';
import { PrimaryButton } from '../../components/PrimaryButton';
import { AppCard } from '../../components/AppCard';
import { IconBadge } from '../../components/IconBadge';
import { ScreenHero } from '../../components/ScreenHero';
import { StatusBadge } from '../../components/StatusBadge';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { formatCurrency, resolveBookingDepositBreakdown } from '../../utils/pricingUtils';
import { formatBookingDates } from '../../utils/tripExtensionUtils';

export const BookingRequestSent = ({ route, navigation }: any) => {
  const { booking } = route.params;
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const deposit = resolveBookingDepositBreakdown(booking);

  const steps = [
    { icon: UserCheck, title: t('bk5_stepDriverReviews'), body: t('bk5_stepDriverReviewsBody') },
    { icon: Wallet, title: t('bk5_stepPayEscrow', { amount: formatCurrency(deposit.totalDeposit) }), body: t('bk5_stepPayEscrowBody') },
    { icon: LockOpen, title: t('bk5_stepAddressUnlocks'), body: t('bk5_stepAddressUnlocksBody') },
  ];

  const goToDetails = () =>
    navigation.reset({
      index: 1,
      routes: [
        { name: 'MainTabs' },
        { name: 'BookingDetails', params: { bookingId: booking.id } },
      ],
    });

  const goHome = () =>
    navigation.reset({
      index: 0,
      routes: [{ name: 'MainTabs' }],
    });

  // Back goes home: behind this screen is the review form of a request that was already sent.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        goHome();
        return true;
      });
      return () => sub.remove();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + theme.spacing.md }]}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHero
          icon={CheckCircle2}
          preset="emeraldTrust"
          title={t('requestSentTitle')}
          subtitle={t('waitingDriverAccept')}
        />

        <AppCard variant="elevated" padding="md" style={styles.cardGap}>
          <View style={styles.summaryHead}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{t('tripSummary')}</Text>
            <StatusBadge status={booking.status} booking={booking} size="sm" />
          </View>
          {booking.isPriorityPreferredRequest ? (
            <View style={{ backgroundColor: colors.infoSoft, borderRadius: theme.radii.md, padding: theme.spacing.sm, marginBottom: theme.spacing.sm }}>
              <Text style={{ ...theme.typography.small, fontWeight: '700', color: colors.infoSoftText }}>
                {t('prefPriorityWaitingTitle', { mins: 15 })}
              </Text>
              <Text style={{ ...theme.typography.micro, color: colors.infoSoftText, marginTop: 2 }}>
                {t('prefPriorityWaitingBody')}
              </Text>
            </View>
          ) : null}
          <View style={styles.summaryRow}>
            <CalendarDays size={16} color={colors.textSecondary} />
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>{t('date')}</Text>
            <Text style={[styles.summaryValue, { color: colors.textPrimary }]}>{formatBookingDates(booking)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Clock size={16} color={colors.textSecondary} />
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>{t('startTime')}</Text>
            <Text style={[styles.summaryValue, { color: colors.textPrimary }]}>{booking.startTime}</Text>
          </View>
          {booking.pickupLocation ? (
            <View style={styles.summaryRow}>
              <MapPin size={16} color={colors.textSecondary} />
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>{t('pickupLocation')}</Text>
              <Text style={[styles.summaryValue, { color: colors.textPrimary }]} numberOfLines={2}>
                {booking.pickupLocation}
              </Text>
            </View>
          ) : null}
        </AppCard>

        <AppCard variant="outlined" padding="md">
          <Text style={[styles.cardTitle, styles.stepsTitle, { color: colors.textPrimary }]}>
            {t('bk5_nextSteps')}
          </Text>
          {steps.map((step, idx) => {
            const isLast = idx === steps.length - 1;
            return (
              <View key={step.title} style={styles.stepRow}>
                <View style={styles.stepRail}>
                  <IconBadge icon={step.icon} tone={idx === 0 ? 'primary' : 'neutral'} size="sm" />
                  {!isLast ? <View style={[styles.stepLine, { backgroundColor: colors.borderStrong }]} /> : null}
                </View>
                <View style={[styles.stepText, !isLast && styles.stepTextGap]}>
                  <Text style={[styles.stepTitle, { color: colors.textPrimary }]}>{step.title}</Text>
                  <Text style={[styles.stepBody, { color: colors.textSecondary }]}>{step.body}</Text>
                </View>
              </View>
            );
          })}
        </AppCard>
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            backgroundColor: colors.background,
            paddingBottom: insets.bottom + theme.spacing.md,
          },
        ]}
      >
        <PrimaryButton title={t('viewBookingDetails')} onPress={goToDetails} fullWidth />
        <PrimaryButton
          title={t('bk5_backToHome')}
          onPress={goHome}
          variant="secondary"
          icon={Home}
          fullWidth
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  content: { paddingHorizontal: theme.spacing.md, paddingBottom: theme.spacing.lg },
  cardGap: { marginBottom: theme.spacing.md },
  summaryHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
    gap: theme.spacing.sm,
  },
  cardTitle: { ...theme.typography.subheading, flexShrink: 1 },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  summaryLabel: { ...theme.typography.small, flexShrink: 0 },
  summaryValue: { ...theme.typography.label, ...theme.tabularNums, flex: 1, textAlign: 'right' },
  stepsTitle: { marginBottom: theme.spacing.md },
  stepRow: { flexDirection: 'row', alignItems: 'stretch' },
  stepRail: { alignItems: 'center', marginRight: theme.spacing.md },
  stepLine: { width: 2, flex: 1, minHeight: 16, marginVertical: theme.spacing.xs, borderRadius: 1 },
  stepText: { flex: 1, paddingTop: theme.spacing.xs },
  stepTextGap: { paddingBottom: theme.spacing.md },
  stepTitle: { ...theme.typography.label },
  stepBody: { ...theme.typography.small, marginTop: theme.spacing.xxs },
  footer: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm,
    gap: theme.spacing.sm,
  },
});

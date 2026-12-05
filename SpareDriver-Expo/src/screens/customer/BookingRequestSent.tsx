import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../../theme';
import { PrimaryButton } from '../../components/PrimaryButton';
import { BaseCard } from '../../components/BaseCard';
import { StatusBadge } from '../../components/StatusBadge';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const BookingRequestSent = ({ route, navigation }: any) => {
  const { booking } = route.params;
  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.center}>
        <View style={[styles.successCircle, { backgroundColor: isDark ? colors.surfaceVariant : '#D1FAE5' }]}>
          <Text style={[styles.check, { color: isDark ? colors.success : '#059669' }]}>✓</Text>
        </View>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{t('requestSentTitle')}</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{t('waitingDriverAccept')}</Text>
      </View>

      <BaseCard style={styles.card}>
        <StatusBadge status={booking.status} />
        <Text style={[styles.detail, { color: colors.textPrimary }]}>{t('date')}: {booking.date}</Text>
        <Text style={[styles.detail, { color: colors.textPrimary }]}>{t('startTime')}: {booking.startTime}</Text>
      </BaseCard>

      <PrimaryButton 
        title={t('viewBookingDetails')} 
        onPress={() => navigation.reset({
          index: 1,
          routes: [
            { name: 'MainTabs' },
            { name: 'BookingDetails', params: { bookingId: booking.id } }
          ],
        })} 
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: theme.spacing.lg, justifyContent: 'center' },
  center: { alignItems: 'center', marginBottom: theme.spacing.xxl },
  successCircle: { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center', marginBottom: theme.spacing.md },
  check: { fontSize: 40, fontWeight: 'bold' },
  title: { fontSize: 24, fontWeight: 'bold' },
  subtitle: { marginTop: 8 },
  card: { marginBottom: theme.spacing.xl },
  detail: { marginTop: 8 }
});

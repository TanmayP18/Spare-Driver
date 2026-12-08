import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { theme } from '../theme';
import { DriverSummary } from '../types';
import { Avatar } from './Avatar';
import { BaseCard } from './BaseCard';
import { formatRating } from '../utils/formatters';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

interface DriverCardProps {
  driver: DriverSummary;
  onPress?: () => void;
}

export const DriverCard: React.FC<DriverCardProps> = ({ driver, onPress }) => {
  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  const reasonChips = driver.recommendationReasonDescriptors?.length
    ? driver.recommendationReasonDescriptors.slice(0, 3).map((d) => t(d.key as any, d.params))
    : (driver.recommendationReasons || []).slice(0, 3);

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8} disabled={!onPress}>
      <BaseCard style={styles.container}>
        {driver.isRecommended && (
          <View
            style={[
              styles.recommendationBadge,
              { backgroundColor: isDark ? '#78350F' : '#FEF3C7' },
            ]}
          >
            <Text
              style={[
                styles.recommendationText,
                { color: isDark ? '#FDE68A' : '#D97706' },
              ]}
            >
              ★ {t('recommended')}
            </Text>
          </View>
        )}
        <View style={styles.row}>
          <Avatar initials={driver.initials} photoUrl={driver.photoUrl} size={56} style={styles.avatar} />
          
          <View style={styles.info}>
            <View style={styles.nameRow}>
              <Text
                style={[styles.name, { color: colors.textPrimary }]}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {driver.name}
              </Text>
              {driver.verificationStatus === 'verified' && (
                <Text style={[styles.verified, { color: isDark ? '#34D399' : '#059669' }]}>
                  ✓ {t('verified')}
                </Text>
              )}
            </View>
            
            <View style={styles.statsRow}>
              <Text style={styles.rating}>★ {formatRating(driver.avgRating)} ({driver.reviewCount})</Text>
              <Text style={[styles.dot, { color: colors.border }]}>•</Text>
              <Text style={[styles.experience, { color: colors.textSecondary }]}>
                {driver.experienceYears} {t('yrsExp')}
              </Text>
            </View>

            {driver.distanceKm !== undefined && (
              <View style={styles.distanceRow}>
                <Text style={[styles.distanceText, { color: isDark ? '#60A5FA' : '#2563EB' }]}>
                  {t('approxStraightLineDist', { km: driver.distanceKm })}
                  {driver.baseLocation?.area ? ` • ${driver.baseLocation.area}` : driver.serviceArea ? ` • ${driver.serviceArea}` : ''}
                </Text>
              </View>
            )}

            {reasonChips.length > 0 && (
              <View style={styles.reasonsRow}>
                {reasonChips.map((reason, idx) => (
                  <View
                    key={`${driver.id}-reason-${idx}`}
                    style={[
                      styles.reasonChip,
                      {
                        backgroundColor: isDark ? colors.surfaceVariant : '#EEF2FF',
                        borderColor: isDark ? colors.border : '#C7D2FE',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.reasonChipText,
                        { color: isDark ? colors.primary : '#3730A3' },
                      ]}
                      numberOfLines={1}
                    >
                      {reason}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            <View style={styles.bottomRow}>
              <Text style={[styles.rate, { color: colors.textPrimary }]}>
                ₹{driver.dailyRateLocal || 800}{t('perDay')}
              </Text>
              <Text style={[styles.availability, { color: isDark ? '#34D399' : '#059669' }]}>
                {t('availableStatus')}
              </Text>
            </View>
          </View>
        </View>
      </BaseCard>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: theme.spacing.md,
    overflow: 'hidden',
  },
  recommendationBadge: {
    backgroundColor: '#FEF3C7', // Light Amber
    paddingVertical: 4,
    paddingHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    alignSelf: 'flex-start',
    borderRadius: theme.radii.pill,
  },
  recommendationText: {
    color: '#D97706',
    fontSize: 10,
    fontWeight: 'bold',
  },
  row: {
    flexDirection: 'row',
  },
  avatar: {
    marginRight: theme.spacing.md,
  },
  info: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  name: {
    fontSize: theme.typography.h2.fontSize as number,
    fontWeight: theme.typography.h2.fontWeight as any,
    color: theme.colors.textPrimary,
    marginRight: theme.spacing.sm,
  },
  verified: {
    fontSize: 10,
    color: '#059669', // Green
    fontWeight: 'bold',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  rating: {
    color: theme.colors.secondary,
    fontWeight: 'bold',
    fontSize: 12,
  },
  dot: {
    color: theme.colors.border,
    marginHorizontal: theme.spacing.sm,
  },
  experience: {
    color: theme.colors.textSecondary,
    fontSize: 12,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rate: {
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  availability: {
    color: '#059669', // Available Green
    fontSize: 12,
    fontWeight: '500',
  },
  distanceRow: {
    marginBottom: theme.spacing.xs,
  },
  distanceText: {
    fontSize: 11,
    fontWeight: '600',
  },
  reasonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: theme.spacing.xs,
  },
  reasonChip: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  reasonChipText: {
    fontSize: 10,
    fontWeight: '600',
  },
});

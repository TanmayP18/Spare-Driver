import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { theme } from '../theme';
import { DriverSummary } from '../types';
import { Avatar } from './Avatar';
import { BaseCard } from './BaseCard';

interface DriverCardProps {
  driver: DriverSummary;
  onPress?: () => void;
}

export const DriverCard: React.FC<DriverCardProps> = ({ driver, onPress }) => {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8} disabled={!onPress}>
      <BaseCard style={styles.container}>
        {driver.isRecommended && (
          <View style={styles.recommendationBadge}>
            <Text style={styles.recommendationText}>Recommended</Text>
          </View>
        )}
        <View style={styles.row}>
          <Avatar initials={driver.initials} size={56} style={styles.avatar} />
          
          <View style={styles.info}>
            <View style={styles.nameRow}>
              <Text style={styles.name}>{driver.name}</Text>
              {driver.verificationStatus === 'verified' && (
                <Text style={styles.verified}>✓ Verified</Text>
              )}
            </View>
            
            <View style={styles.statsRow}>
              <Text style={styles.rating}>★ {driver.avgRating} ({driver.reviewCount})</Text>
              <Text style={styles.dot}>•</Text>
              <Text style={styles.experience}>{driver.experienceYears} yrs exp</Text>
            </View>

            <View style={styles.bottomRow}>
              <Text style={styles.rate}>₹{driver.indicativeRate}/hr</Text>
              <Text style={styles.availability}>Available</Text>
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
  }
});

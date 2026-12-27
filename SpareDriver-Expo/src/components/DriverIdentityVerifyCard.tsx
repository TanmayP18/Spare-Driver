import React, { useState } from 'react';
import { Image, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { AppText as Text } from './AppText';
import { ScanFace } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import { DriverStartSelfie } from '../types';
import { formatIstDateTime } from '../utils/safetySuiteUtils';
import { AppCard } from './AppCard';
import { IconBadge } from './IconBadge';

interface DriverIdentityVerifyCardProps {
  driverName: string;
  profilePhotoUrl?: string;
  isVerified: boolean;
  selfie: DriverStartSelfie;
  style?: StyleProp<ViewStyle>;
}

/** Profile photo next to the live start-trip selfie, so the customer can check who is driving. */
export const DriverIdentityVerifyCard: React.FC<DriverIdentityVerifyCardProps> = ({
  driverName,
  profilePhotoUrl,
  isVerified,
  selfie,
  style,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [profileFailed, setProfileFailed] = useState(false);
  const profileUri = profileFailed ? '' : (profilePhotoUrl || '').trim();

  return (
    <AppCard variant="elevated" padding="md" style={style} testID="driver-identity-verify-card">
      <View style={styles.header}>
        <IconBadge icon={ScanFace} tone="primary" size="md" />
        <View style={styles.flex}>
          <Text style={[theme.typography.subheading, { color: colors.textPrimary }]}>
            {t('idVerifyTitle', { name: driverName })}
          </Text>
          <Text style={[theme.typography.small, { color: colors.textSecondary }]}>{t('idVerifyBody')}</Text>
        </View>
      </View>
      <View style={styles.photos}>
        <View style={styles.column}>
          {profileUri ? (
            <Image
              source={{ uri: profileUri }}
              onError={() => setProfileFailed(true)}
              style={[styles.photo, { backgroundColor: colors.surfaceSunken }]}
              accessibilityLabel={t('idProfilePhoto')}
            />
          ) : (
            <View style={[styles.photo, styles.missing, { backgroundColor: colors.surfaceSunken }]}>
              <Text style={[theme.typography.small, styles.center, { color: colors.textSecondary }]}>
                {t('idNoProfilePhoto')}
              </Text>
            </View>
          )}
          <Text style={[theme.typography.small, styles.center, { color: colors.textPrimary }]}>
            {t(isVerified ? 'idVerifiedProfilePhoto' : 'idProfilePhoto')}
          </Text>
        </View>
        <View style={styles.column}>
          <Image
            source={{ uri: selfie.photoUri }}
            style={[styles.photo, { backgroundColor: colors.surfaceSunken }]}
            accessibilityLabel={t('idLiveSelfie')}
          />
          <Text style={[theme.typography.small, styles.center, { color: colors.textPrimary }]}>
            {t('idLiveSelfie')}
          </Text>
          <Text style={[theme.typography.micro, theme.tabularNums, styles.center, { color: colors.textSecondary }]}>
            {formatIstDateTime(selfie.capturedAt)}
          </Text>
        </View>
      </View>
    </AppCard>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginBottom: theme.spacing.md },
  flex: { flex: 1 },
  photos: { flexDirection: 'row', gap: theme.spacing.md },
  column: { flex: 1, gap: theme.spacing.xs },
  photo: { width: '100%', aspectRatio: 0.85, borderRadius: theme.radii.md, resizeMode: 'cover' },
  missing: { alignItems: 'center', justifyContent: 'center', padding: theme.spacing.sm },
  center: { textAlign: 'center' },
});

import React, { useEffect, useState, useRef } from 'react';
import { StyleSheet, Switch, TouchableOpacity, View } from 'react-native';
import { AppText as Text } from './AppText';
import { AlertTriangle, BadgeCheck, Car, CigaretteOff, Compass } from 'lucide-react-native';
import { doc, getFirestore, updateDoc } from '@react-native-firebase/firestore';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import { appAlert } from '../utils/appDialog';
import { DriverSkillProfile, DrivetrainBadge, RouteBadge } from '../types';
import {
  BADGE_LABEL_KEYS,
  DRIVETRAIN_BADGES,
  ROUTE_BADGES,
  isNonSmokerBadgeSuspended,
  sanitizeEditableSkillProfile,
} from '../utils/driverSkillBadgesUtils';
import { ReviewService } from '../services/reviewService';
import { AppCard } from './AppCard';
import { IconBadge } from './IconBadge';
import { PrimaryButton } from './PrimaryButton';
import { actionErrorKey } from '../utils/actionErrorText';
import { createSubmitLock } from '../utils/submitGuard';

interface DriverSkillsEditorProps {
  driverId: string;
  initialProfile?: DriverSkillProfile | null;
  endorsedBadges?: string[];
  nonSmokerAdminClearedAt?: string;
  onSaved?: (next: DriverSkillProfile) => void;
}

export const DriverSkillsEditor: React.FC<DriverSkillsEditorProps> = ({
  driverId,
  initialProfile,
  endorsedBadges = [],
  nonSmokerAdminClearedAt,
  onSaved,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [drivetrain, setDrivetrain] = useState<DrivetrainBadge[]>(initialProfile?.drivetrain || []);
  const [routes, setRoutes] = useState<RouteBadge[]>(initialProfile?.routes || []);
  const [nonSmokerDeclared, setNonSmokerDeclared] = useState<boolean>(
    Boolean(initialProfile?.nonSmokerDeclared)
  );
  const [smokingSuspended, setSmokingSuspended] = useState(false);
  const [saving, setSaving] = useState(false);
  const saveLock = useRef(createSubmitLock()).current;

  useEffect(() => {
    setDrivetrain(initialProfile?.drivetrain || []);
    setRoutes(initialProfile?.routes || []);
    setNonSmokerDeclared(Boolean(initialProfile?.nonSmokerDeclared));
  }, [initialProfile]);

  useEffect(() => {
    let active = true;
    ReviewService.getDriverReviews(driverId)
      .then((revs) => {
        if (!active) return;
        const res = isNonSmokerBadgeSuspended(revs, nonSmokerAdminClearedAt);
        setSmokingSuspended(res.suspended);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [driverId, nonSmokerAdminClearedAt]);

  const toggleDrivetrain = (badge: DrivetrainBadge) => {
    setDrivetrain((prev) =>
      prev.includes(badge) ? prev.filter((x) => x !== badge) : [...prev, badge]
    );
  };

  const toggleRoute = (badge: RouteBadge) => {
    setRoutes((prev) =>
      prev.includes(badge) ? prev.filter((x) => x !== badge) : [...prev, badge]
    );
  };

  const handleSave = async () => {
    if (saving || !driverId || !saveLock.acquire()) return;
    setSaving(true);
    try {
      const sanitized = sanitizeEditableSkillProfile({ drivetrain, routes, nonSmokerDeclared });
      await updateDoc(doc(getFirestore(), 'users', driverId), {
        skillProfile: sanitized,
      });
      onSaved?.({ ...initialProfile, ...sanitized, endorsedBadges, nonSmokerAdminClearedAt });
      appAlert(t('success'), t('skillSavedSuccess'), undefined, { variant: 'success' });
    } catch (e: any) {
      appAlert(t('error'), t(actionErrorKey(e, 'skillSaveFailed')), undefined, { variant: 'danger' });
    } finally {
      saveLock.release();
      setSaving(false);
    }
  };

  const renderChip = (id: DrivetrainBadge | RouteBadge, active: boolean, onPress: () => void) => {
    const isEndorsed = endorsedBadges.includes(id);
    return (
      <TouchableOpacity
        key={id}
        testID={`skill-chip-${id}`}
        onPress={onPress}
        activeOpacity={0.8}
        style={[
          styles.chip,
          {
            backgroundColor: active ? colors.primarySoft : colors.surfaceTinted,
            borderColor: active ? colors.primary : colors.border,
          },
        ]}
      >
        <Text
          style={[
            styles.chipText,
            { color: active ? colors.primarySoftText : colors.textSecondary },
          ]}
        >
          {t(BADGE_LABEL_KEYS[id])}
        </Text>
        {isEndorsed ? <BadgeCheck size={13} color={colors.success} /> : null}
      </TouchableOpacity>
    );
  };

  return (
    <AppCard variant="elevated" padding="md">
      <View style={styles.headerRow}>
        <IconBadge icon={Car} tone="primary" size="sm" />
        <View style={styles.headerTextCol}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            {t('skillEditorTitle')}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {t('skillEditorSubtitle')}
          </Text>
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Car size={14} color={colors.textSecondary} />
        <Text style={[styles.sectionLabel, { color: colors.textPrimary }]}>
          {t('skillCatDrivetrain')}
        </Text>
      </View>
      <View style={styles.chipRow}>
        {DRIVETRAIN_BADGES.map((b) =>
          renderChip(b, drivetrain.includes(b), () => toggleDrivetrain(b))
        )}
      </View>

      <View style={styles.sectionHeader}>
        <Compass size={14} color={colors.textSecondary} />
        <Text style={[styles.sectionLabel, { color: colors.textPrimary }]}>
          {t('skillCatRoutes')}
        </Text>
      </View>
      <View style={styles.chipRow}>
        {ROUTE_BADGES.map((b) =>
          renderChip(b, routes.includes(b), () => toggleRoute(b))
        )}
      </View>

      <View
        style={[
          styles.etiquetteRow,
          { backgroundColor: colors.surfaceTinted, borderColor: colors.borderSubtle },
        ]}
      >
        <CigaretteOff size={18} color={nonSmokerDeclared && !smokingSuspended ? colors.success : colors.textSecondary} />
        <View style={styles.flex}>
          <Text style={[styles.etiquetteTitle, { color: colors.textPrimary }]}>
            {t('skillBadge_non_smoker')}
          </Text>
          <Text style={[styles.etiquetteSub, { color: colors.textSecondary }]}>
            {t('skillNonSmokerSelfSub')}
          </Text>
        </View>
        <Switch
          testID="skill-non-smoker-switch"
          value={nonSmokerDeclared}
          onValueChange={setNonSmokerDeclared}
        />
      </View>

      {smokingSuspended && (
        <View style={[styles.suspendedBanner, { backgroundColor: colors.warningSoft }]}>
          <AlertTriangle size={15} color={colors.warningSoftText} />
          <Text style={[styles.suspendedText, { color: colors.warningSoftText }]}>
            {t('skillNonSmokerSuspendedNotice')}
          </Text>
        </View>
      )}

      <PrimaryButton
        title={t('skillSaveBtn')}
        onPress={handleSave}
        loading={saving}
        disabled={saving}
        fullWidth
        testID="skill-save-btn"
        style={styles.saveBtn}
      />
    </AppCard>
  );
};

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginBottom: theme.spacing.sm },
  headerTextCol: { flex: 1 },
  title: { ...theme.typography.subheading },
  subtitle: { ...theme.typography.micro, marginTop: 2 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: theme.spacing.sm,
    marginBottom: 6,
  },
  sectionLabel: { ...theme.typography.small, fontWeight: '700' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: theme.spacing.sm,
    minHeight: 40,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.pill,
    borderWidth: 1,
  },
  chipText: { ...theme.typography.micro, fontWeight: '600' },
  etiquetteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: theme.spacing.md,
  },
  flex: { flex: 1 },
  etiquetteTitle: { ...theme.typography.small, fontWeight: '700' },
  etiquetteSub: { ...theme.typography.micro, marginTop: 1 },
  suspendedBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
    marginTop: theme.spacing.sm,
  },
  suspendedText: { ...theme.typography.micro, fontWeight: '600', flex: 1 },
  saveBtn: { marginTop: theme.spacing.md },
});

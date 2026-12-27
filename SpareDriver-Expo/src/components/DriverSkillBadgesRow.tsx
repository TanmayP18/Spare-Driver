import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { AlertTriangle, BadgeCheck, CheckCircle2 } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import { DriverSkillProfile, TransmissionType, VehicleType } from '../types';
import {
  BADGE_LABEL_KEYS,
  evaluateCarDriverMatch,
  getVisibleDriverBadgeIds,
} from '../utils/driverSkillBadgesUtils';

interface DriverSkillBadgesRowProps {
  skillProfile?: DriverSkillProfile | null;
  endorsedBadges?: string[];
  nonSmokerSuspended?: boolean;
  carContext?: {
    carModel?: string | null;
    transmission?: TransmissionType | null;
    vehicleType?: VehicleType | string | null;
  };
  /** 0 hides the pills and leaves only the mismatch banner. */
  maxVisible?: number;
  showMismatchBanner?: boolean;
}

export const DriverSkillBadgesRow: React.FC<DriverSkillBadgesRowProps> = ({
  skillProfile,
  endorsedBadges = [],
  nonSmokerSuspended = false,
  carContext,
  maxVisible = 5,
  showMismatchBanner = false,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const visibleIds = getVisibleDriverBadgeIds(skillProfile, { nonSmokerSuspended });
  const match = carContext ? evaluateCarDriverMatch(carContext, skillProfile) : null;

  const showPills = visibleIds.length > 0 && maxVisible > 0;

  if (!showPills && !(showMismatchBanner && match?.matchLevel === 'mismatch_warning')) {
    return null;
  }

  return (
    <View style={styles.container}>
      {showPills && (
        <View style={styles.row}>
          {visibleIds.slice(0, maxVisible).map((id) => {
            const isEndorsed = endorsedBadges.includes(id);
            const isMatched = Boolean(match?.matchedTags.includes(id as any));
            return (
              <View
                key={`sk-${id}`}
                style={[
                  styles.pill,
                  {
                    backgroundColor: isMatched
                      ? colors.successSoft
                      : isEndorsed
                      ? colors.infoSoft
                      : colors.surfaceSunken,
                  },
                ]}
              >
                {isEndorsed ? (
                  <BadgeCheck size={11} color={colors.success} />
                ) : isMatched ? (
                  <CheckCircle2 size={11} color={colors.successSoftText} />
                ) : null}
                <Text
                  style={[
                    styles.pillText,
                    {
                      color: isMatched
                        ? colors.successSoftText
                        : isEndorsed
                        ? colors.infoSoftText
                        : colors.textSecondary,
                    },
                  ]}
                >
                  {t(BADGE_LABEL_KEYS[id])}
                </Text>
              </View>
            );
          })}
        </View>
      )}

      {showMismatchBanner && match?.matchLevel === 'mismatch_warning' && (
        <View style={[styles.warningBox, { backgroundColor: colors.warningSoft }]}>
          <AlertTriangle size={14} color={colors.warningSoftText} />
          <Text style={[styles.warningText, { color: colors.warningSoftText }]}>
            {t('skillMismatchWarning', {
              tags: match.missingTags.map((id) => t(BADGE_LABEL_KEYS[id])).join(', '),
            })}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 6 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radii.pill,
  },
  pillText: { ...theme.typography.micro, fontWeight: '600' },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
  },
  warningText: { ...theme.typography.micro, fontWeight: '600', flex: 1 },
});

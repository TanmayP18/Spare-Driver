import React from 'react';
import { View, StyleSheet } from 'react-native';
import { AppText as Text } from './AppText';
import { Scale, ShieldCheck } from 'lucide-react-native';
import { theme } from '../theme';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { LEGAL_CLAUSES, LEGAL_TERMS_VERSION } from '../utils/legalTermsContent';
import { BottomSheetModal } from './BottomSheetModal';
import { SheetScrollView } from './KeyboardAwareScrollView';
import { IconBadge } from './IconBadge';
import { PrimaryButton } from './PrimaryButton';

interface Props {
  visible: boolean;
  onClose: () => void;
  /** When provided, an "I Understand & Agree" CTA is shown; it should tick consent. */
  onAgree?: () => void;
}

/**
 * Full Spare Driver Intermediary Terms & Liability Disclaimer sheet.
 * Read-only from Profile (no onAgree), consent-granting from booking flows.
 */
export const LegalTermsModal: React.FC<Props> = ({ visible, onClose, onAgree }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const handleAgree = () => {
    onAgree?.();
    onClose();
  };

  return (
    <BottomSheetModal visible={visible} onClose={onClose} title={t('legalTermsTitle')}>
      <SheetScrollView>
        <View style={styles.heroRow}>
          <IconBadge icon={Scale} tone="primary" size="lg" />
          <View style={styles.heroText}>
            <Text style={[theme.typography.subheading, { color: colors.textPrimary }]}>
              {t('legalTermsSubtitle')}
            </Text>
            <View style={[styles.versionPill, { backgroundColor: colors.infoSoft }]}>
              <Text style={[theme.typography.micro, theme.tabularNums, { color: colors.infoSoftText }]}>
                {t('legalTermsVersionLabel', { version: LEGAL_TERMS_VERSION })}
              </Text>
            </View>
          </View>
        </View>

        <Text style={[theme.typography.bodyMd, styles.intro, { color: colors.textSecondary }]}>
          {t('legalTermsIntro')}
        </Text>

        {LEGAL_CLAUSES.map(clause => (
          <View
            key={clause.id}
            style={[styles.clauseCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
          >
            <View style={styles.clauseHeader}>
              <View style={[styles.numberDot, { backgroundColor: colors.primarySoft }]}>
                <Text style={[theme.typography.label, theme.tabularNums, { color: colors.primarySoftText }]}>
                  {clause.number}
                </Text>
              </View>
              <Text style={[theme.typography.label, styles.clauseTitle, { color: colors.textPrimary }]}>
                {t(clause.titleKey)}
              </Text>
            </View>
            <Text style={[theme.typography.bodyMd, { color: colors.textSecondary }]}>
              {t(clause.bodyKey)}
            </Text>
          </View>
        ))}

        <View style={[styles.footNote, { backgroundColor: colors.successSoft }]}>
          <ShieldCheck size={18} color={colors.successSoftText} strokeWidth={2.2} />
          <Text style={[theme.typography.small, styles.footNoteText, { color: colors.successSoftText }]}>
            {t('legalTermsFootNote')}
          </Text>
        </View>

        {onAgree ? (
          <PrimaryButton
            title={t('legalTermsAgreeCta')}
            onPress={handleAgree}
            icon={ShieldCheck}
            fullWidth
            style={styles.agreeBtn}
          />
        ) : null}
      </SheetScrollView>
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create({
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  heroText: {
    flex: 1,
    marginLeft: theme.spacing.md,
  },
  versionPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
    marginTop: theme.spacing.xs,
  },
  intro: {
    marginBottom: theme.spacing.md,
  },
  clauseCard: {
    borderWidth: 1,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  clauseHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.xs,
  },
  numberDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.sm,
    flexShrink: 0,
  },
  clauseTitle: {
    flex: 1,
    paddingTop: 4,
  },
  footNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    marginTop: theme.spacing.xs,
    marginBottom: theme.spacing.md,
  },
  footNoteText: {
    flex: 1,
    marginLeft: theme.spacing.sm,
  },
  agreeBtn: {
    marginBottom: theme.spacing.sm,
  },
});

import React from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { CheckCircle2, Languages, LucideIcon, Palette, TextInitial, TextQuote } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import { FONT_PRESETS, FontPreset, TEXT_SCALES, TextScale, getFontFamilies } from '../utils/typographyUtils';
import { AppCard } from './AppCard';
import { AppText as Text } from './AppText';
import { IconBadge } from './IconBadge';
import { LanguageSelector } from './LanguageSelector';
import { ThemeSelector } from './ThemeSelector';

export const FONT_LABELS: Record<FontPreset, string> = {
  modern: 'fontModern',
  editorial: 'fontEditorial',
  technical: 'fontTechnical',
};

const SCALE_LABELS: Record<TextScale, string> = {
  compact: 'textSizeCompact',
  standard: 'textSizeStandard',
  comfortable: 'textSizeComfortable',
};

const Heading = ({ icon, label }: { icon: LucideIcon; label: string }) => {
  const { colors } = useAppTheme();
  return (
    <>
      <IconBadge icon={icon} tone="primary" size="sm" />
      <Text style={[styles.label, { color: colors.textPrimary }]}>{label}</Text>
    </>
  );
};

/** Theme, language, font style and text size. The same card appears in every role's settings. */
export const AppearanceCustomizationCard: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { colors, fontPreset, setFontPreset, textScale, setTextScale } = useAppTheme();
  const { t } = useLanguage();
  const divider = <View style={[styles.divider, { backgroundColor: colors.border }]} />;

  return (
    <AppCard variant="featured" padding="md" testID="appearance-card">
      <View style={styles.heading}>
        <Heading icon={Palette} label={t('theme')} />
      </View>
      <ThemeSelector />
      {divider}

      <View style={styles.heading}>
        <Heading icon={Languages} label={t('language')} />
        <LanguageSelector compact />
      </View>
      {divider}

      <View style={styles.heading}>
        <Heading icon={TextQuote} label={t('fontStyleLabel')} />
      </View>
      <View accessibilityRole="radiogroup" style={styles.fonts}>
        {FONT_PRESETS.map((preset) => {
          const selected = preset === fontPreset;
          const fontFamily = getFontFamilies(preset, Platform.OS).regular;
          return (
            <Pressable
              key={preset}
              onPress={() => setFontPreset(preset)}
              accessibilityRole="radio"
              accessibilityLabel={t(FONT_LABELS[preset])}
              accessibilityState={{ selected, checked: selected }}
              testID={`font-option-${preset}`}
              style={[
                styles.font,
                {
                  backgroundColor: selected ? colors.primarySoft : colors.surface,
                  borderColor: selected ? colors.primary : colors.border,
                },
              ]}
            >
              <View style={styles.fontTexts}>
                <Text style={[styles.fontName, { fontFamily, color: colors.textPrimary }]}>
                  {t(FONT_LABELS[preset])}
                </Text>
                <Text style={[styles.fontSample, { fontFamily, color: colors.textSecondary }]}>
                  Spare Driver · ₹1,250 · 10:30 AM
                </Text>
              </View>
              {selected ? <CheckCircle2 size={20} color={colors.primary} /> : null}
            </Pressable>
          );
        })}
      </View>
      {divider}

      <View style={styles.heading}>
        <Heading icon={TextInitial} label={t('textSizeLabel')} />
      </View>
      <View
        accessibilityRole="radiogroup"
        style={[styles.sizes, { backgroundColor: colors.surfaceSunken, borderColor: colors.border }]}
      >
        {TEXT_SCALES.map((scale) => {
          const selected = scale === textScale;
          return (
            <Pressable
              key={scale}
              onPress={() => setTextScale(scale)}
              accessibilityRole="radio"
              accessibilityLabel={t(SCALE_LABELS[scale])}
              accessibilityState={{ selected, checked: selected }}
              testID={`text-size-option-${scale}`}
              style={[styles.size, selected && { backgroundColor: colors.primary }]}
            >
              <Text style={[styles.sizeText, { color: selected ? colors.textOnPrimary : colors.textPrimary }]}>
                {t(SCALE_LABELS[scale])}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={[styles.preview, { color: colors.textSecondary }]}>{t('appearancePreview')}</Text>

      {children ? (
        <>
          {divider}
          {children}
        </>
      ) : null}
    </AppCard>
  );
};

const styles = StyleSheet.create({
  heading: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  label: { ...theme.typography.label, flex: 1 },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: theme.spacing.md },
  fonts: { gap: theme.spacing.sm, marginTop: theme.spacing.sm },
  font: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    minHeight: theme.minTouch,
    borderWidth: 1.5,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  fontTexts: { flex: 1, minWidth: 0 },
  fontName: { ...theme.typography.subheading },
  fontSample: { ...theme.typography.small },
  sizes: {
    flexDirection: 'row',
    marginTop: theme.spacing.sm,
    padding: 3,
    borderWidth: 1,
    borderRadius: theme.radii.md,
  },
  size: {
    flex: 1,
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xs,
    borderRadius: theme.radii.md - 3,
  },
  sizeText: { ...theme.typography.small, fontWeight: '600', textAlign: 'center' },
  preview: { ...theme.typography.bodyMd, marginTop: theme.spacing.sm },
});

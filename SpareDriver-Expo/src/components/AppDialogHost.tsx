import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { AlertCircle, AlertTriangle, CheckCircle2, HelpCircle, Info } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme as metrics, makeShadow } from '../theme';
import type { ColorPalette } from '../theme';
import {
  ActiveAppDialog,
  AppDialogButton,
  AppDialogVariant,
  dismissCurrentDialog,
  resolveBackdropButtonIndex,
  subscribeAppDialog,
} from '../utils/appDialog';

const ENTER_MS = 200;
const EXIT_MS = 150;
const START_SCALE = 0.93;

const variantVisuals = (
  colors: ColorPalette,
  variant: AppDialogVariant,
): { icon: LucideIcon; bg: string; fg: string } => {
  switch (variant) {
    case 'success':
      return { icon: CheckCircle2, bg: colors.successSoft, fg: colors.successSoftText };
    case 'danger':
      return { icon: AlertTriangle, bg: colors.dangerSoft, fg: colors.dangerSoftText };
    case 'warning':
      return { icon: AlertCircle, bg: colors.warningSoft, fg: colors.warningSoftText };
    case 'confirm':
      return { icon: HelpCircle, bg: colors.primarySoft, fg: colors.primarySoftText };
    case 'info':
    default:
      return { icon: Info, bg: colors.primarySoft, fg: colors.primarySoftText };
  }
};

const buttonColors = (colors: ColorPalette, button: AppDialogButton): { bg: string; fg: string } => {
  if (button.style === 'cancel') {
    return { bg: colors.surfaceSunken, fg: colors.textPrimary };
  }
  if (button.style === 'destructive') {
    return { bg: colors.danger, fg: colors.textOnDanger };
  }
  return { bg: colors.primary, fg: colors.textOnPrimary };
};

type IndexedButton = { button: AppDialogButton; index: number };

/** Cancel on the left for a pair, cancel at the bottom for a stack. */
const orderButtons = (buttons: AppDialogButton[]): IndexedButton[] => {
  const indexed = buttons.map((button, index) => ({ button, index }));
  const cancel = indexed.filter((b) => b.button.style === 'cancel');
  const rest = indexed.filter((b) => b.button.style !== 'cancel');
  return buttons.length === 2 ? [...cancel, ...rest] : [...rest, ...cancel];
};

/**
 * Root-level renderer for `showAppDialog` / `appAlert`.
 * Mount once, inside ThemeProvider and LanguageProvider.
 */
export const AppDialogHost: React.FC = () => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [dialog, setDialog] = useState<ActiveAppDialog | null>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(START_SCALE)).current;
  const shownIdRef = useRef<number | null>(null);

  useEffect(() => {
    return subscribeAppDialog((next) => {
      opacity.stopAnimation();
      scale.stopAnimation();

      if (next) {
        // New (or chained) dialog: swap content and play the entrance.
        if (shownIdRef.current !== next.id) {
          shownIdRef.current = next.id;
          setDialog(next);
          opacity.setValue(0);
          scale.setValue(START_SCALE);
          Animated.parallel([
            Animated.timing(opacity, {
              toValue: 1,
              duration: ENTER_MS,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.spring(scale, {
              toValue: 1,
              damping: 18,
              stiffness: 260,
              mass: 0.9,
              useNativeDriver: true,
            }),
          ]).start();
        }
        return;
      }

      // Queue drained: fade out, then unmount the modal.
      shownIdRef.current = null;
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: EXIT_MS,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: START_SCALE,
          duration: EXIT_MS,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished && shownIdRef.current === null) {
          setDialog(null);
        }
      });
    });
  }, [opacity, scale]);

  if (!dialog) {
    return null;
  }

  const visual = variantVisuals(colors, dialog.variant);
  const Icon = visual.icon;
  const ordered = orderButtons(dialog.buttons);
  const layout = ordered.length === 1 ? 'single' : ordered.length === 2 ? 'row' : 'stack';

  // dismissCurrentDialog ignores taps that land while this dialog is already closing.
  const press = (index: number) => dismissCurrentDialog(index, dialog.id);

  const handleBackdrop = () => {
    if (shownIdRef.current !== dialog.id) {
      return;
    }
    const index = resolveBackdropButtonIndex(dialog);
    if (index !== null) {
      dismissCurrentDialog(index, dialog.id);
    }
  };

  return (
    <Modal
      visible
      transparent
      statusBarTranslucent
      animationType="none"
      onRequestClose={handleBackdrop}
    >
      <View style={styles.root}>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity }]}>
          <Pressable
            style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}
            onPress={handleBackdrop}
            accessibilityRole="button"
            accessibilityLabel={t('close')}
            importantForAccessibility="no"
          />
        </Animated.View>

        <Animated.View
          accessibilityViewIsModal
          accessibilityRole="alert"
          style={[
            styles.card,
            makeShadow(3, colors.shadow),
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
              opacity,
              transform: [{ scale }],
            },
          ]}
        >
          <View
            style={[styles.badge, { backgroundColor: visual.bg }]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <Icon size={28} color={visual.fg} strokeWidth={2.1} />
          </View>

          <Text style={[styles.title, { color: colors.textPrimary }]} accessibilityRole="header">
            {dialog.title}
          </Text>
          {dialog.message ? (
            <Text style={[styles.message, { color: colors.textSecondary }]}>{dialog.message}</Text>
          ) : null}

          <View style={layout === 'row' ? styles.buttonRow : styles.buttonStack}>
            {ordered.map(({ button, index }) => {
              const palette = buttonColors(colors, button);
              const label = button.text || t('ok');
              return (
                <Pressable
                  key={`${dialog.id}-${index}`}
                  onPress={() => press(index)}
                  accessibilityRole="button"
                  accessibilityLabel={label}
                  style={({ pressed }) => [
                    styles.button,
                    layout === 'row' && styles.buttonFlex,
                    {
                      backgroundColor: palette.bg,
                      opacity: pressed ? 0.88 : 1,
                      transform: [{ scale: pressed ? metrics.motion.pressScale : 1 }],
                    },
                  ]}
                >
                  <Text
                    style={[styles.buttonText, { color: palette.fg }]}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    width: '88%',
    maxWidth: 360,
    borderRadius: metrics.radii.xl,
    borderWidth: 1,
    paddingHorizontal: metrics.spacing.lg,
    paddingTop: metrics.spacing.lg,
    paddingBottom: metrics.spacing.md + metrics.spacing.xs,
    alignItems: 'center',
  },
  badge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: metrics.spacing.md,
  },
  title: {
    fontSize: 19,
    lineHeight: 26,
    fontWeight: '700',
    textAlign: 'center',
  },
  message: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: metrics.spacing.sm,
  },
  buttonRow: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    gap: metrics.spacing.sm + metrics.spacing.xs,
    marginTop: metrics.spacing.lg,
  },
  buttonStack: {
    alignSelf: 'stretch',
    gap: metrics.spacing.sm + metrics.spacing.xs,
    marginTop: metrics.spacing.lg,
  },
  button: {
    minHeight: metrics.minTouch,
    borderRadius: metrics.radii.md,
    paddingHorizontal: metrics.spacing.md,
    paddingVertical: metrics.spacing.sm + metrics.spacing.xxs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonFlex: {
    flex: 1,
  },
  buttonText: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
});

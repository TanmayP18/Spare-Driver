import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { AppText as Text } from './AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme, makeShadow } from '../theme';
import { useKeyboardLift } from '../hooks/useKeyboardHeight';

interface BottomSheetModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  /** Show the close (X) button in the header. Default true when a title is given. */
  showClose?: boolean;
  /** Tap on the dimmed backdrop closes the sheet. Default true. */
  dismissOnBackdrop?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Bottom sheet built on RN Modal + Animated (no extra native deps).
 * Backdrop fades, the sheet slides up from below, and the bottom safe-area
 * inset is added so content never sits under the gesture bar.
 */
export const BottomSheetModal: React.FC<BottomSheetModalProps> = ({
  visible,
  onClose,
  title,
  subtitle,
  children,
  showClose,
  dismissOnBackdrop = true,
  contentStyle,
  testID,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  // Lift the sheet above the keyboard ourselves: RN Modal windows on Android
  // edge-to-edge (Android 15+/One UI 7) are not resized for the IME.
  const { lift, keyboardVisible, layoutHeight, onLayout } = useKeyboardLift();

  // Keep the Modal mounted until the exit animation has finished.
  const [mounted, setMounted] = useState(visible);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.timing(progress, {
        toValue: 1,
        duration: theme.motion.sheetMs,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else if (mounted) {
      Animated.timing(progress, {
        toValue: 0,
        duration: theme.motion.backdropMs,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          setMounted(false);
        }
      });
    }
  }, [visible, mounted, progress]);

  if (!mounted) {
    return null;
  }

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [windowHeight * 0.5, 0],
  });

  const closeVisible = showClose ?? !!title;

  // Bounded height so child ScrollViews get a finite viewport and can scroll.
  // With the keyboard open, shrink to the space left above it.
  const availableHeight = layoutHeight > 0 ? layoutHeight : windowHeight;
  const restingMax = Math.round(windowHeight * SHEET_MAX_RATIO);
  const sheetMaxHeight = keyboardVisible
    ? Math.max(
        MIN_SHEET_HEIGHT,
        Math.min(restingMax, availableHeight - lift - insets.top - theme.spacing.md),
      )
    : restingMax;

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
      testID={testID}
    >
      <View style={styles.root} onLayout={onLayout}>
        {/* Backdrop is a sibling behind the sheet, never a parent of it, so
            it cannot intercept drag/scroll gestures from the sheet content. */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: colors.overlay, opacity: progress },
          ]}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={dismissOnBackdrop ? onClose : undefined}
            accessibilityRole="button"
            accessibilityLabel={t('ds_closeSheetA11y')}
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheet,
            makeShadow(3, colors.shadow),
            {
              backgroundColor: colors.surface,
              // The keyboard covers the gesture bar, so drop the inset while open.
              paddingBottom: keyboardVisible
                ? theme.spacing.md
                : Math.max(insets.bottom, theme.spacing.md),
              marginBottom: lift,
              maxHeight: sheetMaxHeight,
              transform: [{ translateY }],
            },
          ]}
          accessibilityViewIsModal
        >
          <View style={styles.handleArea}>
            <View
              style={[styles.handle, { backgroundColor: colors.borderStrong }]}
            />
          </View>

          {(title || closeVisible) && (
            <View style={styles.header}>
              <View style={styles.headerText}>
                {!!title && (
                  <Text
                    style={[theme.typography.heading, { color: colors.textPrimary }]}
                    accessibilityRole="header"
                  >
                    {title}
                  </Text>
                )}
                {!!subtitle && (
                  <Text
                    style={[
                      theme.typography.bodyMd,
                      styles.subtitle,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {subtitle}
                  </Text>
                )}
              </View>
              {closeVisible && (
                <Pressable
                  onPress={onClose}
                  hitSlop={theme.hitSlop}
                  accessibilityRole="button"
                  accessibilityLabel={t('ds_closeSheetA11y')}
                  style={({ pressed }) => [
                    styles.closeBtn,
                    {
                      backgroundColor: pressed
                        ? colors.borderStrong
                        : colors.neutralSoft,
                    },
                  ]}
                >
                  <X size={18} color={colors.neutralSoftText} strokeWidth={2.25} />
                </Pressable>
              )}
            </View>
          )}

          <View style={[styles.content, contentStyle]}>{children}</View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const SHEET_MAX_RATIO = 0.88;
const MIN_SHEET_HEIGHT = 160;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    flexShrink: 1,
    borderTopLeftRadius: theme.radii.sheet,
    borderTopRightRadius: theme.radii.sheet,
    width: '100%',
  },
  handleArea: {
    alignItems: 'center',
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.xs,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: theme.radii.pill,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.md,
    gap: theme.spacing.md,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  subtitle: {
    marginTop: theme.spacing.xs,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: theme.radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  // flexShrink lets the content (and any ScrollView inside it) give up height
  // to the sheet's maxHeight instead of overflowing past the bottom edge.
  content: {
    paddingHorizontal: theme.spacing.lg,
    flexShrink: 1,
    minHeight: 0,
  },
});

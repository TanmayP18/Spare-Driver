import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme, makeShadow } from '../theme';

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

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
      testID={testID}
    >
      <View style={styles.root}>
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
              paddingBottom: Math.max(insets.bottom, theme.spacing.md),
              maxHeight: windowHeight * 0.9,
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

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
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
  content: {
    paddingHorizontal: theme.spacing.lg,
  },
});

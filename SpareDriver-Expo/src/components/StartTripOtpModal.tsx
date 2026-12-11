import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { KeyRound, ShieldCheck } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import { BottomSheetModal } from './BottomSheetModal';
import { IconBadge } from './IconBadge';
import { PrimaryButton } from './PrimaryButton';
import { verifyStartTripOtp } from '../utils/handoverSafetyUtils';

interface StartTripOtpModalProps {
  visible: boolean;
  onClose: () => void;
  /** The PIN to verify against. Never rendered on screen. */
  expectedOtp: string;
  onVerified: () => void;
  loading?: boolean;
}

const PIN_LENGTH = 4;

/**
 * Driver-side handover sheet: the driver types the 4-digit PIN that only the
 * customer can see. The expected value is compared locally and never shown.
 */
export const StartTripOtpModal: React.FC<StartTripOtpModalProps> = ({
  visible,
  onClose,
  expectedOtp,
  onVerified,
  loading,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<TextInput>(null);
  const shake = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setPin('');
      setError(false);
      const id = setTimeout(() => inputRef.current?.focus(), 300);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [visible]);

  const runShake = () => {
    shake.setValue(0);
    Animated.sequence([
      Animated.timing(shake, { toValue: 1, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -1, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 1, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -1, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const handleChange = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, PIN_LENGTH);
    setPin(digits);
    if (error) {
      setError(false);
    }
  };

  const handleVerify = () => {
    if (pin.length !== PIN_LENGTH || loading) {
      return;
    }
    if (verifyStartTripOtp(pin, expectedOtp)) {
      setError(false);
      onVerified();
    } else {
      setError(true);
      setPin('');
      runShake();
      inputRef.current?.focus();
    }
  };

  const translateX = shake.interpolate({
    inputRange: [-1, 1],
    outputRange: [-theme.spacing.sm, theme.spacing.sm],
  });

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      showClose
      testID="start-trip-otp-modal"
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <IconBadge icon={KeyRound} tone="primary" size="lg" />
          <Text
            style={[theme.typography.heading, styles.center, { color: colors.textPrimary }]}
            accessibilityRole="header"
          >
            {t('handover_enterTitle')}
          </Text>
          <Text
            style={[theme.typography.bodyMd, styles.center, { color: colors.textSecondary }]}
          >
            {t('handover_enterSubtitle')}
          </Text>
        </View>

        <Pressable
          onPress={() => inputRef.current?.focus()}
          accessibilityRole="button"
          accessibilityLabel={t('handover_pinA11y')}
        >
          <Animated.View style={[styles.boxRow, { transform: [{ translateX }] }]}>
            {Array.from({ length: PIN_LENGTH }).map((_, i) => {
              const char = pin[i] ?? '';
              const active = focused && i === Math.min(pin.length, PIN_LENGTH - 1);
              const borderColor = error
                ? colors.danger
                : active
                  ? colors.primary
                  : colors.border;
              return (
                <View
                  key={i}
                  style={[
                    styles.box,
                    { backgroundColor: colors.surfaceSunken, borderColor },
                  ]}
                >
                  <Text
                    style={[
                      theme.typography.title,
                      theme.tabularNums,
                      { color: colors.textPrimary },
                    ]}
                  >
                    {char}
                  </Text>
                </View>
              );
            })}
          </Animated.View>
        </Pressable>

        <TextInput
          ref={inputRef}
          value={pin}
          onChangeText={handleChange}
          keyboardType="number-pad"
          maxLength={PIN_LENGTH}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={handleVerify}
          style={styles.hiddenInput}
          caretHidden
          autoComplete="off"
          textContentType="oneTimeCode"
          accessibilityLabel={t('handover_pinA11y')}
          testID="start-trip-otp-input"
        />

        <View style={styles.errorSlot}>
          {error && (
            <Text
              style={[theme.typography.small, styles.center, { color: colors.danger }]}
              accessibilityLiveRegion="polite"
            >
              {t('handover_wrongPin')}
            </Text>
          )}
        </View>

        <PrimaryButton
          title={t('handover_verifyStart')}
          onPress={handleVerify}
          icon={ShieldCheck}
          size="lg"
          fullWidth
          disabled={pin.length !== PIN_LENGTH}
          loading={loading}
          testID="start-trip-otp-verify"
        />
      </KeyboardAvoidingView>
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  center: {
    textAlign: 'center',
  },
  boxRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: theme.spacing.md,
  },
  box: {
    width: 56,
    height: 64,
    borderRadius: theme.radii.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hiddenInput: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
  errorSlot: {
    minHeight: theme.spacing.lg,
    justifyContent: 'center',
    marginVertical: theme.spacing.sm,
  },
});

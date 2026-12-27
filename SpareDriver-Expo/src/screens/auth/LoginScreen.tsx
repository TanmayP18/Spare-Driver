import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TextInputProps,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { AppText as Text, AppTextInput as TextInput } from '../../components/AppText';
import { KeyboardAvoidingContainer, KeyboardAwareScrollView } from '../../components/KeyboardAwareScrollView';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  MapPin,
  IndianRupee,
  BadgeCheck,
  AlertCircle,
  LucideIcon,
} from 'lucide-react-native';
import { theme, makeShadow } from '../../theme';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from '@react-navigation/native';
import { GradientSurface } from '../../components/GradientSurface';
import { PLATFORM_FEE, formatCurrency } from '../../utils/pricingUtils';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Logo } from '../../components/Logo';
import { AuthService, mapEmailAuthError, mapGoogleSignInError } from '../../services/authService';
import { LanguageSelector } from '../../components/LanguageSelector';
import { useLanguage } from '../../context/LanguageContext';
import { useAppTheme } from '../../context/ThemeContext';

/* ------------------------------------------------------------------ */
/* Shared auth primitives (used by the other auth screens as well).    */
/* ------------------------------------------------------------------ */

interface AuthInputProps extends Omit<TextInputProps, 'style'> {
  label: string;
  icon: LucideIcon;
  /** Renders an Eye/EyeOff toggle and masks the value. */
  secureToggle?: boolean;
  /** Static text shown after the icon, e.g. "+91". */
  prefixText?: string;
}

export const AuthInput: React.FC<AuthInputProps> = ({
  label,
  icon: Icon,
  secureToggle = false,
  prefixText,
  editable = true,
  onFocus,
  onBlur,
  ...inputProps
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);

  const borderColor = focused ? colors.primary : colors.borderSubtle;
  const iconColor = focused ? colors.primary : colors.textSecondary;

  return (
    <View style={authStyles.field}>
      <Text style={[authStyles.label, { color: colors.textSecondary }]}>{label}</Text>
      <View
        style={[
          authStyles.inputRow,
          {
            backgroundColor: colors.surfaceSunken,
            borderColor,
            opacity: editable ? 1 : 0.7,
          },
        ]}
      >
        <Icon size={20} color={iconColor} />
        {prefixText ? (
          <Text style={[authStyles.prefix, { color: colors.textPrimary }]}>{prefixText}</Text>
        ) : null}
        <TextInput
          {...inputProps}
          editable={editable}
          secureTextEntry={secureToggle ? hidden : inputProps.secureTextEntry}
          placeholderTextColor={colors.inputPlaceholder}
          onFocus={e => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={e => {
            setFocused(false);
            onBlur?.(e);
          }}
          accessibilityLabel={label}
          style={[authStyles.input, { color: colors.inputText }]}
        />
        {secureToggle ? (
          <Pressable
            onPress={() => setHidden(h => !h)}
            hitSlop={theme.hitSlop}
            accessibilityRole="button"
            accessibilityLabel={hidden ? t('authV2_showPassword') : t('authV2_hidePassword')}
            style={authStyles.toggle}
          >
            {hidden ? (
              <Eye size={20} color={colors.textSecondary} />
            ) : (
              <EyeOff size={20} color={colors.textSecondary} />
            )}
          </Pressable>
        ) : null}
      </View>
    </View>
  );
};

export const AuthErrorBanner: React.FC<{ message: string }> = ({ message }) => {
  const { colors } = useAppTheme();
  if (!message) return null;
  return (
    <View
      style={[authStyles.errorBanner, { backgroundColor: colors.dangerSoft }]}
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
    >
      <AlertCircle size={18} color={colors.dangerSoftText} />
      <Text style={[authStyles.errorText, { color: colors.dangerSoftText }]}>{message}</Text>
    </View>
  );
};

export const GoogleButton: React.FC<{
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
}> = ({ title, onPress, loading = false, disabled = false }) => {
  const { colors } = useAppTheme();
  const inactive = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [
        authStyles.googleBtn,
        {
          backgroundColor: pressed ? colors.surfaceSunken : colors.surface,
          borderColor: colors.borderStrong,
          opacity: inactive && !loading ? 0.6 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.primary} />
      ) : (
        <View style={[authStyles.googleBadge, { borderColor: colors.border }]}>
          <Text style={[authStyles.googleG, { color: colors.primary }]}>G</Text>
        </View>
      )}
      <Text style={[authStyles.googleText, { color: colors.textPrimary }]}>{title}</Text>
    </Pressable>
  );
};

export const OrDivider: React.FC<{ label: string }> = ({ label }) => {
  const { colors } = useAppTheme();
  return (
    <View style={authStyles.dividerRow}>
      <View style={[authStyles.dividerLine, { backgroundColor: colors.border }]} />
      <Text style={[authStyles.dividerText, { color: colors.textSecondary }]}>{label}</Text>
      <View style={[authStyles.dividerLine, { backgroundColor: colors.border }]} />
    </View>
  );
};

const authStyles = StyleSheet.create({
  field: {
    marginBottom: theme.spacing.md,
  },
  label: {
    ...theme.typography.label,
    marginBottom: theme.spacing.xs + 2,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    borderRadius: theme.radii.md,
    borderWidth: 1.5,
    paddingHorizontal: theme.spacing.md - 2,
  },
  prefix: {
    ...theme.typography.subheading,
    marginLeft: theme.spacing.sm,
  },
  input: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 12,
    paddingHorizontal: theme.spacing.sm + 2,
  },
  toggle: {
    minWidth: 32,
    minHeight: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    borderRadius: theme.radii.md,
    padding: theme.spacing.sm + 4,
    marginBottom: theme.spacing.md,
  },
  errorText: {
    ...theme.typography.bodyMd,
    flex: 1,
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: theme.minTouch + 4,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    paddingHorizontal: theme.spacing.md,
    gap: theme.spacing.sm + 2,
  },
  googleBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleG: {
    fontSize: 15,
    fontWeight: '800',
  },
  googleText: {
    ...theme.typography.subheading,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: theme.spacing.lg - 4,
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  dividerText: {
    ...theme.typography.small,
    marginHorizontal: theme.spacing.md,
  },
});

/* ------------------------------------------------------------------ */
/* Login screen                                                        */
/* ------------------------------------------------------------------ */

export const LoginScreen = ({ navigation }: any) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');

  const { t } = useLanguage();
  const { colors } = useAppTheme();
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();

  const handleLogin = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError(t('fillAllRequired'));
      return;
    }
    try {
      setLoading(true);
      setError('');
      await AuthService.login(cleanEmail, password);
    } catch (e: any) {
      const mapped = mapEmailAuthError(e);
      setError(t(mapped.translationKey as any));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (loading || googleLoading) return;
    try {
      setGoogleLoading(true);
      setError('');
      const res = await AuthService.signInWithGoogle();
      if (res.status === 'needs_onboarding' && res.user) {
        navigation.navigate('RegisterRole', { googleUser: res.user });
      }
    } catch (e: any) {
      const mapped = mapGoogleSignInError(e);
      if (!mapped.isCancelled) {
        setError(t(mapped.translationKey as any));
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const trustChips = [
    { icon: BadgeCheck, label: t('authTrustDl') },
    { icon: MapPin, label: t('authTrustGps') },
    { icon: IndianRupee, label: t('authTrustFee', { fee: formatCurrency(PLATFORM_FEE) }) },
  ];

  return (
    <KeyboardAvoidingContainer
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      {/* The hero stays dark in both themes. Unmounting on blur restores the app's own status bar. */}
      {isFocused ? <StatusBar style="light" /> : null}
      <KeyboardAwareScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + theme.spacing.lg }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <GradientSurface preset="hero" style={[styles.hero, { paddingTop: insets.top + theme.spacing.sm }]}>
          <View style={styles.heroTopRow}>
            <LanguageSelector compact />
          </View>
          <Logo size="large" vertical />
          <Text style={[styles.tagline, { color: colors.textOnHeroMuted }]}>{t('authTagline')}</Text>
          <View style={styles.chipRow}>
            {trustChips.map(({ icon: ChipIcon, label }) => (
              <View
                key={label}
                style={[styles.chip, { backgroundColor: colors.gradientChip, borderColor: colors.gradientChipBorder }]}
              >
                <ChipIcon size={13} color={colors.gradients.goldPartner[0]} />
                <Text style={[styles.chipText, { color: colors.textOnHero }]}>{label}</Text>
              </View>
            ))}
          </View>
        </GradientSurface>

        {/* Elevated sign-in card */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle },
            makeShadow(3, colors.shadow),
          ]}
        >
          <Text style={[styles.title, { color: colors.textPrimary }]}>{t('signIn')}</Text>

          <AuthErrorBanner message={error} />

          <AuthInput
            label={t('email')}
            icon={Mail}
            placeholder={t('enterEmail')}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
          />
          <AuthInput
            label={t('password')}
            icon={Lock}
            placeholder={t('enterPassword')}
            value={password}
            onChangeText={setPassword}
            secureToggle
            autoCapitalize="none"
            textContentType="password"
          />

          <Pressable
            onPress={() => navigation.navigate('ForgotPassword', { email: email.trim() })}
            hitSlop={theme.hitSlop}
            accessibilityRole="link"
            style={styles.forgotBtn}
          >
            <Text style={[styles.linkText, { color: colors.primarySoftText }]}>
              {t('forgotPassword')}
            </Text>
          </Pressable>

          <PrimaryButton
            title={loading ? t('signingIn') : t('login')}
            onPress={handleLogin}
            loading={loading}
            disabled={googleLoading}
            size="lg"
            fullWidth
          />

          <OrDivider label={t('orDivider')} />

          <GoogleButton
            title={googleLoading ? t('signingIn') : t('continueWithGoogle')}
            onPress={handleGoogleLogin}
            loading={googleLoading}
            disabled={loading}
          />
        </View>

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: colors.textSecondary }]}>{t('noAccount')} </Text>
          <Pressable
            onPress={() => navigation.navigate('RegisterRole')}
            hitSlop={theme.hitSlop}
            accessibilityRole="link"
          >
            <Text style={[styles.linkText, { color: colors.primarySoftText }]}>{t('signUp')}</Text>
          </Pressable>
        </View>
      </KeyboardAwareScrollView>
    </KeyboardAvoidingContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
  },
  hero: {
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.xxl + theme.spacing.lg,
    borderRadius: theme.radii.sheet + 8,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    alignItems: 'center',
  },
  heroTopRow: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: theme.spacing.sm,
  },
  tagline: {
    ...theme.typography.bodyMd,
    textAlign: 'center',
    marginTop: theme.spacing.xs,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: theme.spacing.xs + 2,
    marginTop: theme.spacing.md,
  },
  chip: {
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs + 2,
    paddingHorizontal: theme.spacing.sm + 2,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.pill,
  },
  chipText: {
    ...theme.typography.small,
    fontWeight: '600',
  },
  card: {
    marginTop: -(theme.spacing.xxl),
    marginHorizontal: theme.spacing.md + 4,
    borderRadius: theme.radii.xl,
    borderWidth: 1,
    padding: theme.spacing.lg,
  },
  title: {
    ...theme.typography.title,
    marginBottom: theme.spacing.md + 4,
  },
  forgotBtn: {
    alignSelf: 'flex-end',
    marginTop: -theme.spacing.xs,
    marginBottom: theme.spacing.lg - 4,
    paddingVertical: theme.spacing.xs,
  },
  linkText: {
    ...theme.typography.label,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: theme.spacing.lg,
    paddingHorizontal: theme.spacing.lg,
  },
  footerText: {
    ...theme.typography.bodyMd,
  },
});

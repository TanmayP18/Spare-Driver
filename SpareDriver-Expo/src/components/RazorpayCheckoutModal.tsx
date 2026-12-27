import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { AppText as Text } from './AppText';
import { appAlert } from '../utils/appDialog';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  FlaskConical,
  Info,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  WifiOff,
  X,
} from 'lucide-react-native';
import { theme } from '../theme';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { formatCurrency } from '../utils/pricingUtils';
import { toInlineScriptJson } from '../utils/formatters';
import { IconBadge } from './IconBadge';
import { PrimaryButton } from './PrimaryButton';

export function validateRazorpayTestKey(key?: string): {
  valid: boolean;
  reason?: 'missing_key' | 'live_key_rejected' | 'invalid_test_key';
} {
  const clean = (key || '').trim();
  if (!clean) {
    return { valid: false, reason: 'missing_key' };
  }
  if (clean.startsWith('rzp_live_')) {
    return { valid: false, reason: 'live_key_rejected' };
  }
  if (!clean.startsWith('rzp_test_')) {
    return { valid: false, reason: 'invalid_test_key' };
  }
  return { valid: true };
}

export interface RazorpayCheckoutModalProps {
  visible: boolean;
  amountInr: number;
  bookingId: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  testKeyId?: string;
  onSuccess: (paymentId: string) => void;
  onDismiss: () => void;
  onError?: (message: string) => void;
}

export const RazorpayCheckoutModal: React.FC<RazorpayCheckoutModalProps> = ({
  visible,
  amountInr,
  bookingId,
  customerName,
  customerEmail,
  customerPhone,
  testKeyId,
  onSuccess,
  onDismiss,
  onError,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [webError, setWebError] = useState<string | null>(null);
  const [webLoading, setWebLoading] = useState(true);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    if (visible) {
      setWebError(null);
      setWebLoading(true);
      setReloadNonce((n) => n + 1);
    }
  }, [visible]);

  const resolvedKey = (testKeyId ?? process.env.EXPO_PUBLIC_RAZORPAY_TEST_KEY_ID ?? '').trim();
  const keyCheck = validateRazorpayTestKey(resolvedKey);

  const checkoutHtml = useMemo(() => {
    if (!keyCheck.valid) return '';
    const amountPaise = Math.max(100, Math.round(amountInr * 100));
    const configPayload = toInlineScriptJson({
      key: resolvedKey,
      amount: amountPaise,
      currency: 'INR',
      name: 'Spare Driver (Test Mode)',
      description: `Confirmation Deposit - Booking #${bookingId.slice(0, 8)}`,
      prefill: {
        name: customerName || 'Demo Customer',
        email: customerEmail || 'customer_demo@sparedriver.com',
        contact: customerPhone || '9999999999',
      },
      notes: {
        bookingId,
        mode: 'razorpay_test_demo',
      },
      theme: {
        color: '#2563EB',
      },
    });

    return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 90vh; margin: 0; background: #F8FAFC; color: #0F172A; padding: 20px; text-align: center; }
    .card { background: #fff; border: 1px solid #E2E8F0; border-radius: 12px; padding: 20px; max-width: 340px; width: 100%; box-shadow: 0 2px 8px rgba(0,0,0,0.06); }
    .btn { background: #2563EB; color: #fff; border: none; padding: 12px 18px; border-radius: 8px; font-weight: bold; font-size: 14px; width: 100%; margin-top: 12px; cursor: pointer; }
  </style>
</head>
<body>
  <div class="card">
    <p id="statusText" style="font-size:14px;color:#334155;">Opening Razorpay Test Mode Checkout...</p>
    <button id="retryOpenBtn" class="btn" style="display:none;" onclick="launchCheckout()">Retry Checkout</button>
  </div>
  <script>
    function postMsg(obj) {
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(JSON.stringify(obj));
      }
    }
    var opts = ${configPayload};
    opts.handler = function(response) {
      postMsg({ type: 'payment_success', paymentId: response.razorpay_payment_id });
    };
    opts.modal = {
      ondismiss: function() {
        postMsg({ type: 'payment_dismissed' });
      }
    };
    function launchCheckout() {
      try {
        if (typeof Razorpay === 'undefined') {
          postMsg({ type: 'payment_error', message: 'Razorpay checkout script failed to load. Check internet connection.' });
          return;
        }
        var rzp = new Razorpay(opts);
        rzp.on('payment.failed', function(resp) {
          var msg = (resp && resp.error && resp.error.description) || 'Payment failed in test checkout.';
          postMsg({ type: 'payment_error', message: msg });
        });
        rzp.open();
      } catch (err) {
        postMsg({ type: 'payment_error', message: err && err.message ? err.message : 'Unable to initialize checkout.' });
      }
    }
  </script>
  <script src="https://checkout.razorpay.com/v1/checkout.js" onload="launchCheckout()" onerror="document.getElementById('statusText').innerText='Unable to reach Razorpay Checkout.';document.getElementById('retryOpenBtn').style.display='block';postMsg({type:'payment_error',message:'Could not reach Razorpay Checkout.'})"></script>
</body>
</html>`;
  }, [keyCheck.valid, resolvedKey, amountInr, bookingId, customerName, customerEmail, customerPhone]);

  const handleWebMessage = (event: any) => {
    try {
      const payload = JSON.parse(event?.nativeEvent?.data || '{}');
      if (payload.type === 'payment_success' && payload.paymentId) {
        onSuccess(String(payload.paymentId));
      } else if (payload.type === 'payment_dismissed') {
        onDismiss();
      } else if (payload.type === 'payment_error') {
        const msg = payload.message || t('razorpayLoadFailedMsg');
        setWebLoading(false);
        setWebError(msg);
        onError?.(msg);
      }
    } catch {
      // Ignore unrelated postMessage frames
    }
  };

  const confirmDismiss = () => {
    if (!keyCheck.valid || webError) {
      onDismiss();
      return;
    }
    appAlert(t('bk5_cancelPaymentTitle'), t('bk5_cancelPaymentMsg'), [
      { text: t('bk5_keepPaying'), style: 'cancel' },
      { text: t('cancel'), style: 'destructive', onPress: onDismiss },
    ], { variant: 'danger' });
  };

  const retryCheckout = () => {
    setWebError(null);
    setWebLoading(true);
    setReloadNonce((n) => n + 1);
  };

  const keyTitle =
    keyCheck.reason === 'live_key_rejected'
      ? t('razorpayLiveKeyRejectedTitle')
      : t('razorpayTestKeyMissingTitle');
  const keyMsg =
    keyCheck.reason === 'live_key_rejected'
      ? t('razorpayLiveKeyRejectedMsg')
      : t('razorpayTestKeyMissingMsg');

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={confirmDismiss}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View
          style={[
            styles.header,
            {
              backgroundColor: colors.surface,
              borderBottomColor: colors.borderSubtle,
              paddingTop: insets.top + theme.spacing.sm,
            },
          ]}
        >
          <IconBadge icon={ShieldCheck} tone="success" size="md" />
          <View style={styles.headerText}>
            <Text
              style={[styles.headerTitle, { color: colors.textPrimary }]}
            >
              {t('bk5_escrowSecured')}
            </Text>
            <View style={styles.headerMetaRow}>
              <Text style={[styles.amount, { color: colors.textPrimary }]}>
                {formatCurrency(amountInr)}
              </Text>
              <View style={[styles.pill, { backgroundColor: colors.warningSoft }]}>
                <FlaskConical size={12} color={colors.warningSoftText} />
                <Text style={[styles.pillText, { color: colors.warningSoftText }]}>
                  {t('bk5_testModePill')}
                </Text>
              </View>
            </View>
          </View>
          <Pressable
            onPress={confirmDismiss}
            hitSlop={theme.hitSlop}
            accessibilityRole="button"
            accessibilityLabel={t('cancel')}
            style={({ pressed }) => [
              styles.closeBtn,
              { backgroundColor: colors.surfaceSunken, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <X size={20} color={colors.textPrimary} />
          </Pressable>
        </View>

        {keyCheck.valid && (
          <View
            style={[
              styles.tipBanner,
              { backgroundColor: colors.infoSoft, borderBottomColor: colors.borderSubtle },
            ]}
          >
            <Info size={16} color={colors.infoSoftText} />
            <Text style={[styles.tipBannerText, { color: colors.infoSoftText }]}>
              {t('razorpayTestModeTip')}
            </Text>
          </View>
        )}

        {!keyCheck.valid ? (
          <View style={styles.center}>
            <IconBadge icon={KeyRound} tone="danger" size="lg" />
            <Text style={[styles.errorTitle, { color: colors.textPrimary }]}>{keyTitle}</Text>
            <Text style={[styles.errorDesc, { color: colors.textSecondary }]}>{keyMsg}</Text>
            <PrimaryButton title={t('closeBtn')} onPress={onDismiss} fullWidth />
          </View>
        ) : webError ? (
          <View style={styles.center}>
            <IconBadge icon={WifiOff} tone="danger" size="lg" />
            <Text style={[styles.errorTitle, { color: colors.textPrimary }]}>
              {t('razorpayOfflineTitle')}
            </Text>
            <Text style={[styles.errorDesc, { color: colors.textSecondary }]}>{webError}</Text>
            <Text style={[styles.tipErrorText, { color: colors.textSecondary }]}>
              {t('razorpayTestModeTip')}
            </Text>
            <View style={styles.errorActions}>
              <PrimaryButton
                title={t('retry')}
                icon={RefreshCw}
                onPress={retryCheckout}
                style={styles.errorBtn}
              />
              <PrimaryButton
                title={t('cancel')}
                variant="secondary"
                onPress={onDismiss}
                style={styles.errorBtn}
              />
            </View>
          </View>
        ) : (
          <View style={styles.webWrap}>
            {webLoading && (
              <View style={[styles.loadingOverlay, { backgroundColor: colors.background }]}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
                  {t('openingRazorpayCheckout')}
                </Text>
              </View>
            )}
            <WebView
              key={`rzp-${reloadNonce}`}
              originWhitelist={['*']}
              source={{ html: checkoutHtml, baseUrl: 'https://checkout.razorpay.com' }}
              javaScriptEnabled
              domStorageEnabled
              onMessage={handleWebMessage}
              onLoadEnd={() => setWebLoading(false)}
              onError={() => {
                setWebLoading(false);
                setWebError(t('razorpayLoadFailedMsg'));
              }}
            />
          </View>
        )}
        <View style={{ height: insets.bottom, backgroundColor: colors.background }} />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.sm + theme.spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: theme.spacing.sm + theme.spacing.xs,
  },
  headerText: { flex: 1, minWidth: 0 },
  headerTitle: { ...theme.typography.label },
  headerMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.xxs,
    gap: theme.spacing.sm,
  },
  amount: { ...theme.typography.heading, ...theme.tabularNums, flexShrink: 0 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
  },
  pillText: { ...theme.typography.micro },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tipBannerText: { ...theme.typography.small, flex: 1, lineHeight: 17 },
  tipErrorText: {
    ...theme.typography.small,
    textAlign: 'center',
    marginBottom: theme.spacing.md,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  errorTitle: {
    ...theme.typography.heading,
    textAlign: 'center',
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  errorDesc: {
    ...theme.typography.bodyMd,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: theme.spacing.md,
  },
  errorActions: { flexDirection: 'row', alignSelf: 'stretch', gap: theme.spacing.sm },
  errorBtn: { flex: 1 },
  webWrap: { flex: 1 },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  loadingText: { ...theme.typography.bodyMd, marginTop: theme.spacing.sm },
});

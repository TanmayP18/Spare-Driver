import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../theme';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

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
  const { colors, isDark } = useAppTheme();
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
    const configPayload = JSON.stringify({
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

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onDismiss}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View
          style={[
            styles.header,
            {
              backgroundColor: colors.surface,
              borderBottomColor: colors.border,
              paddingTop: Math.max(insets.top, 14),
            },
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
              {t('razorpayTestModeBadge')}
            </Text>
          </View>
          <TouchableOpacity onPress={onDismiss} style={styles.closeBtn}>
            <Text style={[styles.closeBtnText, { color: colors.danger }]}>✕</Text>
          </TouchableOpacity>
        </View>
        {keyCheck.valid && (
          <View
            style={[
              styles.tipBanner,
              {
                backgroundColor: isDark ? colors.surfaceVariant : '#EFF6FF',
                borderBottomColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.tipBannerText, { color: isDark ? colors.textPrimary : '#1E40AF' }]}>
              {t('razorpayTestModeTip')}
            </Text>
          </View>
        )}

        {!keyCheck.valid ? (
          <View style={styles.center}>
            <Text style={[styles.errorTitle, { color: colors.danger }]}>
              {keyCheck.reason === 'live_key_rejected'
                ? t('razorpayLiveKeyRejectedTitle')
                : t('razorpayTestKeyMissingTitle')}
            </Text>
            <Text style={[styles.errorDesc, { color: colors.textSecondary }]}>
              {keyCheck.reason === 'live_key_rejected'
                ? t('razorpayLiveKeyRejectedMsg')
                : t('razorpayTestKeyMissingMsg')}
            </Text>
            <TouchableOpacity
              onPress={onDismiss}
              style={[styles.retryBtn, { backgroundColor: colors.primary }]}
            >
              <Text style={styles.retryBtnText}>{t('closeBtn')}</Text>
            </TouchableOpacity>
          </View>
        ) : webError ? (
          <View style={styles.center}>
            <Text style={[styles.errorTitle, { color: colors.danger }]}>
              {t('razorpayOfflineTitle')}
            </Text>
            <Text style={[styles.errorDesc, { color: colors.textSecondary }]}>{webError}</Text>
            <Text style={[styles.tipErrorText, { color: colors.textSecondary }]}>
              {t('razorpayTestModeTip')}
            </Text>
            <View style={styles.errorActions}>
              <TouchableOpacity
                onPress={() => {
                  setWebError(null);
                  setWebLoading(true);
                  setReloadNonce((n) => n + 1);
                }}
                style={[styles.retryBtn, { backgroundColor: colors.primary }]}
              >
                <Text style={styles.retryBtnText}>{t('retry')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={onDismiss}
                style={[
                  styles.retryBtn,
                  {
                    backgroundColor: isDark ? colors.surfaceVariant : '#E2E8F0',
                    marginLeft: 10,
                  },
                ]}
              >
                <Text style={[styles.retryBtnText, { color: colors.textPrimary }]}>
                  {t('cancel')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={{ flex: 1 }}>
            {webLoading && (
              <View style={styles.loadingOverlay}>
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
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 13, fontWeight: 'bold' },
  tipBanner: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  tipBannerText: { fontSize: 11.5, lineHeight: 16, fontWeight: '600' },
  tipErrorText: { fontSize: 12, textAlign: 'center', lineHeight: 17, marginBottom: 16, fontStyle: 'italic' },
  closeBtn: { padding: 6, marginLeft: 8 },
  closeBtnText: { fontSize: 18, fontWeight: 'bold' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
  errorTitle: { fontSize: 17, fontWeight: 'bold', textAlign: 'center', marginBottom: 8 },
  errorDesc: { fontSize: 13, textAlign: 'center', lineHeight: 19, marginBottom: 18 },
  errorActions: { flexDirection: 'row', alignItems: 'center' },
  retryBtn: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 8 },
  retryBtnText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 14 },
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
  loadingText: { marginTop: 10, fontSize: 13 },
});

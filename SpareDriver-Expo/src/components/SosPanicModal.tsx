import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Share,
  StyleSheet,
  View,
} from 'react-native';
import { AppText as Text } from './AppText';
import * as Location from 'expo-location';
import { getAuth } from '@react-native-firebase/auth';
import {
  CheckCircle2,
  MapPin,
  MessageCircle,
  PhoneCall,
  Route,
  Send,
  Share2,
  ShieldAlert,
  ShieldCheck,
  WifiOff,
} from 'lucide-react-native';
import { BottomSheetModal } from './BottomSheetModal';
import { SheetScrollView } from './KeyboardAwareScrollView';
import { IconBadge } from './IconBadge';
import { PrimaryButton } from './PrimaryButton';
import { SlideToSosTrack } from './SlideToSosTrack';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import {
  TrustedContact,
  buildSmsUrl,
  buildWhatsAppUrl,
  formatIndianPhone,
  loadTrustedContacts,
} from '../utils/safetyShareUtils';
import {
  SosRole,
  buildEmergencyDialUrl,
  buildSosAlertMessage,
  submitSosReport,
} from '../utils/sosUtils';

const GPS_TIMEOUT_MS = 5000;
/** An already-confirmed alert waits this long for a position, then goes out without one. */
const CONFIRMED_GPS_WAIT_MS = 3000;

interface SosPanicModalProps {
  visible: boolean;
  onClose: () => void;
  role: SosRole;
  senderName?: string | null;
  counterpartyName?: string | null;
  counterpartyPhone?: string | null;
  counterpartyId?: string | null;
  bookingId?: string | null;
  pickup?: string | null;
  destination?: string | null;
  /** The slide gesture was already made on a pinned track, so the alert goes out on opening. */
  alreadyConfirmed?: boolean;
}

type Coords = { lat: number; lng: number };
type AdminStatus = 'idle' | 'sending' | 'sent' | 'failed';

const withTimeout = <T,>(p: Promise<T>, ms: number): Promise<T | null> =>
  new Promise(resolve => {
    const timer = setTimeout(() => resolve(null), ms);
    p.then(
      v => {
        clearTimeout(timer);
        resolve(v);
      },
      () => {
        clearTimeout(timer);
        resolve(null);
      },
    );
  });

const fetchCurrentCoords = async (): Promise<Coords | null> => {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') {
      return null;
    }
    const pos = await withTimeout(
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      GPS_TIMEOUT_MS,
    );
    const fallback = pos || (await withTimeout(Location.getLastKnownPositionAsync(), 1500));
    if (!fallback) {
      return null;
    }
    return { lat: fallback.coords.latitude, lng: fallback.coords.longitude };
  } catch {
    return null;
  }
};

export const SosPanicModal: React.FC<SosPanicModalProps> = ({
  visible,
  onClose,
  role,
  senderName,
  counterpartyName,
  counterpartyPhone,
  counterpartyId,
  bookingId,
  pickup,
  destination,
  alreadyConfirmed = false,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const uid = getAuth().currentUser?.uid || '';
  const resolvedSender = senderName || getAuth().currentUser?.displayName || undefined;

  const [contacts, setContacts] = useState<TrustedContact[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [coords, setCoords] = useState<Coords | null>(null);
  const [locating, setLocating] = useState(false);
  const [activated, setActivated] = useState(false);
  const [adminStatus, setAdminStatus] = useState<AdminStatus>('idle');
  const [activatedAt, setActivatedAt] = useState<Date | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!visible) {
      setActivated(false);
      setAdminStatus('idle');
      setActivatedAt(null);
      return;
    }
    let cancelled = false;
    setLoadingContacts(true);
    loadTrustedContacts(uid)
      .then(list => {
        if (!cancelled) {
          setContacts(list);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) {
          setLoadingContacts(false);
        }
      });
    setLocating(true);
    const position = fetchCurrentCoords();
    position.then(c => {
      if (!cancelled) {
        setCoords(c);
        setLocating(false);
      }
    });
    if (alreadyConfirmed) {
      sendAlertRef.current(withTimeout(position, CONFIRMED_GPS_WAIT_MS));
    }
    return () => {
      cancelled = true;
    };
  }, [visible, uid, alreadyConfirmed]);

  const message = useMemo(
    () =>
      buildSosAlertMessage(
        {
          role,
          senderName: resolvedSender,
          counterpartyName,
          counterpartyPhone,
          bookingId,
          pickup,
          destination,
          lat: coords?.lat,
          lng: coords?.lng,
          timestamp: activatedAt || undefined,
        },
        t,
      ),
    [role, resolvedSender, counterpartyName, counterpartyPhone, bookingId, pickup, destination, coords, activatedAt, t],
  );

  const sendAlert = async (position: Coords | null | Promise<Coords | null>) => {
    const now = new Date();
    setActivated(true);
    setActivatedAt(now);
    setAdminStatus('sending');
    // The 112 dialer and contact alerts are usable at once and never wait on this.
    const at = await position;
    const result = await submitSosReport({
      role,
      reporterName: resolvedSender,
      counterpartyId,
      counterpartyName,
      bookingId,
      pickup,
      destination,
      lat: at?.lat,
      lng: at?.lng,
      timestamp: now,
    });
    if (mountedRef.current) {
      setAdminStatus(result === 'sent' ? 'sent' : 'failed');
    }
  };
  const sendAlertRef = useRef(sendAlert);
  sendAlertRef.current = sendAlert;
  const handleActivate = () => sendAlert(coords);

  const callEmergency = useCallback(async () => {
    try {
      await Linking.openURL(buildEmergencyDialUrl());
    } catch {
      // Dialer unavailable (e.g. tablet without telephony); nothing else to do.
    }
  }, []);

  const shareGeneric = useCallback(async () => {
    try {
      await Share.share({ message });
    } catch {
      // User dismissed or no share target.
    }
  }, [message]);

  const openOrShare = useCallback(
    async (url: string | null) => {
      if (!url) {
        await shareGeneric();
        return;
      }
      try {
        await Linking.openURL(url);
      } catch {
        await shareGeneric();
      }
    },
    [shareGeneric],
  );

  const hasGps = !!coords;

  const renderGpsChip = () => (
    <View
      style={[
        styles.statusPill,
        { backgroundColor: locating ? colors.neutralSoft : hasGps ? colors.successSoft : colors.warningSoft },
      ]}
    >
      {locating ? (
        <ActivityIndicator size="small" color={colors.neutralSoftText} />
      ) : hasGps ? (
        <MapPin size={16} color={colors.successSoftText} />
      ) : (
        <Route size={16} color={colors.warningSoftText} />
      )}
      <Text
        style={[
          theme.typography.label,
          {
            color: locating
              ? colors.neutralSoftText
              : hasGps
              ? colors.successSoftText
              : colors.warningSoftText,
          },
        ]}
      >
        {locating ? t('safety_locating') : hasGps ? t('sos_gpsReady') : t('sos_usingRoute')}
      </Text>
    </View>
  );

  const renderAdminPill = () => {
    const isSending = adminStatus === 'sending' || adminStatus === 'idle';
    const isSent = adminStatus === 'sent';
    const bg = isSending ? colors.neutralSoft : isSent ? colors.successSoft : colors.warningSoft;
    const fg = isSending ? colors.neutralSoftText : isSent ? colors.successSoftText : colors.warningSoftText;
    return (
      <View style={[styles.statusPill, { backgroundColor: bg }]} accessibilityLiveRegion="polite">
        {isSending ? (
          <ActivityIndicator size="small" color={fg} />
        ) : isSent ? (
          <CheckCircle2 size={16} color={fg} />
        ) : (
          <WifiOff size={16} color={fg} />
        )}
        <Text style={[theme.typography.label, styles.flexShrink, { color: fg }]}>
          {isSending ? t('sos_adminSending') : isSent ? t('sos_adminSent') : t('sos_adminOffline')}
        </Text>
      </View>
    );
  };

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      title={t('sos_title')}
      subtitle={t('sos_subtitle')}
      testID="sos-panic-modal"
    >
      <SheetScrollView contentContainerStyle={styles.scroll} testID="sos-panic-scroll">
        {!activated ? (
          <>
            <View style={[styles.introCard, { backgroundColor: colors.dangerSoft }]}>
              <IconBadge icon={ShieldAlert} tone="danger" size="md" />
              <Text style={[theme.typography.body, styles.flex, { color: colors.dangerSoftText }]}>
                {t('sos_explain')}
              </Text>
            </View>
            {renderGpsChip()}
            <SlideToSosTrack onActivate={handleActivate} testID="sos-slide-track" />
          </>
        ) : (
          <>
            {renderAdminPill()}
            {renderGpsChip()}

            <PrimaryButton
              title={t('sos_call112')}
              onPress={callEmergency}
              icon={PhoneCall}
              variant="danger"
              size="lg"
              fullWidth
              testID="sos-call-112"
            />

            <Text style={[theme.typography.subheading, { color: colors.textPrimary }]}>
              {t('sos_alertContacts')}
            </Text>

            {loadingContacts ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator color={colors.danger} />
              </View>
            ) : contacts.length === 0 ? (
              <View style={[styles.emptyCard, { backgroundColor: colors.surfaceSunken, borderColor: colors.borderSubtle }]}>
                <Text style={[theme.typography.body, { color: colors.textSecondary }]}>
                  {t('sos_noContactsHint')}
                </Text>
                <PrimaryButton
                  title={t('sos_shareAlert')}
                  onPress={shareGeneric}
                  icon={Share2}
                  variant="outline"
                  fullWidth
                  testID="sos-share-alert"
                />
              </View>
            ) : (
              <View style={styles.list}>
                {contacts.map(c => (
                  <View
                    key={c.id}
                    style={[
                      styles.contactRow,
                      { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
                    ]}
                  >
                    <View style={styles.contactHead}>
                      <IconBadge icon={ShieldCheck} tone="primary" size="sm" />
                      <View style={styles.flex}>
                        <Text
                          style={[theme.typography.subheading, { color: colors.textPrimary }]}
                          numberOfLines={1}
                        >
                          {c.name}
                        </Text>
                        <Text style={[theme.typography.small, { color: colors.textSecondary }]}>
                          {t(`safety_relation_${c.relation}`)} · {formatIndianPhone(c.phone)}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.actions}>
                      <PrimaryButton
                        title={t('safety_whatsapp')}
                        onPress={() => openOrShare(buildWhatsAppUrl(c.phone, message))}
                        icon={MessageCircle}
                        variant="danger"
                        size="sm"
                        style={styles.flex}
                        accessibilityLabel={t('sos_whatsappA11y', { name: c.name })}
                      />
                      <PrimaryButton
                        title={t('safety_sms')}
                        onPress={() => openOrShare(buildSmsUrl(c.phone, message))}
                        icon={Send}
                        variant="outline"
                        size="sm"
                        style={styles.flex}
                        accessibilityLabel={t('sos_smsA11y', { name: c.name })}
                      />
                    </View>
                  </View>
                ))}
                <PrimaryButton
                  title={t('sos_shareAlert')}
                  onPress={shareGeneric}
                  icon={Share2}
                  variant="secondary"
                  fullWidth
                  testID="sos-share-alert"
                />
              </View>
            )}
          </>
        )}
      </SheetScrollView>
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create({
  scroll: { gap: theme.spacing.md, paddingBottom: theme.spacing.lg },
  flex: { flex: 1 },
  flexShrink: { flexShrink: 1 },
  introCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.radii.lg,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
    borderRadius: theme.radii.pill,
  },
  loadingRow: { paddingVertical: theme.spacing.md, alignItems: 'center' },
  emptyCard: {
    gap: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  list: { gap: theme.spacing.sm },
  contactRow: {
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  contactHead: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  actions: { flexDirection: 'row', gap: theme.spacing.sm },
});

export default SosPanicModal;

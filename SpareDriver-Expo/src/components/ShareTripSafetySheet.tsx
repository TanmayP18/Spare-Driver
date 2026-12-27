import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  Share,
  StyleSheet,
  View,
} from 'react-native';
import { AppText as Text } from './AppText';
import * as Location from 'expo-location';
import { getAuth } from '@react-native-firebase/auth';
import {
  MapPin,
  MessageCircle,
  Radio,
  Route,
  Send,
  Settings2,
  Share2,
  ShieldCheck,
  Square,
  UserPlus,
} from 'lucide-react-native';
import { LivePulseDot } from './LiveSharingBanner';
import { BottomSheetModal } from './BottomSheetModal';
import { SheetScrollView } from './KeyboardAwareScrollView';
import { IconBadge } from './IconBadge';
import { PrimaryButton } from './PrimaryButton';
import { TrustedContactsModal } from './TrustedContactsModal';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import {
  TrustedContact,
  buildLiveTripShareMessage,
  buildSmsUrl,
  buildWhatsAppUrl,
  formatIndianPhone,
  loadTrustedContacts,
} from '../utils/safetyShareUtils';
import { useLiveTracking } from '../utils/liveTrackingManager';

const GPS_TIMEOUT_MS = 5000;

interface ShareTripSafetySheetProps {
  visible: boolean;
  onClose: () => void;
  senderRole: 'customer' | 'driver';
  senderName?: string;
  counterpartyName?: string;
  pickup: string;
  destination?: string;
  date?: string;
  time?: string;
  statusLabel?: string;
  /** Enables real-time GPS streaming for this booking when provided. */
  bookingId?: string;
  /** Signed-in user's UID; defaults to the current Firebase user. */
  ownerUid?: string | null;
}

type Coords = { lat: number; lng: number };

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

export const ShareTripSafetySheet: React.FC<ShareTripSafetySheetProps> = ({
  visible,
  onClose,
  senderRole,
  senderName,
  counterpartyName,
  pickup,
  destination,
  date,
  time,
  statusLabel,
  bookingId,
  ownerUid,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const uid = ownerUid || getAuth().currentUser?.uid || '';
  const resolvedSender = senderName || getAuth().currentUser?.displayName || undefined;

  const [contacts, setContacts] = useState<TrustedContact[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [coords, setCoords] = useState<Coords | null>(null);
  const [locating, setLocating] = useState(false);
  const [contactsOpen, setContactsOpen] = useState(false);
  const [startingLive, setStartingLive] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const { isSharingThisBooking, session, startSharing, stopSharing } = useLiveTracking(bookingId, uid || undefined);
  const liveUrl = isSharingThisBooking ? session.url || undefined : undefined;

  // Tick the "last updated" label while the sheet shows an active stream.
  useEffect(() => {
    if (!visible || !isSharingThisBooking) {
      return;
    }
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(id);
  }, [visible, isSharingThisBooking]);

  useEffect(() => {
    if (!visible) {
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
      .finally(() => {
        if (!cancelled) {
          setLoadingContacts(false);
        }
      });
    setLocating(true);
    fetchCurrentCoords().then(c => {
      if (!cancelled) {
        setCoords(c);
        setLocating(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [visible, uid]);

  const composeMessage = useCallback(
    (trackingUrl?: string) =>
      buildLiveTripShareMessage(
        {
          senderRole,
          senderName: resolvedSender,
          counterpartyName,
          pickup,
          destination,
          date,
          time,
          statusLabel,
          lat: coords?.lat,
          lng: coords?.lng,
          liveTrackingUrl: trackingUrl,
        },
        t,
      ),
    [senderRole, resolvedSender, counterpartyName, pickup, destination, date, time, statusLabel, coords, t],
  );

  const message = useMemo(() => composeMessage(liveUrl), [composeMessage, liveUrl]);

  const shareText = useCallback(async (text: string) => {
    try {
      await Share.share({ message: text });
    } catch {
      // User dismissed or no share target.
    }
  }, []);

  const shareGeneric = useCallback(() => shareText(message), [shareText, message]);

  const openOrShare = useCallback(
    async (url: string | null, fallbackText: string) => {
      if (!url) {
        await shareText(fallbackText);
        return;
      }
      try {
        await Linking.openURL(url);
      } catch {
        await shareText(fallbackText);
      }
    },
    [shareText],
  );

  const startParams = useMemo(
    () => ({
      ownerRole: senderRole,
      ownerName: resolvedSender,
      counterpartyName,
      pickupLabel: pickup,
      destinationLabel: destination,
    }),
    [senderRole, resolvedSender, counterpartyName, pickup, destination],
  );

  const beginLive = useCallback(async (): Promise<string | undefined> => {
    if (!bookingId) {
      return undefined;
    }
    setStartingLive(true);
    setLiveError(null);
    try {
      const res = await startSharing(startParams);
      if (res.ok) {
        return res.url;
      }
      setLiveError(
        res.error === 'permission_denied' ? t('liveTrack_permissionDenied') : t('liveTrack_startFailed'),
      );
      return undefined;
    } finally {
      setStartingLive(false);
    }
  }, [bookingId, startSharing, startParams, t]);

  /**
   * WhatsApp / SMS: when not already streaming, start the live session first so the
   * link goes out in the same tap; on failure fall back to the static GPS pin message.
   */
  const sendTo = useCallback(
    async (phone: string, channel: 'whatsapp' | 'sms') => {
      const url = liveUrl || (await beginLive());
      const text = composeMessage(url);
      await openOrShare(channel === 'whatsapp' ? buildWhatsAppUrl(phone, text) : buildSmsUrl(phone, text), text);
    },
    [liveUrl, beginLive, composeMessage, openOrShare],
  );

  const lastUpdatedLabel = useMemo(() => {
    const at = session.lastUpdatedAt;
    if (!at) {
      return t('liveTrack_waitingFix');
    }
    const secs = Math.max(0, Math.round((now - at) / 1000));
    const rel =
      secs < 10
        ? t('liveTrack_justNow')
        : secs < 60
        ? t('liveTrack_secondsAgo', { count: secs })
        : t('liveTrack_minutesAgo', { count: Math.floor(secs / 60) });
    return t('liveTrack_lastUpdated', { time: rel });
  }, [session.lastUpdatedAt, now, t]);

  const hasGps = !!coords;

  return (
    <>
      <BottomSheetModal
        visible={visible && !contactsOpen}
        onClose={onClose}
        title={t('safety_shareLiveTrip')}
        subtitle={t('safety_shareSubtitle')}
        testID="share-trip-safety-sheet"
      >
        <SheetScrollView contentContainerStyle={styles.scroll} testID="share-trip-safety-scroll">
          {bookingId ? (
            isSharingThisBooking ? (
              <View
                style={[styles.liveCard, { backgroundColor: colors.successSoft, borderColor: colors.success }]}
                testID="share-trip-live-active"
              >
                <View style={styles.liveHead}>
                  <View style={[styles.livePill, { backgroundColor: colors.success }]}>
                    <LivePulseDot size={8} color={colors.textOnSuccess} />
                    <Text style={[theme.typography.caption, { color: colors.textOnSuccess }]}>
                      {t('liveTrack_livePill')}
                    </Text>
                  </View>
                </View>
                <Text
                  style={[theme.typography.small, { color: colors.successSoftText }]}
                  numberOfLines={1}
                  ellipsizeMode="middle"
                  selectable
                >
                  {session.url}
                </Text>
                <Text style={[theme.typography.caption, { color: colors.successSoftText }]}>
                  {lastUpdatedLabel}
                </Text>
                <PrimaryButton
                  title={t('liveTrack_stop')}
                  onPress={() => {
                    stopSharing();
                  }}
                  icon={Square}
                  variant="danger"
                  fullWidth
                  testID="share-trip-live-stop"
                />
              </View>
            ) : (
              <View
                style={[styles.liveCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
                testID="share-trip-live-idle"
              >
                <View style={styles.emptyHead}>
                  <IconBadge icon={Radio} tone="success" size="md" />
                  <View style={styles.flex}>
                    <Text style={[theme.typography.subheading, { color: colors.textPrimary }]}>
                      {t('liveTrack_cardTitle')}
                    </Text>
                    <Text style={[theme.typography.small, { color: colors.textSecondary }]}>
                      {t('liveTrack_cardBody')}
                    </Text>
                  </View>
                </View>
                {liveError ? (
                  <Text style={[theme.typography.small, { color: colors.danger }]} accessibilityLiveRegion="polite">
                    {liveError}
                  </Text>
                ) : null}
                <PrimaryButton
                  title={t('liveTrack_start')}
                  onPress={() => {
                    beginLive();
                  }}
                  loading={startingLive}
                  icon={Radio}
                  fullWidth
                  testID="share-trip-live-start"
                />
              </View>
            )
          ) : null}

          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: locating
                  ? colors.neutralSoft
                  : hasGps || liveUrl
                  ? colors.successSoft
                  : colors.warningSoft,
              },
            ]}
          >
            {locating ? (
              <ActivityIndicator size="small" color={colors.neutralSoftText} />
            ) : liveUrl ? (
              <Radio size={16} color={colors.successSoftText} />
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
                    : hasGps || liveUrl
                    ? colors.successSoftText
                    : colors.warningSoftText,
                },
              ]}
            >
              {locating
                ? t('safety_locating')
                : liveUrl
                ? t('liveTrack_livePill')
                : hasGps
                ? t('safety_gpsAttached')
                : t('safety_routeAttached')}
            </Text>
          </View>

          <View
            style={[
              styles.previewCard,
              { backgroundColor: colors.surfaceSunken, borderColor: colors.borderSubtle },
            ]}
          >
            <Text style={[theme.typography.caption, { color: colors.textSecondary }]}>
              {t('safety_messagePreview')}
            </Text>
            <Text style={[theme.typography.small, { color: colors.textPrimary }]} selectable>
              {message}
            </Text>
          </View>

          {loadingContacts ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color={colors.primary} />
            </View>
          ) : contacts.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: colors.primarySoft }]}>
              <View style={styles.emptyHead}>
                <IconBadge icon={ShieldCheck} tone="primary" size="md" />
                <Text style={[theme.typography.body, styles.flex, { color: colors.primarySoftText }]}>
                  {t('safety_emptyShareHint')}
                </Text>
              </View>
              <PrimaryButton
                title={t('safety_addTrustedContact')}
                onPress={() => setContactsOpen(true)}
                icon={UserPlus}
                fullWidth
                testID="share-trip-add-contact"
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
                      onPress={() => {
                        sendTo(c.phone, 'whatsapp');
                      }}
                      loading={startingLive}
                      icon={MessageCircle}
                      size="sm"
                      style={styles.flex}
                      accessibilityLabel={t('safety_whatsappA11y', { name: c.name })}
                    />
                    <PrimaryButton
                      title={t('safety_sms')}
                      onPress={() => {
                        sendTo(c.phone, 'sms');
                      }}
                      disabled={startingLive}
                      icon={Send}
                      variant="outline"
                      size="sm"
                      style={styles.flex}
                      accessibilityLabel={t('safety_smsA11y', { name: c.name })}
                    />
                  </View>
                </View>
              ))}
              <Pressable
                onPress={() => setContactsOpen(true)}
                accessibilityRole="button"
                hitSlop={theme.hitSlop}
                style={styles.manageRow}
              >
                <Settings2 size={16} color={colors.primary} />
                <Text style={[theme.typography.label, { color: colors.primary }]}>
                  {t('safety_manageContacts')}
                </Text>
              </Pressable>
            </View>
          )}

          <PrimaryButton
            title={t('safety_shareOtherApp')}
            onPress={shareGeneric}
            icon={Share2}
            variant="secondary"
            fullWidth
            testID="share-trip-other-app"
          />
        </SheetScrollView>
      </BottomSheetModal>

      <TrustedContactsModal
        visible={visible && contactsOpen}
        onClose={() => setContactsOpen(false)}
        userId={uid}
        onContactsChange={setContacts}
      />
    </>
  );
};

const styles = StyleSheet.create({
  scroll: { gap: theme.spacing.md, paddingBottom: theme.spacing.lg },
  flex: { flex: 1 },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
    borderRadius: theme.radii.pill,
  },
  previewCard: {
    gap: theme.spacing.xs,
    padding: theme.spacing.md,
    borderRadius: theme.radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  liveCard: {
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  liveHead: { flexDirection: 'row', alignItems: 'center' },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingRight: theme.spacing.md,
    paddingLeft: theme.spacing.xs,
    paddingVertical: 2,
    borderRadius: theme.radii.pill,
  },
  loadingRow: { paddingVertical: theme.spacing.md, alignItems: 'center' },
  emptyCard: { gap: theme.spacing.md, padding: theme.spacing.md, borderRadius: theme.radii.lg },
  emptyHead: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  list: { gap: theme.spacing.sm },
  contactRow: {
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  contactHead: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  actions: { flexDirection: 'row', gap: theme.spacing.sm },
  manageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: theme.spacing.xs,
    minHeight: theme.minTouch,
  },
});

export default ShareTripSafetySheet;

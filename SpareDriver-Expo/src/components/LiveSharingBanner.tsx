import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { Share2, Square } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import { useLiveTracking } from '../utils/liveTrackingManager';

/** Booking statuses after which a live share must never keep streaming. */
const SHARING_END_STATUSES = new Set([
  'completed',
  'rejected',
  'cancelled_by_customer',
  'cancelled_by_driver',
]);

export const isLiveSharingEndStatus = (status?: string | null): boolean =>
  !!status && (SHARING_END_STATUSES.has(status) || status.startsWith('cancelled'));

/** Small green dot with an expanding halo, looping while mounted. */
export const LivePulseDot: React.FC<{ size?: number; color?: string }> = ({ size = 10, color }) => {
  const { colors } = useAppTheme();
  const dotColor = color ?? colors.success;
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(pulse, { toValue: 1, duration: 1400, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const halo = size * 2.4;
  return (
    <View style={[styles.dotWrap, { width: halo, height: halo }]}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.abs,
          {
            width: halo,
            height: halo,
            borderRadius: halo / 2,
            backgroundColor: dotColor,
            opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] }),
            transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }],
          },
        ]}
      />
      <View
        style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: dotColor }}
      />
    </View>
  );
};

interface LiveSharingBannerProps {
  bookingId?: string;
  /** Signed-in user's UID: the banner only shows (and can only stop) this user's own session. */
  ownerUid?: string | null;
  /** Current booking status; the stream is stopped automatically once the trip ends. */
  bookingStatus?: string | null;
  /** Re-open the share sheet to send the live link again. */
  onShare: () => void;
}

/**
 * Persistent "sharing is ON" strip for booking detail screens. Renders nothing
 * unless this booking owns the active live-tracking session.
 */
export const LiveSharingBanner: React.FC<LiveSharingBannerProps> = ({
  bookingId,
  ownerUid,
  bookingStatus,
  onShare,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const { isSharingThisBooking, stopSharing } = useLiveTracking(bookingId, ownerUid);

  useEffect(() => {
    if (isSharingThisBooking && isLiveSharingEndStatus(bookingStatus)) {
      stopSharing();
    }
  }, [isSharingThisBooking, bookingStatus, stopSharing]);

  if (!isSharingThisBooking) {
    return null;
  }

  return (
    <View
      style={[styles.banner, { backgroundColor: colors.successSoft, borderColor: colors.success }]}
      testID="live-sharing-banner"
      accessibilityLiveRegion="polite"
    >
      <LivePulseDot />
      <View style={styles.flex}>
        <Text style={[theme.typography.label, { color: colors.successSoftText }]}>
          {t('liveTrack_bannerTitle')}
        </Text>
        <Text style={[theme.typography.caption, { color: colors.successSoftText }]}>
          {t('liveTrack_bannerSubtitle')}
        </Text>
      </View>
      <Pressable
        onPress={onShare}
        accessibilityRole="button"
        accessibilityLabel={t('liveTrack_shareAgainA11y')}
        hitSlop={theme.hitSlop}
        style={[styles.iconBtn, { backgroundColor: colors.primary }]}
        testID="live-sharing-banner-share"
      >
        <Share2 size={18} color={colors.textOnPrimary} />
      </Pressable>
      <Pressable
        onPress={() => {
          stopSharing();
        }}
        accessibilityRole="button"
        accessibilityLabel={t('liveTrack_stop')}
        hitSlop={theme.hitSlop}
        style={[styles.stopBtn, { backgroundColor: colors.danger }]}
        testID="live-sharing-banner-stop"
      >
        <Square size={14} color={colors.textOnDanger} fill={colors.textOnDanger} />
        <Text style={[theme.typography.label, { color: colors.textOnDanger }]}>
          {t('liveTrack_stop')}
        </Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  abs: { position: 'absolute' },
  dotWrap: { alignItems: 'center', justifyContent: 'center' },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: theme.spacing.md,
  },
  iconBtn: {
    width: theme.minTouch,
    height: theme.minTouch,
    borderRadius: theme.radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    minHeight: theme.minTouch,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radii.pill,
  },
});

export default LiveSharingBanner;

import React, { useEffect, useRef, useState } from 'react';
import { useIsFocused } from '@react-navigation/native';
import { View, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity, Linking } from 'react-native';
import { AppText as Text, AppTextInput as TextInput } from '../../components/AppText';
import { appAlert } from '../../utils/appDialog';
import { actionErrorKey } from '../../utils/actionErrorText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAuth } from '@react-native-firebase/auth';
import {
  AlertTriangle,
  BadgeCheck,
  Building2,
  CalendarDays,
  Car,
  CheckCircle2,
  CheckSquare,
  Clock,
  CloudOff,
  Flag,
  Hourglass,
  KeyRound,
  LifeBuoy,
  Lock,
  MapPin,
  MessageCircle,
  MessageSquare,
  Navigation,
  Phone,
  RefreshCw,
  Share2,
  Shield,
  ShieldAlert,
  Square,
  Star,
  UserX,
  Wallet,
  XCircle,
} from 'lucide-react-native';
import { theme } from '../../theme';
import { BookingService } from '../../services/bookingService';
import { DriverService } from '../../services/driverService';
import { Booking, EmergencyContact, PrivateTripDetails, TripLocation } from '../../types';
import { UserPrivateService } from '../../services/userPrivateService';
import { DriverIdentityVerifyCard } from '../../components/DriverIdentityVerifyCard';
import { EmergencyShareCard } from '../../components/EmergencyShareCard';
import { PreTripHandoverGateCard } from '../../components/PreTripHandoverGateCard';
import { SafeArrivalCard } from '../../components/SafeArrivalCard';
import { resolveTripStartedAt } from '../../utils/liveTripMeterUtils';
import { CollapsibleCard } from '../../components/CollapsibleCard';
import { AppCard } from '../../components/AppCard';
import { IconBadge } from '../../components/IconBadge';
import { EmptyState } from '../../components/EmptyState';
import { BottomSheetModal } from '../../components/BottomSheetModal';
import { SheetScrollView } from '../../components/KeyboardAwareScrollView';
import { StatusBadge } from '../../components/StatusBadge';
import { Avatar } from '../../components/Avatar';
import { PrimaryButton } from '../../components/PrimaryButton';
import { BookingChatModal } from '../../components/BookingChatModal';
import { ShareTripSafetySheet } from '../../components/ShareTripSafetySheet';
import { LiveSharingBanner } from '../../components/LiveSharingBanner';
import { SosPanicModal } from '../../components/SosPanicModal';
import { SafetyCheckInBanner } from '../../components/SafetyCheckInBanner';
import { CarHandoverModal, CarHandoverRow } from '../../components/CarHandoverModal';
import { CarHandoverRecord, evaluateContactPrivacy, loadCarHandover } from '../../utils/trustHandoverUtils';
import {
  getExpectedStartTripOtp,
  getExpectedTripEndTime,
  shouldShowCustomerStartOtp,
} from '../../utils/handoverSafetyUtils';
import { RazorpayCheckoutModal } from '../../components/RazorpayCheckoutModal';
import { TripMapView } from '../../components/TripMapView';
import { FareBreakdownRows, UpfrontPaymentBreakdown, getVehicleLabelKey } from '../../components/FareBreakdownRows';
import {
  computeNegotiatedBookingTotal,
  formatCurrency,
  getBookingFixedAddonsTotal,
  getVehicleMultiplier,
  resolveEscrowTerms,
  resolveBookingDepositBreakdown,
} from '../../utils/pricingUtils';
import { MAX_REPLACEMENT_ATTEMPTS, calculateCancellationRefundBreakdown } from '../../utils/bookingStateMachine';
import { buildPriorityBackupSearchParams, buildSearchParamsFromBooking } from '../../utils/retentionAndLoyaltyUtils';
import { InAppProtectionNote } from '../../components/InAppProtectionNote';
import { isValidCoordinate, manualLocation, mapsUrlFor } from '../../utils/locationUtils';
import { doc, getFirestore, onSnapshot } from '@react-native-firebase/firestore';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { isActiveBooking, isBookingExpired, isBookingOverdueInProgress } from '../../utils/bookingLifecycleUtils';
import { formatCarModelWithTransmission } from '../../utils/indianCarModels';
import { canEndTripToday, canStartTripToday } from '../../utils/tripDateGateUtils';
import { canRequestTripExtension, getEffectiveBookingPricing, resolveBookingStartEndIso } from '../../utils/tripExtensionUtils';
import { formatIsoToDisplay } from '../../utils/scheduleUtils';
import { canRespondToFareOffer, getChatEntryButtonMode, getChatEntryLabelKey, resolveChatStatus } from '../../utils/chatModeUtils';
import { TripExtensionModal } from '../../components/TripExtensionModal';
import { OutstationHaltCard } from '../../components/OutstationHaltCard';
import { LiveTripMeterCard } from '../../components/LiveTripMeterCard';
import { PostTripSignOffCard } from '../../components/PostTripSignOffCard';
import { PreferredDriverHeart } from '../../components/PreferredDriverHeart';
import { PreferredDriversService } from '../../services/preferredDriversService';
import { TwoWayReviewService } from '../../services/twoWayReviewService';
import { getPriorityRequestState } from '../../utils/preferredDriversUtils';
import { isBlindReviewRevealed, isTripEligibleForReviewAndReputation } from '../../utils/twoWayReviewUtils';
import { isHaltAgreementLocked } from '../../utils/haltAgreementUtils';
import { buildWhatsAppDeepLink, buildWhatsAppShareText } from '../../utils/bookingModeUtils';
import { TRAVEL_VOLUME_WAIVER_REASON } from '../../utils/travelCompanyUtils';
import { CalendarPlus } from 'lucide-react-native';
import { createSubmitLock } from '../../utils/submitGuard';

const BookingDetailsPreferredRow = ({ driverId }: { driverId: string }) => {
  const { t } = useLanguage();
  const { colors } = useAppTheme();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const uid = getAuth().currentUser?.uid;
    if (!uid) return;
    PreferredDriversService.getPreferredDriverIds(uid)
      .then((ids) => setSaved(ids.includes(driverId)))
      .catch(() => {});
  }, [driverId]);

  return (
    <AppCard variant="outlined" padding="sm">
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm }}>
        <Text style={{ ...theme.typography.small, fontWeight: '600', color: colors.textPrimary, flex: 1 }}>
          {t('prefBookAgainPrompt')}
        </Text>
        <PreferredDriverHeart
          saved={saved}
          disabled={busy}
          testID="booking-details-heart"
          onPress={async () => {
            const uid = getAuth().currentUser?.uid;
            if (!uid || busy) return;
            setBusy(true);
            try {
              const res = await PreferredDriversService.togglePreferredDriver(uid, driverId);
              setSaved(res.saved);
            } catch (e: any) {
              appAlert(t('error'), t(actionErrorKey(e, 'prefDriverSaveFailed')), undefined, { variant: 'warning' });
            } finally {
              setBusy(false);
            }
          }}
        />
      </View>
    </AppCard>
  );
};

const BookingDetailsBlindPill = ({ booking, role }: { booking: Booking; role: 'customer' | 'driver' }) => {
  const { t } = useLanguage();
  const { colors } = useAppTheme();
  const [state, setState] = useState<{ cust: boolean; drv: boolean } | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      TwoWayReviewService.getCustomerReviewForBooking(booking.id, booking.customerId),
      TwoWayReviewService.getDriverReviewForBooking(booking.id),
    ])
      .then(([cust, drv]) => {
        if (active) setState({ cust, drv: Boolean(drv) });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [booking.id, booking.customerId]);

  if (!state) return null;
  const submitted = role === 'customer' ? state.cust : state.drv;
  if (!submitted) return null;
  const revealed = isBlindReviewRevealed({
    hasCustomerReview: state.cust,
    hasDriverReview: state.drv,
    tripCompletedAt: booking.completedAt || booking.completionConfirmation?.confirmedAt,
  });
  if (revealed) return null;

  return (
    <View style={{ backgroundColor: colors.infoSoft, padding: theme.spacing.sm, borderRadius: theme.radii.md, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Clock size={14} color={colors.infoSoftText} />
      <Text style={{ ...theme.typography.micro, fontWeight: '600', color: colors.infoSoftText, flex: 1 }}>
        {t('blindRevealPendingBanner')}
      </Text>
    </View>
  );
};

const PriorityRequestFallbackCard = ({
  booking,
  onSwitchDrivers,
}: {
  booking: Booking;
  onSwitchDrivers: () => void;
}) => {
  const { t } = useLanguage();
  const { colors } = useAppTheme();
  const priority = getPriorityRequestState(booking);
  if (!priority.isPriority) return null;
  if (booking.status === 'accepted' || booking.status === 'in_progress' || booking.status === 'completed') {
    return null;
  }

  return (
    <AppCard
      variant="outlined"
      padding="md"
      style={[
        styles.cardGap,
        {
          backgroundColor: priority.shouldShowFallback ? colors.warningSoft : colors.infoSoft,
          borderColor: priority.shouldShowFallback ? colors.warning : colors.info,
        },
      ]}
    >
      <Text
        style={{
          ...theme.typography.small,
          fontWeight: '700',
          color: priority.shouldShowFallback ? colors.warningSoftText : colors.infoSoftText,
          marginBottom: 4,
        }}
      >
        {priority.shouldShowFallback
          ? t('prefPriorityExpiredTitle')
          : t('prefPriorityWaitingTitle', { mins: priority.remainingMinutes })}
      </Text>
      <Text
        style={{
          ...theme.typography.micro,
          color: priority.shouldShowFallback ? colors.warningSoftText : colors.infoSoftText,
          marginBottom: theme.spacing.sm,
        }}
      >
        {priority.shouldShowFallback
          ? t('prefPriorityExpiredBody')
          : t('prefPriorityWaitingBody')}
      </Text>
      <PrimaryButton
        title={t('prefSwitchDriversBtn')}
        variant={priority.shouldShowFallback ? 'primary' : 'outline'}
        onPress={onSwitchDrivers}
        testID="priority-switch-drivers-btn"
        fullWidth
      />
    </AppCard>
  );
};

const InfoRow = ({ icon: Icon, label, value, valueColor }: { icon: any; label: string; value: string; valueColor?: string }) => {
  const { colors } = useAppTheme();
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoLeft}>
        <Icon size={16} color={colors.textSecondary} />
        <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{label}</Text>
      </View>
      <Text style={[styles.infoValue, { color: valueColor || colors.textPrimary }]}>{value}</Text>
    </View>
  );
};

const MoneyRow = ({ label, value, strong }: { label: string; value: string; strong?: boolean }) => {
  const { colors } = useAppTheme();
  return (
    <View style={styles.moneyRow}>
      <Text style={[strong ? styles.moneyLabelStrong : styles.moneyLabel, { color: strong ? colors.textPrimary : colors.textSecondary }]}>{label}</Text>
      <Text style={[strong ? styles.moneyValueStrong : styles.moneyValue, { color: colors.textPrimary }]}>{value}</Text>
    </View>
  );
};

const QuickTile = ({ icon: Icon, label, onPress, tone }: { icon: any; label: string; onPress: () => void; tone?: 'danger' }) => {
  const { colors } = useAppTheme();
  return (
    <View style={styles.tileCell}>
      <TouchableOpacity
        style={[styles.tile, { backgroundColor: tone === 'danger' ? colors.dangerSoft : colors.surfaceSunken }]}
        onPress={onPress}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={label}
      >
        <Icon size={20} color={tone === 'danger' ? colors.danger : colors.primary} />
        <Text style={[styles.tileLabel, { color: tone === 'danger' ? colors.danger : colors.textPrimary }]}>{label}</Text>
      </TouchableOpacity>
    </View>
  );
};

export const BookingDetails = ({ route, navigation }: any) => {
  const bookingId =
    route.params?.bookingId ||
    route.params?.id ||
    route.params?.requestId ||
    route.params?.booking?.id;

  const [booking, setBooking] = useState<Booking | null>(null);
  const [privateTrip, setPrivateTrip] = useState<PrivateTripDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showChat, setShowChat] = useState(false);
  const [showShareTrip, setShowShareTrip] = useState(false);
  const [showSos, setShowSos] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const actionLock = useRef(createSubmitLock()).current;
  const [showMidTripCancelModal, setShowMidTripCancelModal] = useState(false);
  const [midTripCancelMode, setMidTripCancelMode] = useState<'routine' | 'safety'>('routine');
  const [midTripReasonInput, setMidTripReasonInput] = useState('');
  const [policyAccepted, setPolicyAccepted] = useState(false);
  const [showRazorpayModal, setShowRazorpayModal] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [showHandover, setShowHandover] = useState(false);
  const [handoverRecord, setHandoverRecord] = useState<CarHandoverRecord | null>(null);
  const [showExtensionModal, setShowExtensionModal] = useState(false);
  const [handoverChecked, setHandoverChecked] = useState(false);
  // undefined until loaded, so the "add a contact" shortcut never flashes for customers who have one.
  const [emergencyContact, setEmergencyContact] = useState<EmergencyContact | null | undefined>(undefined);

  // Re-checked on return from the review form, so a second review is never offered.
  const isFocused = useIsFocused();
  const [hasReviewed, setHasReviewed] = useState<boolean | null>(null);
  const completedBookingId = booking?.status === 'completed' ? booking.id : null;
  const reviewerId = booking?.customerId;
  useEffect(() => {
    if (!isFocused || !completedBookingId || !reviewerId) return;
    let active = true;
    TwoWayReviewService.getCustomerReviewForBooking(completedBookingId, reviewerId).then((done) => {
      if (active) setHasReviewed(done);
    });
    return () => {
      active = false;
    };
  }, [isFocused, completedBookingId, reviewerId]);
  const scrollRef = useRef<ScrollView>(null);
  const extensionY = useRef(0);

  useEffect(() => {
    let active = true;
    if (bookingId) {
      loadCarHandover(bookingId).then(record => {
        if (active) setHandoverRecord(record);
      });
    }
    return () => {
      active = false;
    };
  }, [bookingId]);

  // Reload on focus so a contact just added in Profile appears here.
  useEffect(() => {
    const loadContact = () => {
      const uid = getAuth().currentUser?.uid;
      if (!uid) return;
      UserPrivateService.getEmergencyContact(uid)
        .then(setEmergencyContact)
        .catch(() => {});
    };
    loadContact();
    return navigation.addListener('focus', loadContact);
  }, [navigation]);

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (route.params?.autoOpenChat) {
      setShowChat(true);
    }
  }, [route.params?.autoOpenChat]);

  useEffect(() => {
    if (!bookingId) {
      setError(t('bookingNotFound'));
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    const db = getFirestore();
    // Hydration awaits other reads, so only the newest snapshot may reach the screen.
    let active = true;
    let latest = 0;

    const unsub = onSnapshot(
      doc(db, 'bookings', bookingId),
      async (docSnap) => {
        const turn = ++latest;
        const isCurrent = () => active && turn === latest;
        if (!docSnap.exists()) {
          setError(t('bookingNotFound'));
          setLoading(false);
          return;
        }

        try {
          const b = docSnap.data() as Booking;
          b.id = docSnap.id;

          if (b.driverId) {
            try {
              const driver = await DriverService.getDriverById(b.driverId);
              if (driver) {
                b.driverSummary = { ...driver, phone: driver.phone };
              }
            } catch (driverErr) {
              console.warn('Driver profile hydration skipped:', driverErr);
            }
          }

          let priv: PrivateTripDetails | null | undefined = null;
          if (b.hasPrivateTripDetails) {
            try {
              priv = (await BookingService.getPrivateTripDetails(b.id)) || null;
            } catch (privErr) {
              priv = undefined;
              console.warn('Private trip load notice:', privErr);
            }
          }

          if (!isCurrent()) return;
          // Undefined means the read failed: keep the details already on screen.
          if (priv !== undefined) setPrivateTrip(priv);
          setBooking(b);
          setError(null);
        } catch (err: any) {
          console.error('Error hydrating booking doc:', err);
          if (isCurrent()) setError(t('failedProcessBooking'));
        } finally {
          if (isCurrent()) setLoading(false);
        }
      },
      (err) => {
        console.warn('Firestore onSnapshot error for booking:', err);
        latest += 1;
        if (!active) return;
        setError(t('unableLoadBookingNetwork'));
        setLoading(false);
      }
    );

    return () => {
      active = false;
      unsub();
    };
  }, [bookingId, t]);

  useEffect(() => {
    if (booking?.status !== 'awaiting_confirmation_payment' && booking?.status !== 'completed') return;
    setNowTick(Date.now());
    const id = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(id);
  }, [booking?.status]);

  const handleCustomerCancel = () => {
    let confirmMsg = t('cancelConfirmation');
    if (
      booking &&
      booking.status === 'accepted' &&
      (booking.confirmationDepositAmount || booking.escrowStatus === 'held')
    ) {
      const terms = resolveEscrowTerms(booking.rateCardSnapshot);
      const depositAmt = resolveBookingDepositBreakdown(booking).totalDeposit;
      const preview = calculateCancellationRefundBreakdown(booking, 'customer');
      if (preview.isFreeWindow && preview.retainedPlatformFee > 0) {
        confirmMsg = t('cancelRefundPreviewFeeRetained', {
          amount: preview.customerRefundAmount,
          fee: preview.retainedPlatformFee,
        });
      } else if (preview.isFreeWindow) {
        confirmMsg = t('cancelRefundPreviewFull', { amount: preview.customerRefundAmount });
      } else {
        confirmMsg = t('cancelRefundPreviewForfeit', {
          deposit: depositAmt,
          hours: terms.freeCancellationHours,
          driverShare: preview.driverPayoutAmount,
          fee: preview.retainedPlatformFee,
        });
      }
    }

    appAlert(t('cancelBooking'), confirmMsg, [
      { text: t('no'), style: 'cancel' },
      {
        text: t('yesCancel'),
        style: 'destructive',
        onPress: async () => {
          if (!bookingId) return;
          if (!actionLock.acquire()) return;
          setActionLoading(true);
          try {
            await BookingService.updateStatus(bookingId, 'cancelled_by_customer');
          } catch (e: any) {
            appAlert(t('error'), t(actionErrorKey(e, 'failedCancelBooking')), undefined, { variant: 'danger' });
          } finally {
            actionLock.release();
            setActionLoading(false);
          }
        },
      },
    ], { variant: 'danger' });
  };

  const handleConfirmCarryoverCredit = async () => {
    if (!booking || !booking.carriedOverFromBookingId || actionLoading) return;
    if (!actionLock.acquire()) return;
    setActionLoading(true);
    try {
      await BookingService.confirmBookingDepositPayment(booking.id, {
        paymentMode: 'replacement_credit_carryover',
        paymentId: `credit_${booking.carriedOverFromBookingId}`,
        carriedOverFromBookingId: booking.carriedOverFromBookingId,
      });
      appAlert(t('success'), t('depositConfirmedTitle'), undefined, { variant: 'success' });
    } catch (e: any) {
      if (e?.code === 'credit_unavailable') {
        // Another booking already used this credit, so the normal deposit payment opens instead.
        setShowRazorpayModal(true);
        return;
      }
      appAlert(t('error'), t(actionErrorKey(e, 'failedProcessBooking')), undefined, { variant: 'danger' });
    } finally {
      actionLock.release();
      setActionLoading(false);
    }
  };

  const handleRazorpaySuccess = async (paymentId: string) => {
    setShowRazorpayModal(false);
    if (!booking || actionLoading) return;
    if (!actionLock.acquire()) return;
    setActionLoading(true);
    try {
      await BookingService.confirmBookingDepositPayment(booking.id, {
        paymentMode: 'razorpay_test_demo',
        paymentId,
      });
      appAlert(t('success'), t('depositConfirmedTitle'), undefined, { variant: 'success' });
    } catch (e: any) {
      appAlert(t('error'), t(actionErrorKey(e, 'failedProcessBooking')), undefined, { variant: 'danger' });
    } finally {
      actionLock.release();
      setActionLoading(false);
    }
  };

  const handleSubmitMidTripCancel = async () => {
    if (!bookingId || actionLoading) return;
    const trimmed = midTripReasonInput.trim();
    if (midTripCancelMode === 'routine' && trimmed.length < 5) {
      appAlert(t('error'), t('midTripReasonMin5Error'), undefined, { variant: 'warning' });
      return;
    }
    if (midTripCancelMode === 'safety' && trimmed.length < 10) {
      appAlert(t('error'), t('midTripEscalationMin10Error'), undefined, { variant: 'warning' });
      return;
    }

    if (!actionLock.acquire()) return;
    setActionLoading(true);
    try {
      if (midTripCancelMode === 'routine') {
        await BookingService.requestMidTripCancel(bookingId, trimmed);
        setShowMidTripCancelModal(false);
        setMidTripReasonInput('');
        appAlert(t('earlyEndRequestedBannerTitle'), t('earlyEndRequestedCustomerDesc'), undefined, { variant: 'info' });
      } else {
        await BookingService.escalateAndCancelMidTrip(bookingId, trimmed);
        setShowMidTripCancelModal(false);
        setMidTripReasonInput('');
        appAlert(t('safetyEscalationOption'), t('safetyEscalationCancelledDesc'), undefined, { variant: 'info' });
      }
    } catch (e: any) {
      appAlert(t('error'), t(actionErrorKey(e, 'failedCancelBooking')), undefined, { variant: 'danger' });
    } finally {
      actionLock.release();
      setActionLoading(false);
    }
  };

  const handleConfirmTripStart = async () => {
    if (!bookingId || actionLoading) return;
    if (!actionLock.acquire()) return;
    setActionLoading(true);
    try {
      await BookingService.confirmTripStart(bookingId, undefined, { handoverConfirmed: handoverChecked });
      appAlert(
        t('tripStartedTitle'),
        t('tripStartedMessage'),
        undefined,
        { variant: 'success' }
      );
    } catch (e: any) {
      appAlert(t('error'), t(actionErrorKey(e, 'failedConfirmTripStart')), undefined, { variant: 'danger' });
    } finally {
      actionLock.release();
      setActionLoading(false);
    }
  };

  const handleLockHandover = async () => {
    if (!bookingId || actionLoading) return;
    if (!actionLock.acquire()) return;
    setActionLoading(true);
    try {
      await BookingService.confirmPreTripHandover(bookingId);
    } catch {
      appAlert(t('error'), t('ptGateConfirmFailed'), undefined, { variant: 'danger' });
    } finally {
      actionLock.release();
      setActionLoading(false);
    }
  };

  const handleSafetyConcern = () => {
    if (!bookingId || actionLoading) return;
    appAlert(
      t('reportSafetyConcernTitle'),
      t('safetyConcernPrompt'),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('haltStart'),
          style: 'destructive',
          onPress: async () => {
            if (!actionLock.acquire()) return;
            setActionLoading(true);
            try {
              await BookingService.reportSafetyConcern(
                bookingId,
                t('safetyConcernDefaultDetails')
              );
              appAlert(
                t('safetyConcernReportedTitle'),
                t('safetyConcernReportedMessage'),
                undefined,
                { variant: 'success' }
              );
            } catch (e: any) {
              appAlert(t('error'), t(actionErrorKey(e, 'failedReportSafetyConcern')), undefined, { variant: 'danger' });
            } finally {
              actionLock.release();
              setActionLoading(false);
            }
          },
        },
      ],
      { variant: 'danger' }
    );
  };

  const handleRequestExtension = async (payload: { newEndDate: string; extraBonusAmount: number; note: string }) => {
    const uid = getAuth().currentUser?.uid;
    if (!bookingId || !uid || actionLoading) return;
    if (!actionLock.acquire()) return;
    setActionLoading(true);
    try {
      await BookingService.requestTripExtension(bookingId, uid, payload);
      setShowExtensionModal(false);
      appAlert(t('success'), t('extRequestSentSuccess'), undefined, { variant: 'success' });
    } catch (e: any) {
      appAlert(t('error'), t(actionErrorKey(e, 'extErrGeneric')), undefined, { variant: 'danger' });
    } finally {
      actionLock.release();
      setActionLoading(false);
    }
  };

  const handleWithdrawExtension = () => {
    const uid = getAuth().currentUser?.uid;
    if (!bookingId || !uid || actionLoading) return;
    appAlert(t('extWithdrawTitle'), t('extWithdrawConfirm'), [
      { text: t('no'), style: 'cancel' },
      {
        text: t('extWithdrawBtn'),
        style: 'destructive',
        onPress: async () => {
          if (!actionLock.acquire()) return;
          setActionLoading(true);
          try {
            await BookingService.cancelTripExtensionRequest(bookingId, uid);
          } catch (e: any) {
            appAlert(t('error'), t(actionErrorKey(e, 'extErrGeneric')), undefined, { variant: 'danger' });
          } finally {
            actionLock.release();
            setActionLoading(false);
          }
        },
      },
    ], { variant: 'warning' });
  };

  const handleConfirmTripCompletion = async (handoverSignOff?: {
    status: 'confirmed_ok' | 'issue_reported';
    note?: string;
    photoUri?: string;
  }) => {
    if (!bookingId || actionLoading) return;
    if (!actionLock.acquire()) return;
    setActionLoading(true);
    try {
      await BookingService.confirmTripCompletion(bookingId, undefined, handoverSignOff);
      // Trips under the minimum duty time cannot be reviewed, so do not invite one.
      const canReview = isTripEligibleForReviewAndReputation({
        ...booking,
        status: 'completed',
        completedAt: new Date().toISOString(),
      });
      appAlert(
        t('tripCompletedTitle'),
        canReview
          ? t('tripCompletedPrompt')
          : t('tripCompletedThanks'),
        canReview
          ? [
              {
                text: t('rateAndReview'),
                onPress: () => handleWriteReview(),
              },
              { text: t('later'), style: 'cancel' },
            ]
          : [{ text: t('ok') }],
        { variant: 'success' }
      );
    } catch (e: any) {
      appAlert(t('error'), t(actionErrorKey(e, 'failedConfirmTripCompletion')), undefined, { variant: 'danger' });
    } finally {
      actionLock.release();
      setActionLoading(false);
    }
  };

  const handleWriteReview = () => {
    navigation.navigate('WriteReview', { booking });
  };

  const handleReport = () => {
    navigation.navigate('ReportUser', { reportedUserId: booking?.driverId, bookingId: booking?.id });
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} size="large" />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
      </View>
    );
  }

  if (error || !booking) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <EmptyState
          icon={CloudOff}
          tone="neutral"
          title={t('s1LoadFailedTitle')}
          body={error || t('bookingNotFound')}
          actionLabel={t('back')}
          onAction={() => (navigation.canGoBack?.() === false ? navigation.navigate('MainTabs') : navigation.goBack())}
        />
      </View>
    );
  }

  const { startIso: bkStartIso, endIso: bkEndIso } = resolveBookingStartEndIso(booking);
  const isMultiDay = booking.isMultiDay || (bkStartIso && bkEndIso && bkEndIso > bkStartIso);
  const dateSpanDisplay = isMultiDay && bkStartIso && bkEndIso && bkEndIso > bkStartIso
    ? `${formatIsoToDisplay(bkStartIso)} - ${formatIsoToDisplay(bkEndIso)} (${booking.daysCount || 2} ${t('daysCount')})`
    : `${booking.date} (1 ${t('day')})`;

  const currentOffer = booking.currentOffer;
  const chatStatus = resolveChatStatus(booking);
  const chatMode = getChatEntryButtonMode(chatStatus);
  const isOfferPending = currentOffer?.status === 'pending' && canRespondToFareOffer(chatStatus);

  const isExpired = isBookingExpired(booking);
  const isOverdue = isBookingOverdueInProgress(booking);
  const isCustomerCancellable =
    !isExpired && ['requested', 'negotiating', 'awaiting_confirmation_payment', 'accepted'].includes(booking.status);
  const contactPrivacy = evaluateContactPrivacy(
    { status: booking.status, completedAt: (booking as any).completedAt, updatedAt: booking.updatedAt },
    nowTick,
  );
  const isContactUnlocked =
    ['accepted', 'in_progress', 'completed'].includes(booking.status) &&
    Boolean(booking.driverSummary?.phone) &&
    contactPrivacy.canShowDirectPhone;
  const showContactHiddenPill = booking.status === 'completed' && contactPrivacy.isExpiredAfterCompletion;
  const showContactExpiryNote =
    booking.status === 'completed' && isContactUnlocked && contactPrivacy.hoursRemaining != null;
  const canUseCarHandover = ['accepted', 'in_progress', 'completed'].includes(booking.status);
  const effectivePricing = getEffectiveBookingPricing(booking);
  const displayTotal = effectivePricing.effectiveTotal;

  const resolvedPickup: TripLocation | undefined =
    privateTrip?.pickup || manualLocation(booking.pickupArea || booking.pickupLocation, booking.pickupLocation);
  const resolvedStops: TripLocation[] =
    privateTrip?.stops || booking.stops || (booking.stopAreas ? booking.stopAreas.map(a => manualLocation(a)) : []);
  const resolvedDestination: TripLocation | undefined =
    privateTrip?.destination ||
    (booking.destination ? manualLocation(booking.destinationArea || booking.destination, booking.destination) : undefined);
  const hasAnyCoords =
    isValidCoordinate(resolvedPickup.lat, resolvedPickup.lng) ||
    isValidCoordinate(resolvedDestination?.lat, resolvedDestination?.lng) ||
    resolvedStops.some(s => isValidCoordinate(s.lat, s.lng));
  const hasMapsTarget = Boolean(privateTrip?.pickup || booking.pickupLocation);
  const canShareLiveTrip = booking.status === 'accepted' || booking.status === 'in_progress';

  const openMaps = () => {
    Linking.openURL(mapsUrlFor(privateTrip?.pickup || { address: booking.pickupLocation })).catch(() =>
      appAlert(t('error'), t('couldNotOpenMaps'), undefined, { variant: 'warning' }),
    );
  };

  const callDriver = () => {
    if (booking.driverSummary?.phone) {
      const { phone } = booking.driverSummary;
      // No dialler on this device: show the number so it can be called from another phone.
      Linking.openURL(`tel:${phone}`).catch(() => appAlert(t('error'), phone, undefined, { variant: 'warning' }));
    }
  };

  const openSafetyEscalation = () => {
    setMidTripCancelMode('safety');
    setShowMidTripCancelModal(true);
  };

  // Escrow terms (used by the awaiting-payment card and the status hero countdown)
  const terms = resolveEscrowTerms(booking.rateCardSnapshot);
  const depositBreakdown = resolveBookingDepositBreakdown(booking);
  const depositAmt = effectivePricing.depositTotal || depositBreakdown.totalDeposit;
  const feeAmt = effectivePricing.platformFee || depositBreakdown.platformFee;
  const driverShare = effectivePricing.driverDepositAdvance || depositBreakdown.driverSettlementAdvance;
  const collectRemaining = effectivePricing.remainingDirectBalance;
  const expiresMs = booking.paymentDeadlineAt ? Date.parse(booking.paymentDeadlineAt) : NaN;
  const minsLeft = !isNaN(expiresMs)
    ? Math.max(0, Math.ceil((expiresMs - nowTick) / 60000))
    : terms.paymentWindowMinutes;
  // The booking refuses a payment after this moment, so the customer must not be able to start one.
  const payWindowClosed = expiresMs <= nowTick;
  const isCarryover = Boolean(booking.carriedOverFromBookingId);
  const isAwaitingPayment = booking.status === 'awaiting_confirmation_payment' && !isExpired;
  const startOtp = getExpectedStartTripOtp(booking);
  const tripNotStarted = !isExpired && ['requested', 'negotiating', 'awaiting_confirmation_payment', 'accepted'].includes(booking.status);
  const tripNotEnded = tripNotStarted || booking.status === 'in_progress';

  const isStartPending =
    booking.status === 'accepted' && !isExpired && booking.startConfirmation?.status === 'pending';
  const isStartSafety = booking.startConfirmation?.status === 'safety_concern';
  const isCompletionPending =
    booking.status === 'in_progress' && booking.completionConfirmation?.status === 'pending';
  const completionExtras = booking.completionConfirmation?.tollOrExtraCharges || 0;
  const startGate = canStartTripToday(booking);
  const endGate = canEndTripToday(booking);
  const canExtend = canRequestTripExtension(booking) && !isExpired;
  const hasPendingExt = booking.pendingExtension?.status === 'pending';
  const extHistory = Array.isArray(booking.extensionHistory) ? booking.extensionHistory : [];
  const isTripActive = booking.status === 'in_progress';
  const showStartVerification = isStartPending || isTripActive;
  // The selfie and handover stay open until the customer has confirmed them, then become proof.
  const showVerificationNow =
    isStartPending || (isTripActive && Boolean(booking.preTripHandover) && !booking.preTripCustomerConfirmation?.confirmed);
  const isNegotiationStage = ['requested', 'negotiating'].includes(booking.status) || isOfferPending;
  const handoverBlocksStart = Boolean(booking.preTripHandover) && !handoverChecked;
  const carSummary =
    formatCarModelWithTransmission(
      booking.carModel,
      booking.transmission ? t(booking.transmission === 'automatic' ? 'autoTransmission' : 'manualTransmission') : ''
    ) ?? (booking.vehicleType ? t(getVehicleLabelKey(booking.vehicleType)) : '');

  const backupSearchParams = buildPriorityBackupSearchParams(booking, privateTrip, MAX_REPLACEMENT_ATTEMPTS);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + theme.spacing.xl }]}
        keyboardShouldPersistTaps="handled"
      >
        <LiveSharingBanner
          bookingId={booking.id}
          ownerUid={getAuth().currentUser?.uid}
          bookingStatus={booking.status}
          onShare={() => setShowShareTrip(true)}
        />
        {/* STATUS HERO */}
        <AppCard variant="featured" padding="md" style={styles.cardGap}>
          <View style={styles.statusRow}>
            <StatusBadge status={booking.status} booking={booking} />
            <Text style={[styles.idText, { color: colors.textSecondary }]}>#{booking.id.substring(0, 8)}</Text>
          </View>
          {isAwaitingPayment && (
            <View style={[styles.countdownPill, { backgroundColor: colors.warningSoft }]}>
              <Clock size={14} color={colors.warning} />
              <Text style={[styles.countdownText, { color: colors.textPrimary }]}>
                {t('paymentWindowMinsLeft', { mins: minsLeft })}
              </Text>
            </View>
          )}
          {isExpired && (
            <View style={[styles.lifecycleNotice, { backgroundColor: colors.neutralSoft }]}>
              <Clock size={16} color={colors.neutralSoftText} />
              <Text style={[styles.lifecycleNoticeText, { color: colors.neutralSoftText }]}>
                {t('bookingExpiredNotice')}
              </Text>
            </View>
          )}
          {isOverdue && (
            <View style={[styles.lifecycleNotice, { backgroundColor: colors.warningSoft }]}>
              <Hourglass size={16} color={colors.warningSoftText} />
              <Text style={[styles.lifecycleNoticeText, { color: colors.warningSoftText }]}>
                {t('bookingOverdueNotice')}
              </Text>
            </View>
          )}

          <View style={styles.driverRow}>
            <Avatar
              name={booking.driverSummary?.name || t('driverLabel')}
              initials={booking.driverSummary?.initials}
              photoUrl={booking.driverSummary?.photoUrl}
              size={52}
            />
            <View style={styles.flex1}>
              <Text style={[styles.driverName, { color: colors.textPrimary }]} numberOfLines={1}>
                {booking.driverSummary?.name || t('driverAssignedLabel')}
              </Text>
              <View style={styles.tripTypeRow}>
                {booking.tripType === 'outstation' ? (
                  <Car size={14} color={colors.textSecondary} />
                ) : (
                  <Building2 size={14} color={colors.textSecondary} />
                )}
                <Text style={[styles.tripTypeText, { color: colors.textSecondary }]}>
                  {booking.tripType === 'outstation' ? t('outstation') : t('localWithinCity')}
                </Text>
              </View>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <InfoRow icon={CalendarDays} label={t('schedule')} value={dateSpanDisplay} />
          <InfoRow icon={Clock} label={t('startTime')} value={booking.estimatedPickupTime || booking.startTime} />
          <InfoRow
            icon={MapPin}
            label={t('bk5_routeTitle')}
            value={`${booking.pickupArea || resolvedPickup.area || booking.pickupLocation} → ${
              booking.destinationArea || resolvedDestination?.area || booking.destination || t('asDirected')
            }`}
          />
        </AppCard>

        {booking.status === 'cancelled_by_customer' && booking.cancellationPenaltyFrozen && (
          <AppCard variant="outlined" padding="md" style={[styles.cardGap, { backgroundColor: colors.warningSoft, borderColor: colors.warning }]}>
            <Text style={[styles.actionBody, { color: colors.textPrimary }]}>{t('penaltyFrozenNotice')}</Text>
          </AppCard>
        )}

        {/* DRIVER CANCELLED: PRIORITY BACKUP DRIVER */}
        {backupSearchParams && (
          <AppCard variant="elevated" padding="md" style={styles.cardGap} testID="priority-backup-card">
            <View style={styles.actionHeader}>
              <IconBadge icon={RefreshCw} tone="warning" size="md" />
              <View style={styles.flex1}>
                <Text style={[styles.actionTitle, { color: colors.textPrimary }]}>{t('backupTitle')}</Text>
                <Text style={[styles.actionBody, { color: colors.textSecondary }]}>{t('backupCancelledBody')}</Text>
              </View>
            </View>
            <PrimaryButton
              title={t('backupCta')}
              icon={RefreshCw}
              onPress={() => navigation.navigate('AvailableDrivers', { searchParams: backupSearchParams })}
              fullWidth
              testID="find-priority-backup-btn"
            />
          </AppCard>
        )}

        {/* PRIORITY PREFERRED REQUEST BANNER & ONE-TAP FALLBACK */}
        {booking.isPriorityPreferredRequest && (
          <PriorityRequestFallbackCard
            booking={booking}
            onSwitchDrivers={async () => {
              if (booking.status === 'requested' || booking.status === 'negotiating') {
                if (!actionLock.acquire()) return;
                setActionLoading(true);
                try {
                  await BookingService.updateStatus(booking.id, 'cancelled_by_customer');
                } catch {
                  // Still open, or just accepted: booking someone else now would leave two drivers.
                  appAlert(t('error'), t('failedCancelBooking'), undefined, { variant: 'danger' });
                  return;
                } finally {
                  actionLock.release();
                  setActionLoading(false);
                }
              }
              const searchParams = buildSearchParamsFromBooking(booking, privateTrip);
              if (searchParams) navigation.navigate('AvailableDrivers', { searchParams });
              else navigation.navigate('TripRequirements');
            }}
          />
        )}

        {isStartSafety && (
          <AppCard variant="outlined" padding="md" style={[styles.cardGap, { backgroundColor: colors.dangerSoft, borderColor: colors.danger }]}>
            <View style={styles.actionHeader}>
              <AlertTriangle size={22} color={colors.danger} />
              <View style={styles.flex1}>
                <Text style={[styles.actionTitle, { color: colors.danger }]}>{t('safetyConcernReportedTitle')}</Text>
                <Text style={[styles.actionBody, { color: colors.textPrimary }]}>
                  {booking.safetyConcernDetails ||
                    booking.startConfirmation?.safetyConcernDetails ||
                    t('safetyConcernReportedMessage')}
                </Text>
              </View>
            </View>
          </AppCard>
        )}

        {/* PRIMARY ACTION: PAY ESCROW */}
        {isAwaitingPayment && (
          <AppCard variant="tinted" padding="md" style={styles.cardGap}>
            <View style={styles.actionHeader}>
              <IconBadge icon={Wallet} tone="warning" size="md" />
              <View style={styles.flex1}>
                <Text style={[styles.actionTitle, { color: colors.textPrimary }]}>{t('awaitingDepositTitle')}</Text>
                <Text style={[styles.actionBody, { color: colors.textSecondary }]}>
                  {t('awaitingDepositSubtitle', { deposit: depositAmt })}
                </Text>
              </View>
            </View>

            <UpfrontPaymentBreakdown
              t={t}
              audience="customer"
              tripFare={displayTotal}
              driverSettlementAdvance={driverShare}
              platformFee={feeAmt}
              totalDeposit={depositAmt}
              balanceToDriver={collectRemaining}
              loyaltyFeeWaived={booking.platformFeeWaived === true}
              isVolumeWaiver={booking.loyaltyWaiverReason === TRAVEL_VOLUME_WAIVER_REASON}
            />

            {payWindowClosed ? (
              <View style={[styles.lifecycleNotice, { backgroundColor: colors.warningSoft }]} testID="pay-window-closed">
                <Clock size={16} color={colors.warningSoftText} />
                <Text style={[styles.lifecycleNoticeText, { color: colors.warningSoftText }]}>{t('s3PayWindowClosed')}</Text>
              </View>
            ) : null}

            <TouchableOpacity
              style={styles.policyRow}
              onPress={() => setPolicyAccepted(v => !v)}
              activeOpacity={0.8}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: policyAccepted }}
            >
              {policyAccepted ? (
                <CheckSquare size={20} color={colors.primary} />
              ) : (
                <Square size={20} color={colors.textSecondary} />
              )}
              <Text style={[styles.policyText, { color: colors.textSecondary }]}>
                {t('depositPolicyDisclosure', {
                  hours: terms.freeCancellationHours,
                  graceMins: terms.sameDayGraceMinutes,
                  deposit: depositAmt,
                  driverShare,
                  fee: feeAmt,
                })}
              </Text>
            </TouchableOpacity>

            <PrimaryButton
              title={
                isCarryover
                  ? t('confirmWithCreditBtn', { amount: depositAmt })
                  : t('payDepositTestModeBtn', { amount: depositAmt })
              }
              icon={Shield}
              onPress={isCarryover ? handleConfirmCarryoverCredit : () => setShowRazorpayModal(true)}
              disabled={!policyAccepted || actionLoading || payWindowClosed}
              loading={actionLoading}
              fullWidth
            />
          </AppCard>
        )}

        {/* START-TRIP HANDOVER PIN (customer only, never shown to the driver) */}
        {shouldShowCustomerStartOtp(booking) && (
          <AppCard variant="elevated" padding="md" style={styles.cardGap} testID="customer-start-otp-card">
            <View style={styles.actionHeader}>
              <IconBadge icon={KeyRound} tone="primary" size="md" />
              <View style={styles.flex1}>
                <Text style={[styles.actionTitle, { color: colors.textPrimary }]}>{t('handover_otpTitle')}</Text>
                <Text style={[styles.actionBody, { color: colors.textSecondary }]}>{t('handover_otpGuidance')}</Text>
              </View>
            </View>
            <View style={styles.otpRow} accessible accessibilityLabel={`${t('handover_otpTitle')}: ${startOtp.split('').join(' ')}`}>
              {startOtp.split('').map((digit, i) => (
                <View key={i} style={[styles.otpTile, { backgroundColor: colors.primarySoft }]}>
                  <Text style={[styles.otpDigit, { color: colors.primarySoftText }]}>{digit}</Text>
                </View>
              ))}
            </View>
            <Text style={[styles.otpNote, { color: colors.textSecondary }]}>{t('handover_otpNeverShare')}</Text>
          </AppCard>
        )}

        {/* DRIVER IDENTITY & PRE-TRIP HANDOVER: open while the customer still has to check them */}
        {showVerificationNow && booking.driverStartSelfie && (
          <DriverIdentityVerifyCard
            driverName={booking.driverSummary?.name || t('driverLabel')}
            profilePhotoUrl={booking.driverSummary?.photoUrl}
            isVerified={booking.driverSummary?.verificationStatus === 'verified'}
            selfie={booking.driverStartSelfie}
            style={styles.cardGap}
          />
        )}
        {showVerificationNow && booking.preTripHandover && (
          <PreTripHandoverGateCard
            handover={booking.preTripHandover}
            confirmation={booking.preTripCustomerConfirmation}
            tripStarted={isTripActive}
            checked={handoverChecked}
            onToggleChecked={() => setHandoverChecked(v => !v)}
            onConfirm={handleLockHandover}
            loading={actionLoading}
            style={styles.cardGap}
          />
        )}

        {/* PRIMARY ACTION: CONFIRM TRIP START */}
        {isStartPending && (
          <AppCard variant="tinted" padding="md" style={styles.cardGap}>
            <View style={styles.actionHeader}>
              <IconBadge icon={Flag} tone="primary" size="md" />
              <View style={styles.flex1}>
                <Text style={[styles.actionTitle, { color: colors.textPrimary }]}>{t('driverHasArrivedTitle')}</Text>
                <Text style={[styles.actionBody, { color: colors.textSecondary }]}>{t('driverStartPrompt')}</Text>
              </View>
            </View>
            {!startGate.allowed && (
              <View style={[styles.lifecycleNotice, { backgroundColor: colors.infoSoft }]}>
                <Clock size={16} color={colors.infoSoftText} />
                <Text style={[styles.lifecycleNoticeText, { color: colors.infoSoftText }]}>
                  {t('gateStartOnlyOnDate', { date: startGate.startDateDisplay || booking.date })}
                </Text>
              </View>
            )}
            {startGate.allowed && handoverBlocksStart && (
              <Text style={[styles.noteText, { color: colors.textSecondary }]}>{t('ptGateStartHint')}</Text>
            )}
            <PrimaryButton
              title={t('confirmAndStartTrip')}
              icon={CheckCircle2}
              onPress={handleConfirmTripStart}
              disabled={actionLoading || !startGate.allowed || handoverBlocksStart}
              loading={actionLoading}
              fullWidth
            />
            <PrimaryButton
              title={t('reportSafetyConcernBtn')}
              icon={ShieldAlert}
              variant="outline"
              onPress={handleSafetyConcern}
              disabled={actionLoading}
              fullWidth
              style={styles.secondaryBtn}
            />
          </AppCard>
        )}

        {/* EARLY END BANNER */}
        {booking.status === 'in_progress' && booking.midTripCancelRequest?.status === 'pending' && (
          <AppCard variant="outlined" padding="md" style={[styles.cardGap, { backgroundColor: colors.warningSoft, borderColor: colors.warning }]}>
            <View style={styles.actionHeader}>
              <AlertTriangle size={20} color={colors.warning} />
              <View style={styles.flex1}>
                <Text style={[styles.actionTitle, { color: colors.textPrimary }]}>{t('earlyEndRequestedBannerTitle')}</Text>
                <Text style={[styles.actionBody, { color: colors.textPrimary }]}>{t('earlyEndRequestedCustomerDesc')}</Text>
                {booking.midTripCancelRequest?.reason ? (
                  <Text style={[styles.noteText, { color: colors.textSecondary }]}>"{booking.midTripCancelRequest.reason}"</Text>
                ) : null}
              </View>
            </View>
          </AppCard>
        )}

        {/* LATE-NIGHT / OVERTIME SAFETY CHECK-IN */}
        {booking.status === 'in_progress' && (
          <View style={styles.cardGap}>
            <SafetyCheckInBanner
              bookingId={booking.id}
              status={booking.status}
              expectedEndTime={getExpectedTripEndTime(booking)}
              onOpenSos={() => setShowSos(true)}
            />
          </View>
        )}

        {/* Feature 6: Two-Sided Post-Trip Car Handover Sign-Off (when submitted by driver) */}
        {booking.postTripHandover && (
          <PostTripSignOffCard
            handover={booking.postTripHandover}
            preTripHandover={booking.preTripHandover}
            role="customer"
            canCustomerAct={isCompletionPending}
            actionBlockedReason={
              hasPendingExt
                ? t('extBlockConfirmCompletionCust')
                : !endGate.allowed
                ? endGate.isMultiDay
                  ? t('gateEndMultiDayOnOrAfter', { date: endGate.effectiveEndDateDisplay })
                  : t('gateEndNotBeforeStart', { date: endGate.effectiveEndDateDisplay })
                : null
            }
            submitting={actionLoading}
            onConfirmOk={() => handleConfirmTripCompletion({ status: 'confirmed_ok' })}
            onReportIssue={(note, photoUri) =>
              handleConfirmTripCompletion({ status: 'issue_reported', note, photoUri })
            }
            style={styles.cardGap}
          />
        )}

        {/* PRIMARY ACTION: CONFIRM COMPLETION (legacy trips without postTripHandover) */}
        {isCompletionPending && !booking.postTripHandover && (
          <AppCard variant="tinted" padding="md" style={styles.cardGap}>
            <View style={styles.actionHeader}>
              <IconBadge icon={CheckCircle2} tone="success" size="md" />
              <View style={styles.flex1}>
                <Text style={[styles.actionTitle, { color: colors.textPrimary }]}>{t('driverCompletedTitle')}</Text>
                <Text style={[styles.actionBody, { color: colors.textSecondary }]}>{t('driverCompletePrompt')}</Text>
              </View>
            </View>

            {booking.completionConfirmation?.odometerReading !== undefined && (
              <MoneyRow
                label={t('reportedOdometerLabel')}
                value={`${booking.completionConfirmation.odometerReading} km`}
              />
            )}
            {completionExtras > 0 && (
              <MoneyRow label={t('reportedTollsExtrasLabel')} value={formatCurrency(completionExtras)} />
            )}
            {booking.completionConfirmation?.notes ? (
              <Text style={[styles.noteText, { color: colors.textSecondary }]}>
                {t('completionNoteDisplayLabel')}: "{booking.completionConfirmation.notes}"
              </Text>
            ) : null}

            <View style={[styles.moneyBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.moneyBoxTitle, { color: colors.textPrimary }]}>{t('finalPayableSummaryTitle')}</Text>
              <MoneyRow label={t('agreedBookingTotalLabel')} value={formatCurrency(displayTotal)} />
              <MoneyRow label={t('reportedTollsExtrasLabel')} value={formatCurrency(completionExtras)} />
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <MoneyRow label={t('finalPayableTotalLabel')} value={formatCurrency(displayTotal + completionExtras)} strong />
            </View>

            {hasPendingExt && (
              <View style={[styles.lifecycleNotice, { backgroundColor: colors.warningSoft }]}>
                <AlertTriangle size={16} color={colors.warningSoftText} />
                <Text style={[styles.lifecycleNoticeText, { color: colors.warningSoftText }]}>
                  {t('extBlockConfirmCompletionCust')}
                </Text>
              </View>
            )}
            {!endGate.allowed && (
              <View style={[styles.lifecycleNotice, { backgroundColor: colors.infoSoft }]}>
                <Clock size={16} color={colors.infoSoftText} />
                <Text style={[styles.lifecycleNoticeText, { color: colors.infoSoftText }]}>
                  {endGate.isMultiDay
                    ? t('gateEndMultiDayOnOrAfter', { date: endGate.effectiveEndDateDisplay })
                    : t('gateEndNotBeforeStart', { date: endGate.effectiveEndDateDisplay })}
                </Text>
              </View>
            )}
            <PrimaryButton
              title={t('confirmTripCompleted')}
              icon={CheckCircle2}
              onPress={() => handleConfirmTripCompletion()}
              disabled={actionLoading || !endGate.allowed || hasPendingExt}
              loading={actionLoading}
              fullWidth
            />
          </AppCard>
        )}

        {/* NEGOTIATION: the offer on the table and the chat to answer it */}
        {isNegotiationStage && (
          <AppCard variant="elevated" padding="md" style={styles.cardGap}>
            <View style={styles.priceHeader}>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                {booking.agreedPrice ? t('agreedPrice') : t('indicativePrice')}
              </Text>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{formatCurrency(displayTotal)}</Text>
            </View>
            {isOfferPending && currentOffer && (
              <View style={[styles.offerBox, { backgroundColor: colors.infoSoft }]}>
                <Text style={[styles.offerTitle, { color: colors.infoSoftText }]}>
                  {getBookingFixedAddonsTotal(booking) > 0
                    ? `${t('pendingWageOffer')}: ${formatCurrency(currentOffer.amount)} (${t('estimatedTotalWithAllowances', {
                        total: formatCurrency(computeNegotiatedBookingTotal(booking, currentOffer.amount)),
                      })})`
                    : `${t('pendingOffer')}: ${formatCurrency(currentOffer.amount)}`}
                </Text>
                <Text style={[styles.offerSub, { color: colors.infoSoftText }]}>
                  {t('pendingOfferBy', { name: currentOffer.proposedBy === 'customer' ? t('you') : t('driverLabel') })}
                  {currentOffer.note ? ` • "${currentOffer.note}"` : ''}
                </Text>
              </View>
            )}

            <PrimaryButton
              title={isOfferPending ? t('respondToOffer') : t(getChatEntryLabelKey(chatStatus))}
              icon={chatMode === 'negotiate' ? MessageSquare : MessageCircle}
              variant="secondary"
              onPress={() => setShowChat(true)}
              fullWidth
              style={styles.secondaryBtn}
            />
          </AppCard>
        )}

        {/* COMPLETED: locked receipt, then the review */}
        {booking.status === 'completed' && (
          <LiveTripMeterCard booking={booking} role="customer" style={styles.cardGap} />
        )}

        {/* COMPLETED: REVIEW, PREFERRED HEART & BLIND REVEAL */}
        {booking.status === 'completed' && (
          <View style={[styles.cardGap, { gap: theme.spacing.sm }]}>
            {booking.driverId ? (
              <BookingDetailsPreferredRow driverId={booking.driverId} />
            ) : null}
            <BookingDetailsBlindPill key={String(hasReviewed)} booking={booking} role="customer" />
            {isTripEligibleForReviewAndReputation(booking) && hasReviewed === false ? (
              <PrimaryButton
                title={t('writeReview')}
                icon={Star}
                onPress={handleWriteReview}
                fullWidth
              />
            ) : null}
          </View>
        )}

        {/* MUTUAL TRIP EXTENSION */}
        <View
          onLayout={(e) => {
            extensionY.current = e.nativeEvent.layout.y;
          }}
        />
        {hasPendingExt && booking.pendingExtension && (
          <AppCard variant="outlined" padding="md" style={[styles.cardGap, { borderColor: colors.warning, backgroundColor: colors.warningSoft }]}>
            <View style={styles.actionHeader}>
              <IconBadge icon={CalendarPlus} tone="warning" size="sm" />
              <View style={styles.flex1}>
                <Text style={[styles.actionTitle, { color: colors.warningSoftText }]}>{t('extPendingCustomerTitle')}</Text>
                <Text style={[styles.actionBody, { color: colors.warningSoftText }]}>
                  {t('extPendingCustomerDesc', {
                    date: formatIsoToDisplay(booking.pendingExtension.newEndDate),
                    days: booking.pendingExtension.addedDays,
                    amount: formatCurrency(booking.pendingExtension.proposedExtraAmount),
                  })}
                </Text>
                {booking.completionConfirmation?.status === 'pending' && (
                  <Text style={[styles.actionBody, { color: colors.warningSoftText, fontWeight: '600', marginTop: 4 }]}>
                    {t('extCancelsCompletionBanner', { date: formatIsoToDisplay(booking.pendingExtension.newEndDate) })}
                  </Text>
                )}
              </View>
            </View>
            <MoneyRow label={t('extNewTotalLabel')} value={formatCurrency(booking.pendingExtension.proposedTotalAmount)} strong />
            <MoneyRow label={t('extNewBalanceLabel')} value={formatCurrency(booking.pendingExtension.newBalanceDue)} />
            <PrimaryButton
              title={t('extWithdrawBtn')}
              variant="outline"
              onPress={handleWithdrawExtension}
              disabled={actionLoading}
              fullWidth
              style={styles.secondaryBtn}
            />
          </AppCard>
        )}

        {/* ACTION TILES (while negotiating, the chat card above is the only action) */}
        {!isNegotiationStage && (
          <View style={[styles.tilesRow, styles.cardGap]}>
            <QuickTile icon={MessageCircle} label={t(chatMode === 'coordinate' ? 'chatTripChat' : 'bk5_tileChat')} onPress={() => setShowChat(true)} />
            {isContactUnlocked && <QuickTile icon={Phone} label={t('bk5_tileCall')} onPress={callDriver} />}
            {hasMapsTarget && <QuickTile icon={Navigation} label={t('bk5_tileMaps')} onPress={openMaps} />}
            {canShareLiveTrip && (
              <QuickTile icon={Share2} label={t('safety_shareLiveTrip')} onPress={() => setShowShareTrip(true)} />
            )}
            {canExtend && (
              <QuickTile icon={CalendarPlus} label={t('extOpenBtn')} onPress={() => setShowExtensionModal(true)} />
            )}
            {canShareLiveTrip && (
              <QuickTile icon={ShieldAlert} label={t('sos_tile')} onPress={() => setShowSos(true)} tone="danger" />
            )}
          </View>
        )}

        {/* IN PROGRESS: share, arrival check-in and the live meter */}
        {isTripActive && emergencyContact !== undefined && (
          <EmergencyShareCard
            contact={emergencyContact}
            bookingId={booking.id}
            ownerUid={getAuth().currentUser?.uid}
            customerName={booking.customerName}
            driverName={booking.driverSummary?.name || t('driverLabel')}
            carSummary={carSummary}
            carRegistrationNumber={booking.carRegistrationNumber}
            tripStartedAt={resolveTripStartedAt(booking)}
            pickup={resolvedPickup?.address || booking.pickupLocation}
            destination={resolvedDestination?.address || booking.destination}
            onAddContact={() => navigation.navigate('CustomerSafety')}
            style={styles.cardGap}
          />
        )}
        {booking.status === 'in_progress' && (
          <LiveTripMeterCard booking={booking} role="customer" style={styles.cardGap} />
        )}

        {/* DRIVER SAFE-ARRIVAL CHECK-IN */}
        <SafeArrivalCard booking={booking} style={styles.cardGap} />

        {/* Feature 4: Guardian Mode & Unaccompanied Car Drop Booker Panel (with Drop-Off OTP & WhatsApp sharing) */}
        {booking.bookingMode && booking.bookingMode !== 'self' && (
          <AppCard variant="outlined" padding="md" style={styles.cardGap}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary, marginBottom: 4 }]}>
              {booking.bookingMode === 'guardian'
                ? t('modeGuardianBadgeTitle')
                : t('modeCarDropBadgeTitle')}
            </Text>
            {booking.bookingMode === 'guardian' && booking.guardianDetails ? (
              <View style={{ gap: 6 }}>
                <Text style={[styles.actionBody, { color: colors.textSecondary }]}>
                  {`${booking.guardianDetails.passengerName} · ${booking.guardianDetails.passengerPhone}`}
                </Text>
                {tripNotStarted ? (
                  <PrimaryButton
                    title={t('modeShareStartOtpWaBtn')}
                    variant="outline"
                    size="sm"
                    onPress={() => {
                      const msg = buildWhatsAppShareText({
                        mode: 'guardian',
                        driverName: booking.driverSummary?.name,
                        startOtp,
                        pickup: booking.pickupArea || booking.pickupLocation,
                        destination: booking.destinationArea || booking.destination,
                      });
                      Linking.openURL(buildWhatsAppDeepLink(booking.guardianDetails?.passengerPhone, msg)).catch(() => {});
                    }}
                  />
                ) : null}
              </View>
            ) : null}
            {booking.bookingMode === 'car_drop' && booking.carDropDetails ? (
              <View style={{ gap: 6 }}>
                <Text style={[styles.actionBody, { color: colors.textSecondary }]}>
                  {booking.carDropDetails.dropoffHandoverType === 'receiver'
                    ? t('modeCarDropReceiverSummary', { name: booking.carDropDetails.receiverName || '' })
                    : t('modeCarDropParkSummary', { note: booking.carDropDetails.parkingInstructions || '' })}
                </Text>
                {booking.carDropDetails.dropoffHandoverType === 'receiver' && booking.dropoffOtp ? (
                  <View style={{ backgroundColor: colors.primarySoft, padding: theme.spacing.sm, borderRadius: theme.radii.md, alignItems: 'center' }}>
                    <Text style={{ ...theme.typography.micro, fontWeight: '700', color: colors.primarySoftText }}>
                      {t('modeDropoffOtpBookerLabel')}
                    </Text>
                    <Text style={{ ...theme.typography.heading, letterSpacing: 6, color: colors.primarySoftText, marginTop: 2 }}>
                      {booking.dropoffOtp}
                    </Text>
                  </View>
                ) : null}
                {booking.carDropDetails.dropoffHandoverType === 'receiver' && tripNotEnded ? (
                  <PrimaryButton
                    title={t('modeShareDropoffWaBtn')}
                    variant="outline"
                    size="sm"
                    onPress={() => {
                      const msg = buildWhatsAppShareText({
                        mode: 'car_drop',
                        driverName: booking.driverSummary?.name,
                        dropoffOtp: booking.dropoffOtp,
                        pickup: booking.pickupArea || booking.pickupLocation,
                        destination: booking.destinationArea || booking.destination,
                      });
                      Linking.openURL(buildWhatsAppDeepLink(booking.carDropDetails?.receiverPhone, msg)).catch(() => {});
                    }}
                  />
                ) : null}
                {booking.status === 'in_progress' ? (
                  <PrimaryButton
                    title={t('modeAutoGpsShareBtn')}
                    size="sm"
                    onPress={() => setShowShareTrip(true)}
                  />
                ) : null}
              </View>
            ) : null}
          </AppCard>
        )}

        {canUseCarHandover && booking.status !== 'completed' && (
          <CarHandoverRow record={handoverRecord} onPress={() => setShowHandover(true)} style={styles.cardGap} />
        )}

        {/* Once confirmed, the same selfie and handover photos stay available as proof */}
        {showStartVerification && !showVerificationNow && (booking.driverStartSelfie || booking.preTripHandover) && (
          <CollapsibleCard title={t('bdHandoverProof')} icon={BadgeCheck} tone="success" style={styles.cardGap} testID="details-handover-proof">
            {booking.driverStartSelfie && (
              <DriverIdentityVerifyCard
                driverName={booking.driverSummary?.name || t('driverLabel')}
                profilePhotoUrl={booking.driverSummary?.photoUrl}
                isVerified={booking.driverSummary?.verificationStatus === 'verified'}
                selfie={booking.driverStartSelfie}
                style={styles.cardGap}
              />
            )}
            {booking.preTripHandover && (
              <PreTripHandoverGateCard
                handover={booking.preTripHandover}
                confirmation={booking.preTripCustomerConfirmation}
                tripStarted={isTripActive}
                checked={handoverChecked}
                onToggleChecked={() => setHandoverChecked(v => !v)}
                onConfirm={handleLockHandover}
                loading={actionLoading}
                style={styles.cardGap}
              />
            )}
          </CollapsibleCard>
        )}

        {/* TRIP DETAILS */}
        <CollapsibleCard
          title={t('bdTripDetails')}
          summary={[booking.carRegistrationNumber, carSummary].filter(Boolean).join(' · ') || undefined}
          icon={MapPin}
          style={styles.cardGap}
          testID="details-trip"
        >
          <View style={styles.routeRow}>
            <View style={[styles.routeDot, { backgroundColor: colors.success }]} />
            <View style={styles.flex1}>
              <Text style={[styles.routeLabel, { color: colors.textSecondary }]}>{t('pickupLocation')}</Text>
              <Text style={[styles.routeValue, { color: colors.textPrimary }]}>
                {resolvedPickup?.address || resolvedPickup?.area || booking.pickupLocation}
              </Text>
            </View>
          </View>
          {resolvedStops.map((stop, idx) => (
            <View key={`stop-${idx}`} style={styles.routeRow}>
              <View style={[styles.routeDot, { backgroundColor: colors.warning }]} />
              <View style={styles.flex1}>
                <Text style={[styles.routeLabel, { color: colors.textSecondary }]}>
                  {t('intermediateStopLabel', { index: idx + 1 })}
                </Text>
                <Text style={[styles.routeValue, { color: colors.textPrimary }]}>{stop.address || stop.area}</Text>
              </View>
            </View>
          ))}
          <View style={styles.routeRow}>
            <View style={[styles.routeDot, { backgroundColor: colors.danger }]} />
            <View style={styles.flex1}>
              <Text style={[styles.routeLabel, { color: colors.textSecondary }]}>{t('destinationLocation')}</Text>
              <Text style={[styles.routeValue, { color: colors.textPrimary }]}>
                {resolvedDestination?.address || t('asDirected')}
              </Text>
            </View>
          </View>

          {hasAnyCoords && (
            <View style={[styles.mapWrap, { borderColor: colors.border }]}>
              <TripMapView
                pickupLocation={resolvedPickup}
                stops={resolvedStops}
                destinationLocation={resolvedDestination}
                showRadiusCircle={false}
                height={210}
              />
            </View>
          )}

          {hasMapsTarget && (
            <TouchableOpacity
              style={[styles.mapsLink, { backgroundColor: colors.surfaceSunken }]}
              onPress={openMaps}
              activeOpacity={0.8}
              accessibilityRole="link"
            >
              <Navigation size={16} color={colors.primary} />
              <Text style={[styles.mapsLinkText, { color: colors.primary }]}>{t('openInGoogleMaps')}</Text>
              <Text style={[styles.mapsLinkSub, { color: colors.textSecondary }]}>
                {t('pickupLocation')}
              </Text>
            </TouchableOpacity>
          )}

          {isContactUnlocked && (
            <View style={[styles.contactRow, { borderColor: colors.border }]}>
              <Phone size={16} color={colors.textSecondary} />
              <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('driverContact')}</Text>
              <Text style={[styles.contactValue, { color: colors.textPrimary }]}>{booking.driverSummary?.phone}</Text>
            </View>
          )}
          {showContactExpiryNote && (
            <Text style={[styles.privacyNote, { color: colors.textSecondary }]}>
              {t('contactPrivacy_expiresIn', { hours: contactPrivacy.hoursRemaining ?? 0 })}
            </Text>
          )}
          {showContactHiddenPill && (
            <View style={[styles.contactRow, { borderColor: colors.border }]}>
              <View style={[styles.smallPill, styles.privacyPill, { backgroundColor: colors.surfaceSunken }]}>
                <Lock size={12} color={colors.textSecondary} />
                <Text style={[styles.smallPillText, { color: colors.textSecondary }]}>{t('contactPrivacy_hidden')}</Text>
              </View>
            </View>
          )}
          {booking.estimatedReturnTime ? (
            <InfoRow icon={Hourglass} label={t('estimatedReturnTime')} value={booking.estimatedReturnTime} />
          ) : null}
          {booking.tripDirection ? (
            <InfoRow
              icon={RefreshCw}
              label={t('tripDirectionLabel')}
              value={booking.tripDirection === 'one_way' ? t('oneWayOption') : t('roundTripOption')}
            />
          ) : null}
          {booking.vehicleType ? (
            <InfoRow
              icon={Car}
              label={t('vehicleTypeLabel')}
              value={
                formatCarModelWithTransmission(booking.carModel, booking.transmission ? (booking.transmission === 'automatic' ? t('autoTransmission') : t('manualTransmission')) : '') ??
                `${t(getVehicleLabelKey(booking.vehicleType))}${
                  booking.transmission
                    ? ` (${booking.transmission ==='automatic' ? t('autoTransmission') : t('manualTransmission')})`
                    : ''
                }`
              }
            />
          ) : null}
          {booking.carRegistrationNumber ? (
            <InfoRow icon={Car} label={t('carNumberLabel')} value={booking.carRegistrationNumber} />
          ) : null}
          {booking.distanceKm ? (
            <InfoRow icon={MapPin} label={t('roadDistanceLabel')} value={`${booking.distanceKm} km`} />
          ) : null}
          {booking.foodArrangement === 'provided_by_customer' ? (
            <InfoRow icon={CheckCircle2} label={t('foodArrangement')} value={t('foodIncludedZero')} valueColor={colors.success} />
          ) : (booking.foodAllowanceAmount ?? 0) > 0 ? (
            <InfoRow
              icon={Wallet}
              label={t('foodAllowance')}
              value={`₹${booking.foodAllowanceAmount}${
                (booking.daysCount ?? 1) > 1 ? ` ${t('daysBracket', { count: booking.daysCount ?? 1 })}` : ''
              }`}
            />
          ) : null}
          {booking.haltAgreement && (
            <OutstationHaltCard
              mode="readonly"
              agreement={booking.haltAgreement}
              isMultiDay={Boolean(booking.isMultiDay || (booking.daysCount ?? 1) > 1)}
              locked={isHaltAgreementLocked(booking)}
              foodAllowancePerDay={booking.rateCardSnapshot?.foodAllowancePerDay}
              style={styles.nestedCard}
            />
          )}
          {booking.status === 'completed' && (
            <CarHandoverRow record={handoverRecord} onPress={() => setShowHandover(true)} style={styles.nestedCard} />
          )}
        </CollapsibleCard>

        {/* FARE AND PAYMENT */}
        <CollapsibleCard
          title={t('bdFarePayment')}
          summary={booking.agreedPrice ? t('agreedPrice') : t('indicativePrice')}
          value={formatCurrency(displayTotal)}
          icon={Wallet}
          style={styles.cardGap}
          testID="details-fare"
        >
          <Text style={[styles.actionBody, { color: colors.textSecondary }]}>
            {booking.agreedPrice ? t('agreedPriceSummaryDesc') : t('indicativePriceSummaryDesc')}
          </Text>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <FareBreakdownRows
            t={t}
            colors={{
              textPrimary: colors.textPrimary,
              textSecondary: colors.textSecondary,
              primary: colors.primary,
              border: colors.border,
            }}
            baseDriverWage={booking.baseDriverWage}
            agreedDriverWage={booking.agreedDriverWage}
            vehicleType={booking.vehicleType}
            vehicleMultiplier={booking.vehicleType ? getVehicleMultiplier(booking.vehicleType, booking.rateCardSnapshot) : undefined}
            overtimeHours={booking.overtimeHours}
            overtimeAmount={booking.overtimeAmount}
            extraHourRate={booking.rateCardSnapshot?.extraHourRate}
            nightCount={booking.nightCount}
            nightAllowanceAmount={booking.nightAllowanceAmount}
            returnTransitAmount={booking.returnTransitAmount}
            distanceSurchargeAmount={booking.distanceSurchargeAmount}
            foodArrangement={booking.foodArrangement}
            foodAllowanceAmount={booking.foodAllowanceAmount}
            extensionExtraAmount={effectivePricing.extensionExtraTotal}
            extensionAddedDays={effectivePricing.extensionAddedDays}
          />
          {booking.escrowStatus && !isAwaitingPayment && (booking.confirmationDepositAmount ?? 0) > 0 && (
            <AppCard variant="outlined" padding="md" style={styles.nestedCard}>
              <View style={styles.actionHeader}>
                <IconBadge icon={Shield} tone="success" size="sm" />
                <Text style={[styles.sectionTitle, styles.flex1, { color: colors.textPrimary }]}>{t('escrowSummaryTitle')}</Text>
              </View>
              <MoneyRow label={t('escrowStatusLabel')} value={t(`s1Escrow_${booking.escrowStatus}`)} />
              <MoneyRow label={t('driverSettlementAdvanceLabel')} value={formatCurrency(driverShare)} />
              <MoneyRow label={t('platformConvenienceFeeLabel')} value={formatCurrency(feeAmt)} />
              <MoneyRow label={t('totalPaidUpfrontLabel')} value={formatCurrency(depositAmt)} strong />
              {booking.refundAmount !== undefined && booking.refundAmount !== null ? (
                <Text style={[styles.actionBody, { color: colors.textSecondary }]}>
                  {t('escrowRefundAmountLine', { amount: booking.refundAmount })}
                </Text>
              ) : null}
              {booking.creditCarryoverEligible && booking.status === 'cancelled_by_driver' ? (
                <Text style={[styles.actionBody, { color: colors.successSoftText, backgroundColor: colors.successSoft }, styles.notePill]}>
                  {t('escrowCarryoverEligibleNote', { amount: depositAmt })}
                </Text>
              ) : null}
            </AppCard>
          )}
          {extHistory.length > 0 && (
            <AppCard variant="outlined" padding="md" style={styles.nestedCard}>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('extHistoryTitle')}</Text>
              {extHistory.map((h, idx) => (
                <MoneyRow
                  key={`ext-hist-${idx}`}
                  label={t('extHistoryRow', {
                    from: formatIsoToDisplay(h.previousEndDate),
                    to: formatIsoToDisplay(h.newEndDate),
                    days: h.addedDays,
                  })}
                  value={`+${formatCurrency(h.addedAmount)}`}
                />
              ))}
            </AppCard>
          )}
        </CollapsibleCard>

        {/* CANCEL, END EARLY OR REPORT */}
        <CollapsibleCard
          title={t(isCustomerCancellable || isTripActive ? 'bdHelp' : 'bdHelpOnly')}
          icon={LifeBuoy}
          tone="neutral"
          style={styles.cardGap}
          testID="details-help"
        >
          {booking.status === 'accepted' ? (
            <Text style={[styles.noteText, { color: colors.textSecondary }]}>{t('backupAssurance')}</Text>
          ) : null}
          {isCustomerCancellable && (
            <>
              <Text style={[styles.actionBody, { color: colors.textSecondary }]}>{t('cancelBookingHint')}</Text>
              <PrimaryButton
                title={t('cancelBooking')}
                icon={XCircle}
                variant="danger"
                onPress={handleCustomerCancel}
                disabled={actionLoading}
                fullWidth
                style={styles.secondaryBtn}
              />
            </>
          )}
          {isTripActive && (
            <>
              <Text style={[styles.actionBody, { color: colors.textSecondary }]}>{t('midTripCancelSubtitle')}</Text>
              <PrimaryButton
                title={t('cancelEndTripEarlyBtn')}
                icon={AlertTriangle}
                variant="outline"
                onPress={() => {
                  setMidTripCancelMode(booking.midTripCancelRequest?.status === 'pending' ? 'safety' : 'routine');
                  setShowMidTripCancelModal(true);
                }}
                disabled={actionLoading}
                fullWidth
                style={styles.secondaryBtn}
              />
              <PrimaryButton
                title={t('safetyEscalationOption')}
                icon={ShieldAlert}
                variant="danger"
                onPress={openSafetyEscalation}
                disabled={actionLoading}
                fullWidth
                style={styles.secondaryBtn}
              />
            </>
          )}
          <PrimaryButton title={t('reportUser')} icon={UserX} variant="ghost" onPress={handleReport} fullWidth />
        </CollapsibleCard>

        {isActiveBooking(booking) && <InAppProtectionNote compact style={styles.cardGap} />}
      </ScrollView>

      <BookingChatModal
        visible={showChat}
        onClose={() => setShowChat(false)}
        booking={booking}
        currentUserRole="customer"
        currentUserName={t('customerLabel')}
        onOpenTripControls={() => {
          setShowChat(false);
          scrollRef.current?.scrollTo({ y: extensionY.current, animated: true });
        }}
      />

      {canShareLiveTrip && (
        <ShareTripSafetySheet
          visible={showShareTrip}
          onClose={() => setShowShareTrip(false)}
          bookingId={booking.id}
          ownerUid={getAuth().currentUser?.uid}
          senderRole="customer"
          senderName={booking.customerName}
          counterpartyName={booking.driverSummary?.name}
          pickup={resolvedPickup?.address || booking.pickupLocation}
          destination={resolvedDestination?.address || booking.destination}
          date={booking.date}
          time={booking.startTime}
          statusLabel={booking.status === 'in_progress' ? t('status_in_progress') : t('status_accepted')}
        />
      )}

      {canUseCarHandover && (
        <CarHandoverModal
          visible={showHandover}
          onClose={() => setShowHandover(false)}
          bookingId={booking.id}
          onSaved={setHandoverRecord}
          submittedHandover={booking.preTripHandover}
        />
      )}

      {canShareLiveTrip && (
        <SosPanicModal
          visible={showSos}
          onClose={() => setShowSos(false)}
          role="customer"
          senderName={booking.customerName}
          counterpartyName={booking.driverSummary?.name}
          counterpartyPhone={booking.driverSummary?.phone}
          counterpartyId={booking.driverId}
          bookingId={booking.id}
          pickup={resolvedPickup?.address || booking.pickupLocation}
          destination={resolvedDestination?.address || booking.destination}
        />
      )}

      <TripExtensionModal
        visible={showExtensionModal}
        onClose={() => setShowExtensionModal(false)}
        booking={booking}
        submitting={actionLoading}
        onSubmit={handleRequestExtension}
      />

      <RazorpayCheckoutModal
        visible={showRazorpayModal}
        amountInr={depositAmt}
        bookingId={booking.id}
        customerName={booking.customerName}
        onSuccess={handleRazorpaySuccess}
        onDismiss={() => setShowRazorpayModal(false)}
        onError={(msg: string) => {
          setShowRazorpayModal(false);
          appAlert(t('error'), msg, undefined, { variant: 'danger' });
        }}
      />

      {/* MID-TRIP CANCEL SHEET */}
      <BottomSheetModal
        visible={showMidTripCancelModal}
        onClose={() => setShowMidTripCancelModal(false)}
        title={t('midTripCancelTitle')}
        subtitle={t('midTripCancelSubtitle')}
      >
        <SheetScrollView>
        <TouchableOpacity
          style={[
            styles.modeCard,
            {
              borderColor: midTripCancelMode === 'routine' ? colors.primary : colors.border,
              backgroundColor: midTripCancelMode === 'routine' ? colors.primarySoft : colors.surface,
            },
          ]}
          onPress={() => setMidTripCancelMode('routine')}
          activeOpacity={0.8}
          accessibilityRole="radio"
          accessibilityState={{ selected: midTripCancelMode === 'routine' }}
        >
          <Clock size={20} color={midTripCancelMode === 'routine' ? colors.primarySoftText : colors.textSecondary} />
          <View style={styles.flex1}>
            <Text style={[styles.modeTitle, { color: midTripCancelMode === 'routine' ? colors.primarySoftText : colors.textPrimary }]}>
              {t('routineEarlyEndOption')}
            </Text>
            <Text style={[styles.modeDesc, { color: midTripCancelMode === 'routine' ? colors.primarySoftText : colors.textSecondary }]}>
              {t('routineEarlyEndDesc')}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.modeCard,
            {
              borderColor: midTripCancelMode === 'safety' ? colors.danger : colors.border,
              backgroundColor: midTripCancelMode === 'safety' ? colors.dangerSoft : colors.surface,
            },
          ]}
          onPress={() => setMidTripCancelMode('safety')}
          activeOpacity={0.8}
          accessibilityRole="radio"
          accessibilityState={{ selected: midTripCancelMode === 'safety' }}
        >
          <ShieldAlert size={20} color={midTripCancelMode === 'safety' ? colors.danger : colors.textSecondary} />
          <View style={styles.flex1}>
            <Text style={[styles.modeTitle, { color: midTripCancelMode === 'safety' ? colors.danger : colors.textPrimary }]}>
              {t('safetyEscalationOption')}
            </Text>
            <Text style={[styles.modeDesc, { color: midTripCancelMode === 'safety' ? colors.textPrimary : colors.textSecondary }]}>
              {t('safetyEscalationDesc')}
            </Text>
          </View>
        </TouchableOpacity>

        <Text style={[styles.inputLabel, { color: colors.textPrimary }]}>
          {midTripCancelMode === 'safety' ? t('escalationDetailsLabel') : t('earlyEndReasonLabel')}
        </Text>
        <TextInput
          style={[styles.textArea, { color: colors.inputText, borderColor: colors.border, backgroundColor: colors.surfaceSunken }]}
          multiline
          maxLength={400}
          value={midTripReasonInput}
          onChangeText={setMidTripReasonInput}
          placeholder={midTripCancelMode === 'safety' ? t('escalationDetailsPlaceholder') : t('earlyEndReasonPlaceholder')}
          placeholderTextColor={colors.inputPlaceholder}
          textAlignVertical="top"
        />

        <PrimaryButton
          title={midTripCancelMode === 'safety' ? t('escalateCancelNowBtn') : t('submitEarlyEndRequestBtn')}
          variant={midTripCancelMode === 'safety' ? 'danger' : 'primary'}
          icon={midTripCancelMode === 'safety' ? ShieldAlert : CheckCircle2}
          onPress={handleSubmitMidTripCancel}
          disabled={actionLoading}
          loading={actionLoading}
          fullWidth
        />
        <PrimaryButton
          title={t('cancel')}
          variant="ghost"
          onPress={() => setShowMidTripCancelModal(false)}
          fullWidth
          style={styles.secondaryBtn}
        />
        </SheetScrollView>
      </BottomSheetModal>
    </View>
  );
};

const styles = StyleSheet.create({
  nestedCard: { marginTop: theme.spacing.md },
  container: { flex: 1 },
  content: { padding: theme.spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
  loadingText: { ...theme.typography.bodyMd, marginTop: theme.spacing.sm },
  flex1: { flex: 1 },
  cardGap: { marginBottom: theme.spacing.md },
  otpRow: { flexDirection: 'row', justifyContent: 'center', gap: theme.spacing.sm },
  otpTile: {
    width: 56,
    height: 64,
    borderRadius: theme.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpDigit: { ...theme.typography.display, ...theme.tabularNums, letterSpacing: 4 },
  otpNote: { ...theme.typography.small, textAlign: 'center', marginTop: theme.spacing.md },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  idText: { ...theme.typography.small, ...theme.tabularNums },
  countdownPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
  },
  countdownText: { ...theme.typography.label, ...theme.tabularNums },
  lifecycleNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
  },
  lifecycleNoticeText: { ...theme.typography.caption, flex: 1 },
  driverRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, marginTop: theme.spacing.md },
  driverName: { ...theme.typography.subheading },
  tripTypeRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, marginTop: theme.spacing.xxs },
  tripTypeText: { ...theme.typography.small },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: theme.spacing.md },
  infoRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: theme.spacing.xs },
  infoLeft: { flex: 1, flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginRight: theme.spacing.md },
  infoLabel: { ...theme.typography.small, flexShrink: 1 },
  infoValue: { ...theme.typography.label, ...theme.tabularNums, flexShrink: 0, maxWidth: '48%', textAlign: 'right' },
  actionHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm, marginBottom: theme.spacing.md },
  actionTitle: { ...theme.typography.subheading },
  actionBody: { ...theme.typography.small, marginTop: theme.spacing.xxs },
  moneyBox: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    marginVertical: theme.spacing.md,
  },
  moneyBoxTitle: { ...theme.typography.label, marginBottom: theme.spacing.xs },
  moneyRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, paddingVertical: theme.spacing.xxs },
  moneyLabel: { ...theme.typography.small, flex: 1 },
  moneyLabelStrong: { ...theme.typography.label, flex: 1 },
  moneyValue: { ...theme.typography.label, ...theme.tabularNums, flexShrink: 0 },
  moneyValueStrong: { ...theme.typography.subheading, ...theme.tabularNums, flexShrink: 0 },
  policyRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm, marginBottom: theme.spacing.md },
  policyText: { ...theme.typography.small, flex: 1 },
  secondaryBtn: { marginTop: theme.spacing.sm },
  noteText: { ...theme.typography.small, fontStyle: 'italic', marginTop: theme.spacing.xs },
  notePill: { marginTop: theme.spacing.sm, padding: theme.spacing.sm, borderRadius: theme.radii.md, overflow: 'hidden' },
  // 3-column wrapping grid: each cell is exactly 1/3 wide; horizontal cell padding +
  // negative container margin give an even 8dp gutter without percentage-gap rounding.
  tilesRow: { flexDirection: 'row', flexWrap: 'wrap', rowGap: theme.spacing.sm, marginHorizontal: -theme.spacing.xs },
  tileCell: { width: '33.3333%', paddingHorizontal: theme.spacing.xs },
  tile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.sm,
    borderRadius: theme.radii.md,
    minHeight: 72,
  },
  tileLabel: { ...theme.typography.small, fontSize: 13, textAlign: 'center' },
  routeRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm, paddingVertical: theme.spacing.xs },
  routeDot: { width: 10, height: 10, borderRadius: 5, marginTop: theme.spacing.xs },
  routeLabel: { ...theme.typography.micro },
  routeValue: { ...theme.typography.bodyMd },
  mapWrap: {
    marginTop: theme.spacing.md,
    borderRadius: theme.radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  mapsLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.md,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
  },
  mapsLinkText: { ...theme.typography.label },
  mapsLinkSub: { ...theme.typography.small, flex: 1, textAlign: 'right' },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  contactValue: { ...theme.typography.label, ...theme.tabularNums, flexShrink: 0 },
  priceHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { ...theme.typography.subheading },
  smallPill: { paddingHorizontal: theme.spacing.sm, paddingVertical: theme.spacing.xxs, borderRadius: theme.radii.pill },
  smallPillText: { ...theme.typography.micro },
  privacyPill: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
  privacyNote: { ...theme.typography.small, marginTop: theme.spacing.xs },
  offerBox: { marginTop: theme.spacing.md, padding: theme.spacing.md, borderRadius: theme.radii.md },
  offerTitle: { ...theme.typography.label, ...theme.tabularNums },
  offerSub: { ...theme.typography.small, marginTop: theme.spacing.xxs },
  modeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    borderWidth: 1,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  modeTitle: { ...theme.typography.label },
  modeDesc: { ...theme.typography.small, marginTop: theme.spacing.xxs },
  inputLabel: { ...theme.typography.label, marginTop: theme.spacing.sm, marginBottom: theme.spacing.xs },
  textArea: {
    ...theme.typography.bodyMd,
    borderWidth: 1,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    minHeight: 100,
    marginBottom: theme.spacing.md,
  },
});

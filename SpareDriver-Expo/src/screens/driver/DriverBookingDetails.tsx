import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Image,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { AppText as Text, AppTextInput as TextInput } from '../../components/AppText';
import { appAlert } from '../../utils/appDialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAuth } from '@react-native-firebase/auth';
import {
  AlertCircle,
  AlertTriangle,
  CalendarDays,
  Car,
  CarFront,
  CheckCircle,
  CircleDot,
  Clock,
  CreditCard,
  Flag,
  Gauge,
  Hourglass,
  Landmark,
  Lock,
  MapPin,
  MapPinCheck,
  MessageCircle,
  Navigation,
  Phone,
  Repeat,
  Route,
  Share2,
  ShieldAlert,
  Utensils,
  Wallet,
  X,
  XCircle,
  Camera,
  Paperclip,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { theme } from '../../theme';
import { BookingService } from '../../services/bookingService';
import { CustomerService } from '../../services/customerService';
import { Booking, PrivateTripDetails, TripLocation } from '../../types';
import { AppCard } from '../../components/AppCard';
import { CollapsibleCard } from '../../components/CollapsibleCard';
import { SlideToSosTrack } from '../../components/SlideToSosTrack';
import { IconBadge } from '../../components/IconBadge';
import { BottomSheetModal } from '../../components/BottomSheetModal';
import { SheetScrollView } from '../../components/KeyboardAwareScrollView';
import { StatusBadge } from '../../components/StatusBadge';
import { PrimaryButton } from '../../components/PrimaryButton';
import { BookingChatModal } from '../../components/BookingChatModal';
import { ShareTripSafetySheet } from '../../components/ShareTripSafetySheet';
import { LiveSharingBanner } from '../../components/LiveSharingBanner';
import { FleetPartnerBadge } from '../../components/fleet/FleetPartnerBadge';
import { FleetLiveShareSync } from '../../components/fleet/FleetLiveShareSync';
import { SosPanicModal } from '../../components/SosPanicModal';
import { StartTripOtpModal } from '../../components/StartTripOtpModal';
import { SafetyCheckInBanner } from '../../components/SafetyCheckInBanner';
import {
  getExpectedStartTripOtp,
  getExpectedTripEndTime,
} from '../../utils/handoverSafetyUtils';
import {
  CarHandoverModal,
  CarHandoverRow,
  StartTripHandoverSubmission,
  promptForPhoto,
} from '../../components/CarHandoverModal';
import {
  CarHandoverRecord,
  CompletionProofRecord,
  evaluateContactPrivacy,
  hasCompletionProof,
  loadCarHandover,
  loadCompletionProof,
  saveCompletionProof,
} from '../../utils/trustHandoverUtils';
import { SafeArrivalCard } from '../../components/SafeArrivalCard';
import { TripMapView } from '../../components/TripMapView';
import { FareBreakdownRows, getVehicleLabelKey } from '../../components/FareBreakdownRows';
import { OutstationHaltCard } from '../../components/OutstationHaltCard';
import { LiveTripMeterCard } from '../../components/LiveTripMeterCard';
import { PostTripHandoverModal, PostTripHandoverSubmission } from '../../components/PostTripHandoverModal';
import { PostTripSignOffCard } from '../../components/PostTripSignOffCard';
import { RateCustomerModal, RateCustomerSubmission } from '../../components/RateCustomerModal';
import { TwoWayReviewService } from '../../services/twoWayReviewService';
import { isBlindReviewRevealed, isTripEligibleForReviewAndReputation } from '../../utils/twoWayReviewUtils';
import { canCheckInSafeArrival, shouldHighlightSafeArrivalPrompt } from '../../utils/safetySuiteUtils';
import { isHaltAgreementLocked } from '../../utils/haltAgreementUtils';
import { resolveStartOdometerKm } from '../../utils/liveTripMeterUtils';
import { calculateCancellationRefundBreakdown } from '../../utils/bookingStateMachine';

const parseStartOdoFromRecord = (rec: CarHandoverRecord | null | undefined): number | null => {
  if (!rec?.startOdometerKm) return null;
  const n = Number(String(rec.startOdometerKm).replace(/[^\d]/g, ''));
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
};
import {
  computeNegotiatedBookingTotal,
  formatCurrency,
  getBookingFixedAddonsTotal,
  getVehicleMultiplier,
  resolveEscrowTerms,
  resolveBookingDepositBreakdown,
} from '../../utils/pricingUtils';
import {
  buildMultiStopRouteUrl,
  buildPickupNavigationUrl,
  buildSingleStopNavigationUrl,
  canViewExactTripLocation,
  isValidCoordinate,
  manualLocation,
  mapsUrlFor,
} from '../../utils/locationUtils';
import { doc, getFirestore, onSnapshot } from '@react-native-firebase/firestore';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { isBookingExpired, isBookingOverdueInProgress } from '../../utils/bookingLifecycleUtils';
import { formatCarModelWithTransmission } from '../../utils/indianCarModels';
import { canEndTripToday, canStartTripToday } from '../../utils/tripDateGateUtils';
import { canRespondToFareOffer, getChatEntryButtonMode, getChatEntryLabelKey, resolveChatStatus } from '../../utils/chatModeUtils';
import { getEffectiveBookingPricing, hasDriverDateConflict, resolveBookingStartEndIso } from '../../utils/tripExtensionUtils';
import { formatIsoToDisplay } from '../../utils/scheduleUtils';
import { collection, getDocs, query, where } from '@react-native-firebase/firestore';
import { ScheduleBlock } from '../../types';
import { CalendarPlus } from 'lucide-react-native';
import { createSubmitLock } from '../../utils/submitGuard';

type Tone = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export const DriverBookingDetails = ({ route, navigation }: any) => {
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
  /** True when the driver already made the slide gesture on the pinned track. */
  const [sosConfirmed, setSosConfirmed] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const actionLock = useRef(createSubmitLock()).current;
  const [showStartOtp, setShowStartOtp] = useState(false);
  const [startOtpVerified, setStartOtpVerified] = useState(false);
  const [showStartHandover, setShowStartHandover] = useState(false);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [showPostTripHandoverModal, setShowPostTripHandoverModal] = useState(false);
  const [showRateCustomerModal, setShowRateCustomerModal] = useState(false);
  const [driverRatedCustomer, setDriverRatedCustomer] = useState(false);
  const [customerRatedDriver, setCustomerRatedDriver] = useState(false);
  const [ratingSubmitting, setRatingSubmitting] = useState(false);
  const ratingLock = useRef(createSubmitLock()).current;
  const [odometerInput, setOdometerInput] = useState('');
  const [tollsInput, setTollsInput] = useState('');
  const [completionNoteInput, setCompletionNoteInput] = useState('');
  const [receiptUri, setReceiptUri] = useState<string | null>(null);
  const [endOdometerUri, setEndOdometerUri] = useState<string | null>(null);
  const [completionProof, setCompletionProof] = useState<CompletionProofRecord | null>(null);
  const [showHandover, setShowHandover] = useState(false);
  const [handoverRecord, setHandoverRecord] = useState<CarHandoverRecord | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [extConflict, setExtConflict] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const pendingExtensionY = useRef(0);
  const tripMeterY = useRef(0);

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
    // Hydration awaits other reads, so only the newest snapshot may reach the screen.
    let active = true;
    let latest = 0;

    const unsub = onSnapshot(
      doc(getFirestore(), 'bookings', bookingId),
      async (docSnap: any) => {
        const turn = ++latest;
        const isCurrent = () => active && turn === latest;
        if (!docSnap.exists()) {
          setError(t('bookingNotFound'));
          setLoading(false);
          return;
        }
        try {
          const data = docSnap.data();
          const b = data as Booking;
          b.id = docSnap.id;

          if (b.customerId) {
            try {
              const cust = await CustomerService.getCustomerProfile(b.customerId);
              if (cust) {
                b.customerSummary = {
                  id: cust.id,
                  name: cust.name,
                  reliabilityScore: cust.rating,
                  phone: cust.phone,
                } as any;
              }
            } catch (custErr) {
              console.warn('Customer hydration skipped:', custErr);
            }
          }

          let priv: PrivateTripDetails | null | undefined = null;
          if (canViewExactTripLocation(b, 'driver') && b.hasPrivateTripDetails) {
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
        } catch (err) {
          console.error('Error hydrating booking doc for driver:', err);
          if (isCurrent()) setError(t('failedProcessBooking'));
        } finally {
          if (isCurrent()) setLoading(false);
        }
      },
      (err: any) => {
        console.warn('Firestore onSnapshot error for driver booking:', err);
        latest += 1;
        if (!active) return;
        setError(t('unableLoadBookingNetwork'));
        setLoading(false);
      },
    );

    return () => {
      active = false;
      unsub();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookingId]);

  useEffect(() => {
    if (!bookingId) return;
    let active = true;
    loadCarHandover(bookingId).then(rec => {
      if (active) setHandoverRecord(rec);
    });
    loadCompletionProof(bookingId).then(rec => {
      if (active) setCompletionProof(rec);
    });
    return () => {
      active = false;
    };
  }, [bookingId]);

  useEffect(() => {
    if (booking?.status !== 'completed') return;
    setNowTick(Date.now());
    let active = true;
    Promise.all([
      TwoWayReviewService.getDriverReviewForBooking(booking.id),
      TwoWayReviewService.getCustomerReviewForBooking(booking.id, booking.customerId),
    ])
      .then(([drvRev, custRev]) => {
        if (!active) return;
        setDriverRatedCustomer(Boolean(drvRev));
        setCustomerRatedDriver(custRev);
      })
      .catch(() => {});
    const id = setInterval(() => setNowTick(Date.now()), 60000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [booking?.status, booking?.id, booking?.customerId]);

  const handleSubmitCustomerReview = async (payload: RateCustomerSubmission) => {
    if (!booking || ratingSubmitting) return;
    if (!ratingLock.acquire()) return;
    setRatingSubmitting(true);
    try {
      await TwoWayReviewService.submitDriverCustomerReview({
        bookingId: booking.id,
        rating: payload.rating,
        positiveTags: payload.positiveTags,
        cautionTags: payload.cautionTags,
        privateAdminNote: payload.privateAdminNote,
        avoidCustomer: payload.avoidCustomer,
      });
      setDriverRatedCustomer(true);
      setShowRateCustomerModal(false);
      appAlert(t('success'), t('rateCustSubmittedMsg'), undefined, { variant: 'success' });
    } catch (e: any) {
      appAlert(t('error'), e?.message || t('rateCustSubmitFailed'), undefined, { variant: 'danger' });
    } finally {
      ratingLock.release();
      setRatingSubmitting(false);
    }
  };

  const handlePickProofPhoto = async (kind: 'receipt' | 'odometer') => {
    const uri = await promptForPhoto(t);
    if (!uri) return;
    if (kind === 'receipt') setReceiptUri(uri);
    else setEndOdometerUri(uri);
  };

  const handleStateChange = async (status: Booking['status']) => {
    if (!bookingId || actionLoading) return;
    if (!actionLock.acquire()) return;
    setActionLoading(true);
    try {
      await BookingService.updateStatus(bookingId, status);
    } catch (e: any) {
      appAlert(t('error'), e.message || t('failedUpdateBookingStatus'), undefined, { variant: 'danger' });
    } finally {
      actionLock.release();
      setActionLoading(false);
    }
  };

  const handleSubmitStartHandover = async (submission: StartTripHandoverSubmission): Promise<boolean> => {
    if (!bookingId || actionLoading) return false;
    if (!actionLock.acquire()) return false;
    setActionLoading(true);
    try {
      await BookingService.requestTripStart(bookingId, submission);
      setShowStartHandover(false);
      appAlert(t('tripStartRequestedTitle'), t('tripStartRequestedMessage'), undefined, { variant: 'success' });
      return true;
    } catch (e: any) {
      appAlert(t('error'), e.message || t('failedRequestTripStart'), undefined, { variant: 'danger' });
      return false;
    } finally {
      actionLock.release();
      setActionLoading(false);
    }
  };

  const handleSafeArrivalCheckIn = async () => {
    if (!booking || actionLoading) return;
    if (!actionLock.acquire()) return;
    setActionLoading(true);
    try {
      await BookingService.recordDriverSafeArrivalCheckIn(booking.id, booking.driverId);
    } catch {
      appAlert(t('error'), t('safeArrivalFailed'), undefined, { variant: 'danger' });
    } finally {
      actionLock.release();
      setActionLoading(false);
    }
  };

  const handleRequestTripCompletion = () => {
    if (!bookingId || actionLoading) return;
    if (booking?.pendingExtension?.status === 'pending') {
      appAlert(t('error'), t('extBlockRequestCompletionDriver'), undefined, { variant: 'warning' });
      return;
    }
    if (booking) {
      const gate = canEndTripToday(booking);
      if (!gate.allowed) {
        appAlert(
          t('error'),
          gate.isMultiDay
            ? t('gateEndMultiDayOnOrAfter', { date: gate.effectiveEndDateDisplay })
            : t('gateEndNotBeforeStart', { date: gate.effectiveEndDateDisplay }),
          undefined,
          { variant: 'warning' }
        );
        return;
      }
    }
    setShowPostTripHandoverModal(true);
  };

  const handleSubmitPostTripHandover = async (payload: PostTripHandoverSubmission) => {
    if (!bookingId || actionLoading) return;
    if (!actionLock.acquire()) return;
    setActionLoading(true);
    try {
      const startOdo = resolveStartOdometerKm(booking) ?? parseStartOdoFromRecord(handoverRecord);
      await BookingService.requestTripCompletion(bookingId, {
        odometerReading: payload.endOdometerKm,
        postTripHandover: {
          endOdometerKm: payload.endOdometerKm,
          odometerPhotoUri: payload.odometerPhotoUri,
          exteriorPhotoUris: payload.exteriorPhotoUris,
          driverNote: payload.driverNote,
          startOdometerKm: startOdo,
          dropoffOtpEntered: payload.dropoffOtpEntered,
          parkingProofPhotoUri: payload.parkingProofPhotoUri,
        },
      });
      setShowPostTripHandoverModal(false);
      appAlert(t('completionRequestedTitle'), t('completionRequestedMessage'), undefined, {
        variant: 'success',
      });
    } catch (e: any) {
      appAlert(t('error'), e?.message || t('failedRequestTripCompletion'), undefined, {
        variant: 'danger',
      });
    } finally {
      actionLock.release();
      setActionLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const pending = booking?.pendingExtension;
    const uid = getAuth().currentUser?.uid;
    if (!booking || !pending || pending.status !== 'pending' || !uid) {
      setExtConflict(false);
      return;
    }
    const { endIso } = resolveBookingStartEndIso(booking);
    if (!endIso) {
      setExtConflict(false);
      return;
    }
    getDocs(query(collection(getFirestore(), 'blocks'), where('driverId', '==', uid)))
      .then((snap) => {
        if (!active) return;
        const blocks = snap.docs.map((d) => ({ ...d.data(), id: d.id } as ScheduleBlock));
        setExtConflict(hasDriverDateConflict(blocks, booking.id, endIso, pending.newEndDate).conflict);
      })
      .catch(() => {
        if (active) setExtConflict(false);
      });
    return () => {
      active = false;
    };
  }, [booking?.id, booking?.pendingExtension?.status, booking?.pendingExtension?.newEndDate]);

  const handleRespondExtension = async (decision: 'approve' | 'decline') => {
    const uid = getAuth().currentUser?.uid;
    if (!bookingId || !uid || actionLoading) return;
    if (!actionLock.acquire()) return;
    setActionLoading(true);
    try {
      await BookingService.respondToTripExtension(bookingId, uid, decision);
      appAlert(
        t('success'),
        decision === 'approve' ? t('extApprovedSuccess') : t('extDeclinedSuccess'),
        undefined,
        { variant: decision === 'approve' ? 'success' : 'info' }
      );
    } catch (e: any) {
      const msg =
        e?.code === 'extension_date_conflict'
          ? t('extDriverConflictErr')
          : e?.message || t('extErrGeneric');
      appAlert(t('error'), msg, undefined, { variant: 'danger' });
    } finally {
      actionLock.release();
      setActionLoading(false);
    }
  };

  const handleSubmitCompletionWithExtras = async () => {
    if (!bookingId || actionLoading) return;

    const odoTrim = odometerInput.trim();
    let odometerReading: number | undefined;
    if (odoTrim.length > 0) {
      if (!/^\d+$/.test(odoTrim)) {
        appAlert(t('error'), t('invalidOdometerError'), undefined, { variant: 'warning' });
        return;
      }
      odometerReading = parseInt(odoTrim, 10);
    }

    const tollsTrim = tollsInput.trim();
    let tollOrExtraCharges = 0;
    if (tollsTrim.length > 0) {
      const parsed = parseFloat(tollsTrim);
      if (isNaN(parsed) || parsed < 0) {
        appAlert(t('error'), t('invalidTollsError'), undefined, { variant: 'warning' });
        return;
      }
      tollOrExtraCharges = Math.round(parsed);
    }

    const trimmedNote = completionNoteInput.trim().slice(0, 200);

    if (!actionLock.acquire()) return;
    setActionLoading(true);
    try {
      await BookingService.requestTripCompletion(bookingId, {
        odometerReading,
        tollOrExtraCharges,
        notes: trimmedNote || undefined,
      });
      if (receiptUri || endOdometerUri) {
        const saved = await saveCompletionProof(bookingId, {
          receiptPhotoUri: receiptUri || undefined,
          endOdometerPhotoUri: endOdometerUri || undefined,
        });
        if (saved) setCompletionProof(saved);
      }
      setReceiptUri(null);
      setEndOdometerUri(null);
      setShowCompletionModal(false);
      setOdometerInput('');
      setTollsInput('');
      setCompletionNoteInput('');
      appAlert(t('completionRequestedTitle'), t('completionRequestedMessage'), undefined, { variant: 'success' });
    } catch (e: any) {
      appAlert(t('error'), e.message || t('failedRequestTripCompletion'), undefined, { variant: 'danger' });
    } finally {
      actionLock.release();
      setActionLoading(false);
    }
  };

  const handleConfirmMidTripCancel = async () => {
    if (!bookingId || actionLoading) return;
    if (!actionLock.acquire()) return;
    setActionLoading(true);
    try {
      await BookingService.confirmMidTripCancel(bookingId);
      appAlert(t('success'), t('earlyEndConfirmedSuccess'), undefined, { variant: 'success' });
    } catch (e: any) {
      appAlert(t('error'), e.message || t('failedUpdateBookingStatus'), undefined, { variant: 'danger' });
    } finally {
      actionLock.release();
      setActionLoading(false);
    }
  };

  const handleCancelTrip = () => {
    // Driver cancellations always return the whole deposit to the customer, platform fee included.
    const preview = booking ? calculateCancellationRefundBreakdown(booking, 'driver') : null;
    const message =
      preview && preview.customerRefundAmount > 0
        ? `${t('cancelTripPrompt')} ${t('cancelTripRefundNotice', { amount: preview.customerRefundAmount })}`
        : t('cancelTripPrompt');
    appAlert(t('cancelTrip'), message, [
      { text: t('no'), style: 'cancel' },
      {
        text: t('yesCancel'),
        style: 'destructive',
        onPress: () => handleStateChange('cancelled_by_driver'),
      },
    ], { variant: 'danger' });
  };

  // --- Local presentational helpers -------------------------------------------------

  const softBg = (tone: Tone) =>
    tone === 'success'
      ? colors.successSoft
      : tone === 'warning'
        ? colors.warningSoft
        : tone === 'danger'
          ? colors.dangerSoft
          : tone === 'info'
            ? colors.infoSoft
            : tone === 'neutral'
              ? colors.neutralSoft
              : colors.primarySoft;

  const softText = (tone: Tone) =>
    tone === 'success'
      ? colors.successSoftText
      : tone === 'warning'
        ? colors.warningSoftText
        : tone === 'danger'
          ? colors.dangerSoftText
          : tone === 'info'
            ? colors.infoSoftText
            : tone === 'neutral'
              ? colors.neutralSoftText
              : colors.primarySoftText;

  const Banner = ({
    tone,
    icon: Icon,
    title,
    body,
    quote,
  }: {
    tone: Tone;
    icon: LucideIcon;
    title: string;
    body?: string;
    quote?: string;
  }) => (
    <View style={[styles.banner, { backgroundColor: softBg(tone) }]}>
      <Icon size={20} color={softText(tone)} />
      <View style={styles.bannerTextWrap}>
        <Text style={[styles.bannerTitle, { color: softText(tone) }]}>{title}</Text>
        {body ? <Text style={[styles.bannerBody, { color: softText(tone) }]}>{body}</Text> : null}
        {quote ? (
          <Text style={[styles.bannerQuote, { color: softText(tone) }]}>"{quote}"</Text>
        ) : null}
      </View>
    </View>
  );

  const InfoRow = ({
    icon: Icon,
    label,
    value,
  }: {
    icon: LucideIcon;
    label: string;
    value: string;
  }) => (
    <View style={styles.infoRow}>
      <View style={styles.infoLeft}>
        <Icon size={18} color={colors.textSecondary} />
        <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{label}</Text>
      </View>
      <Text style={[styles.infoValue, { color: colors.textPrimary }]}>{value}</Text>
    </View>
  );

  const QuickTile = ({
    icon: Icon,
    label,
    onPress,
    tone = 'neutral',
    half = false,
    disabled = false,
    testID,
  }: {
    icon: LucideIcon;
    label: string;
    onPress: () => void;
    tone?: 'danger' | 'success' | 'primary' | 'neutral';
    /** Two per row instead of three. */
    half?: boolean;
    disabled?: boolean;
    testID?: string;
  }) => {
    const neutral = tone === 'neutral';
    return (
      <View style={half ? styles.halfCell : styles.quickCell}>
        <TouchableOpacity
          style={[
            styles.quickTile,
            { backgroundColor: neutral ? colors.surfaceSunken : softBg(tone) },
            disabled && styles.tileDisabled,
          ]}
          onPress={onPress}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ disabled }}
          activeOpacity={0.75}
          testID={testID}
        >
          <Icon size={20} color={neutral ? colors.primary : softText(tone)} />
          <Text style={[styles.quickTileLabel, { color: neutral ? colors.textPrimary : softText(tone) }]}>{label}</Text>
        </TouchableOpacity>
      </View>
    );
  };

  // --- Loading / error ---------------------------------------------------------------

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
      </View>
    );
  }

  if (error || !booking) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <IconBadge icon={AlertCircle} tone="danger" size="lg" />
        <Text style={[styles.errorTitle, { color: colors.textPrimary }]}>{t('error')}</Text>
        <Text style={[styles.errorBody, { color: colors.textSecondary }]}>
          {error || t('bookingNotFound')}
        </Text>
        <PrimaryButton title={t('back')} onPress={() => navigation.goBack()} />
      </View>
    );
  }

  // --- Derived values ------------------------------------------------------------------

  const { startIso: bkStartIso, endIso: bkEndIso } = resolveBookingStartEndIso(booking);
  const isMultiDay =
    booking.isMultiDay ||
    (bkStartIso && bkEndIso && bkEndIso > bkStartIso);
  const dateSpanDisplay =
    isMultiDay && bkStartIso && bkEndIso && bkEndIso > bkStartIso
      ? `${formatIsoToDisplay(bkStartIso)} - ${formatIsoToDisplay(bkEndIso)} (${booking.daysCount || 2} ${t('daysCount')})`
      : `${booking.date} (1 ${t('day')})`;

  const currentOffer = booking.currentOffer;
  const chatStatus = resolveChatStatus(booking);
  const chatMode = getChatEntryButtonMode(chatStatus);
  const isOfferPending = currentOffer?.status === 'pending' && canRespondToFareOffer(chatStatus);
  const isExpired = isBookingExpired(booking);
  const isOverdue = isBookingOverdueInProgress(booking);

  const canView = canViewExactTripLocation(booking, 'driver');

  const resolvedPickup: TripLocation = canView
    ? privateTrip?.pickup || {
        address: booking.pickupLocation,
        area: booking.pickupArea || booking.pickupLocation,
        lat: (booking as any).pickupLat,
        lng: (booking as any).pickupLng,
        source: 'manual',
      }
    : manualLocation(booking.pickupArea || booking.pickupLocation);

  const resolvedStops: TripLocation[] = canView
    ? privateTrip?.stops ||
      booking.stops ||
      (booking.stopAreas ? booking.stopAreas.map(a => manualLocation(a)) : [])
    : booking.stopAreas
      ? booking.stopAreas.map(a => manualLocation(a))
      : [];

  const resolvedDestination: TripLocation | undefined = canView
    ? privateTrip?.destination ||
      (booking.destination
        ? manualLocation(booking.destinationArea || booking.destination, booking.destination)
        : undefined)
    : booking.destinationArea || booking.destination
      ? manualLocation(booking.destinationArea || booking.destination || '')
      : undefined;

  const hasAnyCoords =
    isValidCoordinate(resolvedPickup?.lat, resolvedPickup?.lng) ||
    isValidCoordinate(resolvedDestination?.lat, resolvedDestination?.lng) ||
    resolvedStops.some(s => isValidCoordinate(s?.lat, s?.lng));

  const openMapsUrl = (url: string) => {
    Linking.openURL(url).catch(() => appAlert(t('error'), t('couldNotOpenMaps'), undefined, { variant: 'warning' }));
  };

  const showGoPerLeg = canView && booking.status === 'in_progress';

  const pickupText = canView
    ? privateTrip?.pickup?.address || booking.pickupLocation
    : booking.pickupArea || booking.pickupLocation;

  // Stage-aware primary maps target (used by the quick Maps tile).
  const stageMapsUrl: string | null = !canView
    ? null
    : booking.status === 'in_progress'
      ? buildMultiStopRouteUrl(resolvedPickup, resolvedStops, resolvedDestination, true)
      : booking.status === 'accepted'
        ? buildPickupNavigationUrl(resolvedPickup)
        : booking.status === 'completed' && (privateTrip?.pickup || booking.pickupLocation)
          ? mapsUrlFor(resolvedPickup)
          : null;

  const customerPhone = booking.customerSummary?.phone;
  const contactPrivacy = evaluateContactPrivacy(
    {
      status: booking.status,
      completedAt: (booking as any).completedAt,
      updatedAt: booking.updatedAt,
    },
    nowTick,
  );
  const phoneUnlocked =
    Boolean(customerPhone) &&
    (booking.status === 'accepted' ||
      booking.status === 'in_progress' ||
      booking.status === 'completed') &&
    contactPrivacy.canShowDirectPhone;
  const showContactHiddenPill =
    booking.status === 'completed' && contactPrivacy.isExpiredAfterCompletion;
  const showContactExpiryNote =
    booking.status === 'completed' && phoneUnlocked && contactPrivacy.hoursRemaining != null;
  const canUseCarHandover =
    booking.status === 'accepted' ||
    booking.status === 'in_progress' ||
    booking.status === 'completed';

  const customerName = booking.customerSummary?.name || booking.customerName || t('customerLabel');
  const isOutstation = booking.tripType === 'outstation';
  const canShareLiveTrip = booking.status === 'accepted' || booking.status === 'in_progress';

  const showPaymentSplit =
    (booking.status === 'accepted' ||
      booking.status === 'in_progress' ||
      booking.status === 'completed' ||
      booking.escrowStatus === 'forfeited_to_driver' ||
      booking.escrowStatus === 'held_under_dispute') &&
    ((booking.confirmationDepositAmount ?? 0) > 0 || Boolean(booking.escrowStatus));

  const effectivePricing = getEffectiveBookingPricing(booking);
  const priceAmount = effectivePricing.effectiveTotal;

  const openSosFromSlide = () => {
    setSosConfirmed(true);
    setShowSos(true);
  };

  /** Without a dialler on this device, shows the number so it can be called from another phone. */
  const dial = (phone?: string) =>
    Linking.openURL(`tel:${phone}`).catch(() => appAlert(t('error'), phone ?? '', undefined, { variant: 'warning' }));

  const callCustomer = () => dial(customerPhone);

  /** What the platform pays, what the customer pays directly, and that it adds up to the full fare. */
  const renderPaymentSplit = () => {
    const depositBreakdown = resolveBookingDepositBreakdown(booking);
    const depositAmt = effectivePricing.depositTotal || depositBreakdown.totalDeposit;
    const feeAmt = effectivePricing.platformFee || depositBreakdown.platformFee;
    const settlementAmt = effectivePricing.driverDepositAdvance || depositBreakdown.driverSettlementAdvance;
    const tolls = booking.completionConfirmation?.tollOrExtraCharges || 0;
    const baseDirect =
      booking.status === 'cancelled_by_customer'
        ? 0
        : effectivePricing.remainingDirectBalance + tolls;
    return (
      <View>
        <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
          {booking.status === 'completed' ? t('baSettlement') : t('driverPaymentSplitTitle')}
        </Text>
        <View style={[styles.subCard, { backgroundColor: colors.successSoft }]}>
          <Wallet size={20} color={colors.successSoftText} />
          <Text style={[styles.subCardLabel, { color: colors.successSoftText }]}>
            {booking.status === 'completed' ? t('baDirectBalance') : t('driverCollectDirectLabel')}
          </Text>
          <Text style={[styles.subCardAmount, { color: colors.successSoftText }]}>
            {formatCurrency(baseDirect)}
          </Text>
        </View>
        <View style={[styles.subCard, { backgroundColor: colors.surfaceSunken }]}>
          <Landmark size={20} color={colors.textSecondary} />
          <Text style={[styles.subCardLabel, { color: colors.textSecondary }]}>
            {t('driverPlatformSettlementLabel', { deposit: depositAmt, fee: feeAmt })}
          </Text>
          <Text style={[styles.subCardAmount, { color: colors.textPrimary }]}>
            {formatCurrency(settlementAmt)}
          </Text>
        </View>
        {booking.status !== 'cancelled_by_customer' ? (
          <Text style={[styles.commissionNote, { color: colors.successSoftText }]}>
            {`${t('zeroCommissionTitle')}. ${t('zeroCommissionNote', {
              advance: formatCurrency(settlementAmt),
              balance: formatCurrency(baseDirect),
              total: formatCurrency(settlementAmt + baseDirect),
            })}`}
          </Text>
        ) : null}
        {booking.escrowStatus ? (
          <View style={styles.escrowRow}>
            <Text style={[styles.escrowLabel, { color: colors.textSecondary }]}>
              {t('escrowStatusLabel')}
            </Text>
            <View style={[styles.escrowPill, { backgroundColor: colors.infoSoft }]}>
              <Text style={[styles.escrowPillText, { color: colors.infoSoftText }]}>
                {booking.escrowStatus.replace(/_/g, ' ').toUpperCase()}
              </Text>
            </View>
          </View>
        ) : null}
      </View>
    );
  };

  const isRunning = booking.status === 'in_progress';
  const isCompleted = booking.status === 'completed';
  const isCancelled = booking.status.includes('cancelled');
  const isLiveTrip = (booking.status === 'accepted' && !isExpired) || isRunning;
  const isAgreeing = booking.status === 'requested' || booking.status === 'negotiating';
  const endGate = canEndTripToday(booking);
  const hasPendingExt = booking.pendingExtension?.status === 'pending';
  const completionPending = booking.completionConfirmation?.status === 'pending';
  const arrivalDone = Boolean(booking.driverSafeArrivalCheckIn);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + theme.spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <LiveSharingBanner
          bookingId={booking.id}
          ownerUid={getAuth().currentUser?.uid}
          bookingStatus={booking.status}
          onShare={() => setShowShareTrip(true)}
        />
        {booking.isTravelCompanyBooking ? (
          <FleetLiveShareSync booking={booking} driverUid={booking.driverId} />
        ) : null}
        {/* Who and when */}
        <AppCard variant="elevated" padding="md" style={styles.card}>
          <View style={styles.heroTop}>
            <StatusBadge status={booking.status} booking={booking} size="md" />
            <Text style={[styles.bookingIdText, { color: colors.textSecondary }]}>#{booking.id.substring(0, 8)}</Text>
          </View>
          <Text style={[styles.heroName, { color: colors.textPrimary }]}>{customerName}</Text>
          <FleetPartnerBadge booking={booking} />
          <Text style={[styles.heroWhen, { color: colors.textSecondary }]}>
            {[dateSpanDisplay, booking.estimatedPickupTime || booking.startTime].filter(Boolean).join(' · ')}
          </Text>
        </AppCard>

        {/* Pending Trip Extension Request (Driver approval) */}
        <View
          onLayout={(e) => {
            pendingExtensionY.current = e.nativeEvent.layout.y;
          }}
        />
        {booking.pendingExtension?.status === 'pending' ? (
          <AppCard variant="elevated" padding="md" style={[styles.card, { borderColor: colors.warning, borderWidth: 1.5 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginBottom: theme.spacing.xs }}>
              <IconBadge icon={CalendarPlus} tone="warning" size="sm" />
              <Text style={[styles.cardTitle, { color: colors.textPrimary, flex: 1 }]}>{t('extDriverCardTitle')}</Text>
            </View>
            <Text style={[styles.escrowLabel, { color: colors.textSecondary, marginBottom: theme.spacing.xs }]}>
              {t('extDriverDateChange', {
                from: formatIsoToDisplay(resolveBookingStartEndIso(booking).endIso || booking.date),
                to: formatIsoToDisplay(booking.pendingExtension.newEndDate),
                days: booking.pendingExtension.addedDays,
              })}
            </Text>
            <Text style={[styles.escrowLabel, theme.tabularNums, { color: colors.textPrimary, fontWeight: '700' }]}>
              {t('extDriverAmountLine', {
                extra: formatCurrency(booking.pendingExtension.proposedExtraAmount),
                total: formatCurrency(booking.pendingExtension.proposedTotalAmount),
              })}
            </Text>
            {booking.pendingExtension.note ? (
              <Text style={[styles.escrowLabel, { color: colors.textSecondary, fontStyle: 'italic', marginTop: theme.spacing.xxs }]}>
                {`"${booking.pendingExtension.note}"`}
              </Text>
            ) : null}
            {booking.completionConfirmation?.status === 'pending' ? (
              <Banner
                tone="info"
                icon={AlertTriangle}
                title={t('extCancelsCompletionTitle')}
                body={t('extCancelsCompletionBanner', { date: formatIsoToDisplay(booking.pendingExtension.newEndDate) })}
              />
            ) : null}
            {extConflict ? (
              <Banner
                tone="danger"
                icon={AlertTriangle}
                title={t('extDriverConflictTitle')}
                body={t('extDriverConflictErr')}
              />
            ) : null}
            <View style={{ flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.sm }}>
              <PrimaryButton
                title={t('extApproveBtn')}
                onPress={() => handleRespondExtension('approve')}
                disabled={actionLoading || extConflict}
                fullWidth
                style={{ flex: 1.3 }}
              />
              <PrimaryButton
                title={t('extDeclineBtn')}
                variant="outline"
                onPress={() => handleRespondExtension('decline')}
                disabled={actionLoading}
                fullWidth
                style={{ flex: 1 }}
              />
            </View>
          </AppCard>
        ) : null}

        {/* What to do now */}
        {isExpired ? (
          <Banner tone="neutral" icon={Clock} title={t('status_expired')} body={t('bookingExpiredNotice')} />
        ) : null}
        {isOverdue ? (
          <Banner tone="warning" icon={Hourglass} title={t('status_overdue')} body={t('bookingOverdueNotice')} />
        ) : null}
        {isCancelled ? <Banner tone="danger" icon={XCircle} title={t('tripCancelledInfo')} /> : null}

        {booking.status === 'awaiting_confirmation_payment' && !isExpired ? (
          <View testID="stage-awaiting-deposit">
            <Banner
              tone="warning"
              icon={CreditCard}
              title={t('driverAwaitingDepositTitle')}
              body={t('driverAwaitingDepositDesc', { amount: resolveBookingDepositBreakdown(booking).totalDeposit })}
            />
          </View>
        ) : null}

        {isAgreeing ? (
          <AppCard variant="elevated" padding="md" style={styles.card} testID="stage-agreeing">
            <View style={styles.priceHeader}>
              <Text style={[styles.cardTitle, styles.flexText, { color: colors.textPrimary }]}>
                {t('agreedPrice')}
              </Text>
              <View
                style={[
                  styles.priceBadge,
                  {
                    backgroundColor: booking.agreedPrice ? colors.successSoft : colors.primarySoft,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.priceBadgeText,
                    {
                      color: booking.agreedPrice ? colors.successSoftText : colors.primarySoftText,
                    },
                  ]}
                >
                  {booking.agreedPrice ? t('agreedPrice') : t('indicativePrice')}
                </Text>
              </View>
            </View>
            <Text style={[styles.priceAmount, { color: colors.textPrimary }]}>
              {formatCurrency(priceAmount)}
            </Text>
            {isOfferPending && currentOffer ? (
              <View style={[styles.offerBanner, { backgroundColor: colors.warningSoft }]}>
                <AlertCircle size={20} color={colors.warningSoftText} />
                <View style={styles.bannerTextWrap}>
                  <Text style={[styles.offerTitle, { color: colors.warningSoftText }]}>
                    {getBookingFixedAddonsTotal(booking) > 0
                      ? `${t('pendingWageOffer')}: ${formatCurrency(currentOffer.amount)} (${t(
                          'estimatedTotalWithAllowances',
                          {
                            total: formatCurrency(
                              computeNegotiatedBookingTotal(booking, currentOffer.amount),
                            ),
                          },
                        )})`
                      : `${t('pendingOffer')}: ${formatCurrency(currentOffer.amount)}`}
                  </Text>
                  <Text style={[styles.bannerBody, { color: colors.warningSoftText }]}>
                    {t('pendingOfferBy', {
                      name: currentOffer.proposedBy === 'driver' ? t('you') : t('customerLabel'),
                    }) + (currentOffer.note ? ` • "${currentOffer.note}"` : '')}
                  </Text>
                </View>
              </View>
            ) : null}
            <PrimaryButton
              title={isOfferPending ? t('respondToOffer') : t(getChatEntryLabelKey(chatStatus))}
              icon={MessageCircle}
              variant={isOfferPending ? 'primary' : 'secondary'}
              onPress={() => setShowChat(true)}
              fullWidth
              style={styles.actionBtn}
            />
          </AppCard>
        ) : null}

        {booking.status === 'accepted' && !isExpired ? (
          <AppCard variant="featured" padding="md" style={styles.card} testID="stage-start">
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{t('baStartTrip')}</Text>
            {booking.startConfirmation?.status === 'pending' ? (
              <Banner
                tone="primary"
                icon={Hourglass}
                title={t('waitingCustomerConfirmation')}
                body={t('driverArrivedSentDesc')}
              />
            ) : booking.startConfirmation?.status === 'safety_concern' ? (
              <Banner
                tone="danger"
                icon={AlertTriangle}
                title={t('safetyConcernTitle')}
                body={
                  (booking as any).safetyConcernDetails ||
                  (booking.startConfirmation as any)?.safetyConcernDetails ||
                  t('safetyPauseDefaultDesc')
                }
              />
            ) : (() => {
              const startGate = canStartTripToday(booking);
              return (
                <>
                  {!startGate.allowed && (
                    <Banner
                      tone="info"
                      icon={Clock}
                      title={t('gateStartLockedTitle')}
                      body={t('gateStartOnlyOnDate', { date: startGate.startDateDisplay || booking.date })}
                    />
                  )}
                  {startGate.allowed ? (
                    <Text style={[styles.stageHint, { color: colors.textSecondary }]}>{t('baStartHint')}</Text>
                  ) : null}
                  <PrimaryButton
                    title={actionLoading ? t('loading') : t('baStartTrip')}
                    icon={CarFront}
                    testID="start-trip"
                    onPress={() => (startOtpVerified ? setShowStartHandover(true) : setShowStartOtp(true))}
                    disabled={actionLoading || !startGate.allowed}
                    fullWidth
                    style={styles.actionBtn}
                  />
                </>
              );
            })()}
          </AppCard>
        ) : null}

        {booking.status === 'in_progress' ? (
          <View style={styles.card}>
            <SafetyCheckInBanner
              bookingId={booking.id}
              status={booking.status}
              expectedEndTime={getExpectedTripEndTime(booking)}
              onOpenSos={() => setShowSos(true)}
            />
          </View>
        ) : null}

        <View
          onLayout={(e) => {
            tripMeterY.current = e.nativeEvent.layout.y;
          }}
        />
        {isRunning ? (
          <View testID="stage-in-progress">
            {booking.status === 'in_progress' &&
            booking.midTripCancelRequest?.status === 'pending' ? (
              <>
                <Banner
                  tone="warning"
                  icon={AlertTriangle}
                  title={t('earlyEndRequestedBannerTitle')}
                  body={t('earlyEndRequestedDriverDesc')}
                  quote={booking.midTripCancelRequest?.reason || undefined}
                />
                <PrimaryButton
                  title={actionLoading ? t('loading') : t('confirmEarlyTripEndBtn')}
                  onPress={handleConfirmMidTripCancel}
                  disabled={actionLoading}
                  fullWidth
                  style={styles.actionBtn}
                />
              </>
            ) : null}
            {completionPending ? (
              <Banner
                tone="primary"
                icon={Hourglass}
                title={t('waitingCompletionConfirmation')}
                body={t('completionSentDesc')}
              />
            ) : null}
            <LiveTripMeterCard booking={booking} role="driver" style={styles.card} />
            <View style={styles.quickRow} testID="trip-action-grid">
              <QuickTile
                half
                icon={MessageCircle}
                label={t(chatMode === 'coordinate' ? 'chatTripChat' : 'bk5_tileChat')}
                onPress={() => setShowChat(true)}
                testID="grid-chat"
              />
              <QuickTile half icon={Share2} label={t('baShareGps')} onPress={() => setShowShareTrip(true)} testID="grid-share" />
              <QuickTile
                half
                icon={arrivalDone ? CheckCircle : MapPinCheck}
                label={t(arrivalDone ? 'baReachedDone' : 'baReached')}
                onPress={handleSafeArrivalCheckIn}
                disabled={arrivalDone || actionLoading || !canCheckInSafeArrival(booking)}
                tone={arrivalDone || shouldHighlightSafeArrivalPrompt(booking) ? 'success' : undefined}
                testID="grid-reached"
              />
              <QuickTile
                half
                icon={Flag}
                label={t('baEndTrip')}
                onPress={handleRequestTripCompletion}
                disabled={actionLoading || completionPending || !endGate.allowed || hasPendingExt}
                tone="primary"
                testID="grid-end-trip"
              />
            </View>
            {completionPending ? null : (
              <>
                  {hasPendingExt && (
                    <Banner
                      tone="warning"
                      icon={AlertTriangle}
                      title={t('extDriverCardTitle')}
                      body={t('extBlockRequestCompletionDriver')}
                    />
                  )}
                  {!endGate.allowed && (
                    <Banner
                      tone="info"
                      icon={Clock}
                      title={t('gateEndLockedTitle')}
                      body={
                        endGate.isMultiDay
                          ? t('gateEndMultiDayOnOrAfter', { date: endGate.effectiveEndDateDisplay })
                          : t('gateEndNotBeforeStart', { date: endGate.effectiveEndDateDisplay })
                      }
                    />
                  )}
              </>
            )}
          </View>
        ) : null}

        {isCompleted ? (
          <AppCard variant="elevated" padding="md" style={styles.card} testID="stage-settlement">
            <Banner tone="success" icon={CheckCircle} title={t('tripCompleteInfo')} />
            {renderPaymentSplit()}
              {isTripEligibleForReviewAndReputation(booking) && !driverRatedCustomer ? (
                <PrimaryButton
                  title={t('rateCustomerBtn')}
                  onPress={() => setShowRateCustomerModal(true)}
                  testID="driver-rate-customer-btn"
                  fullWidth
                  style={styles.actionBtn}
                />
              ) : driverRatedCustomer &&
                !isBlindReviewRevealed({
                  hasCustomerReview: customerRatedDriver,
                  hasDriverReview: driverRatedCustomer,
                  tripCompletedAt: booking.completedAt || booking.completionConfirmation?.confirmedAt,
                }) ? (
                <View style={[styles.privacyPill, styles.proofPill, { backgroundColor: colors.infoSoft }]}>
                  <Clock size={14} color={colors.infoSoftText} />
                  <Text style={[styles.privacyPillText, { color: colors.infoSoftText }]}>
                    {t('blindRevealPendingBanner')}
                  </Text>
                </View>
              ) : null}
            {booking.status === 'completed' && hasCompletionProof(completionProof) ? (
              <View
                testID="completion-proof-pill"
                style={[styles.privacyPill, styles.proofPill, { backgroundColor: colors.successSoft }]}
              >
                <Paperclip size={14} color={colors.successSoftText} />
                <Text style={[styles.privacyPillText, { color: colors.successSoftText }]}>
                  {t('completionProof_attached')}
                </Text>
              </View>
            ) : null}
          </AppCard>
        ) : null}

        {isCancelled && showPaymentSplit ? (
          <AppCard variant="elevated" padding="md" style={styles.card}>
            {renderPaymentSplit()}
          </AppCard>
        ) : null}

        {/* Stage-aware navigation */}
        {canView && ((booking.status === 'accepted' && !isExpired) || booking.status === 'in_progress') ? (
          <AppCard variant="tinted" padding="md" style={styles.card}>
            <View style={styles.stageHintRow}>
              <Navigation size={18} color={colors.primary} />
              <Text style={[styles.stageHint, { color: colors.textPrimary }]}>
                {booking.status === 'accepted'
                  ? t('stageNavAcceptedHint')
                  : t('stageNavInProgressHint')}
              </Text>
            </View>
            {booking.status === 'accepted' ? (
              <>
                <PrimaryButton
                  title={t('navigateToPickupCta')}
                  icon={Navigation}
                  onPress={() => openMapsUrl(buildPickupNavigationUrl(resolvedPickup))}
                  fullWidth
                />
                {resolvedDestination || resolvedStops.length > 0 ? (
                  <PrimaryButton
                    title={t('previewFullRouteBtn')}
                    icon={Route}
                    variant="outline"
                    onPress={() =>
                      openMapsUrl(
                        buildMultiStopRouteUrl(
                          resolvedPickup,
                          resolvedStops,
                          resolvedDestination,
                          false,
                        ),
                      )
                    }
                    fullWidth
                    style={styles.stackedBtn}
                  />
                ) : null}
              </>
            ) : (
              <PrimaryButton
                title={t('navigateFullRouteCta')}
                icon={Navigation}
                onPress={() =>
                  openMapsUrl(
                    buildMultiStopRouteUrl(resolvedPickup, resolvedStops, resolvedDestination, true),
                  )
                }
                fullWidth
              />
            )}
          </AppCard>
        ) : null}

        {isRunning || isAgreeing ? null : (
          <View style={styles.quickRow}>
            <QuickTile
              icon={MessageCircle}
              label={t(chatMode === 'coordinate' ? 'chatTripChat' : 'bk5_tileChat')}
              onPress={() => setShowChat(true)}
            />
            {stageMapsUrl && isCompleted ? (
              <QuickTile icon={Navigation} label={t('bk5_tileMaps')} onPress={() => openMapsUrl(stageMapsUrl)} />
            ) : null}
            {canShareLiveTrip ? (
              <>
                <QuickTile icon={Share2} label={t('safety_shareLiveTrip')} onPress={() => setShowShareTrip(true)} />
                <QuickTile icon={ShieldAlert} label={t('sos_tile')} onPress={() => setShowSos(true)} tone="danger" />
              </>
            ) : null}
          </View>
        )}

        {/* Customer contact */}
        {phoneUnlocked ? (
          <AppCard
            variant="outlined"
            padding="md"
            style={styles.card}
            onPress={callCustomer}
            accessibilityLabel={`${t('bk5_tileCall')} ${customerName}`}
          >
            <View style={styles.contactRow}>
              <IconBadge icon={Phone} tone="success" size="md" />
              <View style={styles.contactTextWrap}>
                <Text style={[styles.routeLabel, { color: colors.textSecondary }]}>
                  {t('customerContact')}
                </Text>
                <Text style={[styles.contactPhone, { color: colors.textPrimary }]}>
                  {customerPhone}
                </Text>
                {showContactExpiryNote ? (
                  <Text style={[styles.privacyNote, { color: colors.textSecondary }]}>
                    {t('contactPrivacy_expiresIn', { hours: contactPrivacy.hoursRemaining ?? 0 })}
                  </Text>
                ) : null}
              </View>
              <Text style={[styles.goBtnText, { color: colors.primary }]}>{t('bk5_tileCall')}</Text>
            </View>
          </AppCard>
        ) : showContactHiddenPill ? (
          <View style={[styles.privacyPill, styles.card, { backgroundColor: colors.surfaceSunken }]}>
            <Lock size={14} color={colors.textSecondary} />
            <Text style={[styles.privacyPillText, { color: colors.textSecondary }]}>
              {t('contactPrivacy_hidden')}
            </Text>
          </View>
        ) : null}

        <SafeArrivalCard booking={booking} style={styles.card} />

        {/* Feature 4: Guardian Mode / Car Drop Details (respects 24h contact auto-hide; NEVER shows dropoffOtp) */}
        {booking.bookingMode && booking.bookingMode !== 'self' ? (
          <AppCard variant="outlined" padding="md" style={styles.card}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary, marginBottom: 4 }]}>
              {booking.bookingMode === 'guardian'
                ? t('modeGuardianBadgeTitle')
                : t('modeCarDropBadgeTitle')}
            </Text>
            {booking.bookingMode === 'guardian' && booking.guardianDetails ? (
              <View style={{ gap: 4 }}>
                <Text style={[styles.escrowLabel, { color: colors.textPrimary }]}>
                  {booking.guardianDetails.passengerName}
                </Text>
                {contactPrivacy.canShowDirectPhone && booking.guardianDetails.passengerPhone ? (
                  <TouchableOpacity
                    onPress={() => dial(booking.guardianDetails!.passengerPhone)}
                  >
                    <Text style={[styles.escrowLabel, { color: colors.primary, fontWeight: '700' }]}>
                      {booking.guardianDetails.passengerPhone}
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <Text style={[styles.escrowLabel, { color: colors.textSecondary }]}>
                    {t('contactPrivacy_hidden')}
                  </Text>
                )}
                {booking.guardianDetails.pickupNote ? (
                  <Text style={[styles.escrowLabel, { color: colors.textSecondary }]}>
                    {booking.guardianDetails.pickupNote}
                  </Text>
                ) : null}
              </View>
            ) : null}
            {booking.bookingMode === 'car_drop' && booking.carDropDetails ? (
              <View style={{ gap: 4 }}>
                <Text style={[styles.escrowLabel, { color: colors.textPrimary }]}>
                  {booking.carDropDetails.dropoffHandoverType === 'receiver'
                    ? t('modeCarDropReceiverSummary', { name: booking.carDropDetails.receiverName || '' })
                    : t('modeCarDropParkSummary', { note: booking.carDropDetails.parkingInstructions || '' })}
                </Text>
                {booking.carDropDetails.dropoffHandoverType === 'receiver' &&
                contactPrivacy.canShowDirectPhone &&
                booking.carDropDetails.receiverPhone ? (
                  <TouchableOpacity
                    onPress={() => dial(booking.carDropDetails!.receiverPhone)}
                  >
                    <Text style={[styles.escrowLabel, { color: colors.primary, fontWeight: '700' }]}>
                      {booking.carDropDetails.receiverPhone}
                    </Text>
                  </TouchableOpacity>
                ) : null}
                <Text style={[styles.escrowLabel, { color: colors.textSecondary }]}>
                  {`${t('modeReturnTravelLabel')}: ${booking.carDropDetails.returnTravelAllowanceNote}${
                    booking.carDropDetails.returnAllowanceAmount ? ` (₹${booking.carDropDetails.returnAllowanceAmount})` : ''
                  }`}
                </Text>
              </View>
            ) : null}
          </AppCard>
        ) : null}

        {/* Everything else, one tap away */}
        <CollapsibleCard
          title={t('bdTripDetails')}
          summary={[pickupText, resolvedDestination?.address || t('asDirected')].join(' → ')}
          icon={MapPin}
          style={styles.card}
          testID="driver-trip-details"
        >
          <InfoRow icon={Route} label={t('tripType')} value={isOutstation ? t('outstation') : t('localWithinCity')} />
          <InfoRow icon={CalendarDays} label={t('schedule')} value={dateSpanDisplay} />
          <InfoRow
            icon={Clock}
            label={t('startTime')}
            value={booking.estimatedPickupTime || booking.startTime || ''}
          />
          {booking.estimatedReturnTime ? (
            <InfoRow
              icon={Clock}
              label={t('estimatedReturnTime')}
              value={booking.estimatedReturnTime}
            />
          ) : null}
          {booking.tripDirection ? (
            <InfoRow
              icon={Repeat}
              label={t('tripDirectionLabel')}
              value={booking.tripDirection === 'one_way' ? t('oneWayOption') : t('roundTripOption')}
            />
          ) : null}
          {booking.vehicleType ? (
            <InfoRow
              icon={Car}
              label={t('vehicleTypeLabel')}
              value={
                formatCarModelWithTransmission(
                  booking.carModel,
                  booking.transmission ? (booking.transmission === 'automatic' ? t('autoTransmission') : t('manualTransmission')) : ''
                ) ??
                `${t(getVehicleLabelKey(booking.vehicleType))}${
                  booking.transmission
                    ? ` (${
                        booking.transmission === 'automatic'
                          ? t('autoTransmission')
                          : t('manualTransmission')
                      })`
                    : ''
                }`
              }
            />
          ) : null}
          {booking.carRegistrationNumber ? (
            <InfoRow icon={Car} label={t('carNumberLabel')} value={booking.carRegistrationNumber} />
          ) : null}
          <View style={[styles.routeBlock, { backgroundColor: colors.surfaceSunken }]}>
            <View style={styles.routeRow}>
              <View style={styles.routeMarkerCol}>
                <CircleDot size={18} color={colors.success} />
                <View style={[styles.routeLine, { backgroundColor: colors.borderStrong }]} />
              </View>
              <View style={styles.routeTextCol}>
                <Text style={[styles.routeLabel, { color: colors.textSecondary }]}>
                  {t('pickupLocation')}
                </Text>
                <Text style={[styles.routeAddress, { color: colors.textPrimary }]}>
                  {pickupText}
                </Text>
              </View>
            </View>

            {resolvedStops.map((stop, idx) => (
              <View key={`stop-${idx}`} style={styles.routeRow}>
                <View style={styles.routeMarkerCol}>
                  <View style={[styles.stopMarker, { backgroundColor: colors.primarySoft }]}>
                    <Text style={[styles.stopMarkerText, { color: colors.primarySoftText }]}>
                      {idx + 1}
                    </Text>
                  </View>
                  <View style={[styles.routeLine, { backgroundColor: colors.borderStrong }]} />
                </View>
                <View style={styles.routeTextCol}>
                  <Text style={[styles.routeLabel, { color: colors.textSecondary }]}>
                    {t('intermediateStopLabel', { index: idx + 1 })}
                  </Text>
                  <Text style={[styles.routeAddress, { color: colors.textPrimary }]}>
                    {stop.address || stop.area}
                  </Text>
                </View>
                {showGoPerLeg ? (
                  <TouchableOpacity
                    style={[styles.goBtn, { backgroundColor: colors.primarySoft }]}
                    onPress={() => openMapsUrl(buildSingleStopNavigationUrl(stop))}
                    accessibilityRole="button"
                    accessibilityLabel={t('goToLegBtn')}
                    hitSlop={theme.hitSlop}
                  >
                    <Navigation size={14} color={colors.primarySoftText} />
                    <Text style={[styles.goBtnText, { color: colors.primarySoftText }]}>
                      {t('goToLegBtn')}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ))}

            <View style={styles.routeRow}>
              <View style={styles.routeMarkerCol}>
                <Flag size={18} color={colors.danger} />
              </View>
              <View style={styles.routeTextCol}>
                <Text style={[styles.routeLabel, { color: colors.textSecondary }]}>
                  {t('destinationLocation')}
                </Text>
                <Text style={[styles.routeAddress, { color: colors.textPrimary }]}>
                  {resolvedDestination?.address || t('asDirected')}
                </Text>
              </View>
              {showGoPerLeg && resolvedDestination ? (
                <TouchableOpacity
                  style={[styles.goBtn, { backgroundColor: colors.primarySoft }]}
                  onPress={() => openMapsUrl(buildSingleStopNavigationUrl(resolvedDestination))}
                  accessibilityRole="button"
                  accessibilityLabel={t('goToLegBtn')}
                  hitSlop={theme.hitSlop}
                >
                  <Navigation size={14} color={colors.primarySoftText} />
                  <Text style={[styles.goBtnText, { color: colors.primarySoftText }]}>
                    {t('goToLegBtn')}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          {booking.distanceKm ? (
            <InfoRow
              icon={Gauge}
              label={t('roadDistanceLabel')}
              value={`${booking.distanceKm} km`}
            />
          ) : null}
          {booking.foodAllowanceAmount && booking.foodAllowanceAmount > 0 ? (
            <InfoRow
              icon={Utensils}
              label={t('foodAllowance')}
              value={`₹${booking.foodAllowanceAmount} ${
                (booking.daysCount || 1) > 1
                  ? t('daysBracket', { count: booking.daysCount || 1 })
                  : t('mandatoryTag')
              }`}
            />
          ) : null}
          {canView && hasAnyCoords ? (
            <View style={styles.mapWrap}>
              <TripMapView
                pickupLocation={resolvedPickup}
                stops={resolvedStops}
                destinationLocation={resolvedDestination}
                showRadiusCircle={false}
                height={220}
              />
            </View>
          ) : null}
        </CollapsibleCard>

        {booking.haltAgreement ? (
          <CollapsibleCard title={t('rdHaltTitle')} icon={Hourglass} style={styles.card} testID="driver-trip-halt">
            <OutstationHaltCard
              mode="readonly"
              agreement={booking.haltAgreement}
              isMultiDay={Boolean(booking.isMultiDay || (booking.daysCount ?? 1) > 1)}
              locked={isHaltAgreementLocked(booking)}
              foodAllowancePerDay={booking.rateCardSnapshot?.foodAllowancePerDay}
            />
          </CollapsibleCard>
        ) : null}

        <CollapsibleCard
          title={t('rdFareBreakdown')}
          value={formatCurrency(priceAmount)}
          icon={Wallet}
          style={styles.card}
          testID="driver-trip-fare"
        >
          {showPaymentSplit && !isCompleted && !isCancelled ? renderPaymentSplit() : null}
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
            vehicleMultiplier={
              booking.vehicleType
                ? getVehicleMultiplier(booking.vehicleType, booking.rateCardSnapshot)
                : undefined
            }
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

          {Array.isArray(booking.extensionHistory) && booking.extensionHistory.length > 0 ? (
            <View style={styles.innerSection}>
              <Text style={[styles.cardTitle, { color: colors.textPrimary, marginBottom: theme.spacing.xs }]}>{t('extHistoryTitle')}</Text>
              {booking.extensionHistory.map((h, idx) => (
                <View key={`drv-ext-hist-${idx}`} style={styles.escrowRow}>
                  <Text style={[styles.escrowLabel, { color: colors.textSecondary, flex: 1 }]}>
                    {t('extHistoryRow', {
                      from: formatIsoToDisplay(h.previousEndDate),
                      to: formatIsoToDisplay(h.newEndDate),
                      days: h.addedDays,
                    })}
                  </Text>
                  <Text style={[styles.escrowPillText, theme.tabularNums, { color: colors.success }]}>
                    {`+${formatCurrency(h.addedAmount)}`}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}

          {isCompleted ? <LiveTripMeterCard booking={booking} role="driver" style={styles.innerSection} /> : null}
        </CollapsibleCard>

        {canUseCarHandover ? (
          <CollapsibleCard title={t('baHandoverProof')} icon={Camera} style={styles.card} testID="driver-trip-handover">
            <CarHandoverRow
              record={handoverRecord}
              onPress={() => setShowHandover(true)}
              style={styles.card}
            />
          {/* Feature 6: Post-Trip Car Handover Status Card */}
          {booking.postTripHandover ? (
            <PostTripSignOffCard
              handover={booking.postTripHandover}
              preTripHandover={booking.preTripHandover}
              role="driver"
              canCustomerAct={false}
              style={styles.card}
            />
          ) : null}
          </CollapsibleCard>
        ) : null}

        {isLiveTrip ? (
          <CollapsibleCard
            title={t('baHelp')}
            summary={t('baHelpSub')}
            icon={XCircle}
            tone="neutral"
            style={styles.card}
            testID="driver-trip-help"
          >
            <PrimaryButton
              title={actionLoading ? t('loading') : t('cancelTrip')}
              variant="danger"
              onPress={handleCancelTrip}
              disabled={actionLoading}
              fullWidth
              style={styles.actionBtn}
            />
          </CollapsibleCard>
        ) : null}
      </ScrollView>

      {isRunning ? (
        <View
          style={[
            styles.sosBar,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.borderSubtle,
              paddingBottom: Math.max(insets.bottom, theme.spacing.sm),
            },
          ]}
          testID="sos-bar"
        >
          {/* A new key gives a fresh track once the alert has been closed. */}
          <SlideToSosTrack key={showSos ? 'open' : 'ready'} onActivate={openSosFromSlide} testID="pinned-sos-track" />
        </View>
      ) : null}

      <BookingChatModal
        visible={showChat}
        onClose={() => setShowChat(false)}
        booking={booking}
        currentUserRole="driver"
        currentUserName={t('driverLabel')}
        onOpenTripControls={() => {
          setShowChat(false);
          const y =
            booking.pendingExtension?.status === 'pending' ? pendingExtensionY.current : tripMeterY.current;
          scrollRef.current?.scrollTo({ y, animated: true });
        }}
      />

      {canShareLiveTrip ? (
        <ShareTripSafetySheet
          visible={showShareTrip}
          onClose={() => setShowShareTrip(false)}
          bookingId={booking.id}
          ownerUid={getAuth().currentUser?.uid}
          senderRole="driver"
          senderName={booking.driverSummary?.name}
          counterpartyName={customerName}
          pickup={pickupText}
          destination={resolvedDestination?.address}
          date={booking.date}
          time={booking.startTime}
          statusLabel={booking.status === 'in_progress' ? t('status_in_progress') : t('status_accepted')}
        />
      ) : null}

      {canShareLiveTrip ? (
        <SosPanicModal
          visible={showSos}
          onClose={() => {
            setShowSos(false);
            setSosConfirmed(false);
          }}
          alreadyConfirmed={sosConfirmed}
          role="driver"
          senderName={booking.driverSummary?.name}
          counterpartyName={customerName}
          counterpartyPhone={customerPhone}
          counterpartyId={booking.customerId}
          bookingId={booking.id}
          pickup={pickupText}
          destination={resolvedDestination?.address}
        />
      ) : null}

      {booking.status === 'accepted' ? (
        <StartTripOtpModal
          visible={showStartOtp}
          onClose={() => setShowStartOtp(false)}
          expectedOtp={getExpectedStartTripOtp(booking)}
          loading={actionLoading}
          onVerified={() => {
            setShowStartOtp(false);
            setStartOtpVerified(true);
            setShowStartHandover(true);
          }}
        />
      ) : null}

      {booking.status === 'accepted' ? (
        <CarHandoverModal
          visible={showStartHandover}
          onClose={() => setShowStartHandover(false)}
          bookingId={booking.id}
          onSaved={setHandoverRecord}
          onSubmitStart={handleSubmitStartHandover}
          isOutstation={isOutstation}
        />
      ) : null}

      {canUseCarHandover ? (
        <CarHandoverModal
          visible={showHandover}
          onClose={() => setShowHandover(false)}
          bookingId={booking.id}
          onSaved={setHandoverRecord}
          submittedHandover={booking.preTripHandover}
        />
      ) : null}

      <RateCustomerModal
        visible={showRateCustomerModal}
        onClose={() => setShowRateCustomerModal(false)}
        customerName={customerName}
        submitting={ratingSubmitting}
        onSubmit={handleSubmitCustomerReview}
      />

      <PostTripHandoverModal
        visible={showPostTripHandoverModal}
        onClose={() => setShowPostTripHandoverModal(false)}
        startOdometerKm={resolveStartOdometerKm(booking) ?? parseStartOdoFromRecord(handoverRecord)}
        preTripHandover={booking.preTripHandover}
        bookingMode={booking.bookingMode || 'self'}
        carDropDetails={booking.carDropDetails}
        expectedDropoffOtp={booking.dropoffOtp}
        submitting={actionLoading}
        onSubmit={handleSubmitPostTripHandover}
      />

      <BottomSheetModal
        visible={showCompletionModal}
        onClose={() => setShowCompletionModal(false)}
        title={t('completionModalTitle')}
      >
        <SheetScrollView>
        <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
          {t('odometerReadingLabel')}
        </Text>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: colors.inputBackground,
              color: colors.textOnSurface,
              borderColor: colors.borderSubtle,
            },
          ]}
          value={odometerInput}
          onChangeText={setOdometerInput}
          placeholder={t('odometerPlaceholder')}
          placeholderTextColor={colors.inputPlaceholder}
          keyboardType="numeric"
        />

        <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
          {t('tollsExtrasLabel')}
        </Text>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: colors.inputBackground,
              color: colors.textOnSurface,
              borderColor: colors.borderSubtle,
            },
          ]}
          value={tollsInput}
          onChangeText={setTollsInput}
          placeholder={t('tollsExtrasPlaceholder')}
          placeholderTextColor={colors.inputPlaceholder}
          keyboardType="numeric"
        />

        <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
          {t('completionNoteLabel')}
        </Text>
        <TextInput
          style={[
            styles.input,
            styles.inputMultiline,
            {
              backgroundColor: colors.inputBackground,
              color: colors.textOnSurface,
              borderColor: colors.borderSubtle,
            },
          ]}
          value={completionNoteInput}
          onChangeText={setCompletionNoteInput}
          placeholder={t('completionNotePlaceholder')}
          placeholderTextColor={colors.inputPlaceholder}
          multiline
          maxLength={200}
        />

        <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
          {t('completionProof_title')}
        </Text>
        <View style={styles.proofRow}>
          {(
            [
              { kind: 'receipt', label: t('completionProof_receipt'), uri: receiptUri },
              { kind: 'odometer', label: t('completionProof_endOdometer'), uri: endOdometerUri },
            ] as const
          ).map(item => (
            <View key={item.kind} style={styles.proofTileWrap}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={item.label}
                onPress={() => handlePickProofPhoto(item.kind)}
                disabled={actionLoading}
                style={[
                  styles.proofTile,
                  { backgroundColor: colors.surfaceSunken, borderColor: colors.borderSubtle },
                ]}
              >
                {item.uri ? (
                  <Image source={{ uri: item.uri }} style={styles.proofThumb} />
                ) : (
                  <>
                    <Camera size={20} color={colors.textSecondary} />
                    <Text
                      style={[styles.proofTileText, { color: colors.textSecondary }]}
                    >
                      {item.label}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
              {item.uri ? (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={t('completionProof_remove', { label: item.label })}
                  onPress={() =>
                    item.kind === 'receipt' ? setReceiptUri(null) : setEndOdometerUri(null)
                  }
                  hitSlop={8}
                  style={[styles.proofRemove, { backgroundColor: colors.primary }]}
                >
                  <X size={14} color={colors.textOnPrimary} />
                </TouchableOpacity>
              ) : null}
            </View>
          ))}
        </View>

        <PrimaryButton
          title={actionLoading ? t('loading') : t('submitCompletionRequestBtn')}
          onPress={handleSubmitCompletionWithExtras}
          disabled={actionLoading}
          fullWidth
          style={styles.actionBtn}
        />
        <PrimaryButton
          title={t('cancel')}
          variant="ghost"
          onPress={() => setShowCompletionModal(false)}
          disabled={actionLoading}
          fullWidth
          style={styles.stackedBtn}
        />
        </SheetScrollView>
      </BottomSheetModal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: theme.spacing.md },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  loadingText: { ...theme.typography.bodyMd, marginTop: theme.spacing.sm },
  errorTitle: { ...theme.typography.heading, marginTop: theme.spacing.sm },
  errorBody: {
    ...theme.typography.bodyMd,
    textAlign: 'center',
    marginBottom: theme.spacing.md,
  },
  card: { marginBottom: theme.spacing.md },
  privacyNote: { ...theme.typography.small, marginTop: theme.spacing.xs },
  privacyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.pill,
  },
  privacyPillText: { ...theme.typography.label },
  proofPill: { marginTop: theme.spacing.sm },
  proofRow: { flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.sm },
  proofTileWrap: { flex: 1 },
  proofTile: {
    height: 96,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    padding: theme.spacing.sm,
    overflow: 'hidden',
  },
  proofTileText: { ...theme.typography.small, textAlign: 'center' },
  proofThumb: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  proofRemove: {
    position: 'absolute',
    top: theme.spacing.xs,
    right: theme.spacing.xs,
    width: 24,
    height: 24,
    borderRadius: theme.radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { ...theme.typography.subheading, marginBottom: theme.spacing.sm },
  flexText: { flex: 1, marginBottom: 0 },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  bookingIdText: {
    ...theme.typography.small,
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
  },
  heroName: { ...theme.typography.heading, marginTop: theme.spacing.sm },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.xs,
  },
  infoLeft: {
    flex: 1,
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginRight: theme.spacing.md,
  },
  infoLabel: { ...theme.typography.bodyMd, flexShrink: 1 },
  infoValue: {
    ...theme.typography.bodyMd,
    ...theme.tabularNums,
    fontWeight: '600',
    flexShrink: 0,
    maxWidth: '48%',
    textAlign: 'right',
  },
  // 3-column wrapping grid (see BookingDetails): 1/3-wide cells, even 8dp gutters.
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: theme.spacing.sm,
    marginHorizontal: -theme.spacing.xs,
    marginBottom: theme.spacing.md,
  },
  quickCell: { width: '33.3333%', paddingHorizontal: theme.spacing.xs },
  halfCell: { width: '50%', paddingHorizontal: theme.spacing.xs },
  tileDisabled: { opacity: 0.55 },
  sosBar: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
  },
  innerSection: { marginTop: theme.spacing.md },
  heroWhen: { ...theme.typography.bodyMd, ...theme.tabularNums, marginTop: theme.spacing.xs },
  quickTile: {
    flex: 1,
    minHeight: 72,
    borderRadius: theme.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.md,
  },
  quickTileLabel: { ...theme.typography.small, fontSize: 13, textAlign: 'center' },
  routeBlock: {
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  routeRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm },
  routeMarkerCol: { width: 22, alignItems: 'center' },
  routeLine: { width: 2, flex: 1, minHeight: 18, marginVertical: theme.spacing.xxs },
  routeTextCol: { flex: 1, paddingBottom: theme.spacing.md },
  routeLabel: { ...theme.typography.small },
  routeAddress: { ...theme.typography.bodyMd, fontWeight: '600', marginTop: theme.spacing.xxs },
  stopMarker: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopMarkerText: { ...theme.typography.micro, fontWeight: '700' },
  goBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xxs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.pill,
    flexShrink: 0,
  },
  goBtnText: { ...theme.typography.label },
  mapWrap: { borderRadius: theme.radii.md, overflow: 'hidden' },
  stageHintRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  stageHint: { ...theme.typography.bodyMd, flex: 1 },
  stackedBtn: { marginTop: theme.spacing.sm },
  contactRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  contactTextWrap: { flex: 1 },
  contactPhone: {
    ...theme.typography.bodyLg,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
    marginBottom: theme.spacing.sm,
  },
  bannerTextWrap: { flex: 1 },
  bannerTitle: { ...theme.typography.bodyMd, fontWeight: '700' },
  bannerBody: { ...theme.typography.small, marginTop: theme.spacing.xxs },
  bannerQuote: {
    ...theme.typography.small,
    fontStyle: 'italic',
    marginTop: theme.spacing.xs,
  },
  actionBtn: { marginTop: theme.spacing.sm },
  subCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
    marginBottom: theme.spacing.sm,
  },
  subCardLabel: { ...theme.typography.bodyMd, flex: 1 },
  subCardAmount: {
    ...theme.typography.subheading,
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
  },
  commissionNote: { ...theme.typography.small, fontWeight: '600', marginTop: theme.spacing.sm },
  escrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.xs,
  },
  escrowLabel: { ...theme.typography.small, flex: 1 },
  escrowPill: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
    flexShrink: 0,
  },
  escrowPillText: { ...theme.typography.micro, fontWeight: '700' },
  priceHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.xs },
  priceBadge: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
    flexShrink: 1,
    alignSelf: 'flex-start',
  },
  priceBadgeText: { ...theme.typography.micro, fontWeight: '700' },
  priceAmount: {
    ...theme.typography.title,
    fontVariant: ['tabular-nums'],
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  offerBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
    marginTop: theme.spacing.md,
  },
  offerTitle: {
    ...theme.typography.bodyMd,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  inputLabel: {
    ...theme.typography.label,
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.xs,
  },
  input: {
    borderWidth: 1,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    minHeight: theme.minTouch,
    ...theme.typography.bodyMd,
  },
  inputMultiline: { minHeight: 88, textAlignVertical: 'top' },
});

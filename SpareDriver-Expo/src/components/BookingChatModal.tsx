import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  FlatList,
  TextInput,
  Pressable,
  ActivityIndicator,
  Platform,
  Keyboard,
} from 'react-native';
import { appAlert } from '../utils/appDialog';
import {
  ArrowLeft,
  Send,
  IndianRupee,
  Check,
  X,
  Repeat,
  CheckCircle2,
  XCircle,
  Info,
  MessageSquare,
  BadgeIndianRupee,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { theme } from '../theme';
import { KeyboardAvoidingContainer } from './KeyboardAwareScrollView';
import { Booking, BookingMessage } from '../types';
import { ChatService } from '../services/chatService';
import {
  computeNegotiatedBookingTotal,
  formatCurrency,
  getBookingFixedAddonsTotal,
} from '../utils/pricingUtils';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconBadge, IconBadgeTone, resolveTone } from './IconBadge';
import { TermsConsentRow } from './TermsConsentRow';
import { recordTermsConsent } from '../utils/legalTermsContent';

interface BookingChatModalProps {
  visible: boolean;
  onClose: () => void;
  booking: Booking;
  currentUserRole: 'customer' | 'driver';
  currentUserName: string;
}

const formatTime = (iso?: string): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  try {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
};

export const BookingChatModal: React.FC<BookingChatModalProps> = ({
  visible,
  onClose,
  booking,
  currentUserRole,
  currentUserName,
}) => {
  const [messages, setMessages] = useState<BookingMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);

  // Negotiation Offer State
  const [showOfferInput, setShowOfferInput] = useState(false);
  const [offerAmount, setOfferAmount] = useState('');
  const [offerNote, setOfferNote] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [driverTermsAccepted, setDriverTermsAccepted] = useState(false);
  const requiresDriverConsent = currentUserRole === 'driver';

  const flatListRef = useRef<FlatList>(null);
  const inputRef = useRef<TextInput>(null);
  const isSendingRef = useRef(false);
  const currentUid = getAuth().currentUser?.uid;

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!visible || !booking?.id) return;
    setLoading(true);

    const unsubscribe = ChatService.subscribeMessages(
      booking.id,
      (msgs) => {
        setMessages(msgs);
        setLoading(false);
      },
      (err) => {
        console.warn('Chat subscription error:', err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [visible, booking?.id]);

  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => {
        setTimeout(() => {
          flatListRef.current?.scrollToEnd({ animated: true });
        }, 100);
      }
    );
    return () => {
      showSub.remove();
    };
  }, []);

  const handleSendMessage = async () => {
    const trimmed = inputText.trim();
    if (!trimmed || sending || isSendingRef.current) return;

    isSendingRef.current = true;
    setSending(true);
    try {
      await ChatService.sendMessage({
        bookingId: booking.id,
        text: trimmed,
        senderRole: currentUserRole,
        senderName: currentUserName || (currentUserRole === 'customer' ? 'Customer' : 'Driver'),
      });
      setInputText('');
    } catch (e: any) {
      appAlert(t('error'), e.message || t('failedSendMessage'), undefined, { variant: 'danger' });
    } finally {
      setSending(false);
      setTimeout(() => {
        isSendingRef.current = false;
      }, 400);
    }
  };

  const handleProposePrice = async () => {
    const num = parseFloat(offerAmount);
    if (!offerAmount.trim() || isNaN(num) || num <= 0) {
      appAlert(t('error'), t('invalidPositiveAmount'), undefined, { variant: 'warning' });
      return;
    }

    setActionLoading(true);
    try {
      await ChatService.proposePrice({
        bookingId: booking.id,
        amount: num,
        proposedBy: currentUserRole,
        proposedByName: currentUserName || (currentUserRole === 'customer' ? t('customerLabel') : t('driverLabel')),
        note: offerNote.trim() || undefined,
      });
      setShowOfferInput(false);
      setOfferAmount('');
      setOfferNote('');
    } catch (e: any) {
      appAlert(t('error'), e.message || t('failedSubmitProposal'), undefined, { variant: 'danger' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleRespondToOffer = async (response: 'accept' | 'reject' | 'counter') => {
    if (response === 'counter') {
      setShowOfferInput(true);
      return;
    }

    // Drivers must accept the Intermediary Terms before taking on any trip.
    if (response === 'accept' && requiresDriverConsent && !driverTermsAccepted) {
      appAlert(t('termsConsentRequiredTitle'), t('termsConsentRequiredBody'), undefined, { variant: 'warning' });
      return;
    }

    const pendingOfferAmt = booking.currentOffer?.amount || 0;
    const projectedTotalAmt = computeNegotiatedBookingTotal(booking, pendingOfferAmt);
    appAlert(
      response === 'accept' ? t('acceptOffer') : t('declineOffer'),
      response === 'accept'
        ? t('confirmAcceptOfferPrompt', { amount: projectedTotalAmt.toString() })
        : t('confirmDeclineOfferPrompt'),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: response === 'accept' ? t('acceptOffer') : t('declineOffer'),
          style: response === 'accept' ? 'default' : 'destructive',
          onPress: async () => {
            setActionLoading(true);
            try {
              if (response === 'accept' && requiresDriverConsent) {
                await recordTermsConsent('driver_accept', booking.id);
              }
              await ChatService.respondToOffer({
                bookingId: booking.id,
                response,
                responderRole: currentUserRole,
                responderName: currentUserName || (currentUserRole === 'customer' ? 'Customer' : 'Driver'),
              });
            } catch (e: any) {
              appAlert(t('error'), e.message || t('failedUpdateOffer'), undefined, { variant: 'danger' });
            } finally {
              setActionLoading(false);
            }
          },
        },
      ], { variant: response === 'accept' ? 'confirm' : 'danger' }
    );
  };

  const activeOffer = booking.currentOffer;
  const isOfferPending = activeOffer && activeOffer.status === 'pending';
  const isProposedByMe = activeOffer?.proposedBy === currentUserRole;
  const fixedAddonsTotal = getBookingFixedAddonsTotal(booking);
  const pendingTotalWithAddons =
    isOfferPending && activeOffer
      ? computeNegotiatedBookingTotal(booking, activeOffer.amount)
      : undefined;
  const parsedOfferWage = parseFloat(offerAmount);
  const previewTotalWithAddons =
    !isNaN(parsedOfferWage) && parsedOfferWage > 0
      ? computeNegotiatedBookingTotal(booking, parsedOfferWage)
      : undefined;

  const negotiationOpen =
    !booking.agreedPrice &&
    booking.status !== 'completed' &&
    !booking.status.includes('cancelled');
  const awaitingMyResponse = !!isOfferPending && !isProposedByMe;
  const canSend = !!inputText.trim() && !sending;

  const bannerLabel = booking.agreedPrice
    ? t('agreedPrice')
    : isOfferPending && activeOffer
    ? t('pendingOfferBy', {
        name: isProposedByMe ? t('you') : activeOffer.proposedByName || activeOffer.proposedBy,
      })
    : t('indicativePrice');

  let bannerMeta: string | null = null;
  if (booking.agreedPrice && booking.agreedDriverWage !== undefined) {
    bannerMeta = `${t('agreedDriverWageLabel')}: ${formatCurrency(booking.agreedDriverWage)}${
      fixedAddonsTotal > 0 ? ` • ${t('fixedAllowancesTotalLabel')}: ${formatCurrency(fixedAddonsTotal)}` : ''
    }`;
  } else if (isOfferPending && activeOffer) {
    bannerMeta = `${t('proposedWageLabel')}: ${formatCurrency(activeOffer.amount)}${
      fixedAddonsTotal > 0 ? ` + ${t('fixedAllowancesTotalLabel')}: ${formatCurrency(fixedAddonsTotal)}` : ''
    }`;
  } else if (booking.baseDriverWage !== undefined) {
    bannerMeta = `${t('baseDriverWageLabel')}: ${formatCurrency(booking.baseDriverWage)}${
      fixedAddonsTotal > 0 ? ` + ${t('fixedAllowancesTotalLabel')}: ${formatCurrency(fixedAddonsTotal)}` : ''
    }`;
  }

  const bannerTone: IconBadgeTone = booking.agreedPrice
    ? 'success'
    : isOfferPending
    ? 'warning'
    : 'primary';

  const renderOfferAction = (
    label: string,
    Icon: LucideIcon,
    tone: IconBadgeTone,
    solid: boolean,
    onPress: () => void,
  ) => {
    const { bg, fg } = resolveTone(colors, tone, solid);
    return (
      <Pressable
        key={label}
        onPress={onPress}
        disabled={actionLoading}
        accessibilityRole="button"
        accessibilityLabel={label}
        hitSlop={theme.hitSlop}
        style={({ pressed }) => [
          styles.offerAction,
          { backgroundColor: bg, opacity: actionLoading ? 0.6 : pressed ? 0.85 : 1 },
        ]}
      >
        <Icon size={16} color={fg} strokeWidth={2.2} />
        <Text style={[styles.offerActionText, { color: fg }]} numberOfLines={2}>
          {label}
        </Text>
      </Pressable>
    );
  };

  const renderSystemMessage = (item: BookingMessage) => {
    let tone: IconBadgeTone = 'neutral';
    let Icon: LucideIcon = Info;
    if (item.type === 'offer_accepted') {
      tone = 'success';
      Icon = CheckCircle2;
    } else if (item.type === 'offer_rejected') {
      tone = 'danger';
      Icon = XCircle;
    } else if (item.type === 'price_offer' || item.type === 'offer_countered') {
      tone = 'warning';
      Icon = BadgeIndianRupee;
    }
    const { bg, fg } = resolveTone(colors, tone, false);
    const time = formatTime(item.createdAt);
    return (
      <View style={styles.systemBubbleContainer}>
        <View style={[styles.systemBubble, { backgroundColor: bg }]}>
          <Icon size={16} color={fg} strokeWidth={2.2} />
          <View style={styles.systemTextCol}>
            <Text style={[styles.systemText, { color: fg }]}>{item.text}</Text>
          </View>
          {time ? <Text style={[styles.systemTime, { color: fg }]}>{time}</Text> : null}
        </View>
      </View>
    );
  };

  const renderChatMessage = (item: BookingMessage) => {
    const isMine = item.senderId === currentUid || item.senderRole === currentUserRole;
    const time = formatTime(item.createdAt);
    return (
      <View style={[styles.bubbleWrapper, isMine ? styles.myWrapper : styles.otherWrapper]}>
        <Text style={[styles.senderLabel, { color: colors.textSecondary }]}>
          {isMine ? t('you') : item.senderName || item.senderRole}
        </Text>
        <View
          style={[
            styles.bubble,
            isMine
              ? [styles.myBubble, { backgroundColor: colors.primary }]
              : [
                  styles.otherBubble,
                  { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle },
                ],
          ]}
        >
          <Text style={[styles.bubbleText, { color: isMine ? colors.textOnPrimary : colors.textPrimary }]}>
            {item.text}
          </Text>
          {time ? (
            <Text
              style={[
                styles.bubbleTime,
                isMine
                  ? { color: colors.textOnPrimary, opacity: 0.8 }
                  : { color: colors.textSecondary },
              ]}
            >
              {time}
            </Text>
          ) : null}
        </View>
      </View>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      {/* Lifts the composer by the measured keyboard overlap only, so devices
          that still resize the window are not padded twice. */}
      <KeyboardAvoidingContainer
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        {/* HEADER */}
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
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t('back')}
            hitSlop={theme.hitSlop}
            style={({ pressed }) => [
              styles.iconBtn,
              { backgroundColor: colors.surfaceSunken, opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <ArrowLeft size={20} color={colors.textPrimary} strokeWidth={2.2} />
          </Pressable>
          <View style={styles.headerCenter}>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]} numberOfLines={1}>
              {t('chatTitle')}
            </Text>
            <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]} numberOfLines={1}>
              #{booking.id.substring(0, 8)} • {booking.date}
            </Text>
          </View>
          <View style={styles.iconBtnSpacer} />
        </View>

        {/* WAGE OFFER CARD */}
        <View style={[styles.offerWrap, { backgroundColor: colors.surface, borderBottomColor: colors.borderSubtle }]}>
          <View
            style={[
              styles.offerCard,
              { backgroundColor: colors.surfaceTinted, borderColor: colors.borderSubtle },
            ]}
          >
            <View style={styles.offerRow}>
              <IconBadge icon={IndianRupee} tone={bannerTone} size="md" />
              <View style={styles.offerTextCol}>
                <Text style={[styles.offerLabel, { color: colors.textSecondary }]} numberOfLines={2}>
                  {bannerLabel}
                </Text>
                <Text style={[styles.offerValue, { color: colors.textPrimary }]} numberOfLines={1}>
                  {formatCurrency(
                    booking.agreedPrice ||
                      pendingTotalWithAddons ||
                      booking.estimatedRate ||
                      booking.indicativePrice ||
                      0
                  )}
                </Text>
              </View>
            </View>
            {bannerMeta ? (
              <Text style={[styles.offerSubMeta, { color: colors.textSecondary }]}>{bannerMeta}</Text>
            ) : null}
            {activeOffer?.note ? (
              <Text style={[styles.offerNote, { color: colors.textSecondary }]}>"{activeOffer.note}"</Text>
            ) : null}

            {/* ACTION CONTROLS */}
            {negotiationOpen && awaitingMyResponse && requiresDriverConsent ? (
              <TermsConsentRow
                checked={driverTermsAccepted}
                onChange={setDriverTermsAccepted}
                style={styles.termsRow}
                testID="chat-offer-terms-consent"
              />
            ) : null}
            {negotiationOpen && awaitingMyResponse ? (
              <View style={styles.responseRow}>
                {renderOfferAction(t('acceptOffer'), Check, 'success', true, () =>
                  handleRespondToOffer('accept'),
                )}
                {renderOfferAction(t('counterOffer'), Repeat, 'primary', false, () =>
                  handleRespondToOffer('counter'),
                )}
                {renderOfferAction(t('declineOffer'), X, 'danger', false, () =>
                  handleRespondToOffer('reject'),
                )}
              </View>
            ) : null}
          </View>

          {/* EXPANDABLE PRICE PROPOSAL FORM (WAGE-ONLY NEGOTIATION) */}
          {negotiationOpen && showOfferInput && (
            <View style={[styles.offerForm, { borderTopColor: colors.borderSubtle }]}>
              <View style={styles.formHeadingRow}>
                <Text style={[styles.inputHeading, { color: colors.textPrimary }]}>
                  {t('proposeDriverWageHeading')}
                </Text>
                <Pressable
                  onPress={() => setShowOfferInput(false)}
                  accessibilityRole="button"
                  accessibilityLabel={t('cancel')}
                  hitSlop={theme.hitSlop}
                >
                  <X size={18} color={colors.textSecondary} />
                </Pressable>
              </View>
              <Text style={[styles.wageOnlyHint, { color: colors.textSecondary }]}>
                {t('wageOnlyNegotiationNote')}
              </Text>
              <View style={styles.inputRow}>
                <View
                  style={[
                    styles.amountField,
                    { backgroundColor: colors.inputBackground, borderColor: colors.border },
                  ]}
                >
                  <IndianRupee size={16} color={colors.textSecondary} />
                  <TextInput
                    style={[styles.amountInput, { color: colors.inputText }]}
                    placeholder={t('enterWagePlaceholder')}
                    placeholderTextColor={colors.inputPlaceholder}
                    keyboardType="numeric"
                    value={offerAmount}
                    onChangeText={setOfferAmount}
                  />
                </View>
                <Pressable
                  style={({ pressed }) => [
                    styles.submitOfferBtn,
                    { backgroundColor: colors.primary },
                    (!offerAmount || actionLoading) && styles.dimmed,
                    pressed && styles.pressed,
                  ]}
                  onPress={handleProposePrice}
                  disabled={!offerAmount || actionLoading}
                  accessibilityRole="button"
                  accessibilityLabel={t('submitOffer')}
                >
                  {actionLoading ? (
                    <ActivityIndicator size="small" color={colors.textOnPrimary} />
                  ) : (
                    <Text style={[styles.submitOfferText, { color: colors.textOnPrimary }]}>
                      {t('submitOffer')}
                    </Text>
                  )}
                </Pressable>
              </View>
              {previewTotalWithAddons !== undefined && (
                <View
                  style={[
                    styles.previewBox,
                    { backgroundColor: colors.primarySoft },
                  ]}
                >
                  <Text style={[styles.previewText, { color: colors.primarySoftText }]}>
                    {t('proposedWageLabel')}: {formatCurrency(Math.round(parsedOfferWage))}
                    {fixedAddonsTotal > 0 ? ` + ${formatCurrency(fixedAddonsTotal)}` : ''}
                    {' • '}
                    {t('estimatedTotalWithAllowances', { total: formatCurrency(previewTotalWithAddons) })}
                  </Text>
                </View>
              )}
              <TextInput
                style={[
                  styles.noteInput,
                  {
                    backgroundColor: colors.inputBackground,
                    color: colors.inputText,
                    borderColor: colors.border,
                  },
                ]}
                placeholder={t('optionalNotePlaceholder')}
                placeholderTextColor={colors.inputPlaceholder}
                value={offerNote}
                onChangeText={setOfferNote}
              />
            </View>
          )}
        </View>

        {/* MESSAGES LIST */}
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.primary} size="large" />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.messagesList}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
            ListEmptyComponent={
              <View style={styles.emptyMessages}>
                <IconBadge icon={MessageSquare} tone="primary" size="lg" shape="circle" />
                <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                  {t('noMessagesYet')}
                </Text>
                <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                  {t('chatIntroText')}
                </Text>
              </View>
            }
            renderItem={({ item }) =>
              item.type !== 'chat' ? renderSystemMessage(item) : renderChatMessage(item)
            }
          />
        )}

        {/* INPUT BAR */}
        <View
          style={[
            styles.inputBar,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.borderSubtle,
              paddingBottom: Math.max(insets.bottom, theme.spacing.sm),
            },
          ]}
        >
          {negotiationOpen && !awaitingMyResponse ? (
            <Pressable
              onPress={() => setShowOfferInput(!showOfferInput)}
              disabled={actionLoading}
              accessibilityRole="button"
              accessibilityLabel={showOfferInput ? t('cancel') : t('proposePrice')}
              hitSlop={theme.hitSlop}
              style={({ pressed }) => [
                styles.roundBtn,
                {
                  backgroundColor: showOfferInput ? colors.primary : colors.primarySoft,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <IndianRupee
                size={20}
                color={showOfferInput ? colors.textOnPrimary : colors.primarySoftText}
                strokeWidth={2.2}
              />
            </Pressable>
          ) : null}
          <TextInput
            ref={inputRef}
            style={[
              styles.chatInput,
              {
                backgroundColor: colors.inputBackground,
                color: colors.inputText,
                borderColor: colors.border,
              },
            ]}
            placeholder={t('typeAMessage')}
            placeholderTextColor={colors.inputPlaceholder}
            value={inputText}
            onChangeText={setInputText}
            multiline
            maxLength={500}
            blurOnSubmit={false}
            returnKeyType="send"
            onSubmitEditing={handleSendMessage}
          />
          <Pressable
            style={({ pressed }) => [
              styles.roundBtn,
              { backgroundColor: colors.primary },
              !canSend && styles.dimmed,
              pressed && styles.pressed,
            ]}
            onPress={handleSendMessage}
            onPressIn={() => {
              if (inputText.trim() && !sending && !isSendingRef.current) {
                handleSendMessage();
              }
            }}
            disabled={!canSend}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityRole="button"
            accessibilityLabel={t('send')}
          >
            {sending ? (
              <ActivityIndicator size="small" color={colors.textOnPrimary} />
            ) : (
              <Send size={20} color={colors.textOnPrimary} strokeWidth={2.2} />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingContainer>
    </Modal>
  );
};

const styles = StyleSheet.create({
  termsRow: { marginTop: theme.spacing.sm },
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.sm + 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnSpacer: { width: 40 },
  headerCenter: { flex: 1, alignItems: 'center', paddingHorizontal: theme.spacing.sm },
  headerTitle: { ...theme.typography.subheading },
  headerSubtitle: { ...theme.typography.small, ...theme.tabularNums, marginTop: 2 },
  offerWrap: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm + 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  offerCard: {
    borderRadius: theme.radii.md,
    borderWidth: 1,
    padding: theme.spacing.sm + 4,
  },
  offerRow: { flexDirection: 'row', alignItems: 'center' },
  offerTextCol: { flex: 1, marginLeft: theme.spacing.sm + 4 },
  offerLabel: { ...theme.typography.micro, textTransform: 'uppercase', letterSpacing: 0.4 },
  offerValue: { ...theme.typography.title, ...theme.tabularNums, marginTop: 2 },
  offerSubMeta: { ...theme.typography.small, ...theme.tabularNums, marginTop: theme.spacing.sm },
  offerNote: { ...theme.typography.small, fontStyle: 'italic', marginTop: theme.spacing.xs },
  responseRow: { flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.sm + 4 },
  offerAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 40,
    borderRadius: theme.radii.pill,
    paddingHorizontal: theme.spacing.sm,
  },
  offerActionText: { ...theme.typography.small, fontWeight: '700' },
  offerForm: {
    marginTop: theme.spacing.sm + 4,
    paddingTop: theme.spacing.sm + 4,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  formHeadingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  inputHeading: { ...theme.typography.label, flex: 1 },
  wageOnlyHint: { ...theme.typography.small, marginTop: theme.spacing.xs, marginBottom: theme.spacing.sm },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  amountField: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.sm + 4,
    height: 44,
  },
  amountInput: {
    flex: 1,
    marginLeft: 6,
    paddingVertical: 0,
    ...theme.typography.bodyLg,
    ...theme.tabularNums,
  },
  submitOfferBtn: {
    height: 44,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  submitOfferText: { ...theme.typography.label },
  previewBox: {
    marginTop: theme.spacing.sm,
    borderRadius: theme.radii.sm,
    paddingHorizontal: theme.spacing.sm + 2,
    paddingVertical: theme.spacing.sm,
  },
  previewText: { ...theme.typography.small, ...theme.tabularNums },
  noteInput: {
    marginTop: theme.spacing.sm,
    borderWidth: 1,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.sm + 4,
    height: 44,
    ...theme.typography.bodyMd,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { ...theme.typography.bodyMd, marginTop: theme.spacing.sm },
  messagesList: { padding: theme.spacing.md, paddingBottom: theme.spacing.lg, flexGrow: 1 },
  emptyMessages: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.xxl,
    paddingHorizontal: theme.spacing.lg,
  },
  emptyTitle: { ...theme.typography.subheading, marginTop: theme.spacing.md },
  emptySubtitle: { ...theme.typography.bodyMd, textAlign: 'center', marginTop: theme.spacing.xs },
  systemBubbleContainer: { alignItems: 'center', marginVertical: theme.spacing.sm },
  systemBubble: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    maxWidth: '92%',
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.sm + 4,
    paddingVertical: theme.spacing.sm,
  },
  systemTextCol: { flexShrink: 1 },
  systemText: { ...theme.typography.small },
  systemAmount: { ...theme.typography.label, ...theme.tabularNums, marginTop: 2 },
  systemTime: { ...theme.typography.micro, ...theme.tabularNums, opacity: 0.8, flexShrink: 0 },
  bubbleWrapper: { marginVertical: theme.spacing.xs, maxWidth: '80%' },
  myWrapper: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  otherWrapper: { alignSelf: 'flex-start', alignItems: 'flex-start' },
  senderLabel: { ...theme.typography.micro, marginBottom: 2, marginHorizontal: 4 },
  bubble: {
    borderRadius: 18,
    paddingHorizontal: theme.spacing.sm + 6,
    paddingTop: theme.spacing.sm,
    paddingBottom: 6,
  },
  myBubble: { borderBottomRightRadius: 4 },
  otherBubble: { borderBottomLeftRadius: 4, borderWidth: 1 },
  bubbleText: { ...theme.typography.bodyMd },
  bubbleTime: { ...theme.typography.micro, ...theme.tabularNums, alignSelf: 'flex-end', marginTop: 2 },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm + 4,
    paddingTop: theme.spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  chatInput: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: theme.spacing.md,
    paddingTop: 11,
    paddingBottom: 11,
    ...theme.typography.bodyMd,
  },
  roundBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  dimmed: { opacity: 0.5 },
  pressed: { opacity: 0.85 },
});

import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  FlatList,
  TextInput,
  TouchableOpacity,
  Pressable,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
} from 'react-native';
import { theme } from '../theme';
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

interface BookingChatModalProps {
  visible: boolean;
  onClose: () => void;
  booking: Booking;
  currentUserRole: 'customer' | 'driver';
  currentUserName: string;
}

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

  const flatListRef = useRef<FlatList>(null);
  const inputRef = useRef<TextInput>(null);
  const isSendingRef = useRef(false);
  const currentUid = getAuth().currentUser?.uid;

  const { colors, isDark } = useAppTheme();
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
      Alert.alert(t('error'), e.message || t('failedSendMessage'));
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
      Alert.alert(t('error'), t('invalidPositiveAmount'));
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
      Alert.alert(t('error'), e.message || t('failedSubmitProposal'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleRespondToOffer = async (response: 'accept' | 'reject' | 'counter') => {
    if (response === 'counter') {
      setShowOfferInput(true);
      return;
    }

    const pendingOfferAmt = booking.currentOffer?.amount || 0;
    const projectedTotalAmt = computeNegotiatedBookingTotal(booking, pendingOfferAmt);
    Alert.alert(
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
              await ChatService.respondToOffer({
                bookingId: booking.id,
                response,
                responderRole: currentUserRole,
                responderName: currentUserName || (currentUserRole === 'customer' ? 'Customer' : 'Driver'),
              });
            } catch (e: any) {
              Alert.alert(t('error'), e.message || t('failedUpdateOffer'));
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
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

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={[styles.container, { backgroundColor: colors.background }]}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        {/* HEADER */}
        <View
          style={[
            styles.header,
            {
              backgroundColor: colors.surface,
              borderBottomColor: colors.border,
              paddingTop: Math.max(insets.top, 12) + 6,
            },
          ]}
        >
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Text style={[styles.closeBtnText, { color: colors.primary }]}>← {t('back')}</Text>
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>{t('chatTitle')}</Text>
            <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
              #{booking.id.substring(0, 8)} • {booking.date}
            </Text>
          </View>
          <View style={{ width: 40 }} />
        </View>

        {/* PRICE NEGOTIATION BANNER */}
        <View
          style={[
            styles.negotiationBanner,
            {
              backgroundColor: isDark ? colors.surfaceVariant : '#EFF6FF',
              borderBottomColor: isDark ? colors.border : '#BFDBFE',
            },
          ]}
        >
          <View style={styles.offerRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.offerLabel, { color: isDark ? colors.primary : '#1E40AF' }]}>
                {booking.agreedPrice
                  ? t('agreedPrice')
                  : isOfferPending
                  ? t('pendingOfferBy', {
                      name: isProposedByMe ? t('you') : activeOffer.proposedByName || activeOffer.proposedBy,
                    })
                  : t('indicativePrice')}
              </Text>
              <Text style={[styles.offerValue, { color: isDark ? '#FFFFFF' : '#1E3A8A' }]}>
                {formatCurrency(
                  booking.agreedPrice ||
                    pendingTotalWithAddons ||
                    booking.estimatedRate ||
                    booking.indicativePrice ||
                    0
                )}
              </Text>
              {booking.agreedPrice && booking.agreedDriverWage !== undefined ? (
                <Text style={[styles.offerSubMeta, { color: isDark ? colors.textSecondary : '#1E40AF' }]}>
                  {t('agreedDriverWageLabel')}: {formatCurrency(booking.agreedDriverWage)}
                  {fixedAddonsTotal > 0 ? ` • ${t('fixedAllowancesTotalLabel')}: ${formatCurrency(fixedAddonsTotal)}` : ''}
                </Text>
              ) : isOfferPending && activeOffer ? (
                <Text style={[styles.offerSubMeta, { color: isDark ? colors.textSecondary : '#1E40AF' }]}>
                  {t('proposedWageLabel')}: {formatCurrency(activeOffer.amount)}
                  {fixedAddonsTotal > 0 ? ` + ${t('fixedAllowancesTotalLabel')}: ${formatCurrency(fixedAddonsTotal)}` : ''}
                </Text>
              ) : booking.baseDriverWage !== undefined ? (
                <Text style={[styles.offerSubMeta, { color: isDark ? colors.textSecondary : '#1E40AF' }]}>
                  {t('baseDriverWageLabel')}: {formatCurrency(booking.baseDriverWage)}
                  {fixedAddonsTotal > 0 ? ` + ${t('fixedAllowancesTotalLabel')}: ${formatCurrency(fixedAddonsTotal)}` : ''}
                </Text>
              ) : null}
              {activeOffer?.note ? (
                <Text style={[styles.offerNote, { color: isDark ? colors.textSecondary : '#3B82F6' }]}>
                  "{activeOffer.note}"
                </Text>
              ) : null}
            </View>

            {/* ACTION CONTROLS */}
            {!booking.agreedPrice &&
              booking.status !== 'completed' &&
              !booking.status.includes('cancelled') && (
                <View style={styles.offerButtons}>
                  {isOfferPending && !isProposedByMe ? (
                    <View style={styles.responseRow}>
                      <TouchableOpacity
                        style={[styles.actionPill, styles.acceptPill]}
                        onPress={() => handleRespondToOffer('accept')}
                        disabled={actionLoading}
                      >
                        <Text style={styles.acceptPillText}>{t('acceptOffer')}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.actionPill, styles.counterPill]}
                        onPress={() => handleRespondToOffer('counter')}
                        disabled={actionLoading}
                      >
                        <Text style={styles.counterPillText}>{t('counterOffer')}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.actionPill, styles.rejectPill]}
                        onPress={() => handleRespondToOffer('reject')}
                        disabled={actionLoading}
                      >
                        <Text style={styles.rejectPillText}>{t('declineOffer')}</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={[styles.proposeBtn, { backgroundColor: colors.primary }]}
                      onPress={() => setShowOfferInput(!showOfferInput)}
                      disabled={actionLoading}
                    >
                      <Text style={styles.proposeBtnText}>
                        {showOfferInput ? t('cancel') : t('proposePrice')}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
          </View>

          {/* EXPANDABLE PRICE PROPOSAL FORM (WAGE-ONLY NEGOTIATION) */}
          {showOfferInput && (
            <View style={[styles.offerInputContainer, { borderTopColor: isDark ? colors.border : '#DBEAFE' }]}>
              <Text style={[styles.inputHeading, { color: colors.textPrimary }]}>
                {t('proposeDriverWageHeading')}
              </Text>
              <Text style={[styles.wageOnlyHint, { color: colors.textSecondary }]}>
                {t('wageOnlyNegotiationNote')}
              </Text>
              <View style={styles.inputRow}>
                <TextInput
                  style={[
                    styles.amountInput,
                    {
                      backgroundColor: isDark ? colors.surface : '#FFFFFF',
                      color: colors.inputText,
                      borderColor: colors.border,
                    },
                  ]}
                  placeholder={t('enterWagePlaceholder')}
                  placeholderTextColor={isDark ? '#94A3B8' : '#64748B'}
                  keyboardType="numeric"
                  value={offerAmount}
                  onChangeText={setOfferAmount}
                />
                <TouchableOpacity
                  style={[
                    styles.submitOfferBtn,
                    { backgroundColor: colors.primary },
                    (!offerAmount || actionLoading) && { opacity: 0.6 },
                  ]}
                  onPress={handleProposePrice}
                  disabled={!offerAmount || actionLoading}
                >
                  <Text style={styles.submitOfferText}>
                    {actionLoading ? '...' : t('submitOffer')}
                  </Text>
                </TouchableOpacity>
              </View>
              {previewTotalWithAddons !== undefined && (
                <View
                  style={[
                    styles.previewBox,
                    {
                      backgroundColor: isDark ? colors.surface : '#FFFFFF',
                      borderColor: isDark ? colors.border : '#BFDBFE',
                    },
                  ]}
                >
                  <Text style={[styles.previewText, { color: isDark ? colors.primary : '#1E40AF' }]}>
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
                    backgroundColor: isDark ? colors.surface : '#FFFFFF',
                    color: colors.inputText,
                    borderColor: colors.border,
                  },
                ]}
                placeholder={t('optionalNotePlaceholder')}
                placeholderTextColor={isDark ? '#94A3B8' : '#64748B'}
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
            <Text style={{ marginTop: 8, color: colors.textSecondary }}>{t('loading')}</Text>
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
                <Text style={[styles.emptyTitle, { color: colors.textSecondary }]}>
                  {t('noMessagesYet')}
                </Text>
                <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                  {t('chatIntroText')}
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const isMine = item.senderId === currentUid || item.senderRole === currentUserRole;
              const isSystem = item.type !== 'chat';

              if (isSystem) {
                return (
                  <View style={styles.systemBubbleContainer}>
                    <View
                      style={[
                        styles.systemBubble,
                        item.type === 'offer_accepted' && styles.systemAccepted,
                        item.type === 'offer_rejected' && styles.systemRejected,
                        item.type === 'price_offer' && styles.systemOffer,
                        isDark && { borderColor: colors.border },
                      ]}
                    >
                      <Text style={styles.systemText}>{item.text}</Text>
                    </View>
                  </View>
                );
              }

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
                            { backgroundColor: isDark ? colors.surfaceVariant : '#E2E8F0' },
                          ],
                    ]}
                  >
                    <Text
                      style={[
                        styles.bubbleText,
                        isMine ? styles.myBubbleText : { color: colors.textPrimary },
                      ]}
                    >
                      {item.text}
                    </Text>
                  </View>
                </View>
              );
            }}
          />
        )}

        {/* INPUT BAR */}
        <View style={[styles.inputBar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
          <TextInput
            ref={inputRef}
            style={[
              styles.chatInput,
              {
                backgroundColor: isDark ? colors.surfaceVariant : '#F1F5F9',
                color: colors.inputText,
                borderColor: colors.border,
                borderWidth: isDark ? 1 : 0,
              },
            ]}
            placeholder={t('typeAMessage')}
            placeholderTextColor={isDark ? '#94A3B8' : '#64748B'}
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
              styles.sendBtn,
              { backgroundColor: colors.primary },
              (!inputText.trim() || sending) && { opacity: 0.5 },
              pressed && { opacity: 0.8 },
            ]}
            onPress={handleSendMessage}
            onPressIn={() => {
              if (inputText.trim() && !sending && !isSendingRef.current) {
                handleSendMessage();
              }
            }}
            disabled={!inputText.trim() || sending}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Text style={styles.sendBtnText}>{sending ? '...' : t('send')}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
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
    paddingTop: Platform.OS === 'ios' ? 48 : 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  closeBtn: { padding: 4 },
  closeBtnText: { fontWeight: '700', fontSize: 16 },
  headerCenter: { alignItems: 'center' },
  headerTitle: { fontSize: 16, fontWeight: 'bold' },
  headerSubtitle: { fontSize: 11, marginTop: 2 },
  negotiationBanner: {
    padding: theme.spacing.md,
    borderBottomWidth: 1,
  },
  offerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  offerLabel: { fontSize: 11, fontWeight: '600' },
  offerValue: { fontSize: 22, fontWeight: 'bold', marginVertical: 2 },
  offerSubMeta: { fontSize: 11, fontWeight: '600', marginBottom: 2 },
  offerNote: { fontSize: 11, fontStyle: 'italic', maxWidth: 220 },
  wageOnlyHint: { fontSize: 11, lineHeight: 15, marginBottom: 6 },
  previewBox: { padding: 8, borderRadius: 6, borderWidth: 1, marginBottom: 8 },
  previewText: { fontSize: 12, fontWeight: '700' },
  offerButtons: { flexDirection: 'row', flexWrap: 'wrap' },
  responseRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  actionPill: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    alignItems: 'center',
  },
  acceptPill: { backgroundColor: '#10B981' },
  acceptPillText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 12 },
  counterPill: { backgroundColor: '#3B82F6' },
  counterPillText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 12 },
  rejectPill: { backgroundColor: '#EF4444' },
  rejectPillText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 12 },
  proposeBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: theme.radii.standard,
  },
  proposeBtnText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 12 },
  offerInputContainer: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  inputHeading: { fontSize: 12, fontWeight: '600', marginBottom: 4 },
  inputRow: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  amountInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 15,
  },
  noteInput: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 12,
  },
  submitOfferBtn: {
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: 6,
  },
  submitOfferText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 13 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  messagesList: { padding: theme.spacing.md },
  emptyMessages: { padding: 30, alignItems: 'center' },
  emptyTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 4 },
  emptySubtitle: { fontSize: 12, textAlign: 'center' },
  bubbleWrapper: { marginBottom: 12, maxWidth: '80%' },
  myWrapper: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  otherWrapper: { alignSelf: 'flex-start', alignItems: 'flex-start' },
  senderLabel: { fontSize: 10, marginBottom: 2 },
  bubble: { padding: 10, borderRadius: 12 },
  myBubble: { borderBottomRightRadius: 2 },
  otherBubble: { borderBottomLeftRadius: 2 },
  bubbleText: { fontSize: 14, lineHeight: 18 },
  myBubbleText: { color: '#FFFFFF' },
  systemBubbleContainer: { alignItems: 'center', marginVertical: 8 },
  systemBubble: {
    backgroundColor: '#F1F5F9',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    maxWidth: '90%',
  },
  systemOffer: { backgroundColor: '#FEF3C7', borderColor: '#FCD34D' },
  systemAccepted: { backgroundColor: '#D1FAE5', borderColor: '#6EE7B7' },
  systemRejected: { backgroundColor: '#FEE2E2', borderColor: '#FCA5A5' },
  systemText: { fontSize: 12, color: '#334155', textAlign: 'center', fontWeight: '500' },
  inputBar: {
    flexDirection: 'row',
    padding: theme.spacing.sm,
    borderTopWidth: 1,
    alignItems: 'center',
  },
  chatInput: {
    flex: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    maxHeight: 100,
    fontSize: 14,
  },
  sendBtn: {
    marginLeft: 8,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 22,
  },
  sendBtnText: { color: '#FFFFFF', fontWeight: 'bold' },
});

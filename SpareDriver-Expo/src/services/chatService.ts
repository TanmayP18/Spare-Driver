import {
  getFirestore,
  collection,
  doc,
  setDoc,
  updateDoc,
  getDoc,
  getDocs,
  query,
  orderBy,
  onSnapshot,
  runTransaction,
} from '@react-native-firebase/firestore';
import { getAuth } from '@react-native-firebase/auth';
import { Booking, BookingMessage, PriceOffer } from '../types';
import { NotificationService } from './notificationService';
import { BookingService } from './bookingService';
import { OutstationGateService } from './outstationGateService';
import { BookingRuleError, buildOfferAcceptanceUpdate, isNegotiationOpen } from '../utils/bookingStateMachine';
import {
  canRespondToFareOffer,
  canSendFareOffer,
  CHAT_CLOSED_CODE,
  getChatPhase,
  isFareOfferMessage,
  NEGOTIATION_LOCKED_CODE,
  isValidOfferAmount,
  MAX_OFFER_NOTE_LENGTH,
} from '../utils/chatModeUtils';
import { computeNegotiatedBookingTotal, CONFIRMATION_DEPOSIT } from '../utils/pricingUtils';

const negotiationLockedError = (status: string) =>
  new BookingRuleError(NEGOTIATION_LOCKED_CODE, `Cannot negotiate price on a ${status} booking`);

export const ChatService = {
  /**
   * Sends a real-time text message within a booking-specific conversation.
   */
  sendMessage: async (params: {
    bookingId: string;
    text: string;
    senderRole: 'customer' | 'driver';
    senderName: string;
    type?: BookingMessage['type'];
    offerAmount?: number;
  }): Promise<BookingMessage> => {
    try {
      const db = getFirestore();
      const auth = getAuth();
      const currentUid = auth.currentUser?.uid || 'anonymous';

      const bookingRef = doc(db, 'bookings', params.bookingId);
      const bookingSnap = await getDoc(bookingRef);
      if (!bookingSnap.exists()) {
        throw new Error('Booking does not exist');
      }
      const bookingData = bookingSnap.data() as Booking;

      if (getChatPhase(bookingData.status) === 'closed') {
        throw new BookingRuleError(CHAT_CLOSED_CODE, `Chat is closed on a ${bookingData.status} booking`);
      }
      if (
        isFareOfferMessage({ type: params.type || 'chat', offerAmount: params.offerAmount }) &&
        !canSendFareOffer(bookingData.status)
      ) {
        throw negotiationLockedError(bookingData.status);
      }

      const messagesRef = collection(db, 'bookings', params.bookingId, 'messages');
      const msgDoc = doc(messagesRef);

      const message: BookingMessage = {
        id: msgDoc.id,
        bookingId: params.bookingId,
        senderId: currentUid,
        senderRole: params.senderRole,
        senderName: params.senderName,
        text: params.text.trim(),
        createdAt: new Date().toISOString(),
        type: params.type || 'chat',
      };
      if (params.offerAmount !== undefined && params.offerAmount !== null) {
        message.offerAmount = params.offerAmount;
      }

      await setDoc(msgDoc, message);

      // Notify the counter-party
      const recipientUid =
        params.senderRole === 'customer' ? bookingData.driverId : bookingData.customerId;

      if (recipientUid) {
        NotificationService.createNotification({
          recipientUid,
          type: 'chat_message',
          title: `Message from ${params.senderName}`,
          message: message.text.length > 80 ? `${message.text.substring(0, 77)}...` : message.text,
          titleKey: 'notif_chat_message_title',
          params: { senderName: params.senderName },
          relatedBookingId: params.bookingId,
        });
      }

      return message;
    } catch (e) {
      console.error('Error sending message:', e);
      throw e;
    }
  },

  /**
   * Proposes a new price offer on a booking.
   */
  proposePrice: async (params: {
    bookingId: string;
    amount: number;
    proposedBy: 'customer' | 'driver';
    proposedByName: string;
    note?: string;
  }): Promise<PriceOffer> => {
    const { bookingId, amount, proposedBy, proposedByName } = params;
    const note = params.note?.trim().slice(0, MAX_OFFER_NOTE_LENGTH);

    if (!isValidOfferAmount(amount)) {
      throw new Error('Offer amount must be a positive number');
    }

    const db = getFirestore();
    const bookingRef = doc(db, 'bookings', bookingId);

    const offerId = `offer_${Date.now()}`;
    const newOffer: PriceOffer = {
      id: offerId,
      bookingId,
      amount: Math.round(amount),
      proposedBy,
      proposedByName,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    if (note && note.trim()) {
      newOffer.note = note.trim();
    }

    let recipientUid = '';
    let bookingDate = '';

    await runTransaction(db, async (transaction) => {
      const snap = await transaction.get(bookingRef);
      if (!snap.exists()) {
        throw new Error('Booking not found');
      }
      const b = snap.data() as Booking;

      if (!canSendFareOffer(b.status) || !isNegotiationOpen(b)) {
        throw negotiationLockedError(b.status);
      }

      recipientUid = proposedBy === 'customer' ? b.driverId : b.customerId;
      bookingDate = b.date;

      const history = b.negotiationHistory || [];
      // Mark any prior pending offer as countered
      const updatedHistory = history.map((o) =>
        o.status === 'pending' ? { ...o, status: 'countered' as const } : o
      );
      updatedHistory.push(newOffer);

      transaction.update(bookingRef, {
        currentOffer: newOffer,
        negotiationHistory: updatedHistory,
        status: 'negotiating',
      });
    });

    // Record system message in chat
    const offerText = `${proposedByName} proposed ₹${newOffer.amount}${note ? ` (Note: ${note})` : ''}`;
    await ChatService.sendMessage({
      bookingId,
      text: offerText,
      senderRole: proposedBy,
      senderName: proposedByName,
      type: 'price_offer',
      offerAmount: newOffer.amount,
    });

    // Send high-priority notification to the other party
    if (recipientUid) {
      NotificationService.createNotification({
        recipientUid,
        type: 'price_proposal',
        title: 'New Price Proposal',
        message: `${proposedByName} proposed ₹${newOffer.amount} for the trip on ${bookingDate}.`,
        titleKey: 'notif_price_proposal_title',
        messageKey: 'notif_price_proposal_body',
        params: {
          proposedByName,
          amount: newOffer.amount,
          date: bookingDate,
        },
        relatedBookingId: bookingId,
      });
    }

    return newOffer;
  },

  /**
   * Responds to the currently pending price offer (accept, reject, or counter).
   */
  respondToOffer: async (params: {
    bookingId: string;
    response: 'accept' | 'reject' | 'counter';
    responderRole: 'customer' | 'driver';
    responderName: string;
    counterAmount?: number;
    note?: string;
  }): Promise<{ status: string; agreedPrice?: number; counterOffer?: PriceOffer }> => {
    const { bookingId, response, responderRole, responderName, counterAmount } = params;
    const note = params.note?.trim().slice(0, MAX_OFFER_NOTE_LENGTH);

    const db = getFirestore();
    const bookingRef = doc(db, 'bookings', bookingId);

    if (response === 'accept') {
      const current = await getDoc(bookingRef);
      // Once the terms are locked, the lock error below is the one to show.
      if (current.exists() && isNegotiationOpen(current.data() as Booking)) await OutstationGateService.assertDriverCanTake(current.data() as Booking);
    }

    let agreedPrice: number | undefined;
    let agreedDriverWage: number | undefined;
    let depositAmount = CONFIRMATION_DEPOSIT;
    let counterOffer: PriceOffer | undefined;
    let recipientUid = '';
    let bookingDate = '';

    await runTransaction(db, async (transaction) => {
      const snap = await transaction.get(bookingRef);
      if (!snap.exists()) {
        throw new Error('Booking not found');
      }
      const b = { ...snap.data(), id: snap.id } as Booking;

      if (!canRespondToFareOffer(b.status) || !isNegotiationOpen(b)) {
        throw negotiationLockedError(b.status);
      }
      if (!b.currentOffer || b.currentOffer.status !== 'pending') {
        throw new Error('There is no active pending offer to respond to');
      }

      recipientUid = responderRole === 'customer' ? b.driverId : b.customerId;
      bookingDate = b.date;

      const history = [...(b.negotiationHistory || [])];
      const activeOfferIndex = history.findIndex((o) => o.id === b.currentOffer?.id);

      if (response === 'accept') {
        if (b.currentOffer.proposedBy === responderRole) {
          throw new Error('You cannot accept your own proposed offer');
        }

        const nowIso = new Date().toISOString();
        const updates = buildOfferAcceptanceUpdate(b, responderRole, nowIso, b.currentOffer.id);
        agreedDriverWage = updates.agreedDriverWage ?? b.currentOffer.amount;
        agreedPrice = updates.agreedPrice ?? computeNegotiatedBookingTotal(b, agreedDriverWage);
        depositAmount = updates.confirmationDepositAmount ?? CONFIRMATION_DEPOSIT;

        transaction.update(bookingRef, updates);
      } else if (response === 'reject') {
        const rejectedOffer: PriceOffer = {
          ...b.currentOffer,
          status: 'rejected',
        };

        if (activeOfferIndex >= 0) {
          history[activeOfferIndex] = rejectedOffer;
        }

        transaction.update(bookingRef, {
          currentOffer: rejectedOffer,
          negotiationHistory: history,
        });
      } else if (response === 'counter') {
        if (!isValidOfferAmount(counterAmount)) {
          throw new Error('Counter amount must be a positive number');
        }

        const counteredOldOffer: PriceOffer = {
          ...b.currentOffer,
          status: 'countered',
        };
        if (activeOfferIndex >= 0) {
          history[activeOfferIndex] = counteredOldOffer;
        }

        counterOffer = {
          id: `offer_${Date.now()}`,
          bookingId,
          amount: Math.round(counterAmount),
          proposedBy: responderRole,
          proposedByName: responderName,
          status: 'pending',
          createdAt: new Date().toISOString(),
        };
        if (note && note.trim()) {
          counterOffer.note = note.trim();
        }

        history.push(counterOffer);

        transaction.update(bookingRef, {
          currentOffer: counterOffer,
          negotiationHistory: history,
          status: 'negotiating',
        });
      }
    });

    // Post system message in chat (driver schedule locks only after the confirmation payment)
    if (response === 'accept') {
      const acceptText =
        agreedDriverWage !== undefined && agreedPrice !== agreedDriverWage
          ? `${responderName} accepted driver wage of ₹${agreedDriverWage}. Agreed trip price is ₹${agreedPrice}. Pay ₹${depositAmount} confirmation deposit to lock your driver.`
          : `${responderName} accepted the offer of ₹${agreedPrice}. Pay ₹${depositAmount} confirmation deposit to lock your driver.`;
      await ChatService.sendMessage({
        bookingId,
        text: acceptText,
        senderRole: responderRole,
        senderName: responderName,
        type: 'offer_accepted',
        offerAmount: agreedDriverWage ?? agreedPrice,
      });

      if (recipientUid) {
        NotificationService.createNotification({
          recipientUid,
          type: 'offer_accepted',
          title: 'Offer Accepted!',
          message: `${responderName} accepted ₹${agreedPrice} for the trip on ${bookingDate}.`,
          titleKey: 'notif_offer_accepted_title',
          messageKey: 'notif_offer_accepted_body',
          params: {
            responderName,
            amount: agreedPrice ?? 0,
            date: bookingDate,
          },
          relatedBookingId: bookingId,
        });
      }
    } else if (response === 'reject') {
      await ChatService.sendMessage({
        bookingId,
        text: `${responderName} declined the offer.`,
        senderRole: responderRole,
        senderName: responderName,
        type: 'offer_rejected',
      });

      if (recipientUid) {
        NotificationService.createNotification({
          recipientUid,
          type: 'offer_rejected',
          title: 'Offer Declined',
          message: `${responderName} declined the price proposal for the trip on ${bookingDate}.`,
          titleKey: 'notif_offer_rejected_title',
          messageKey: 'notif_offer_rejected_body',
          params: {
            responderName,
            date: bookingDate,
          },
          relatedBookingId: bookingId,
        });
      }
    } else if (response === 'counter' && counterOffer) {
      await ChatService.sendMessage({
        bookingId,
        text: `${responderName} countered with ₹${counterOffer.amount}${note ? ` (Note: ${note})` : ''}`,
        senderRole: responderRole,
        senderName: responderName,
        type: 'offer_countered',
        offerAmount: counterOffer.amount,
      });

      if (recipientUid) {
        NotificationService.createNotification({
          recipientUid,
          type: 'price_proposal',
          title: 'Counteroffer Received',
          message: `${responderName} countered with ₹${counterOffer.amount} for the trip on ${bookingDate}.`,
          titleKey: 'notif_counteroffer_title',
          messageKey: 'notif_counteroffer_body',
          params: {
            responderName,
            amount: counterOffer.amount,
            date: bookingDate,
          },
          relatedBookingId: bookingId,
        });
      }
    }

    return { status: response, agreedPrice, counterOffer };
  },

  /**
   * Follows the booking itself, so an open chat locks the moment the other side accepts.
   */
  subscribeBooking: (bookingId: string, onUpdate: (booking: Booking) => void) =>
    onSnapshot(
      doc(getFirestore(), 'bookings', bookingId),
      (snap) => {
        if (snap.exists()) onUpdate({ ...snap.data(), id: snap.id } as Booking);
      },
      (err) => console.warn(`Firestore booking subscription error for ${bookingId}:`, err)
    ),

  /**
   * Subscribes to real-time messages for a booking.
   */
  subscribeMessages: (
    bookingId: string,
    onUpdate: (messages: BookingMessage[]) => void,
    onError?: (err: any) => void
  ) => {
    const db = getFirestore();
    const messagesRef = collection(db, 'bookings', bookingId, 'messages');
    const q = query(messagesRef, orderBy('createdAt', 'asc'));

    return onSnapshot(
      q,
      (snap) => {
        const msgs = snap.docs.map((d) => ({ ...d.data(), id: d.id } as BookingMessage));
        onUpdate(msgs);
      },
      (err) => {
        console.warn(`Firestore messages subscription error for ${bookingId}:`, err);
        if (onError) onError(err);
      }
    );
  },
};

import { Notification } from '../types';

type TranslateFn = (key: string, params?: Record<string, string | number>) => string;

export interface LocalizedNotificationContent {
  title: string;
  message: string;
}

/**
 * Robust date extractor that handles formats like:
 * - "2026-10-25 to 2026-10-28"
 * - "2026-10-25"
 * - "25 Oct 2026"
 * - "25/10/2026"
 * Ensures non-date words like "your" in "for your request on 2026-10-25" are not matched.
 */
const extractDateFromMessage = (msg: string): string | null => {
  const dateRegex = /(?:on|for|request on)\s+(?:the trip on\s+)?((?:\d{4}-\d{2}-\d{2}|\d{1,2}\s+[A-Za-z]{3,}\s+\d{4}|\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4})(?:\s+to\s+(?:\d{4}-\d{2}-\d{2}|\d{1,2}\s+[A-Za-z]{3,}\s+\d{4}|\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}))?)/i;
  const match = msg.match(dateRegex);
  return match ? match[1].trim() : null;
};

/**
 * Returns localized title and message for any notification.
 * Handles:
 * 1. Explicit localization keys (titleKey, messageKey, params).
 * 2. Backward compatibility with legacy unkeyed Firestore notification records.
 * 3. Graceful fallback to original strings if unrecognized.
 */
export const formatNotification = (
  notif: Notification,
  t: TranslateFn
): LocalizedNotificationContent => {
  let title: string | undefined;
  let message: string | undefined;

  // 1. Explicit localization keys
  if (notif.titleKey) {
    const translated = t(notif.titleKey, notif.params);
    if (translated && translated !== notif.titleKey) {
      title = translated;
    }
  }

  if (notif.messageKey) {
    const translated = t(notif.messageKey, notif.params);
    if (translated && translated !== notif.messageKey) {
      message = translated;
    }
  }

  // If both were resolved from keys, return immediately
  if (title && message) {
    return { title, message };
  }

  // 2. Legacy / unkeyed fallback pattern matching
  const rawTitle = notif.title || '';
  const rawMsg = notif.message || '';
  const type = notif.type || '';

  if (type === 'new_booking') {
    if (!title) title = t('notif_new_booking_title');
    if (!message) {
      const date = extractDateFromMessage(rawMsg);
      if (date) {
        message = t('notif_new_booking_body', { date });
      }
    }
  } else if (type === 'price_proposal') {
    if (rawTitle.toLowerCase().includes('counter')) {
      if (!title) title = t('notif_counteroffer_title');
      if (!message) {
        const counterMatch = rawMsg.match(/(.+?)\s+countered\s+with\s+(?:₹|\?|Rs\.?)\s*(\d+)\s+for the trip on\s+(.+?)\.?$/i);
        if (counterMatch) {
          message = t('notif_counteroffer_body', {
            responderName: counterMatch[1].trim(),
            amount: counterMatch[2].trim(),
            date: counterMatch[3].trim().replace(/\.$/, ''),
          });
        }
      }
    } else {
      if (!title) title = t('notif_price_proposal_title');
      if (!message) {
        const propMatch = rawMsg.match(/(.+?)\s+proposed\s+(?:₹|\?|Rs\.?)\s*(\d+)\s+for the trip on\s+(.+?)\.?$/i);
        if (propMatch) {
          message = t('notif_price_proposal_body', {
            proposedByName: propMatch[1].trim(),
            amount: propMatch[2].trim(),
            date: propMatch[3].trim().replace(/\.$/, ''),
          });
        }
      }
    }
  } else if (type === 'offer_accepted') {
    if (!title) title = t('notif_offer_accepted_title');
    if (!message) {
      const acceptMatch = rawMsg.match(/(.+?)\s+accepted\s+(?:₹|\?|Rs\.?)\s*(\d+)\s+for the trip on\s+(.+?)\.?$/i);
      if (acceptMatch) {
        message = t('notif_offer_accepted_body', {
          responderName: acceptMatch[1].trim(),
          amount: acceptMatch[2].trim(),
          date: acceptMatch[3].trim().replace(/\.$/, ''),
        });
      }
    }
  } else if (type === 'offer_rejected') {
    if (!title) title = t('notif_offer_rejected_title');
    if (!message) {
      const rejectMatch = rawMsg.match(/(.+?)\s+declined(?: the price proposal)? for the trip on\s+(.+?)\.?$/i);
      if (rejectMatch) {
        message = t('notif_offer_rejected_body', {
          responderName: rejectMatch[1].trim(),
          date: rejectMatch[2].trim().replace(/\.$/, ''),
        });
      }
    }
  } else if (type === 'chat_message') {
    if (!title) {
      if (rawTitle.startsWith('Message from ')) {
        const sender = rawTitle.replace(/^Message from\s+/, '').trim();
        title = t('notif_chat_message_title', { senderName: sender });
      }
    }
    // Chat message content is user-generated; preserve it as-is
    if (!message) {
      message = rawMsg;
    }
  } else if (type === 'status_change') {
    const titleLower = rawTitle.toLowerCase();
    const date = extractDateFromMessage(rawMsg);

    if (titleLower.includes('accepted')) {
      if (!title) title = t('notif_booking_accepted_title');
      if (!message && date) {
        message = t('notif_booking_accepted_body', { date });
      }
    } else if (titleLower.includes('unavailable')) {
      if (!title) title = t('notif_booking_unavailable_title');
      if (!message && date) {
        message = t('notif_booking_unavailable_body', { date });
      }
    } else if (titleLower.includes('rejected')) {
      if (!title) title = t('notif_booking_rejected_title');
      if (!message && date) {
        message = t('notif_booking_rejected_body', { date });
      }
    } else if (titleLower.includes('cancelled by driver')) {
      if (!title) title = t('notif_booking_cancelled_by_driver_title');
      if (!message && date) {
        message = t('notif_booking_cancelled_driver_body', { date });
      }
    } else if (titleLower.includes('cancelled')) {
      if (!title) title = t('notif_booking_cancelled_title');
      if (!message && date) {
        message = t('notif_booking_cancelled_cust_body', { date });
      }
    } else if (titleLower.includes('started') || rawMsg.includes('in_progress')) {
      if (!title) title = t('notif_trip_started_title');
      if (!message && date) {
        message = t('notif_trip_started_body', { date });
      }
    } else if (titleLower.includes('completed') || rawMsg.includes('completed')) {
      if (!title) title = t('notif_trip_completed_title');
      if (!message && date) {
        message = t('notif_trip_completed_body', { date });
      }
    } else if (titleLower.includes('update')) {
      if (!title) title = t('notif_booking_update_title');
      if (!message) {
        const m = rawMsg.match(/(?:on|for)\s+([0-9\-\/A-Za-z]+(?:\s+to\s+[0-9\-\/A-Za-z]+)?)\s+is now\s+(\w+)/i);
        if (m) message = t('notif_booking_update_body', { date: m[1], status: m[2] });
      }
    }
  } else if (type === 'verification') {
    if (!title) title = t('notif_verification_title');
    if (!message) {
      const m = rawMsg.match(/status is now\s+(\w+)/i);
      if (m) {
        message = t('notif_verification_body', { status: m[1] });
      }
    }
  }

  return {
    title: title || rawTitle,
    message: message || rawMsg,
  };
};

/**
 * Returns localized action hint (e.g. "Tap to view booking & chat →")
 */
export const getNotificationActionHint = (
  notif: Notification,
  t: TranslateFn,
  role: 'customer' | 'driver'
): string | null => {
  const targetBookingId = notif.bookingId || notif.relatedBookingId;
  if (!targetBookingId) return null;

  if (role === 'driver') {
    return notif.type === 'new_booking'
      ? t('notif_tap_review_request')
      : t('notif_tap_view_trip_chat');
  }

  return t('notif_tap_view_booking_chat');
};

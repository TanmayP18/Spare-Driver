import { doc, getDoc, getFirestore, onSnapshot, setDoc } from '@react-native-firebase/firestore';
import { StandardRateCard } from '../types';
import { DEFAULT_STANDARD_RATE_CARD } from '../utils/pricingUtils';
import { BookingRuleError } from '../utils/bookingStateMachine';

export { DEFAULT_STANDARD_RATE_CARD };

let cachedRateCard: StandardRateCard = { ...DEFAULT_STANDARD_RATE_CARD };

export const RateCardService = {
  /**
   * Fetches the current platform rate card from Firestore.
   * If not found, initializes it with DEFAULT_STANDARD_RATE_CARD.
   * Falls back to cache / defaults on network failures or timeout.
   */
  getRateCard: async (timeoutMs = 2500): Promise<StandardRateCard> => {
    try {
      let timer: any;
      const fetchPromise = (async (): Promise<StandardRateCard> => {
        const db = getFirestore();
        const ref = doc(db, 'system_settings', 'rate_card');
        const snap = await getDoc(ref);

        if (snap.exists()) {
          const data = snap.data() as StandardRateCard;
          cachedRateCard = {
            ...DEFAULT_STANDARD_RATE_CARD,
            ...data,
          };
          return cachedRateCard;
        }

        // Initialize default card if not present in Firestore
        try {
          await setDoc(ref, DEFAULT_STANDARD_RATE_CARD);
        } catch (writeErr) {
          // May fail if non-admin or offline, return default
          console.warn('Could not auto-seed rate_card (non-admin or offline):', writeErr);
        }

        return cachedRateCard;
      })();

      const timeoutPromise = new Promise<StandardRateCard>((resolve) => {
        timer = setTimeout(() => resolve(cachedRateCard), timeoutMs);
      });

      const result = await Promise.race([fetchPromise, timeoutPromise]);
      if (timer) clearTimeout(timer);
      return result;
    } catch (e) {
      console.warn('Error fetching rate card, using fallback:', e);
      return cachedRateCard;
    }
  },

  /**
   * Alias for reading the active platform rate card with offline/timeout fallback.
   */
  getActiveRateCard: async (timeoutMs = 2500): Promise<StandardRateCard> => {
    return RateCardService.getRateCard(timeoutMs);
  },

  /**
   * Authoritative read of the platform rate card for creating a booking request.
   * Times out after timeoutMs and throws rate_card_unavailable on error or timeout.
   * NEVER silently falls back to cached or default rates on a failed read.
   */
  getRateCardForBooking: async (timeoutMs = 10000): Promise<StandardRateCard> => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const read = (async (): Promise<StandardRateCard> => {
      const db = getFirestore();
      const ref = doc(db, 'system_settings', 'rate_card');
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const data = snap.data() as StandardRateCard;
        const card: StandardRateCard = {
          ...DEFAULT_STANDARD_RATE_CARD,
          ...data,
        };
        cachedRateCard = card;
        return card;
      }
      return DEFAULT_STANDARD_RATE_CARD;
    })();

    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(
        () => reject(new BookingRuleError('rate_card_unavailable', 'Could not load current standard rates (timeout).')),
        timeoutMs
      );
    });

    try {
      return await Promise.race([read, timeout]);
    } catch (e: any) {
      if (e instanceof BookingRuleError) throw e;
      throw new BookingRuleError('rate_card_unavailable', `Could not load current standard rates: ${e?.message || e}`);
    } finally {
      if (timer) clearTimeout(timer);
    }
  },

  /**
   * Updates standard platform rate card (Admin-only).
   * Also archives version in history subcollection for audit trail.
   */
  updateRateCard: async (
    updates: Partial<StandardRateCard>,
    adminUid: string
  ): Promise<StandardRateCard> => {
    const db = getFirestore();
    const ref = doc(db, 'system_settings', 'rate_card');

    const current = await RateCardService.getRateCard();
    const currentVersionNum = parseFloat(current.version || '1.0');
    const newVersion = (isNaN(currentVersionNum) ? 1.0 : currentVersionNum + 0.1).toFixed(1);
    const nowIso = new Date().toISOString();

    const updatedCard: StandardRateCard = {
      ...current,
      ...updates,
      version: newVersion,
      updatedAt: nowIso,
      updatedBy: adminUid,
      effectiveDate: updates.effectiveDate || nowIso,
    };

    // Save current as active
    await setDoc(ref, updatedCard);

    // Save to version history subcollection for audit
    try {
      const historyRef = doc(db, 'system_settings', 'rate_card', 'history', `v_${newVersion}_${Date.now()}`);
      await setDoc(historyRef, updatedCard);
    } catch (histErr) {
      console.warn('Rate card history logging note:', histErr);
    }

    cachedRateCard = updatedCard;
    return updatedCard;
  },

  /**
   * Subscribes to real-time rate card changes.
   */
  subscribeRateCard: (callback: (card: StandardRateCard) => void): (() => void) => {
    try {
      const db = getFirestore();
      const ref = doc(db, 'system_settings', 'rate_card');
      return onSnapshot(
        ref,
        (snap) => {
          if (snap.exists()) {
            const data = {
              ...DEFAULT_STANDARD_RATE_CARD,
              ...(snap.data() as StandardRateCard),
            };
            cachedRateCard = data;
            callback(data);
          } else {
            callback(cachedRateCard);
          }
        },
        (err) => {
          console.warn('Rate card subscription error:', err);
          callback(cachedRateCard);
        }
      );
    } catch {
      callback(cachedRateCard);
      return () => {};
    }
  },

  /**
   * Synchronous cached rate card accessor.
   */
  getCachedRateCard: (): StandardRateCard => {
    return cachedRateCard;
  },
};

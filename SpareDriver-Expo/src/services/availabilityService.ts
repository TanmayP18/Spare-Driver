import { getFirestore, collection, getDocs, doc, getDoc, setDoc, deleteDoc, query, where } from '@react-native-firebase/firestore';
import { ScheduleBlock } from '../types';
import { createTimeInterval, blockToInterval, normalizeDateToIso, sortBlocksAscending } from '../utils/scheduleUtils';

const FULL_DAY = { startTime: '00:00', endTime: '23:59' };

/** The driver's own blocks that cover all of `isoDate`. Booked trips never count. */
export const findFullDayBlocks = (blocks: ScheduleBlock[], isoDate: string): ScheduleBlock[] =>
  blocks.filter((b) => {
    if (b.type !== 'UNAVAILABLE') return false;
    const { startDate, endDate } = blockToInterval(b);
    const startsBefore = startDate < isoDate || (startDate === isoDate && b.startTime === FULL_DAY.startTime);
    const endsAfter = endDate > isoDate || (endDate === isoDate && b.endTime === FULL_DAY.endTime);
    return startsBefore && endsAfter;
  });

/** A block longer than one day can only be changed from the calendar, or other days would open too. */
export const isMultiDayBlock = (block: ScheduleBlock): boolean => {
  const { startDate, endDate } = blockToInterval(block);
  return startDate !== endDate;
};

export const AvailabilityService = {
  /** Blocks one whole day, as if the driver had added it in the calendar. */
  blockFullDay: (driverId: string, isoDate: string, reason: string): Promise<ScheduleBlock> =>
    AvailabilityService.addBlock({ driverId, type: 'UNAVAILABLE', date: isoDate, ...FULL_DAY, reason }),

  /** `throwOnError` lets a screen tell a failed read apart from an open calendar. */
  getDriverBlocks: async (driverId: string, options?: { throwOnError?: boolean }): Promise<ScheduleBlock[]> => {
    try {
      const db = getFirestore();
      const q = query(collection(db, 'blocks'), where('driverId', '==', driverId));
      const snapshot = await getDocs(q);
      const rawBlocks = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as ScheduleBlock));

      const validBlocks: ScheduleBlock[] = [];
      for (const block of rawBlocks) {
        if (block.type === 'BOOKED' && block.bookingId) {
          try {
            const bSnap = await getDoc(doc(db, 'bookings', block.bookingId));
            if (!bSnap.exists()) {
              // Delete orphan block
              await deleteDoc(doc(db, 'blocks', block.id)).catch(() => {});
              continue;
            }
            const bData = bSnap.data();
            const status = bData?.status;
            if (
              status === 'completed' ||
              status === 'cancelled_by_customer' ||
              status === 'cancelled_by_driver' ||
              status === 'rejected'
            ) {
              // Auto-clean stale block for completed/cancelled trip
              await deleteDoc(doc(db, 'blocks', block.id)).catch(() => {});
              continue;
            }
          } catch (bErr) {
            console.warn('Block verification warning:', bErr);
          }
        }
        validBlocks.push(block);
      }

      return sortBlocksAscending(validBlocks);
    } catch (e) {
      console.error("Failed to fetch blocks", e);
      if (options?.throwOnError) throw e;
      return [];
    }
  },

  getBlocksForDate: async (
    driverId: string,
    date: string,
    options?: { throwOnError?: boolean },
  ): Promise<ScheduleBlock[]> => {
    try {
      const db = getFirestore();
      const q = query(
        collection(db, 'blocks'), 
        where('driverId', '==', driverId)
      );
      const snapshot = await getDocs(q);
      const allBlocks = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as ScheduleBlock));
      
      const targetIso = normalizeDateToIso(date);
      return allBlocks.filter(b => {
        const interval = blockToInterval(b);
        return interval.startDate <= targetIso && interval.endDate >= targetIso;
      });
    } catch (e) {
      console.error("Failed to fetch date blocks", e);
      if (options?.throwOnError) throw e;
      return [];
    }
  },

  addBlock: async (block: Omit<ScheduleBlock, 'id'>): Promise<ScheduleBlock> => {
    try {
      const db = getFirestore();
      const blockRef = doc(collection(db, 'blocks'));
      const interval = createTimeInterval({
        date: block.date,
        startDate: block.startDate || block.date,
        endDate: block.endDate || block.date,
        startTime: block.startTime,
        endTime: block.endTime,
      });

      const newBlock: ScheduleBlock = { 
        ...block, 
        id: blockRef.id,
        startDate: block.startDate || interval.startDate,
        endDate: block.endDate || interval.endDate,
        date: block.date || interval.startDate,
      };
      await setDoc(blockRef, newBlock);
      return newBlock;
    } catch (e) {
      console.error("Failed to add block", e);
      throw e;
    }
  },

  deleteBlock: async (id: string): Promise<void> => {
    try {
      const db = getFirestore();
      await deleteDoc(doc(db, 'blocks', id));
    } catch (e) {
      console.error("Failed to delete block", e);
      throw e;
    }
  }
};

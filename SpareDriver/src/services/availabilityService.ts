import { getFirestore, collection, getDocs, doc, setDoc, deleteDoc, query, where } from '@react-native-firebase/firestore';
import { ScheduleBlock } from '../types';

export const AvailabilityService = {
  getDriverBlocks: async (driverId: string): Promise<ScheduleBlock[]> => {
    try {
      const db = getFirestore();
      const q = query(collection(db, 'blocks'), where('driverId', '==', driverId));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as ScheduleBlock));
    } catch (e) {
      console.error("Failed to fetch blocks", e);
      return [];
    }
  },

  getBlocksForDate: async (driverId: string, date: string): Promise<ScheduleBlock[]> => {
    try {
      const db = getFirestore();
      const q = query(
        collection(db, 'blocks'), 
        where('driverId', '==', driverId),
        where('date', '==', date)
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as ScheduleBlock));
    } catch (e) {
      console.error("Failed to fetch date blocks", e);
      return [];
    }
  },

  addBlock: async (block: Omit<ScheduleBlock, 'id'>): Promise<ScheduleBlock> => {
    try {
      const db = getFirestore();
      const blockRef = doc(collection(db, 'blocks'));
      const newBlock = { ...block, id: blockRef.id };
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

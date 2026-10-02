import { MOCK_AVAILABILITY, addMockAvailability, removeMockAvailability } from '../mocks/availability';
import { AvailabilitySlot } from '../types';

export const AvailabilityService = {
  getDriverAvailability: async (driverId: string): Promise<AvailabilitySlot[]> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(MOCK_AVAILABILITY.filter(a => a.driverId === driverId));
      }, 300);
    });
  },

  addSlot: async (slot: Omit<AvailabilitySlot, 'id'>): Promise<AvailabilitySlot> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        const newSlot = { ...slot, id: `avail_${Date.now()}` };
        addMockAvailability(newSlot);
        resolve(newSlot);
      }, 300);
    });
  },

  deleteSlot: async (id: string): Promise<void> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        removeMockAvailability(id);
        resolve();
      }, 300);
    });
  }
};

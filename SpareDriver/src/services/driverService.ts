import { MOCK_DRIVERS } from '../mocks/drivers';
import { DriverSummary } from '../types';

export const DriverService = {
  getAvailableDrivers: async (date: string, time: string): Promise<DriverSummary[]> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        // Return a copy of the mock data
        resolve([...MOCK_DRIVERS]);
      }, 800);
    });
  },
  
  getDriverById: async (id: string): Promise<DriverSummary | undefined> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(MOCK_DRIVERS.find(d => d.id === id));
      }, 300);
    });
  },

  updateProfile: async (id: string, updates: Partial<DriverSummary>): Promise<DriverSummary> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        const index = MOCK_DRIVERS.findIndex(d => d.id === id);
        if (index > -1) {
          MOCK_DRIVERS[index] = { ...MOCK_DRIVERS[index], ...updates };
          resolve(MOCK_DRIVERS[index]);
        }
      }, 500);
    });
  }
};

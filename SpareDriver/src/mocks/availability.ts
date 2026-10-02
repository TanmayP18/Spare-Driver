import { AvailabilitySlot } from '../types';

export let MOCK_AVAILABILITY: AvailabilitySlot[] = [
  {
    id: 'avail_1',
    driverId: 'driver_mock_1', // assuming MOCK_DRIVERS[0].id is driver_mock_1
    date: '15 Oct 2026',
    startTime: '08:00 AM',
    endTime: '08:00 PM'
  }
];

export const addMockAvailability = (slot: AvailabilitySlot) => {
  MOCK_AVAILABILITY = [...MOCK_AVAILABILITY, slot];
};

export const removeMockAvailability = (id: string) => {
  MOCK_AVAILABILITY = MOCK_AVAILABILITY.filter(a => a.id !== id);
};

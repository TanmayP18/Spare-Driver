import { useEffect, useState } from 'react';
import { getAuth } from '@react-native-firebase/auth';
import { BookingService } from '../services/bookingService';
import { DriverService } from '../services/driverService';
import { OutstationGateService } from '../services/outstationGateService';
import { TwoWayReviewService } from '../services/twoWayReviewService';
import { filterVisibleRequests, isPendingRequest } from '../utils/driverRequestUtils';
import { isOutstationBookingType } from '../utils/outstationGateUtils';

/** Live count for the driver's Requests tab, using the same visibility rules as the list. */
export const usePendingRequestCount = (): number => {
  const [count, setCount] = useState(0);
  const uid = getAuth().currentUser?.uid;

  useEffect(() => {
    if (!uid) return undefined;
    let latest = 0;
    const stop = BookingService.subscribeToUserBookings(uid, 'driver', async (bookings) => {
      const turn = ++latest;
      const pending = bookings.filter((b) => isPendingRequest(b));
      if (pending.length === 0) {
        setCount(0);
        return;
      }
      try {
        const [driver, avoidedCustomerIds] = await Promise.all([
          DriverService.getDriverById(uid),
          TwoWayReviewService.getDriverAvoidedCustomerIds(uid),
        ]);
        const needsGate = driver && pending.some((b) => isOutstationBookingType(b.tripType));
        const gate = needsGate ? await OutstationGateService.getFromBookings(driver).catch(() => null) : null;
        // A newer snapshot may have arrived while these reads were running.
        if (turn !== latest) return;
        setCount(
          filterVisibleRequests(pending, { driver, avoidedCustomerIds, outstationUnlocked: gate?.unlocked === true })
            .length,
        );
      } catch (e) {
        console.warn('Request count not loaded:', e);
      }
    });
    return () => {
      latest = -1;
      stop();
    };
  }, [uid]);

  return count;
};

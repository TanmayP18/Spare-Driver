import { useEffect, useMemo, useState } from 'react';
import { TravelCompanyService } from '../services/travelCompanyService';
import { FleetBroadcast, filterBroadcastsForDriver } from '../utils/travelCompanyUtils';

export interface DriverBroadcastAccess {
  driverId: string;
  isVerified: boolean;
  outstationCleared: boolean;
  avoidedCompanyIds?: ReadonlySet<string>;
}

/** Open convoy requirements this driver may answer. Always empty until the driver is verified. */
export const useDriverBroadcasts = ({
  driverId,
  isVerified,
  outstationCleared,
  avoidedCompanyIds,
}: DriverBroadcastAccess): FleetBroadcast[] => {
  const [open, setOpen] = useState<FleetBroadcast[]>([]);

  useEffect(() => {
    if (!isVerified) {
      setOpen([]);
      return undefined;
    }
    return TravelCompanyService.subscribeOpenFleetBroadcastsForDriver(setOpen);
  }, [isVerified]);

  return useMemo(
    () => filterBroadcastsForDriver(open, { id: driverId, isVerified, outstationCleared, avoidedCompanyIds }),
    [open, driverId, isVerified, outstationCleared, avoidedCompanyIds],
  );
};

import { DriverSummary, StandardRateCard, TransmissionType, TripDirection, TripLocation, VehicleType } from '../types';
import {
  calculateDaysCount,
  calculateHybridBookingBreakdown,
  HybridBookingBreakdown,
} from './pricingUtils';
import { calculateMultiStopDistanceKm, roundDistanceKm } from './locationUtils';
import { buildDriverRateCardSnapshot } from './rateCardUtils';

/**
 * Live trip estimate built from the customer's TripRequirements (`searchParams`).
 * It is the one source used by DriverCard, the AvailableDrivers map card, DriverProfile and
 * BookingReview, so every screen shows the same total to the rupee.
 * Pure: no React Native or Firebase imports.
 */
export interface TripEstimate {
  breakdown: HybridBookingBreakdown;
  total: number;
  isOutstation: boolean;
  daysCount: number;
  durationHours: number;
  vehicleType: VehicleType;
  transmission: TransmissionType;
  tripDirection: TripDirection;
  foodArrangement: 'allowance' | 'provided_by_customer';
  distanceKm?: number;
}

export function estimateTripFromSearchParams(
  searchParams: any,
  rateCard: StandardRateCard,
  driver?: Partial<DriverSummary> | null,
): TripEstimate {
  const effectiveRateCard = driver ? buildDriverRateCardSnapshot(driver, rateCard) : rateCard;
  const params = searchParams || {};
  const pickup: TripLocation | undefined = params.pickup;
  const stops: TripLocation[] = Array.isArray(params.stops) ? params.stops : [];
  const destinationPlace: TripLocation | undefined = params.destinationPlace;
  const straightLineKm = calculateMultiStopDistanceKm(pickup, stops, destinationPlace) ?? undefined;

  const isOutstation = params.tripType === 'outstation';
  const startDate = params.startDate || params.date;
  const daysCount =
    params.daysCount || (startDate ? calculateDaysCount(startDate, params.endDate) : 1);
  const vehicleType: VehicleType = params.vehicleType || 'sedan';
  const transmission: TransmissionType = params.transmission || 'manual';
  const tripDirection: TripDirection = params.tripDirection || 'round_trip';
  const foodArrangement: 'allowance' | 'provided_by_customer' =
    params.foodArrangement === 'provided_by_customer' ? 'provided_by_customer' : 'allowance';
  const durationHours = parseInt(params.duration, 10) || daysCount * 8;
  const distanceKm =
    params.distanceKm || (straightLineKm !== undefined ? roundDistanceKm(straightLineKm) : undefined);

  const breakdown = calculateHybridBookingBreakdown({
    tripType: params.tripType || 'local',
    daysCount,
    durationHours,
    startTime: params.time || '09:00 AM',
    vehicleType,
    transmission,
    tripDirection,
    distanceKm,
    foodArrangement,
    rateCard: effectiveRateCard,
  });

  return {
    breakdown,
    total: breakdown.totalEstimatedPrice,
    isOutstation,
    daysCount,
    durationHours,
    vehicleType,
    transmission,
    tripDirection,
    foodArrangement,
    distanceKm,
  };
}

/**
 * Translation key and interpolation params for the sub-label under an estimate,
 * e.g. "Est. total • Outstation" or "Est. total • 2 days".
 */
export function estimateSubLabel(estimate: Pick<TripEstimate, 'isOutstation' | 'daysCount'>): {
  key: string;
  params?: Record<string, string | number>;
} {
  if (estimate.daysCount > 1) {
    return { key: 'estTotalDays', params: { count: estimate.daysCount } };
  }
  return { key: estimate.isOutstation ? 'estTotalOutstation' : 'estTotalLocal' };
}

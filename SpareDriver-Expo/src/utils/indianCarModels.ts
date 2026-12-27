import type { VehicleType } from '../types';
import { toText } from './formatters';

/** Pricing tier a car belongs to. `suv` maps onto the `suv_muv` vehicle type. */
export type CarTier = 'hatchback' | 'sedan' | 'suv' | 'luxury';

export interface IndianCarModel {
  id: string;
  label: string;
  tier: CarTier;
}

const model = (label: string, tier: CarTier): IndianCarModel => ({
  id: label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
  label,
  tier,
});

export const INDIAN_CAR_MODELS: readonly IndianCarModel[] = [
  // Hatchbacks
  model('Maruti Swift', 'hatchback'),
  model('Maruti WagonR', 'hatchback'),
  model('Maruti Baleno', 'hatchback'),
  model('Maruti Alto K10', 'hatchback'),
  model('Tata Tiago', 'hatchback'),
  model('Hyundai i20', 'hatchback'),
  model('Tata Punch', 'hatchback'),
  // Sedans
  model('Maruti Dzire', 'sedan'),
  model('Honda City', 'sedan'),
  model('Hyundai Verna', 'sedan'),
  model('Honda Amaze', 'sedan'),
  model('Tata Tigor', 'sedan'),
  model('Skoda Slavia', 'sedan'),
  // SUVs / MUVs
  model('Hyundai Creta', 'suv'),
  model('Tata Nexon', 'suv'),
  model('Maruti Ertiga', 'suv'),
  model('Toyota Innova Crysta', 'suv'),
  model('Mahindra Scorpio-N', 'suv'),
  model('Mahindra XUV700', 'suv'),
  model('Mahindra Thar', 'suv'),
  model('Kia Seltos', 'suv'),
  model('Toyota Fortuner', 'suv'),
  // Luxury
  model('BMW', 'luxury'),
  model('Mercedes', 'luxury'),
  model('Audi', 'luxury'),
  model('Luxury Car', 'luxury'),
];

/** Size chips shown under the "Other Car" input; each one sets the tier. */
export const CAR_SIZE_OPTIONS: readonly { key: string; tier: CarTier; labelKey: string }[] = [
  { key: 'small', tier: 'hatchback', labelKey: 'carSize_small' },
  { key: 'sedan', tier: 'sedan', labelKey: 'carSize_sedan' },
  { key: 'suv', tier: 'suv', labelKey: 'carSize_suv' },
  { key: '7seater', tier: 'suv', labelKey: 'carSize_7seater' },
  { key: 'luxury', tier: 'luxury', labelKey: 'carSize_luxury' },
];

export const MAX_CUSTOM_CAR_MODEL_LENGTH = 40;

export function carTierToVehicleType(tier: CarTier): VehicleType {
  return tier === 'suv' ? 'suv_muv' : tier;
}

export function vehicleTypeToCarTier(vehicleType: VehicleType): CarTier {
  return vehicleType === 'suv_muv' ? 'suv' : vehicleType;
}

export function findCarModelById(id: string | null | undefined): IndianCarModel | undefined {
  if (!id) return undefined;
  return INDIAN_CAR_MODELS.find((m) => m.id === id);
}

/** Case-insensitive, whitespace-tolerant search across model labels. */
export function searchCarModels(query: string): IndianCarModel[] {
  const q = toText(query).toLowerCase().replace(/\s+/g, ' ');
  if (!q) return [...INDIAN_CAR_MODELS];
  const terms = q.split(' ');
  return INDIAN_CAR_MODELS.filter((m) => {
    const label = m.label.toLowerCase();
    return terms.every((term) => label.includes(term));
  });
}

/** Trims, collapses whitespace and caps the length of a typed-in car model. */
export function sanitizeCustomCarModel(input: string | null | undefined): string {
  return toText(input).replace(/\s+/g, ' ').trim().slice(0, MAX_CUSTOM_CAR_MODEL_LENGTH).trim();
}

/** "Hyundai Creta · Automatic" when a model is known, otherwise null so callers fall back to vehicleType. */
export function formatCarModelWithTransmission(
  carModel: string | null | undefined,
  transmissionLabel: string
): string | null {
  const name = sanitizeCustomCarModel(carModel);
  if (!name) return null;
  return transmissionLabel ? `${name} · ${transmissionLabel}` : name;
}

import {
  CAR_SIZE_OPTIONS,
  INDIAN_CAR_MODELS,
  MAX_CUSTOM_CAR_MODEL_LENGTH,
  carTierToVehicleType,
  findCarModelById,
  formatCarModelWithTransmission,
  sanitizeCustomCarModel,
  searchCarModels,
} from '../src/utils/indianCarModels';

describe('indianCarModels', () => {
  it('has unique ids and valid tiers', () => {
    const ids = INDIAN_CAR_MODELS.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    INDIAN_CAR_MODELS.forEach((m) => expect(['hatchback', 'sedan', 'suv', 'luxury']).toContain(m.tier));
  });

  it('maps tiers to booking vehicle types', () => {
    expect(carTierToVehicleType('hatchback')).toBe('hatchback');
    expect(carTierToVehicleType('sedan')).toBe('sedan');
    expect(carTierToVehicleType('suv')).toBe('suv_muv');
    expect(carTierToVehicleType('luxury')).toBe('luxury');
  });

  it('auto-fills SUV for Hyundai Creta and Innova', () => {
    const creta = searchCarModels('creta')[0];
    expect(creta.label).toBe('Hyundai Creta');
    expect(carTierToVehicleType(creta.tier)).toBe('suv_muv');
    expect(findCarModelById(creta.id)).toEqual(creta);
    expect(searchCarModels('toyota innova').map((m) => m.label)).toContain('Toyota Innova Crysta');
  });

  it('search is case-insensitive, multi-term and returns everything for empty query', () => {
    expect(searchCarModels('').length).toBe(INDIAN_CAR_MODELS.length);
    expect(searchCarModels('  MARUTI swift ').map((m) => m.label)).toContain('Maruti Swift');
    expect(searchCarModels('zzzz-not-a-car')).toEqual([]);
  });

  it('offers five size chips including 7-Seater mapped to SUV', () => {
    expect(CAR_SIZE_OPTIONS).toHaveLength(5);
    const seven = CAR_SIZE_OPTIONS.find((o) => o.key === '7seater');
    expect(seven?.tier).toBe('suv');
  });

  it('sanitizes custom model text and formats display with transmission', () => {
    expect(sanitizeCustomCarModel('  Tata   Nexon  ')).toBe('Tata Nexon');
    expect(sanitizeCustomCarModel('x'.repeat(100)).length).toBeLessThanOrEqual(MAX_CUSTOM_CAR_MODEL_LENGTH);
    expect(formatCarModelWithTransmission('Hyundai Creta', 'Automatic')).toBe('Hyundai Creta · Automatic');
    expect(formatCarModelWithTransmission('', 'Manual')).toBeNull();
    expect(formatCarModelWithTransmission(undefined, 'Manual')).toBeNull();
  });
});

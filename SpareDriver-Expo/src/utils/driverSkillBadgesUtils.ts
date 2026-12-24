import {
  CustomerEtiquetteFlag,
  CustomerSkillEndorsementTag,
  DriverSkillProfile,
  DrivetrainBadge,
  Review,
  RouteBadge,
  TransmissionType,
  VehicleType,
} from '../types';

export const DRIVETRAIN_BADGES: DrivetrainBadge[] = [
  'manual',
  'automatic',
  'large_suv',
  'ev',
];

export const ROUTE_BADGES: RouteBadge[] = [
  'highway_expressway',
  'ghat_specialist',
  'city_traffic',
];

export const SKILL_ENDORSEMENT_TAGS: CustomerSkillEndorsementTag[] = [
  'smooth_auto_suv',
  'skilled_ghat',
  'smoke_free_cabin',
];

export const ETIQUETTE_FLAGS: CustomerEtiquetteFlag[] = ['smoking_or_tobacco'];

export const NON_SMOKER_SUSPENSION_MIN_CUSTOMERS = 2;

const EV_MODEL_KEYWORDS = [
  'nexon ev',
  'tiago ev',
  'tigor ev',
  'punch ev',
  'xuv400',
  'zs ev',
  'windsor',
  'comet',
  'kona',
  'ioniq',
  'atto 3',
  'ev6',
  'electric',
  'curvv ev',
  'be 6',
  'xev 9',
];

const LARGE_SUV_KEYWORDS = [
  'innova',
  'crysta',
  'hycross',
  'fortuner',
  'xuv700',
  'xuv500',
  'scorpio',
  'safari',
  'ertiga',
  'xl6',
  'carens',
  'carnival',
  'hector plus',
  'alcazar',
  'endeavour',
  'gloster',
  'meridian',
  '7-seater',
  '7 seater',
  'muv',
];

export const BADGE_LABEL_KEYS: Record<DrivetrainBadge | RouteBadge | 'non_smoker', string> = {
  manual: 'skillBadge_manual',
  automatic: 'skillBadge_automatic',
  large_suv: 'skillBadge_large_suv',
  ev: 'skillBadge_ev',
  highway_expressway: 'skillBadge_highway_expressway',
  ghat_specialist: 'skillBadge_ghat_specialist',
  city_traffic: 'skillBadge_city_traffic',
  non_smoker: 'skillBadge_non_smoker',
};

export function createEmptySkillProfile(): DriverSkillProfile {
  return {
    drivetrain: [],
    routes: [],
    nonSmokerDeclared: false,
  };
}

export function sanitizeEditableSkillProfile(
  input: Partial<DriverSkillProfile> | null | undefined
): Pick<DriverSkillProfile, 'drivetrain' | 'routes' | 'nonSmokerDeclared'> {
  const rawDt = Array.isArray(input?.drivetrain) ? input!.drivetrain : [];
  const rawRt = Array.isArray(input?.routes) ? input!.routes : [];
  return {
    drivetrain: Array.from(new Set(rawDt.filter((b): b is DrivetrainBadge => DRIVETRAIN_BADGES.includes(b)))),
    routes: Array.from(new Set(rawRt.filter((b): b is RouteBadge => ROUTE_BADGES.includes(b)))),
    nonSmokerDeclared: Boolean(input?.nonSmokerDeclared),
  };
}

export interface NonSmokerSuspensionResult {
  suspended: boolean;
  distinctFlagCount: number;
}

/**
 * Automatically suspends the Non-Smoker badge once >= 2 distinct customers flag
 * `'smoking_or_tobacco'` in reviews submitted AFTER `adminClearedAt` (if any).
 * Works deterministically on Firebase Spark free tier.
 */
export function isNonSmokerBadgeSuspended(
  driverReviews: Pick<Review, 'reviewerUid' | 'createdAt' | 'etiquetteFlags' | 'tripDurationMinutes'>[],
  adminClearedAt?: string | null,
  minTripMinutes: number = 240
): NonSmokerSuspensionResult {
  if (!Array.isArray(driverReviews) || driverReviews.length === 0) {
    return { suspended: false, distinctFlagCount: 0 };
  }
  const clearedMs = adminClearedAt ? Date.parse(adminClearedAt) : NaN;
  const hasValidCleared = !Number.isNaN(clearedMs);
  const flaggers = new Set<string>();

  for (const r of driverReviews) {
    if (!r || !r.reviewerUid) continue;
    if (
      typeof r.tripDurationMinutes === 'number' &&
      Number.isFinite(r.tripDurationMinutes) &&
      r.tripDurationMinutes < minTripMinutes
    ) {
      continue;
    }
    if (!Array.isArray(r.etiquetteFlags) || !r.etiquetteFlags.includes('smoking_or_tobacco')) {
      continue;
    }
    if (hasValidCleared) {
      const reviewMs = Date.parse(r.createdAt || '');
      if (Number.isNaN(reviewMs) || reviewMs <= clearedMs) continue;
    }
    flaggers.add(r.reviewerUid);
  }

  const distinctFlagCount = flaggers.size;
  return {
    suspended: distinctFlagCount >= NON_SMOKER_SUSPENSION_MIN_CUSTOMERS,
    distinctFlagCount,
  };
}

export function inferRequiredDrivetrainTags(params: {
  carModel?: string | null;
  transmission?: TransmissionType | null;
  vehicleType?: VehicleType | string | null;
}): DrivetrainBadge[] {
  const tags = new Set<DrivetrainBadge>();
  const model = (params.carModel || '').toLowerCase().trim();
  const vt = (params.vehicleType || '').toLowerCase().trim();

  if (params.transmission === 'automatic') {
    tags.add('automatic');
  } else {
    tags.add('manual');
  }

  if (vt === 'suv_muv' || vt === 'suv' || LARGE_SUV_KEYWORDS.some((kw) => model.includes(kw))) {
    tags.add('large_suv');
  }

  if (EV_MODEL_KEYWORDS.some((kw) => model.includes(kw))) {
    tags.add('ev');
  }

  return Array.from(tags);
}

export interface CarDriverMatchResult {
  requiredTags: DrivetrainBadge[];
  matchedTags: DrivetrainBadge[];
  missingTags: DrivetrainBadge[];
  matchLevel: 'strong_match' | 'mismatch_warning' | 'neutral';
}

/**
 * Compares the customer's selected car against the driver's self-declared/endorsed skills.
 * Non-blocking: produces a gentle mismatch heads-up only for specialized tags
 * (`automatic`, `large_suv`, `ev`) when a driver has explicitly configured skills or lacks them.
 */
export function evaluateCarDriverMatch(
  car: {
    carModel?: string | null;
    transmission?: TransmissionType | null;
    vehicleType?: VehicleType | string | null;
  },
  driverSkillProfile?: DriverSkillProfile | null
): CarDriverMatchResult {
  const requiredTags = inferRequiredDrivetrainTags(car);
  const driverTags = new Set<DrivetrainBadge>(driverSkillProfile?.drivetrain || []);

  if (!driverSkillProfile || driverTags.size === 0) {
    return {
      requiredTags,
      matchedTags: [],
      missingTags: [],
      matchLevel: 'neutral',
    };
  }

  const matchedTags = requiredTags.filter((t) => driverTags.has(t));
  const missingTags = requiredTags.filter((t) => !driverTags.has(t));
  const missingSpecialized = missingTags.filter(
    (t) => t === 'automatic' || t === 'large_suv' || t === 'ev'
  );

  if (missingSpecialized.length > 0) {
    return {
      requiredTags,
      matchedTags,
      missingTags: missingSpecialized,
      matchLevel: 'mismatch_warning',
    };
  }
  if (matchedTags.length > 0) {
    return {
      requiredTags,
      matchedTags,
      missingTags: [],
      matchLevel: 'strong_match',
    };
  }
  return {
    requiredTags,
    matchedTags: [],
    missingTags: [],
    matchLevel: 'neutral',
  };
}

export function getVisibleDriverBadgeIds(
  skillProfile: DriverSkillProfile | null | undefined,
  options: { nonSmokerSuspended?: boolean } = {}
): (DrivetrainBadge | RouteBadge | 'non_smoker')[] {
  if (!skillProfile) return [];
  const list: (DrivetrainBadge | RouteBadge | 'non_smoker')[] = [
    ...(skillProfile.drivetrain || []),
    ...(skillProfile.routes || []),
  ];
  if (skillProfile.nonSmokerDeclared && !options.nonSmokerSuspended) {
    list.push('non_smoker');
  }
  return Array.from(new Set(list));
}

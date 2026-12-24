import {
  evaluateCarDriverMatch,
  getVisibleDriverBadgeIds,
  inferRequiredDrivetrainTags,
  isNonSmokerBadgeSuspended,
  sanitizeEditableSkillProfile,
} from '../src/utils/driverSkillBadgesUtils';

describe('driverSkillBadgesUtils (Feature 5)', () => {
  test('Non-Smoker badge auto-suspends at >= 2 distinct customers and resets after adminClearedAt', () => {
    const rev1 = {
      reviewerUid: 'c1',
      createdAt: '2026-12-10T10:00:00.000Z',
      etiquetteFlags: ['smoking_or_tobacco' as const],
      tripDurationMinutes: 300,
    };
    const rev1Dup = {
      reviewerUid: 'c1', // same customer twice -> still 1 distinct!
      createdAt: '2026-12-11T10:00:00.000Z',
      etiquetteFlags: ['smoking_or_tobacco' as const],
      tripDurationMinutes: 300,
    };
    const rev2Short = {
      reviewerUid: 'c2', // short trip (< 4h) -> ignored!
      createdAt: '2026-12-12T10:00:00.000Z',
      etiquetteFlags: ['smoking_or_tobacco' as const],
      tripDurationMinutes: 180,
    };
    const rev2 = {
      reviewerUid: 'c2',
      createdAt: '2026-12-13T10:00:00.000Z',
      etiquetteFlags: ['smoking_or_tobacco' as const],
      tripDurationMinutes: 260,
    };

    expect(isNonSmokerBadgeSuspended([rev1, rev1Dup, rev2Short])).toEqual({
      suspended: false,
      distinctFlagCount: 1,
    });

    expect(isNonSmokerBadgeSuspended([rev1, rev1Dup, rev2])).toEqual({
      suspended: true,
      distinctFlagCount: 2,
    });

    // Admin clears after rev2 -> older flags no longer suspend badge
    expect(isNonSmokerBadgeSuspended([rev1, rev2], '2026-12-14T00:00:00.000Z')).toEqual({
      suspended: false,
      distinctFlagCount: 0,
    });

    // Hides non_smoker from visible badges when suspended
    const profile = { drivetrain: ['automatic' as const], routes: ['ghat_specialist' as const], nonSmokerDeclared: true };
    expect(getVisibleDriverBadgeIds(profile, { nonSmokerSuspended: true })).not.toContain('non_smoker');
    expect(getVisibleDriverBadgeIds(profile, { nonSmokerSuspended: false })).toContain('non_smoker');
  });

  test('smart car match detects Automatic, Large SUV, and EV strong match vs mismatch warning', () => {
    expect(inferRequiredDrivetrainTags({ carModel: 'Tata Nexon EV', transmission: 'automatic', vehicleType: 'suv_muv' }))
      .toEqual(expect.arrayContaining(['automatic', 'large_suv', 'ev']));

    const skilledDriver = sanitizeEditableSkillProfile({
      drivetrain: ['manual', 'automatic', 'ev'],
      routes: ['highway_expressway'],
      nonSmokerDeclared: true,
    });
    expect(
      evaluateCarDriverMatch({ carModel: 'Tata Nexon EV', transmission: 'automatic', vehicleType: 'sedan' }, skilledDriver)
    ).toMatchObject({ matchLevel: 'strong_match' });

    const manualOnlyDriver = { drivetrain: ['manual' as const], routes: [], nonSmokerDeclared: false };
    const mismatch = evaluateCarDriverMatch(
      { carModel: 'Toyota Innova Crysta', transmission: 'automatic', vehicleType: 'suv_muv' },
      manualOnlyDriver
    );
    expect(mismatch.matchLevel).toBe('mismatch_warning');
    expect(mismatch.missingTags).toEqual(expect.arrayContaining(['automatic', 'large_suv']));

    // Driver with no declared skills -> neutral (no false alarm on legacy demo drivers)
    expect(
      evaluateCarDriverMatch({ carModel: 'Creta', transmission: 'automatic', vehicleType: 'suv_muv' }, undefined).matchLevel
    ).toBe('neutral');
  });
});

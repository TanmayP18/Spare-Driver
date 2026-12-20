import {
  PRIORITY_REQUEST_WINDOW_MS,
  filterVisibleDriversExcludingAvoided,
  getPriorityRequestState,
  resolvePreferredDriverAvailability,
} from '../src/utils/preferredDriversUtils';

describe('preferredDriversUtils (Feature 2)', () => {
  test('silently filters avoided drivers from preferred and general lists', () => {
    const drivers = [{ id: 'd1' }, { id: 'd2' }, { id: 'd3' }];
    expect(filterVisibleDriversExcludingAvoided(drivers, new Set(['d2']))).toEqual([
      { id: 'd1' },
      { id: 'd3' },
    ]);
    expect(filterVisibleDriversExcludingAvoided(drivers, [])).toEqual(drivers);
  });

  test('resolves live Available / Busy / Unavailable statuses accurately', () => {
    expect(
      resolvePreferredDriverAvailability({
        driver: { id: 'd1', isAvailable: true, status: 'active' },
      })
    ).toBe('available');

    expect(
      resolvePreferredDriverAvailability({
        driver: { id: 'd1', isAvailable: false, status: 'active' },
      })
    ).toBe('unavailable');

    expect(
      resolvePreferredDriverAvailability({
        driver: { id: 'd1', isAvailable: true, status: 'active' },
        activeInProgressDriverIds: new Set(['d1']),
      })
    ).toBe('busy');

    expect(
      resolvePreferredDriverAvailability({
        driver: { id: 'd1', isAvailable: true, status: 'active' },
        tripDateIso: '2026-12-22',
        driverBlocks: [
          {
            id: 'blk1',
            driverId: 'd1',
            type: 'BOOKED',
            date: '22 Dec 2026',
            startDate: '2026-12-22',
            endDate: '2026-12-23',
            startTime: '09:00 AM',
            endTime: '17:00',
          },
        ],
      })
    ).toBe('busy');
  });

  test('15-minute priority request fallback activates on expiry or decline', () => {
    const createdAt = Date.parse('2026-12-20T10:00:00.000Z');
    const expiresAt = new Date(createdAt + PRIORITY_REQUEST_WINDOW_MS).toISOString();

    const waiting = getPriorityRequestState(
      { status: 'requested', isPriorityPreferredRequest: true, priorityRequestExpiresAt: expiresAt },
      new Date(createdAt + 5 * 60000)
    );
    expect(waiting.isPriority).toBe(true);
    expect(waiting.isExpired).toBe(false);
    expect(waiting.remainingMinutes).toBe(10);
    expect(waiting.shouldShowFallback).toBe(false);

    const expired = getPriorityRequestState(
      { status: 'requested', isPriorityPreferredRequest: true, priorityRequestExpiresAt: expiresAt },
      new Date(createdAt + PRIORITY_REQUEST_WINDOW_MS)
    );
    expect(expired.isExpired).toBe(true);
    expect(expired.shouldShowFallback).toBe(true);

    const declined = getPriorityRequestState(
      { status: 'rejected', isPriorityPreferredRequest: true, priorityRequestExpiresAt: expiresAt },
      new Date(createdAt + 60000)
    );
    expect(declined.isDeclinedOrRejected).toBe(true);
    expect(declined.shouldShowFallback).toBe(true);
  });
});

import {
  HANDOVER_AUTO_CLOSE_MS,
  resolvePostTripHandoverState,
  validateEndOdometer,
} from '../src/utils/postTripHandoverUtils';

describe('postTripHandoverUtils (Feature 6)', () => {
  test('validateEndOdometer rejects empty, non-integer, and < startOdometerKm', () => {
    expect(validateEndOdometer('', 42000)).toEqual({ ok: false, errorKey: 'handoverErrOdoRequired' });
    expect(validateEndOdometer('42000.5', 42000)).toEqual({ ok: false, errorKey: 'handoverErrOdoInvalid' });
    expect(validateEndOdometer('41999', 42000)).toEqual({
      ok: false,
      errorKey: 'handoverErrOdoLessThanStart',
    });
  });

  test('validateEndOdometer accepts >= startOdometerKm and computes distance driven', () => {
    expect(validateEndOdometer('42000', 42000)).toEqual({
      ok: true,
      value: 42000,
      distanceDrivenKm: 0,
    });
    expect(validateEndOdometer('42185', 42000)).toEqual({
      ok: true,
      value: 42185,
      distanceDrivenKm: 185,
    });
    expect(validateEndOdometer('12500', null)).toEqual({
      ok: true,
      value: 12500,
      distanceDrivenKm: null,
    });
  });

  test('resolvePostTripHandoverState auto-closes deterministically after 2 hours', () => {
    const submittedAt = '2026-12-20T10:00:00.000Z';
    const submittedMs = Date.parse(submittedAt);

    const before = resolvePostTripHandoverState(
      { customerSignOffStatus: 'pending', submittedAt },
      new Date(submittedMs + HANDOVER_AUTO_CLOSE_MS - 60000) // 1h59m
    );
    expect(before.status).toBe('pending');
    expect(before.remainingMinutes).toBe(1);

    const atExact2h = resolvePostTripHandoverState(
      { customerSignOffStatus: 'pending', submittedAt },
      new Date(submittedMs + HANDOVER_AUTO_CLOSE_MS)
    );
    expect(atExact2h.status).toBe('auto_closed_ok');
    expect(atExact2h.remainingMinutes).toBe(0);

    const confirmed = resolvePostTripHandoverState(
      { customerSignOffStatus: 'confirmed_ok', submittedAt },
      new Date(submittedMs + HANDOVER_AUTO_CLOSE_MS + 60000)
    );
    expect(confirmed.status).toBe('confirmed_ok');

    const issue = resolvePostTripHandoverState(
      { customerSignOffStatus: 'issue_reported', submittedAt },
      new Date(submittedMs + HANDOVER_AUTO_CLOSE_MS + 60000)
    );
    expect(issue.status).toBe('issue_reported');
  });
});

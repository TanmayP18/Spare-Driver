import {
  calculateConfirmationDepositBreakdown,
  calculateHybridBookingBreakdown,
  resolveBookingDepositBreakdown,
  resolveEscrowTerms,
} from '../src/utils/pricingUtils';

const expectInvariant = (b: { totalDeposit: number; driverSettlementAdvance: number; platformFee: number }) => {
  expect(b.driverSettlementAdvance + b.platformFee).toBe(b.totalDeposit);
  expect(b.driverSettlementAdvance).toBeGreaterThanOrEqual(0);
  expect(b.platformFee).toBeGreaterThanOrEqual(0);
};

describe('confirmation deposit breakdown', () => {
  const scenarios = [
    { name: 'Local 1-day', params: { tripType: 'local' as const, daysCount: 1, durationHours: 8, startTime: '09:00 AM', foodArrangement: 'allowance' as const } },
    { name: 'Outstation 1-day', params: { tripType: 'outstation' as const, daysCount: 1, durationHours: 12, startTime: '06:00 AM', foodArrangement: 'allowance' as const } },
    { name: 'Outstation multi-day', params: { tripType: 'outstation' as const, daysCount: 4, durationHours: 12, startTime: '06:00 AM', foodArrangement: 'allowance' as const } },
  ];

  it.each(scenarios)('$name: parts always sum to the total deposit', ({ params }) => {
    const total = calculateHybridBookingBreakdown(params).totalEstimatedPrice;
    const b = calculateConfirmationDepositBreakdown(total);
    expectInvariant(b);
    const terms = resolveEscrowTerms();
    expect(b.totalDeposit).toBe(Math.min(terms.confirmationDepositAmount, total));
    expect(b.platformFee).toBe(terms.platformFeeAmount);
  });

  it('uses the rate-card defaults (200 = 190 + 10) for a typical trip', () => {
    expect(calculateConfirmationDepositBreakdown(1800)).toEqual({
      totalDeposit: 200,
      driverSettlementAdvance: 190,
      platformFee: 10,
    });
  });

  it('caps the deposit at a tiny estimated total and never goes negative', () => {
    expectInvariant(calculateConfirmationDepositBreakdown(150));
    expect(calculateConfirmationDepositBreakdown(150).totalDeposit).toBe(150);
    expect(calculateConfirmationDepositBreakdown(5)).toEqual({ totalDeposit: 5, driverSettlementAdvance: 0, platformFee: 5 });
    expect(calculateConfirmationDepositBreakdown(NaN).totalDeposit).toBe(0);
  });

  it('honours a custom rate card', () => {
    const b = calculateConfirmationDepositBreakdown(5000, { confirmationDepositAmount: 500, platformBookingFee: 25 } as any);
    expectInvariant(b);
    expect(b.totalDeposit).toBe(resolveEscrowTerms({ confirmationDepositAmount: 500, platformBookingFee: 25 } as any).confirmationDepositAmount);
  });

  it('prefers amounts frozen on an existing booking', () => {
    const b = resolveBookingDepositBreakdown({ confirmationDepositAmount: 300, platformFeeAmount: 15 });
    expect(b).toEqual({ totalDeposit: 300, driverSettlementAdvance: 285, platformFee: 15 });
    expectInvariant(resolveBookingDepositBreakdown(null));
    expectInvariant(resolveBookingDepositBreakdown({ confirmationDepositAmount: 5, platformFeeAmount: 10 }));
  });
});

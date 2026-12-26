import fs from 'fs';
import path from 'path';
import {
  CONFIRMATION_DEPOSIT,
  DRIVER_DEPOSIT_ADVANCE,
  PLATFORM_FEE,
  calculateConfirmationDepositBreakdown,
  calculateHybridBookingBreakdown,
  isLegacyDepositBooking,
  resolveBookingDepositBreakdown,
  resolveEscrowTerms,
} from '../src/utils/pricingUtils';
import { RELEASE_CONFIG } from '../src/config/release';
import { translations } from '../src/i18n/translations';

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
    expect(b.platformFee).toBe(10);
    expect(b.driverSettlementAdvance + b.balanceToDriver).toBe(total);
    expect(b.customerTotalOutlay).toBe(total + 10);
  });

  it('charges 210 = 200 + 10 on a 1,000 trip and leaves the driver the whole fare', () => {
    const b = calculateConfirmationDepositBreakdown(1000);
    expect(b).toEqual({
      totalDeposit: 210,
      driverSettlementAdvance: 200,
      platformFee: 10,
      balanceToDriver: 800,
      customerTotalOutlay: 1010,
    });
    expect(b.driverSettlementAdvance + b.balanceToDriver).toBe(1000);
  });

  it('caps the advance at a small fare and never goes negative', () => {
    expect(calculateConfirmationDepositBreakdown(150)).toEqual({
      totalDeposit: 160,
      driverSettlementAdvance: 150,
      platformFee: 10,
      balanceToDriver: 0,
      customerTotalOutlay: 160,
    });
    for (const fare of [0, 5, 199, 200, 201, -50, NaN]) {
      expectInvariant(calculateConfirmationDepositBreakdown(fare));
    }
  });

  it('supports a waived platform fee', () => {
    const b = calculateConfirmationDepositBreakdown(1000, { platformFeeWaived: true });
    expect(b).toEqual({
      totalDeposit: 200,
      driverSettlementAdvance: 200,
      platformFee: 0,
      balanceToDriver: 800,
      customerTotalOutlay: 1000,
    });
  });

  it('ignores a pre-V2.5 deposit saved on the rate card', () => {
    const terms = resolveEscrowTerms({ confirmationDepositAmount: 200, platformBookingFee: 10 } as any);
    expect(terms.confirmationDepositAmount).toBe(210);
    expect(terms.driverSettlementAmount).toBe(200);
    expect(terms.platformFeeAmount).toBe(10);
  });

  it('keeps the release config in step with the pricing constants', () => {
    expect(RELEASE_CONFIG.pricing.bookingDeposit).toBe(CONFIRMATION_DEPOSIT);
    expect(RELEASE_CONFIG.pricing.depositDriverShare).toBe(DRIVER_DEPOSIT_ADVANCE);
    expect(RELEASE_CONFIG.pricing.depositPlatformFee).toBe(PLATFORM_FEE);
  });

  it('reads legacy, V2.5 and waived bookings from their own stored amounts', () => {
    const legacy = { confirmationDepositAmount: 200, platformFeeAmount: 10, driverSettlementAmount: 190, agreedPrice: 1000 };
    const current = { confirmationDepositAmount: 210, platformFeeAmount: 10, driverSettlementAmount: 200, agreedPrice: 1000 };
    const waived = { confirmationDepositAmount: 200, platformFeeAmount: 0, driverSettlementAmount: 200, agreedPrice: 1000 };
    const small = { confirmationDepositAmount: 160, platformFeeAmount: 10, driverSettlementAmount: 150, agreedPrice: 150 };
    expect(resolveBookingDepositBreakdown(legacy)).toEqual({ totalDeposit: 200, driverSettlementAdvance: 190, platformFee: 10 });
    expect(resolveBookingDepositBreakdown(current)).toEqual({ totalDeposit: 210, driverSettlementAdvance: 200, platformFee: 10 });
    expect(resolveBookingDepositBreakdown(waived)).toEqual({ totalDeposit: 200, driverSettlementAdvance: 200, platformFee: 0 });
    expect([legacy, current, waived, small].map((b) => isLegacyDepositBooking(b))).toEqual([true, false, false, false]);
    // A small fare that was later extended is still a V2.5 booking.
    expect(
      isLegacyDepositBooking({ ...small, agreedPrice: 2000, extensionHistory: [{ previousTotalAmount: 150 }] as any })
    ).toBe(false);
  });

  it('prefers amounts frozen on an existing booking', () => {
    const b = resolveBookingDepositBreakdown({ confirmationDepositAmount: 300, platformFeeAmount: 15 });
    expect(b).toEqual({ totalDeposit: 300, driverSettlementAdvance: 285, platformFee: 15 });
    expectInvariant(resolveBookingDepositBreakdown(null));
    expectInvariant(resolveBookingDepositBreakdown({ confirmationDepositAmount: 5, platformFeeAmount: 10 }));
  });
});

describe('confirmation deposit copy formatting (no double rupee signs)', () => {
  const formatTemplate = (tpl: string, params: Record<string, string | number>) =>
    tpl.replace(/\{(\w+)\}/g, (_m, k) => (params[k] !== undefined ? String(params[k]) : `{${k}}`));

  const languages = ['en', 'mr', 'hi'] as const;
  const depositTemplates = [
    { key: 'awaitingDepositSubtitle', params: { deposit: 210 }, expected: ['₹210'] },
    { key: 'cancelRefundPreviewFeeRetained', params: { amount: 200, fee: 10 }, expected: ['₹200', '₹10'] },
    { key: 'cancelTripRefundNotice', params: { amount: 210 }, expected: ['₹210'] },
    { key: 'driverPlatformSettlementLabel', params: { deposit: 210, fee: 10 }, expected: ['₹210', '₹10'] },
    {
      key: 'depositPolicyDisclosure',
      params: { hours: 8, graceMins: 15, deposit: 210, driverShare: 200, fee: 10 },
      expected: ['₹210', '₹200', '₹10'],
    },
    { key: 'payDepositTestModeBtn', params: { amount: 210 }, expected: ['₹210'] },
    { key: 'confirmWithCreditBtn', params: { amount: 200 }, expected: ['₹200'] },
    { key: 'cancelRefundPreviewFull', params: { amount: 200 }, expected: ['₹200'] },
    { key: 'cancelRefundPreviewForfeit', params: { hours: 8, deposit: 210, driverShare: 200, fee: 10 }, expected: ['₹210', '₹200', '₹10'] },
    { key: 'escrowRefundAmountLine', params: { amount: 200 }, expected: ['₹200'] },
    { key: 'escrowCarryoverEligibleNote', params: { amount: 200 }, expected: ['₹200'] },
  ] as const;

  it.each(languages)('renders single ₹ signs for all deposit keys in %s', (lang) => {
    for (const item of depositTemplates) {
      const entry = (translations as Record<string, Record<string, string>>)[item.key];
      const rendered = formatTemplate(entry[lang], item.params);
      expect(rendered).not.toMatch(/₹\s*₹/);
      for (const token of item.expected) {
        expect(rendered).toContain(token);
      }
    }
  });

  it('BookingDetails never wraps ₹-prefixed template params with formatCurrency()', () => {
    const src = fs.readFileSync(
      path.join(__dirname, '..', 'src', 'screens', 'customer', 'BookingDetails.tsx'),
      'utf8'
    );
    const rupeeKeys = [
      'awaitingDepositSubtitle',
      'depositPolicyDisclosure',
      'payDepositTestModeBtn',
      'confirmWithCreditBtn',
      'escrowRefundAmountLine',
      'escrowCarryoverEligibleNote',
    ];
    for (const key of rupeeKeys) {
      const re = new RegExp(`t\\('${key}'\\s*,\\s*\\{[\\s\\S]*?\\}\\)`, 'g');
      const matches = src.match(re) || [];
      expect(matches.length).toBeGreaterThan(0);
      for (const call of matches) {
        expect(call).not.toContain('formatCurrency(');
      }
    }
  });
});

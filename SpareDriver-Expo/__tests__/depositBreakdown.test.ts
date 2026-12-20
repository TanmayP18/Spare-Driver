import fs from 'fs';
import path from 'path';
import {
  calculateConfirmationDepositBreakdown,
  calculateHybridBookingBreakdown,
  resolveBookingDepositBreakdown,
  resolveEscrowTerms,
} from '../src/utils/pricingUtils';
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

describe('confirmation deposit copy formatting (no double rupee signs)', () => {
  const formatTemplate = (tpl: string, params: Record<string, string | number>) =>
    tpl.replace(/\{(\w+)\}/g, (_m, k) => (params[k] !== undefined ? String(params[k]) : `{${k}}`));

  const languages = ['en', 'mr', 'hi'] as const;
  const depositTemplates = [
    { key: 'awaitingDepositSubtitle', params: { deposit: 200 }, expected: ['₹200'] },
    { key: 'confirmationDepositNowLabel', params: { driverShare: 190, fee: 10 }, expected: ['₹190', '₹10'] },
    {
      key: 'depositPolicyDisclosure',
      params: { hours: 8, graceMins: 15, deposit: 200, driverShare: 190, fee: 10 },
      expected: ['₹200', '₹190', '₹10'],
    },
    { key: 'payDepositTestModeBtn', params: { amount: 200 }, expected: ['₹200'] },
    { key: 'confirmWithCreditBtn', params: { amount: 200 }, expected: ['₹200'] },
    { key: 'cancelRefundPreviewFull', params: { amount: 200 }, expected: ['₹200'] },
    { key: 'cancelRefundPreviewForfeit', params: { hours: 8, deposit: 200, driverShare: 190, fee: 10 }, expected: ['₹200', '₹190', '₹10'] },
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
      'confirmationDepositNowLabel',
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

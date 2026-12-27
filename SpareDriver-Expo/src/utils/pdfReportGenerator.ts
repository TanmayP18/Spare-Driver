import { NativeModules, Platform } from 'react-native';
import { Booking } from '../types';
import { escapeHtml } from './formatters';
import { formatIsoToDisplay, normalizeDateToIso, parseDateToParts } from './scheduleUtils';
import { getTodayIST } from './tripDateGateUtils';
import {
  calculateDaysCount,
  isLegacyDepositBooking,
  resolveBookingDepositBreakdown,
} from './pricingUtils';

const { PdfReportModule } = NativeModules;

export interface MonthlyBookingItem {
  id: string;
  date: string;
  customerName: string;
  tripType: 'local' | 'outstation';
  daysCount: number;
  baseFare: number;
  foodAllowance: number;
  tollsAndExtras: number;
  tripTotal: number;
  foodArrangement?: 'driver_self' | 'provided_by_customer' | 'allowance';
  isLateCancelCompensation?: boolean;
  directCashUpiAmount?: number;
  platformSettlementAmount?: number;
  platformFeeAmount?: number;
}

export interface MonthlyEarningsSummary {
  driverId: string;
  driverName: string;
  driverPhone?: string;
  serviceRegion?: string;
  month: number; // 1 - 12
  year: number;
  monthName: string;
  completedTripCount: number;
  totalDriverEarnings: number;         // Base driver wage + duty allowances (overtime/night/return/distance)
  totalFoodAllowance: number;          // Customer food allowance reimbursement (₹0 when customer provided food)
  totalTollsAndExtras: number;         // Tolls / parking customer reimbursement
  totalCustomerReimbursements: number; // Food allowance + tolls
  totalGrossRevenue: number;           // Driver earnings + reimbursements
  totalDirectCashUpiCollected: number; // Direct Cash / Driver's own UPI collected from customers
  totalPlatformSettlements: number;    // Driver advances (₹200 standard, ₹190 legacy) settled by Spare Driver
  totalPlatformFeesDeducted: number;   // ₹10 platform convenience fees (paid by customers)
  items: MonthlyBookingItem[];
}

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** One date style on the statement, whether the booking stored "2026-12-02" or "2 Dec 2026". */
const displayDate = (date: string): string => (date ? formatIsoToDisplay(normalizeDateToIso(date)) : '');

/** The IST calendar day of a timestamp, so a trip finished just after midnight keeps its own day. */
const istDay = (iso?: string): string => (iso ? getTodayIST(new Date(iso)) : '');

/**
 * Filters completed bookings for a specific year and month (1-12).
 * Deduplicates by booking.id and sorts chronologically.
 */
export function filterCompletedBookingsForMonth(
  bookings: Booking[],
  year: number,
  month: number
): Booking[] {
  if (!bookings || !Array.isArray(bookings)) return [];

  const seenIds = new Set<string>();
  const filtered: Booking[] = [];

  for (const b of bookings) {
    if (!b || seenIds.has(b.id)) continue;
    const isCompleted = b.status === 'completed';
    const isLateCancelForfeited =
      b.status === 'cancelled_by_customer' && b.escrowStatus === 'forfeited_to_driver';
    if (!isCompleted && !isLateCancelForfeited) continue;

    const dateCandidate =
      b.date ||
      b.startDate ||
      istDay(b.completionConfirmation?.confirmedAt) ||
      istDay(b.updatedAt);

    const parts = parseDateToParts(dateCandidate);
    if (!parts) continue;

    if (parts.year === year && parts.month === month) {
      seenIds.add(b.id);
      filtered.push(b);
    }
  }

  // Sort ascending by date
  return filtered.sort((a, b) => {
    // Dates may be stored as "2 Dec 2026", which does not sort as text.
    const da = normalizeDateToIso(a.date || a.startDate || '');
    const db = normalizeDateToIso(b.date || b.startDate || '');
    return da.localeCompare(db);
  });
}

/**
 * Calculates the monthly earnings summary with clear separation between
 * driver service earnings and customer reimbursements (₹500/day food, tolls).
 */
export function calculateMonthlyEarningsSummary(
  bookings: Booking[],
  driverProfile: { id?: string; name?: string; phone?: string },
  year: number,
  month: number
): MonthlyEarningsSummary {
  const monthIndex = Math.max(1, Math.min(12, month)) - 1;
  const monthName = MONTH_NAMES[monthIndex] || `Month ${month}`;

  const completed = filterCompletedBookingsForMonth(bookings, year, month);

  let totalDriverEarnings = 0;
  let totalFoodAllowance = 0;
  let totalTollsAndExtras = 0;
  let totalDirectCashUpiCollected = 0;
  let totalPlatformSettlements = 0;
  let totalPlatformFeesDeducted = 0;

  const items: MonthlyBookingItem[] = completed.map((b) => {
    const daysCount = Math.max(
      1,
      b.daysCount ||
        (b.startDate && b.endDate ? calculateDaysCount(b.startDate, b.endDate) : 1)
    );
    const customerName =
      b.customerSummary?.name || b.customerName || 'Customer';

    // Late-cancel customer forfeiture: driver earns the stored advance (₹200 standard, ₹190 legacy)
    if (b.status === 'cancelled_by_customer' && b.escrowStatus === 'forfeited_to_driver') {
      const split = resolveBookingDepositBreakdown(b);
      const driverComp = b.driverCompensationAmount ?? split.driverSettlementAdvance;
      const fee = split.platformFee;

      totalDriverEarnings += driverComp;
      totalPlatformSettlements += driverComp;
      totalPlatformFeesDeducted += fee;

      return {
        id: b.id,
        date: b.date || b.startDate || '',
        customerName,
        tripType: b.tripType || 'local',
        daysCount,
        baseFare: driverComp,
        foodAllowance: 0,
        tollsAndExtras: 0,
        tripTotal: driverComp,
        foodArrangement: b.foodArrangement,
        isLateCancelCompensation: true,
        directCashUpiAmount: 0,
        platformSettlementAmount: driverComp,
        platformFeeAmount: fee,
      };
    }

    // Food allowance: strictly honor customer opt-out ('provided_by_customer'),
    // legacy 'driver_self', or explicit 0 stored on the booking.
    // A stored final settlement wins: it includes approved extensions and overtime.
    const settlement = b.finalSettlement;
    let foodAllowance = 0;
    if (settlement) {
      foodAllowance = settlement.foodAllowanceAmount;
    } else if (
      b.foodArrangement === 'provided_by_customer' ||
      b.foodArrangement === 'driver_self' ||
      b.foodAllowanceAmount === 0
    ) {
      foodAllowance = 0;
    } else if (b.foodAllowanceAmount !== undefined && b.foodAllowanceAmount > 0) {
      foodAllowance = b.foodAllowanceAmount;
    } else {
      foodAllowance = 500 * daysCount;
    }

    // Tolls and extra charges confirmed during completion
    const tollsAndExtras = b.completionConfirmation?.tollOrExtraCharges || 0;

    // Agreed price or estimated rate
    // An approved extension raises the total only; the saved wage and food parts stay as first agreed.
    const extensions = Array.isArray(b.extensionHistory) ? b.extensionHistory : [];
    const extensionFood = extensions.reduce((sum, x) => sum + (x.foodAllowanceAdded || 0), 0);
    const extensionTotal = extensions.reduce((sum, x) => sum + (x.addedAmount || 0), 0);
    if (!settlement && b.foodAllowanceAmount !== undefined) {
      foodAllowance += extensionFood;
    }

    const agreedTotal =
      b.agreedPrice !== undefined && b.agreedPrice > 0
        ? b.agreedPrice
        : b.estimatedRate || b.indicativePrice || 0;

    // Driver earnings: prefer explicit Phase 4A wage + duty allowances when present
    const hasPhase4ABreakdown =
      b.agreedDriverWage !== undefined || b.baseDriverWage !== undefined;
    let baseFare: number;
    if (settlement) {
      baseFare = Math.max(0, settlement.grossTotal - foodAllowance);
    } else if (hasPhase4ABreakdown) {
      const wage = b.agreedDriverWage ?? b.baseDriverWage ?? 0;
      const dutyAllowances =
        (b.overtimeAmount || 0) +
        (b.nightAllowanceAmount || 0) +
        (b.returnTransitAmount || 0) +
        (b.distanceSurchargeAmount || 0);
      baseFare = Math.round(wage + dutyAllowances + extensionTotal - extensionFood);
    } else {
      baseFare = Math.max(0, agreedTotal - foodAllowance);
    }
    const tripTotal = baseFare + foodAllowance + tollsAndExtras;

    const deposit = b.confirmationDepositAmount ?? 0;
    let directCashUpiAmount = tripTotal;
    let platformSettlementAmount = 0;
    let platformFeeAmount = 0;
    if (deposit > 0) {
      const split = resolveBookingDepositBreakdown(b);
      platformFeeAmount = split.platformFee;
      platformSettlementAmount = split.driverSettlementAdvance;
      // The fee sits on top of the fare, so only the advance reduces what the driver collects.
      // Statements for bookings made before V2.5 keep the figures they have always shown.
      directCashUpiAmount = Math.max(
        0,
        tripTotal - (isLegacyDepositBooking(b) ? deposit : platformSettlementAmount)
      );
    }

    totalDriverEarnings += baseFare;
    totalFoodAllowance += foodAllowance;
    totalTollsAndExtras += tollsAndExtras;
    totalDirectCashUpiCollected += directCashUpiAmount;
    totalPlatformSettlements += platformSettlementAmount;
    totalPlatformFeesDeducted += platformFeeAmount;

    return {
      id: b.id,
      date: b.date || b.startDate || '',
      customerName,
      tripType: b.tripType || 'local',
      daysCount,
      baseFare,
      foodAllowance,
      tollsAndExtras,
      tripTotal,
      foodArrangement: b.foodArrangement,
      isLateCancelCompensation: false,
      directCashUpiAmount,
      platformSettlementAmount,
      platformFeeAmount,
    };
  });

  const totalCustomerReimbursements = totalFoodAllowance + totalTollsAndExtras;
  const totalGrossRevenue = totalDriverEarnings + totalCustomerReimbursements;

  return {
    driverId: driverProfile.id || '',
    driverName: driverProfile.name || 'Driver',
    driverPhone: driverProfile.phone || '',
    serviceRegion: 'Registered Service Region, Maharashtra',
    month,
    year,
    monthName,
    completedTripCount: items.length,
    totalDriverEarnings,
    totalFoodAllowance,
    totalTollsAndExtras,
    totalCustomerReimbursements,
    totalGrossRevenue,
    totalDirectCashUpiCollected,
    totalPlatformSettlements,
    totalPlatformFeesDeducted,
    items,
  };
}

/**
 * Generates an A4-optimized HTML document for system printing and PDF spooling.
 */
export function generateHtmlReport(summary: MonthlyEarningsSummary): string {
  const {
    driverName,
    driverPhone,
    monthName,
    year,
    completedTripCount,
    totalGrossRevenue,
    totalDriverEarnings,
    totalFoodAllowance,
    totalTollsAndExtras,
    totalCustomerReimbursements,
    totalDirectCashUpiCollected,
    totalPlatformSettlements,
    totalPlatformFeesDeducted,
    items,
  } = summary;

  const rowsHtml = items.length === 0
    ? `<tr><td colspan="7" class="empty-cell">No completed trips recorded for ${monthName} ${year}.</td></tr>`
    : items.map((item, idx) => `
        <tr class="${idx % 2 === 1 ? 'alt-row' : ''}">
          <td>${escapeHtml(displayDate(item.date))}</td>
          <td><strong>${escapeHtml(item.customerName)}</strong></td>
          <td style="text-transform: capitalize;">${escapeHtml(item.tripType)} (${item.daysCount}d)${item.isLateCancelCompensation ? ' <span style="background:#FEF3C7;color:#92400E;padding:1px 5px;border-radius:4px;font-size:10px;font-weight:700;">Late Cancel Comp.</span>' : ''}</td>
          <td class="text-right">₹${item.baseFare.toLocaleString('en-IN')}</td>
          <td class="text-right">₹${item.foodAllowance.toLocaleString('en-IN')}</td>
          <td class="text-right">₹${item.tollsAndExtras.toLocaleString('en-IN')}</td>
          <td class="text-right bold">₹${item.tripTotal.toLocaleString('en-IN')}</td>
        </tr>
      `).join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Spare Driver - Monthly Revenue Statement</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 15mm 15mm 15mm 15mm;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #0F172A;
      background: #FFFFFF;
      margin: 0;
      padding: 20px;
      font-size: 13px;
      line-height: 1.4;
    }
    .header-banner {
      background: #2563EB;
      color: #FFFFFF;
      padding: 18px 20px;
      border-radius: 8px;
      margin-bottom: 20px;
    }
    .brand-title {
      font-size: 24px;
      font-weight: 800;
      letter-spacing: 0.5px;
      margin: 0 0 4px 0;
    }
    .brand-sub {
      font-size: 13px;
      opacity: 0.9;
      margin: 0;
    }
    .meta-card {
      background: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      padding: 14px 18px;
      margin-bottom: 20px;
      display: flex;
      justify-content: space-between;
    }
    .meta-col {
      flex: 1;
    }
    .meta-title {
      font-size: 11px;
      text-transform: uppercase;
      color: #64748B;
      font-weight: 700;
      margin-bottom: 4px;
    }
    .meta-value {
      font-size: 15px;
      font-weight: 700;
      color: #0F172A;
    }
    .meta-sub {
      font-size: 12px;
      color: #475569;
    }
    .summary-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin-bottom: 20px;
    }
    .summary-box {
      padding: 14px 16px;
      border-radius: 8px;
      border: 1px solid transparent;
    }
    .box-total {
      background: #EEF2FF;
      border-color: #C7D2FE;
    }
    .box-trips {
      background: #F1F5F9;
      border-color: #E2E8F0;
    }
    .box-earnings {
      background: #ECFDF5;
      border-color: #A7F3D0;
    }
    .box-reimb {
      background: #FEF3C7;
      border-color: #FDE68A;
    }
    .box-label {
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 4px;
    }
    .box-total .box-label { color: #4338CA; }
    .box-trips .box-label { color: #475569; }
    .box-earnings .box-label { color: #047857; }
    .box-reimb .box-label { color: #B45309; }
    .box-val {
      font-size: 20px;
      font-weight: 800;
      margin-bottom: 2px;
    }
    .box-total .box-val { color: #3730A3; }
    .box-trips .box-val { color: #0F172A; }
    .box-earnings .box-val { color: #065F46; }
    .box-reimb .box-val { color: #92400E; }
    .box-desc {
      font-size: 10.5px;
      color: #64748B;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 10px;
      font-size: 11.5px;
    }
    th {
      background: #F1F5F9;
      color: #334155;
      font-weight: 700;
      text-transform: uppercase;
      font-size: 9.5px;
      letter-spacing: 0.5px;
      padding: 8px 10px;
      border-bottom: 2px solid #CBD5E1;
      text-align: left;
    }
    td {
      padding: 8px 10px;
      border-bottom: 1px solid #E2E8F0;
      color: #1E293B;
    }
    .alt-row {
      background: #F8FAFC;
    }
    .text-right {
      text-align: right;
    }
    .bold {
      font-weight: 700;
    }
    .empty-cell {
      text-align: center;
      padding: 30px;
      color: #94A3B8;
      font-size: 13px;
    }
    .footer {
      margin-top: 30px;
      padding-top: 12px;
      border-top: 1px solid #CBD5E1;
      display: flex;
      justify-content: space-between;
      color: #64748B;
      font-size: 10.5px;
    }
  </style>
</head>
<body>
  <div class="header-banner">
    <div class="brand-title">SPARE DRIVER</div>
    <div class="brand-sub">Monthly Driver Revenue & Customer Reimbursement Statement</div>
  </div>

  <div class="meta-card">
    <div class="meta-col">
      <div class="meta-title">Billing Statement Period</div>
      <div class="meta-value">${monthName} ${year}</div>
      <div class="meta-sub">${escapeHtml(summary.serviceRegion || 'Registered Service Region, Maharashtra')}</div>
    </div>
    <div class="meta-col" style="text-align: right;">
      <div class="meta-title">Driver Information</div>
      <div class="meta-value">${escapeHtml(driverName)}</div>
      ${driverPhone ? `<div class="meta-sub">Phone: ${escapeHtml(driverPhone)}</div>` : ''}
    </div>
  </div>

  <div class="summary-grid">
    <div class="summary-box box-total">
      <div class="box-label">Total Gross Revenue (All-in)</div>
      <div class="box-val">₹${totalGrossRevenue.toLocaleString('en-IN')}</div>
      <div class="box-desc">Driver earnings + all customer reimbursements</div>
    </div>
    <div class="summary-box box-trips">
      <div class="box-label">Completed Bookings</div>
      <div class="box-val">${completedTripCount} Trips</div>
      <div class="box-desc">Two-party verified safe completions</div>
    </div>
    <div class="summary-box box-earnings">
      <div class="box-label">Driver Service Earnings</div>
      <div class="box-val">₹${totalDriverEarnings.toLocaleString('en-IN')}</div>
      <div class="box-desc">Base daily driving duty & extra hours</div>
    </div>
    <div class="summary-box box-reimb">
      <div class="box-label">Customer Reimbursements</div>
      <div class="box-val">₹${totalCustomerReimbursements.toLocaleString('en-IN')}</div>
      <div class="box-desc">₹${totalFoodAllowance.toLocaleString('en-IN')} food allowance + ₹${totalTollsAndExtras.toLocaleString('en-IN')} tolls/parking</div>
    </div>
    <div class="summary-box" style="background:#F0FDF4;border-color:#BBF7D0;">
      <div class="box-label" style="color:#166534;">Direct Cash / UPI Collected</div>
      <div class="box-val" style="color:#15803D;">₹${totalDirectCashUpiCollected.toLocaleString('en-IN')}</div>
      <div class="box-desc">Settled directly between customer &amp; driver</div>
    </div>
    <div class="summary-box" style="background:#EEF2FF;border-color:#C7D2FE;">
      <div class="box-label" style="color:#3730A3;">Platform Settlements &amp; Fees</div>
      <div class="box-val" style="color:#3730A3;">₹${totalPlatformSettlements.toLocaleString('en-IN')}</div>
      <div class="box-desc">Net payouts after ₹${totalPlatformFeesDeducted.toLocaleString('en-IN')} platform booking fees</div>
    </div>
  </div>

  <h3 style="margin: 20px 0 6px 0; font-size: 14px; color: #0F172A;">Itemized Completed Bookings</h3>
  <table>
    <thead>
      <tr>
        <th>Date</th>
        <th>Customer</th>
        <th>Trip Duty</th>
        <th class="text-right">Base Fare</th>
        <th class="text-right">Food Allow.</th>
        <th class="text-right">Tolls / Extras</th>
        <th class="text-right">Total Settled</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>

  <div class="footer">
    <div>Spare Driver Platform • Official Statement • Confidential</div>
    <div>Generated on ${formatIsoToDisplay(getTodayIST())}</div>
  </div>
</body>
</html>
  `;
}

/**
 * Triggers system printing / "Save as PDF" spooler via NativeModule.
 */
export async function printMonthlyReport(summary: MonthlyEarningsSummary): Promise<boolean> {
  const html = generateHtmlReport(summary);
  const jobName = `SpareDriver_${summary.monthName}_${summary.year}_${summary.driverName.replace(/\s+/g, '_')}`;

  if (Platform.OS === 'android' && PdfReportModule && typeof PdfReportModule.printHtml === 'function') {
    return await PdfReportModule.printHtml(html, jobName);
  } else {
    console.log('[pdfReportGenerator] Native printHtml invoked in non-android or mock environment');
    return true;
  }
}

/**
 * Generates an actual PDF file on device storage and triggers Android share chooser.
 */
export async function shareMonthlyReportPdf(summary: MonthlyEarningsSummary): Promise<string> {
  const fileName = `SpareDriver_Revenue_${summary.monthName}_${summary.year}.pdf`;
  const title = `Spare Driver - ${summary.monthName} ${summary.year} Statement`;
  const summaryJson = JSON.stringify(summary);

  if (Platform.OS === 'android' && PdfReportModule && typeof PdfReportModule.generateAndShareReport === 'function') {
    return await PdfReportModule.generateAndShareReport(summaryJson, fileName, title);
  } else {
    console.log('[pdfReportGenerator] Native generateAndShareReport invoked in non-android or mock environment');
    return `/cache/${fileName}`;
  }
}

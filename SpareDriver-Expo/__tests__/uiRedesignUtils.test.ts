import { ColorPalette, GradientPreset, darkColors, lightColors } from '../src/theme';
import {
  FONT_PRESETS,
  addDevanagariSlack,
  hasDevanagari,
  getFontFamilies,
  getTypographyOverrides,
  normalizeFontPreset,
  normalizeTextScale,
  scaleFontSize,
} from '../src/utils/typographyUtils';
import {
  QUICK_TIME_SLOTS,
  formatScheduleCardDate,
  getQuickDateOptions,
  getTripDurationDays,
  isTimeSlotSelected,
  isoToPickerDate,
  pickerDateToIso,
  timeSlotToDate,
} from '../src/utils/schedulePickerUtils';
import { formatMinutesToTime, parseTimeToMinutes } from '../src/utils/scheduleUtils';

describe('typographyUtils', () => {
  it.each(['android', 'ios'])('maps every preset to its own font families on %s', (platform) => {
    const regular = FONT_PRESETS.map((preset) => {
      const families = getFontFamilies(preset, platform);
      expect(families.regular && families.medium && families.bold).toBeTruthy();
      return families.regular;
    });
    expect(new Set(regular).size).toBe(3);
  });

  it('scales sizes for each text size', () => {
    expect(scaleFontSize(16, 'compact')).toBe(15);
    expect(scaleFontSize(16, 'standard')).toBe(16);
    expect(scaleFontSize(16, 'comfortable')).toBe(17.3);
  });

  it.each([null, undefined, '', 'comic', '{"bad":1}', 7])('falls back to the defaults for %p', (stored) => {
    expect(normalizeFontPreset(stored)).toBe('modern');
    expect(normalizeTextScale(stored)).toBe('standard');
    expect(scaleFontSize(14, stored)).toBe(14);
  });

  it('leaves text untouched with the default settings', () => {
    expect(getTypographyOverrides({ fontSize: 14, lineHeight: 20 }, 'modern', 'standard', 'android')).toBeNull();
  });

  it('applies the font and scales size and line height together', () => {
    expect(
      getTypographyOverrides({ fontSize: 20, lineHeight: 30, fontWeight: '700' }, 'editorial', 'comfortable', 'android'),
    ).toEqual({ fontFamily: 'serif', fontSize: 21.6, lineHeight: 32.4 });
  });

  it('keeps an explicit font family and lets nested text inherit its size', () => {
    expect(getTypographyOverrides({ fontFamily: 'monospace' }, 'editorial', 'compact', 'android')).toBeNull();
  });
});

describe('schedulePickerUtils', () => {
  it('returns today, tomorrow and the coming Saturday', () => {
    // Monday 28 Dec 2026, 10:00 IST
    expect(getQuickDateOptions(new Date('2026-12-28T04:30:00Z'))).toEqual([
      { key: 'today', iso: '2026-12-28', label: '28 Dec' },
      { key: 'tomorrow', iso: '2026-12-29', label: '29 Dec' },
      { key: 'weekend', iso: '2027-01-02', label: '2 Jan' },
    ]);
  });

  it('uses the IST day when UTC is still on the previous one', () => {
    // 19:00 UTC on the 27th is 00:30 IST on the 28th.
    expect(getQuickDateOptions(new Date('2026-12-27T19:00:00Z'))[0].iso).toBe('2026-12-28');
  });

  it('offers the following Saturday on a Saturday, and tomorrow on a Friday', () => {
    expect(getQuickDateOptions(new Date('2027-01-02T06:00:00Z'))[2].iso).toBe('2027-01-09');
    expect(getQuickDateOptions(new Date('2027-01-01T06:00:00Z'))[2].iso).toBe('2027-01-02');
  });

  it('formats card dates without exposing the ISO string', () => {
    expect(formatScheduleCardDate('2026-12-28')).toEqual({ weekday: 'Mon', dayMonth: '28 Dec', year: '2026' });
    expect(formatScheduleCardDate('2026-02-30')).toBeNull();
    expect(formatScheduleCardDate('')).toBeNull();
  });

  it('counts both ends of a trip', () => {
    expect(getTripDurationDays('2026-12-28')).toBe(1);
    expect(getTripDurationDays('2026-12-28', '2026-12-28')).toBe(1);
    expect(getTripDurationDays('2026-12-30', '2027-01-01')).toBe(3);
    expect(getTripDurationDays('2026-12-28', '2026-12-20')).toBe(1);
  });

  it('round-trips dates through the native picker value', () => {
    expect(pickerDateToIso(isoToPickerDate('2026-12-28'))).toBe('2026-12-28');
  });

  it('maps every quick time slot to a valid pickup time', () => {
    const expected = [6 * 60, 8 * 60, 10 * 60, 14 * 60, 18 * 60, 21 * 60];
    QUICK_TIME_SLOTS.forEach((slot, i) => {
      const date = timeSlotToDate(slot);
      expect(date.getHours() * 60 + date.getMinutes()).toBe(expected[i]);
      expect(parseTimeToMinutes(formatMinutesToTime(expected[i]))).toBe(expected[i]);
      expect(isTimeSlotSelected(slot, date)).toBe(true);
    });
    expect(isTimeSlotSelected('06:00 AM', null)).toBe(false);
    expect(isTimeSlotSelected('06:00 AM', timeSlotToDate('06:00 PM'))).toBe(false);
  });
});

const channel = (v: number) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe.each<[string, ColorPalette]>([
  ['light', lightColors],
  ['dark', darkColors],
])('%s theme gradients', (_name, colors) => {
  const pairs: [GradientPreset, string[]][] = [
    ['hero', [colors.textOnHero, colors.textOnHeroMuted]],
    ['primaryCta', [colors.textOnPrimary]],
    ['emeraldTrust', [colors.textOnTrust]],
    ['goldPartner', [colors.textOnGold]],
    ['cardSubtle', [colors.textPrimary, colors.textSecondary]],
  ];

  it('exposes every preset as valid stops', () => {
    expect(Object.keys(colors.gradients).sort()).toEqual(pairs.map(([preset]) => preset).sort());
    Object.values(colors.gradients).forEach((stops) => {
      expect(stops.length).toBeGreaterThanOrEqual(3);
      stops.forEach((stop: string) => expect(stop).toMatch(/^#[0-9A-F]{6}$/i));
    });
  });

  it.each(pairs)('keeps paired text on %s at WCAG AA against every stop', (preset, texts) => {
    colors.gradients[preset].forEach((stop) =>
      texts.forEach((text) => expect(contrast(text, stop)).toBeGreaterThanOrEqual(4.5)),
    );
  });
});

describe('addDevanagariSlack', () => {
  it('pads Marathi and Hindi labels on Android so the last word is not wrapped away', () => {
    expect(addDevanagariSlack('कन्फ़र्म / स्वीकृत', 'android')).toBe('कन्फ़र्म / स्वीकृत\u2009');
    expect(addDevanagariSlack(['निश्चित', ' ', 2], 'android')).toBe('निश्चित 2\u2009');
  });

  it('leaves English, padded text, elements and other platforms alone', () => {
    const nested = ['सहल', { type: 'Text' }] as any;
    expect(addDevanagariSlack('Confirmed / Accepted', 'android')).toBe('Confirmed / Accepted');
    expect(addDevanagariSlack('सहल ', 'android')).toBe('सहल ');
    expect(addDevanagariSlack(nested, 'android')).toBe(nested);
    expect(addDevanagariSlack(undefined, 'android')).toBeUndefined();
    expect(addDevanagariSlack('सहल', 'ios')).toBe('सहल');
  });
});

describe('Devanagari line height in Classic Serif', () => {
  const style = { fontSize: 18, lineHeight: 26 };
  const lineHeight = (preset: string, platform: string, devanagari: boolean, scale = 'standard') =>
    getTypographyOverrides(style, preset, scale, platform, devanagari)?.lineHeight;

  it('makes room for the vowel signs above the line, only where they were cut off', () => {
    expect(lineHeight('editorial', 'android', true)).toBe(32);
    expect(lineHeight('editorial', 'android', true, 'comfortable')).toBe(34);
    expect(lineHeight('editorial', 'android', false)).toBeUndefined();
    expect(lineHeight('technical', 'android', true)).toBeUndefined();
    expect(lineHeight('editorial', 'ios', true)).toBeUndefined();
    // The Classic Serif sample in App appearance sets its own font while another preset is active.
    expect(getTypographyOverrides({ ...style, fontFamily: 'serif' }, 'modern', 'standard', 'android', true)?.lineHeight).toBe(32);
  });

  it('detects Marathi and Hindi in direct text only', () => {
    expect(hasDevanagari(['₹850 (', 'सहमति', ')'])).toBe(true);
    expect(hasDevanagari('Agreed price')).toBe(false);
    expect(hasDevanagari(undefined)).toBe(false);
  });
});

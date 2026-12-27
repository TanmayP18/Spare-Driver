# Spare Driver Design System

This is the source of truth for the UI redesign, Tasks 1 to 7. Every screen built or rebuilt in Tasks 2 to 7 follows it.

- Tokens live in `src/theme/index.ts`.
- Shared components live in `src/components/`.
- Navigation chrome lives in `src/navigation/tabBarTheme.tsx`.

## 1. Personality

Spare Driver hands someone's own car to a stranger. The UI has to feel as calm and dependable as a good chauffeur: quiet surfaces, one confident brand blue and a warm amber kept for "go" moments. It also has to stay readable in bright daylight on a ₹10k Android phone in a Tier-2 city, in English, Marathi or Hindi.

The working references are Uber, Rapido and Otoddy:

- Lists are dense and scannable.
- Choices sit in bottom sheets, not dialogs.
- Money and times are large, tabular numerals.
- Every touch gives feedback.

The palette has three roles:

- **Trust:** deep navy `#1E3A8A` (light) or sky `#60A5FA` (dark) for the primary actions, the active tab and the selected state.
- **Momentum:** amber `#F59E0B` / `#FBBF24` for the single highest-value CTA on a screen (Book now, Accept trip) and for ratings. Use it at most once per screen.
- **Calm:** slate neutrals for everything else. Status color shows up only as soft tinted chips, never as large filled areas.

## 2. Color tokens

Always read colors with `const { colors, isDark } = useAppTheme();` and apply them inline or through `useMemo` styles.

> **Rule:** never put a color from the static `theme` import inside `StyleSheet.create(...)`. Put only layout and metrics there.

### 2.1 Paired foreground rule

Every filled surface has exactly one paired foreground. If you fill a view with the left token, its text and icons must use the right one.

| Surface (bg) / Foreground (fg) | Light bg / fg | Light ratio | Dark bg / fg | Dark ratio |
|---|---|---|---|---|
| `primary` / `textOnPrimary` | #1E3A8A / #FFFFFF | 10.36:1 | #60A5FA / #0B1220 | 7.36:1 |
| `accent` / `textOnAccent` | #F59E0B / #1C1917 | 8.14:1 | #FBBF24 / #1C1917 | 10.48:1 |
| `danger` / `textOnDanger` | #DC2626 / #FFFFFF | 4.83:1 | #F87171 / #1C0A0A | 6.92:1 |
| `warning` / `textOnWarning` | #B45309 / #FFFFFF | 5.02:1 | #FBBF24 / #1C1917 | 10.48:1 |
| `success` / `textOnSuccess` | #047857 / #FFFFFF | 5.48:1 | #34D399 / #052E1C | 7.73:1 |
| `surface` / `textOnSurface` | #FFFFFF / #111827 | 17.74:1 | #1E293B / #F8FAFC | 13.98:1 |
| `background` / `textPrimary` | #F8FAFC / #111827 | 16.96:1 | #0F172A / #F8FAFC | 17.06:1 |
| `surface` / `textSecondary` | #FFFFFF / #4B5563 | 7.56:1 | #1E293B / #94A3B8 | 5.71:1 |
| `surfaceSunken` / `textPrimary` | #F1F5F9 / #111827 | 16.19:1 | #0B1220 / #F8FAFC | 17.89:1 |
| `primarySoft` / `primarySoftText` | #EFF6FF / #1E3A8A | 9.52:1 | #172554 / #93C5FD | 8.15:1 |
| `accentSoft` / `accentSoftText` | #FEF3C7 / #92400E | 6.37:1 | #3A2A0A / #FCD34D | 9.61:1 |
| `successSoft` / `successSoftText` | #ECFDF5 / #047857 | 5.21:1 | #0B3B2E / #6EE7B7 | 8.20:1 |
| `dangerSoft` / `dangerSoftText` | #FEF2F2 / #B91C1C | 5.91:1 | #3F1515 / #FCA5A5 | 8.32:1 |
| `warningSoft` / `warningSoftText` | #FFF7ED / #9A3412 | 6.88:1 | #3A2A0A / #FCD34D | 9.61:1 |
| `infoSoft` / `infoSoftText` | #EFF6FF / #1D4ED8 | 6.16:1 | #172554 / #93C5FD | 8.15:1 |
| `neutralSoft` / `neutralSoftText` | #F1F5F9 / #334155 | 9.45:1 | #273449 / #CBD5E1 | 8.45:1 |
| `tabBar` / `tabActive` | #FFFFFF / #1E3A8A | 10.36:1 | #111A2E / #93C5FD | 9.62:1 |
| `tabIndicator` / `tabActive` | #E0E9FF / #1E3A8A | 8.52:1 | #1E3A6E / #93C5FD | 6.18:1 |
| `tabBar` / `tabInactive` | #FFFFFF / #475569 | 7.58:1 | #111A2E / #94A3B8 | 6.76:1 |
| `inputBackground` / `inputPlaceholder` | #FFFFFF / #64748B | 4.76:1 | #1E293B / #94A3B8 | 5.71:1 |

Every pair is at or above WCAG AA (4.5:1) in both modes.

**Dark `textOnPrimary` is dark (`#0B1220`), not white.** White on `#60A5FA` is only 2.5:1. Any screen that hardcodes `'#FFFFFF'` or `'white'` on `primary` breaks in dark mode, and Tasks 2 to 7 must remove these.

### 2.2 Known exceptions

- **Dark `textMuted` on `surfaceElevated`** is 4.39:1. On elevated cards, use `textSecondary` for supporting text.
- **Dark legacy `textSecondary` on `surfaceVariant`** is 4.04:1. New code uses `surfaceSunken` instead of `surfaceVariant`.
- **`#FFFFFF` hardcoded on `primary`** in legacy screens. These are fixed screen by screen in Tasks 2 to 7.

### 2.3 Token groups

- **Legacy, kept for compatibility:** `primary`, `primaryLight`, `secondary`, `background`, `surface`, `surfaceVariant`, `card`, `textPrimary`, `textSecondary`, `textMuted`, `danger`, `success`, `warning`, `info`, `border`, and the `input*` tokens.
- **Surfaces:**
  - `surfaceElevated`: cards that sit on a card.
  - `surfaceTinted`: brand-tinted panels (the `tinted` card variant).
  - `surfaceSunken`: tracks, inputs and segmented controls.
- **Borders:**
  - `borderSubtle`: hairlines and dividers.
  - `border`: default outlines.
  - `borderStrong`: emphasised outlines and the sheet grab handle. Selected states use a 2dp `primary` border instead.
- **Status pairs:** each status has `Soft` and `SoftText` tokens: primary, accent, success, danger, warning, info and neutral.
- **Chrome:** `tabBar`, `tabIndicator`, `tabActive`, `tabInactive`, `overlay` (the sheet backdrop) and `shadow`.
- **Ratings:** `starActive` and `starInactive`.

### 2.4 Gradients

Gradient stops live only in `colors.gradients` in `src/theme/index.ts`. Draw them with `GradientSurface`, or with `GradientBackdrop` as the first child of an existing view. Both use `react-native-svg`.

| Preset | Text token | Use |
|---|---|---|
| `hero` | `textOnHero` / `textOnHeroMuted` | Login hero, home and profile headers |
| `primaryCta` | `textOnPrimary` | Primary buttons, selected date and time chips |
| `emeraldTrust` | `textOnTrust` | Verified, protection and 0% commission banners |
| `goldPartner` | `textOnGold` | Rebook banner and the one CTA on a hero (`PrimaryButton variant="gold"`) |
| `cardSubtle` | `textPrimary` / `textSecondary` | `AppCard variant="featured"` |

Every pair is at least 4.5:1 against every stop, and `__tests__/uiRedesignUtils.test.ts` checks this. Pills and icons on a gradient use `gradientChip` and `gradientChipBorder`.

## 3. Typography

Import text as `AppText as Text` and `AppTextInput as TextInput` from `src/components/AppText.tsx`, never from `react-native`. They apply the font style (Modern Sans, Classic Serif, Crisp Technical) and text size (0.94, 1, 1.08) that the user picks in `AppearanceCustomizationCard`.

The default is the system font: Roboto on Android, SF on iOS. It has full Devanagari coverage and adds nothing to the bundle. Every line height is at least 1.35× the font size so that Marathi and Hindi matras are not clipped.

| Token | Size / line height | Weight | Use |
|---|---|---|---|
| `display` | 30 / 38 | 800 | Fare totals, hero KPIs |
| `title` | 22 / 30 | 700 | Screen titles inside content |
| `heading` | 18 / 26 | 700 | Card titles, sheet titles |
| `subheading` | 16 / 22 | 600 | List row primary text |
| `bodyLg` | 16 / 24 | 400 | Long-form copy |
| `bodyMd` | 14 / 20 | 400 | Default body |
| `label` | 14 / 20 | 600 | Buttons, form labels |
| `small` | 12 / 17 | 500 | Meta lines, timestamps |
| `micro` | 11 / 15 | 600 | Tab labels, chip text |

**Numerals:** spread `theme.tabularNums` (`fontVariant: ['tabular-nums']`) on every ₹ amount, count, time, distance and KPI value so that figures line up and don't jitter when they update.

**Currency:** use the `₹` glyph followed directly by the number, for example `₹1,250`. Format it in Indian grouping with `toLocaleString('en-IN')`.

**Casing:** text is sentence case. There are no ALL-CAPS labels, because Devanagari has no case.

## 4. Spacing, radii, elevation

- **Spacing:** `xxs 2 · xs 4 · sm 8 · md 16 · lg 24 · xl 32 · xxl 48`.
  - Screen gutter: `md` (16).
  - Gap between cards: `sm` to `md`.
  - Gap between sections: `lg`.
- **Radii:**
  - `sm 8`: chips and inputs.
  - `md 12`: buttons and list cards.
  - `lg 16`: feature cards.
  - `xl 20`: hero cards.
  - `sheet 24`: the top corners of bottom sheets.
  - `pill`: badges, the tab indicator and segmented controls.
- **Elevation:** use `makeShadow(level, colors.shadow)`.
  - 0: flat, the default. Separate surfaces with a border instead.
  - 1: list cards.
  - 2: floating cards on maps.
  - 3: sheets and floating action bars.
  - In dark mode, prefer a lighter surface (`surfaceElevated`) over a heavier shadow.
- **Touch targets:** at least `theme.minTouch` (48dp). Use `theme.hitSlop` on small icons.

## 5. Layout rules (360–412dp)

The design target is 360dp wide, the most common Tier-2 Android width. Verify at 412dp too.

- The screen root is `flex: 1` with a `colors.background` background. Use `SafeAreaView` / `useSafeAreaInsets` from `react-native-safe-area-context`, never from `react-native`.
- A row that mixes text with an icon, badge or price works like this:
  - The text column gets `flex: 1, minWidth: 0`.
  - The fixed elements (icons, prices, chevrons, badges) get `flexShrink: 0`.
  - Long Marathi or Hindi strings get `numberOfLines` with ellipsis, or are allowed to wrap. They must never push a price off-screen.
- Don't fix widths for text containers. Use `flex` or percentages.
- A sticky bottom CTA bar pads its bottom by `insets.bottom + spacing.sm`. Scroll content then pads its bottom by the bar height so nothing hides behind it.
- On screens with inputs, use `KeyboardAvoidingView` (`behavior="padding"` on iOS) and `keyboardShouldPersistTaps="handled"`.

## 6. Component standards

### 6.1 General

- **No emojis anywhere in the UI.** Use `lucide-react-native` icons: 20–22px inline, `strokeWidth` 2 (2.5 when active).
- **Press feedback:** every tappable surface scales to `theme.motion.pressScale` (0.98) using `Animated.spring` / `timing` (`pressInMs` 90, `pressOutMs` 160) with `useNativeDriver: true`. Don't use a bare `TouchableOpacity` fade in new code.
- **i18n:** every string comes from `t('key')` and exists in `en`, `mr` and `hi` with identical `{param}` placeholders. This includes accessibility labels.
- **Accessibility:** each tappable element has an `accessibilityRole`, an `accessibilityLabel` where the visible text isn't enough, and an `accessibilityState` for selected, checked or disabled.

### 6.2 Shared components (Task 1)

| Component | Purpose | Key props |
|---|---|---|
| `PrimaryButton` | All buttons | `variant` primary/gold/secondary/outline/ghost/danger, `size` sm/md/lg, `icon`, `loading`, `fullWidth` |
| `AppCard` | Card surfaces, optionally pressable | `variant` elevated/featured/outlined/tinted, `padding`, `selected`, `onPress` |
| `IconBadge` | Lucide icon in a tonal circle or rounded square | `icon`, `tone`, `size`, `shape`, `solid` |
| `StatusBadge` | Booking status chip (soft pair) | `status`, `booking`, `size` |
| `SectionHeader` | Section title with an optional action link | `title`, `subtitle`, `actionLabel`, `onAction` |
| `BottomSheetModal` | Slide-up sheet with a backdrop, handle and safe-area padding | `visible`, `onClose`, `title`, `subtitle`, `dismissOnBackdrop` |
| `LanguageSelector` / `LanguagePickerSheet` | Language pill or row that opens a sheet | `compact` |
| `ThemeSelector` | Light/Dark/System segmented radiogroup | `compact` |
| `ScheduleDateTimePicker` | Trip dates and pickup time | `startIso`, `endIso`, `multiDay`, `time` |
| `ProfileIdentityHeader`, `ProfileActionList`, `ProfileQuickTiles` | Profile screens | `stats`, `actions` |
| `AppearanceCustomizationCard` | Theme, language, font style and text size | `children` for extra rows |

### 6.3 Patterns for Tasks 2 to 7

- **Bottom sheets over dialogs.** Pickers, filters, confirmations, offer and counter-offer, and cancel reasons all use `BottomSheetModal`. `Alert.alert` is reserved for system-level errors.
- **Paired 2-column selector cards** cover trip type (one-way/round), duration and vehicle transmission. Each pair is two `AppCard`s in a row, `flex: 1` each, with an `sm` gap.
  - Each card holds an `IconBadge`, a title and a one-line hint.
  - The selected card uses `selected`, which gives a 2dp `primary` border and keeps the card's own fill.
  - Odd counts fall back to full-width cards. Never three across at 360dp.
- **Route timelines** show pickup and drop:
  - a vertical rail with a filled `primary` dot (pickup) and a hollow `accent` ring (drop), joined by a 2px `borderStrong` line;
  - the address text is `flex: 1, numberOfLines={2}`;
  - an optional time column on the right, using `tabularNums`;
  - with `FEATURES.privateTripDetails` on, before acceptance, show the locality only, plus a lock icon and a translated hint.
- **3-up KPI tiles** go on the driver dashboard, admin overview and earnings screens:
  - three equal tiles in a row (`flex: 1`, gap `sm`);
  - each tile has a small icon, a `display` or `heading` value with `tabularNums`, and a `small` label with `numberOfLines={1}`;
  - surface is `surfaceElevated` / `surface` with a `borderSubtle` border.
- **Price display:** the fare is large (`display`) with `tabularNums`, and a `small` `textSecondary` caption explains it (estimated, agreed, deposit).
  - `agreedPrice` gets a success soft chip.
  - An estimate gets a neutral soft chip.
- **Lists:** use `FlatList` with an `sm`/`md` gap. Empty states pair an `IconBadge` (lg, neutral), a one-line explanation and a single action button.
- **Loading:** skeleton blocks in `surfaceSunken` are preferred over full-screen spinners. `ActivityIndicator` is tinted `colors.primary`.

### 6.4 Navigation chrome

- **Tab bars:** use `useTabScreenOptions()` with `renderTabIcon(Icon)`.
  - Icons are lucide.
  - The active tab shows a 56×30 tonal pill (`tabIndicator`) behind its icon.
  - Labels are `micro`.
  - There's a hairline `borderSubtle` top edge.
  - The bottom padding is `max(insets.bottom, 8)` on Android.
  - The bar hides when the keyboard is open.
- **Headers:** `surface` background, no shadow, a left-aligned bold title, and a `textPrimary` tint.
  - Stacks use `useStackScreenOptions()`, whose `contentStyle` is `colors.background`.
- **Icon map:**
  - Customer: House, ClipboardList, Bell, User.
  - Driver: LayoutDashboard, CalendarClock, Inbox, Bell, User.
  - Admin: LayoutDashboard, ShieldCheck, Flag, Users, ChartColumn.

## 7. Guardrails (all tasks)

- **Frozen paths, read-only:**
  - `src/services/**`, `src/utils/**`, `src/types/**`;
  - `firestore.rules`, `functions/**`, `android/**`;
  - `app.json`, `package.json`, `package-lock.json`.
- **Packages:** don't add new ones.
- **Backups:** copy files to `_backups/phase_YYYYMMDD_HHMM/` before editing them.
- **Acceptance gates:**
  - `npx tsc --noEmit` reports 0 errors.
  - `node scripts/audit_translations.js` reports 0 missing and 0 incomplete.
  - `npm test` passes in full.
  - Don't weaken the contrast assertions.

## 8. Checklist for each screen (Tasks 2 to 7)

- [ ] No colors from the static `theme` inside `StyleSheet.create`. All colors come from `useAppTheme()`.
- [ ] Every filled surface uses its paired `textOn*` or `*SoftText` foreground. No hardcoded `#FFFFFF`, `white` or `#000`.
- [ ] Checked in light **and** dark mode, at 360dp and 412dp, in EN, MR and HI.
- [ ] `SafeAreaView` / insets come from `react-native-safe-area-context`.
- [ ] Rows use `flex: 1, minWidth: 0` for text and `flexShrink: 0` for icons, prices and badges. Prices never clip.
- [ ] No emojis. Icons are lucide.
- [ ] All tappables have 0.98 press scale, at least a 48dp target, a role, a label and a state.
- [ ] ₹, counts and times use `tabularNums`.
- [ ] Choices and confirmations use `BottomSheetModal`. Binary or paired choices use 2-column selector cards.
- [ ] Trip addresses use the route timeline and respect `privateTripDetails`.
- [ ] Dashboards use 3-up KPI tiles.
- [ ] New strings exist in en, mr and hi with matching `{param}`s. The audit is clean.
- [ ] Routes, params and service calls are unchanged. The work is presentation only.
- [ ] tsc, audit and tests all pass before commit.

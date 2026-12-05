# Google Maps Integration — Phase 2 Implementation Report

**Project:** `D:\apex-devlabs\SpareDriver-Expo`  
**Execution Date:** 2026-10-23  
**Objective:** Deliver interactive Google Maps, 10 km straight-line nearby driver discovery, driver operating-base location management, and post-acceptance customer pickup navigation while strictly preserving data privacy and security baseline.

---

## 1. Executive Summary

Phase 2 has been implemented and verified in the canonical Expo project:
1. **Interactive Native Map Component (`TripMapView.tsx`)**:
   - Built a reusable component using `react-native-maps` (`PROVIDER_GOOGLE` on Android).
   - Dynamically renders customer pickup pin, a 10 km discovery radius circle, and interactive pins for verified available drivers operating within the radius.
   - Provides an informative fallback view when customer pickup lacks GPS coordinates or when offline, preventing crashes and blank map tiles.
2. **Customer Proximity Discovery within 10 km (`driverService.ts` & `AvailableDrivers.tsx`)**:
   - `DriverService.getAvailableDrivers` now accepts customer pickup coordinates and computes great-circle distances via `approximateDistanceKm` / `isWithinRadiusKm`.
   - Filters out drivers beyond 10.0 km and annotates each eligible driver with `distanceKm` (rounded for display).
   - In `AvailableDrivers.tsx`, customers can toggle between **List View** and **10 km Map View**. Clicking a driver pin on the map displays their profile preview and allows direct selection.
   - Gracefully handles missing coordinates, permission denials, and empty radius results with clear guidance.
3. **Driver Operating-Base Selection (`EditDriverProfile.tsx` & `DriverProfile.tsx`)**:
   - Drivers can now choose and save their operating-base location (`baseLocation: TripLocation`) via `LocationPicker`.
   - Supports Google Places autocomplete, "Use Current Location" (foreground GPS), or manual text entry as a fallback.
   - Stores `baseLocation` and updates `serviceArea` on Firestore `users/{driverId}` using existing profile update paths.
4. **Distance Clarification & Privacy Preservation**:
   - All distance labels are explicitly marked as straight-line approximations (e.g. `~3.2 km (straight-line)`), preventing confusion with road navigation distance.
   - Exact customer pickup coordinates remain stored in `bookings/{id}/private/trip`.
   - In `RequestDetails.tsx`, drivers see only the general pickup area pre-acceptance; exact GPS coordinates and the turn-by-turn navigation deep link (`🧭 Navigate to Pickup`) unlock strictly post-acceptance.
5. **Quality & Build Verification**:
   - **TypeScript:** 0 errors (`npx tsc --noEmit`).
   - **Jest:** 254/254 passing tests across 16 test suites (8 new tests covering radius boundaries, edge coordinates, schedule conflicts, and proximity filtering).
   - **Expo Config:** Verified (`npx expo config --type public`).
   - **Native Android Release Build:** Succeeded (`BUILD SUCCESSFUL in 1m 47s`, generating updated `app-release.apk` [60.4 MB]).

---

## 2. Safety & Backup Inventory

Before making modifications, all affected files were backed up to:
`D:\apex-devlabs\SpareDriver-Expo\_backups\maps_phase2_20261023_1105`

| Original File | Backup Location | Description |
| :--- | :--- | :--- |
| `src/services/driverService.ts` | `_backups/maps_phase2_20261023_1105/driverService.ts` | Added proximity query & 10 km radius filtering |
| `src/screens/customer/AvailableDrivers.tsx` | `_backups/maps_phase2_20261023_1105/AvailableDrivers.tsx` | Added List/Map toggle & 10 km radius UI |
| `src/screens/driver/EditDriverProfile.tsx` | `_backups/maps_phase2_20261023_1105/EditDriverProfile.tsx` | Added operating-base LocationPicker |
| `src/screens/driver/DriverProfile.tsx` | `_backups/maps_phase2_20261023_1105/DriverProfile.tsx` | Added operating-base display |
| `src/components/DriverCard.tsx` | `_backups/maps_phase2_20261023_1105/DriverCard.tsx` | Added straight-line distance indicator |
| `src/components/LocationPicker.tsx` | `_backups/maps_phase2_20261023_1105/LocationPicker.tsx` | Added device GPS button & permission handling |
| `src/screens/driver/RequestDetails.tsx` | `_backups/maps_phase2_20261023_1105/RequestDetails.tsx` | Added post-acceptance GPS navigation path |
| `src/types/index.ts` | `_backups/maps_phase2_20261023_1105/index.ts` | Types extended in Phase 1 |
| `src/utils/locationUtils.ts` | `_backups/maps_phase2_20261023_1105/locationUtils.ts` | Pure location math helpers |

---

## 3. Implementation Details

### 3.1. Reusable MapView Component (`src/components/TripMapView.tsx`)
- Encapsulates `react-native-maps` `MapView`, `Circle`, `Marker`, and `Callout`.
- Automatically animates the camera region to center on the customer's pickup coordinate with an appropriate aspect ratio (`latitudeDelta: 0.22`, ~24 km view window).
- Draws a translucent 10 km radius circle (`rgba(37, 99, 235, 0.12)`) around the customer's pickup location.
- Renders pins for each eligible driver whose operating base falls within 10 km.
- Callouts display: Driver Name, Star Rating, Review Count, Years of Experience, Indicative Rate (`₹800/day`), and `~X.X km (straight-line)`.
- If customer pickup has no GPS coordinates (e.g. manual text entry), renders an informative card prompting the user to select an address with GPS coordinates to view the interactive map.

### 3.2. Customer Proximity Discovery (`src/services/driverService.ts` & `AvailableDrivers.tsx`)
- Method signature:
  ```typescript
  DriverService.getAvailableDrivers(
    date: string,
    time: string,
    durationHours: number = 4,
    endDate?: string,
    customerLocation?: TripLocation,
    maxRadiusKm: number = 10
  ): Promise<DriverSummary[]>
  ```
- Filtering logic:
  1. Queries all non-suspended drivers from `users`.
  2. Filters out drivers with overlapping schedule blocks from `blocks` using OCC/interval logic.
  3. If `customerLocation` contains valid coordinates:
     - For each driver with valid `baseLocation` coordinates, calculates straight-line distance using great-circle Haversine formula (`approximateDistanceKm`).
     - Annotates driver with `distanceKm: roundDistanceKm(dist)`.
     - Filters: keeps only drivers where `isWithinRadiusKm(customerLocation, driver.baseLocation, maxRadiusKm)` is true.
     - Sorts results closest-first by default.
  4. If `customerLocation` lacks coordinates:
     - Preserves all schedule-available drivers without geographic filtering.
- UI enhancements in `AvailableDrivers.tsx`:
  - List View ↔ 10 km Map View switcher tab.
  - Subtitle banner: `"🎯 10 km straight-line radius from <area>"`.
  - Empty state: Clean notification explaining when no drivers operate within 10 km of the pickup location for the selected date and time.
  - Filter modal: Added `'distance'` sorting option (`📍 Nearest (~km straight-line)`).

### 3.3. Driver Operating Base (`src/screens/driver/EditDriverProfile.tsx`)
- Replaced plain text input with `LocationPicker` labeled `Operating Base Location (for 10 km customer discovery)`.
- Allows drivers to:
  - Search using Google Places autocomplete.
  - Press "Use Current Location" to detect GPS coordinates using `DeviceLocationService`.
  - Type locality/area manually as a fallback.
- On save, persists both `baseLocation` (`TripLocation`) and `serviceArea` (`string`) to Firestore `users/{driverId}`.

### 3.4. Navigation & Post-Acceptance Privacy (`src/screens/driver/RequestDetails.tsx`)
- Pre-acceptance:
  - Driver sees only `booking.pickupLocation` (which holds locality/area).
  - Displays privacy lock banner:
    `"🔒 Exact pickup address & turn-by-turn navigation will unlock once you accept this trip request."`
- Post-acceptance (`accepted` or `in_progress`):
  - Fetches `bookings/{bookingId}/private/trip` via `BookingService.getPrivateTripDetails`.
  - Displays full address and renders prominent button:
    `"🧭 Navigate to Pickup (Google Maps Turn-by-Turn)"`.
  - Pressing the button launches external Google Maps turn-by-turn navigation (`google.navigation:q=lat,lng` or web fallback) using `mapsUrlFor`.

---

## 4. Security & Firestore Rules Analysis

We inspected [firestore.rules](file:///D:/apex-devlabs\SpareDriver-Expo\firestore.rules) regarding Phase 2 additions:
1. **Driver Profile Updates (`users/{userId}`)**:
   - Rules allow owner updates:
     ```
     allow update: if signedIn() && (me() == userId && !changed().hasAny(privilegedUserFields()));
     ```
   - `privilegedUserFields()` restricts `role`, `status`, `verificationStatus`, `rating`, `completedTrips`, `reputationScore`, `level`, `id`, `email`, and verification metadata.
   - `baseLocation` and `serviceArea` are standard profile fields and are **permitted** for owner updates without requiring rules changes.
2. **Customer Reading Driver Profiles**:
   - `match /users/{userId} { allow read: if signedIn(); }` allows signed-in customers to read driver profiles and operating base areas.
3. **Location Privacy on Bookings**:
   - Exact pickup coordinates remain isolated in `match /bookings/{bookingId}/private/trip`.
   - Pre-acceptance: Driver access to `private/trip` is denied by rule line 125.
   - Post-acceptance: Driver access is permitted when `get(bookingPath(bookingId)).data.status in ['accepted', 'in_progress', 'completed']`.
   - **No Firestore rules changes are required or deployed.**

---

## 5. Validation & Test Results

### 5.1. TypeScript Typecheck
```bash
npx tsc --noEmit
```
- **Exit Code:** 0
- **Errors:** 0

### 5.2. Jest Unit Test Suites
```bash
npm test
```
- **Exit Code:** 0
- **Test Suites:** 16 passed, 16 total
- **Tests:** 254 passed, 254 total
- **New Tests Added (`__tests__/driverDiscoveryRadius.test.ts`):**
  1. `calculates accurate straight-line distances between coordinates` (Shivaji Nagar ~3.1 km, Kothrud ~7.2 km, Lonavala ~55 km).
  2. `isWithinRadiusKm respects exact 10.0 km radius threshold` (boundary check).
  3. `handles missing, zero, or invalid coordinates safely`.
  4. `retrieves only available drivers within 10 km and annotates distanceKm`.
  5. `excludes drivers with conflicting schedule blocks even if within 10 km`.
  6. `excludes suspended drivers from proximity results`.
  7. `returns all schedule-available drivers when customer coordinates are omitted`.
  8. `returns empty array when no drivers are within 10 km radius`.

### 5.3. Expo Configuration Check
```bash
npx expo config --type public
```
- **Exit Code:** 0
- **Permissions:** `ACCESS_COARSE_LOCATION`, `ACCESS_FINE_LOCATION` (foreground only).

### 5.4. Native Android Release Build
```bash
cd android && .\gradlew.bat assembleRelease --no-daemon
```
- **Exit Code:** 0
- **Duration:** 1m 47s (incremental build)
- **Actionable Tasks:** 634 actionable tasks (27 executed, 607 up-to-date)
- **Output Artifact:**
  - `android/app/build/outputs/apk/release/app-release.apk`
  - Size: 60,398,353 bytes
  - Signed with debug keystore (`SHA-1: 5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25`)

---

## 6. Manual Device Testing Protocol (Physical Samsung M17)

To verify the interactive map and proximity features on the Samsung device:

### Step 1: Install Updated Release APK
```bash
adb install -r "D:\apex-devlabs\SpareDriver-Expo\android\app\build\outputs\apk\release\app-release.apk"
```

### Step 2: Driver Operating Base Setup
1. Log in as a driver.
2. Navigate to **Profile** -> **Edit Profile**.
3. Under **Operating Base Location**:
   - Tap **Use Current Location**; verify permission dialog requests foreground access only.
   - Alternatively, search for locality (e.g. "Kothrud, Pune").
4. Tap **Save Changes**. Verify operating base appears in the driver profile.

### Step 3: Customer 10 km Proximity Discovery
1. Log in as a customer.
2. Select **Trip Requirements**.
3. Set pickup location (e.g. "Pune Railway Station").
4. Tap **Find Available Drivers**.
5. Verify:
   - Available drivers list displays distance badges (e.g. `📍 ~3.1 km (straight-line) • Shivaji Nagar`).
   - Drivers beyond 10 km are not listed.
6. Switch to **10 km Map** view:
   - Verify green pickup pin centered on pickup location.
   - Verify blue circular overlay representing 10 km discovery boundary.
   - Verify blue driver pins within the radius.
   - Tap a driver pin; verify callout opens with driver summary and "Tap to view profile".

### Step 4: Driver Navigation Verification
1. Accept a booking request as the driver.
2. In **Request Details**, verify:
   - Full exact pickup address is now visible.
   - **Navigate to Pickup** button appears.
3. Tap **Navigate to Pickup**; verify Google Maps app opens with turn-by-turn navigation directed to the pickup coordinate.

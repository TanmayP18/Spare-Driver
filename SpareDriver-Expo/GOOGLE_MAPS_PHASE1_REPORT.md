# Google Maps Integration — Phase 1 Implementation Report

**Project:** `D:\apex-devlabs\SpareDriver-Expo`  
**Execution Date:** 2026-10-23  
**Phase Objective:** Install `react-native-maps` and `expo-location`, configure native Android Google Maps SDK and foreground location permissions, preserve existing Places autocomplete and navigation deep links, and prepare data models for subsequent 10 km driver discovery.

---

## 1. Executive Summary

Phase 1 of Google Maps integration has been successfully executed in the canonical Expo project.
- `react-native-maps` (1.27.2) and `expo-location` (~57.0.22) were installed using versions strictly compatible with Expo SDK 57.
- Google Maps SDK for Android was configured through dynamic environment variables (`app.config.js`) and native Gradle manifest placeholders (`build.gradle` -> `AndroidManifest.xml`).
- Foreground location permissions (`ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION`) were configured in both `app.json` (via the `expo-location` plugin) and `AndroidManifest.xml`.
- Background location access (`ACCESS_BACKGROUND_LOCATION`) was explicitly **excluded** to comply with foreground-only requirements and Google Play privacy policies.
- No secrets or API keys were committed or hardcoded in tracked files; `.env.example` was created with clear placeholders and `.gitignore` was updated.
- Existing Google Places autocomplete (`placesService.ts`) and Google Maps turn-by-turn navigation deep links (`mapsUrlFor`) were preserved without modification.
- Data structures (`DriverSummary.baseLocation`, `DriverSummary.distanceKm`, and `DriverDiscoveryFilters`) and the pure helper `isWithinRadiusKm` were implemented and unit-tested to prepare for Phase 2 (10 km driver discovery).
- All validation checks passed:
  - **TypeScript:** 0 errors (`npx tsc --noEmit`).
  - **Jest:** 246/246 tests passing across 15 suites (`npm test`).
  - **Expo Config:** Validated with both static and dynamic resolutions (`npx expo config --type public` & `--full`).
  - **Native Android Build:** Successfully compiled release APK via `./gradlew.bat assembleRelease` (`BUILD SUCCESSFUL in 3m 35s`, producing `app-release.apk` [60.3 MB]).

---

## 2. Safety & Backup Inventory

Before making modifications, all affected files were backed up to a dedicated timestamped backup directory:
**Backup Directory:** `D:\apex-devlabs\SpareDriver-Expo\_backups\maps_phase1_20261023_1045`

| Original File | Backup Location | Purpose |
| :--- | :--- | :--- |
| `package.json` | `_backups/maps_phase1_20261023_1045/package.json` | Baseline dependency manifest |
| `package-lock.json` | `_backups/maps_phase1_20261023_1045/package-lock.json` | Baseline npm lockfile |
| `app.json` | `_backups/maps_phase1_20261023_1045/app.json` | Static Expo configuration |
| `android/app/build.gradle` | `_backups/maps_phase1_20261023_1045/build.gradle` | Android app build script |
| `android/app/src/main/AndroidManifest.xml` | `_backups/maps_phase1_20261023_1045/AndroidManifest.xml` | Native Android manifest |
| `src/types/index.ts` | `_backups/maps_phase1_20261023_1045/index.ts` | TypeScript domain types |
| `src/utils/locationUtils.ts` | `_backups/maps_phase1_20261023_1045/locationUtils.ts` | Location and distance calculation utilities |

---

## 3. Files Modified and Created

### 3.1. Modified Configuration Files
1. **`package.json` & `package-lock.json`**:
   - Added `react-native-maps: 1.27.2`.
   - Added `expo-location: ~57.0.22`.
   - Added `@types/geojson: 7946.0.16`.
2. **`app.json`**:
   - Added `android.config.googleMaps.apiKey: ""` placeholder.
   - Added `expo-location` plugin configuration:
     ```json
     [
       "expo-location",
       {
         "locationWhenInUsePermission": "Allow Spare Driver to access your location to find nearby drivers and set pickup locations.",
         "isAndroidBackgroundLocationEnabled": false
       }
     ]
     ```
3. **`app.config.js`** *(New)*:
   - Dynamic Expo configuration function injecting `process.env.GOOGLE_MAPS_API_KEY || process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || ''` into `config.android.config.googleMaps.apiKey` for Expo CLI tooling without hardcoding.
4. **`android/app/build.gradle`**:
   - Added `resolveGoogleMapsApiKey()` helper to dynamically read the Maps API key from:
     1. Environment variable `GOOGLE_MAPS_API_KEY` or `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY`.
     2. Gradle project property `-PGOOGLE_MAPS_API_KEY=...`.
     3. Local `.env` or `.env.local` file (if present).
     4. Fallback to empty string `""` so missing keys never fail builds.
   - Injected into `defaultConfig.manifestPlaceholders = [ GOOGLE_MAPS_API_KEY: resolveGoogleMapsApiKey() ]`.
5. **`android/app/src/main/AndroidManifest.xml`**:
   - Added permissions:
     ```xml
     <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION"/>
     <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION"/>
     ```
   - Injected meta-data under `<application>`:
     ```xml
     <meta-data
         android:name="com.google.android.geo.API_KEY"
         android:value="${GOOGLE_MAPS_API_KEY}"/>
     ```
6. **`.gitignore`**:
   - Added `.env`, `.env.local`, `.env*.local`, with explicit exception for `!.env.example`.

### 3.2. Domain Models & Services
7. **`src/types/index.ts`**:
   - Extended `DriverSummary`:
     - `baseLocation?: TripLocation`: Driver's registered operating base for proximity discovery.
     - `distanceKm?: number`: Distance from customer's pickup coordinate (computed dynamically).
   - Added `DriverDiscoveryFilters` interface for proximity and calendar filtering.
8. **`src/utils/locationUtils.ts`**:
   - Added `isWithinRadiusKm(pickup?: TripLocation, driverBase?: TripLocation, maxRadiusKm = 10): boolean`.
9. **`src/services/deviceLocationService.ts`** *(New)*:
   - Provides safe wrapper for `expo-location`:
     - `requestForegroundPermission()`: Requests `ACCESS_FINE_LOCATION`/`COARSE_LOCATION`.
     - `hasForegroundPermission()`: Checks existing permission status.
     - `getCurrentPosition()`: Returns `TripLocation` with `source: 'device'` and reverse-geocoded locality/address.
10. **`.env.example`** *(New)*:
    - Safe environment template documenting keys, package name, keystore SHA-1, and restrictions.

### 3.3. Test Suites
11. **`__tests__/locationUtils.test.ts`**:
    - Added tests for `isWithinRadiusKm` verifying:
      - Coordinate pairs within 10 km return `true`.
      - Coordinate pairs beyond 10 km return `false`.
      - Missing, undefined, or invalid coordinates return `false`.
12. **`__tests__/deviceLocationService.test.ts`** *(New)*:
    - Tests foreground permission grant/denial flows and coordinate capture handling with mocked `expo-location`.

---

## 4. API Key Architecture & Restriction Strategy

To ensure security, avoid cross-service interference, and prevent billing surprises, Google Cloud Console keys must be segregated as follows:

```
+---------------------------------------------------------------------------------------+
|                                GOOGLE CLOUD PROJECT                                   |
+-------------------------------------------+-------------------------------------------+
                                            |
         +----------------------------------+----------------------------------+
         |                                                                     |
         v                                                                     v
+------------------------------------+               +------------------------------------+
| KEY 1: Native Android Maps SDK     |               | KEY 2: Places API (New) REST Key   |
+------------------------------------+               +------------------------------------+
| Environment:                       |               | Environment:                       |
|   GOOGLE_MAPS_API_KEY              |               |   EXPO_PUBLIC_GOOGLE_MAPS_API_KEY  |
|                                    |               |   EXPO_PUBLIC_ANDROID_CERT_SHA1    |
| Usage:                             |               |                                    |
|   Native GoogleMap view in app     |               | Usage:                             |
|   (AndroidManifest.xml meta-data)  |               |   Address autocomplete             |
|                                    |               |   (src/services/placesService.ts)  |
| Google Cloud Restrictions:         |               |                                    |
|   - Application: "Android apps"    |               | Google Cloud Restrictions:         |
|     Package: com.sparedriver       |               |   - API: "Places API (New)" only   |
|     SHA-1: 5E:8F:16:06:2E:A3:CD... |               |   - Application: None or IP/Proxy  |
|   - API: "Maps SDK for Android"    |               |     (If restricted to Android,     |
|                                    |               |      requires X-Android-Cert header)|
+------------------------------------+               +------------------------------------+
```

### Detailed Restriction Settings

#### Key 1: Maps SDK for Android (`GOOGLE_MAPS_API_KEY`)
- **Google Cloud Application Restriction:** Select **Android apps**.
- **Package Name:** `com.sparedriver`
- **SHA-1 Fingerprint:**
  - Standard Debug Keystore: `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25`
  - *(When publishing to Google Play, add the Google Play App Signing SHA-1 fingerprint).*
- **API Restriction:** Restrict key -> Select only **Maps SDK for Android**.

#### Key 2: Places API REST Key (`EXPO_PUBLIC_GOOGLE_MAPS_API_KEY`)
- **Usage:** Consumed by client-side JavaScript `fetch` in `src/services/placesService.ts`.
- **API Restriction:** Restrict key -> Select only **Places API (New)**.
- **Header Authentication:** When using an Android-restricted key for REST calls, `src/services/placesService.ts` automatically sends `X-Android-Package: com.sparedriver` and `X-Android-Cert: 5E8F16062EA3CD2C4A0D547876BAA6F38CABF625`.

---

## 5. Validation Results

### 5.1. TypeScript Typecheck
```bash
npx tsc --noEmit
```
- **Exit Code:** 0
- **Errors:** 0

### 5.2. Jest Unit Test Suite
```bash
npm test
```
- **Exit Code:** 0
- **Suites:** 15 passed, 15 total
- **Tests:** 246 passed, 246 total (including new `isWithinRadiusKm` and `DeviceLocationService` test suites)
- **Time:** 3.165 s

### 5.3. Expo Configuration Introspection
```bash
npx expo config --type public
npx expo config --full
```
- **Exit Code:** 0
- **Resolved Permissions:**
  - `android.permission.ACCESS_COARSE_LOCATION`
  - `android.permission.ACCESS_FINE_LOCATION`
  - `ACCESS_BACKGROUND_LOCATION`: **NOT PRESENT**
- **Resolved Plugins:** `expo-location`, `expo-build-properties`, `@react-native-firebase/app`, `@react-native-firebase/auth`, `@react-native-community/datetimepicker`.

### 5.4. Native Android Release Compilation
```bash
cd android && .\gradlew.bat assembleRelease --no-daemon
```
- **Exit Code:** 0
- **Duration:** 3m 35s
- **Actionable Tasks:** 634 actionable tasks (111 executed, 523 up-to-date)
- **Merged Manifest Verification:**
  - `package="com.sparedriver"` (verified)
  - `<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />` (verified)
  - `<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />` (verified)
  - `<meta-data android:name="com.google.android.geo.API_KEY" android:value="..." />` (verified)
  - `<uses-permission android:name="android.permission.ACCESS_BACKGROUND_LOCATION" />` (**ABSENT - verified**)
- **Output Artifact:**
  - **Path:** `android/app/build/outputs/apk/release/app-release.apk`
  - **Size:** 60,299,637 bytes
  - **Signature Certificate:** `CN=Android Debug, OU=Android, O=Unknown, L=Unknown, ST=Unknown, C=US`
  - **SHA-1 Digest:** `5e:8f:16:06:2e:a3:cd:2c:4a:0d:54:78:76:ba:a6:f3:8c:ab:f6:25`

---

## 6. Preserved Functionality

1. **Places Autocomplete (`placesService.ts`)**:
   - Unaltered REST endpoint calls to `https://places.googleapis.com/v1/places:autocomplete` and `places/{placeId}`.
   - Header injection for `X-Android-Package` and `X-Android-Cert` remains intact.
2. **Navigation Deep Links (`locationUtils.ts` -> `mapsUrlFor`)**:
   - Deep link generation for Google Maps turn-by-turn navigation (`mapsUrlFor`) in `src/screens/driver/RequestDetails.tsx` remains intact.
3. **Location Privacy Model**:
   - Customer pickup coordinates remain restricted to `bookings/{id}/private/trip`.
   - Area names remain visible pre-acceptance; exact coordinates and navigation unlock only post-acceptance.

---

## 7. Next Steps & Phase 2 Readiness

Phase 1 provides the complete native dependency and configuration foundation.  
**Execution stops here** as requested.

### Prepared for Phase 2:
1. **Interactive Map Component (`TripMapView.tsx`)**:
   - Native `MapView` from `react-native-maps` can now be rendered in `AvailableDrivers.tsx` and `RequestDetails.tsx`.
2. **Driver Profile Operating Base**:
   - Enable drivers to set their base location coordinates (`baseLocation`) using `LocationPicker` in `EditDriverProfile.tsx`.
3. **Customer 10 km Radius Filtering**:
   - Pass customer pickup coordinates from `TripRequirements.tsx` to `AvailableDrivers.tsx`.
   - Apply `isWithinRadiusKm(pickup, driver.baseLocation, 10)` in `driverService.ts`.

# Phase 2: Location, Maps & Administration Setup Guide

**Project:** `SpareDriver-Expo` (`D:\apex-devlabs\SpareDriver-Expo`)  
**Purpose:** Configuration instructions for Maps, Firebase Storage, and Trusted Admin Provisioning.

---

## 1. Zero-Configuration Mode (Default Out-of-the-Box)

By default, **Spare Driver requires NO external Google Maps API key and NO Google Cloud setup**:
- **Manual Address Entry:** Customers enter Area/Locality and Exact Landmark directly.
- **Deep Linking:** The "Open in Google Maps" button in `BookingDetails` and `RequestDetails` uses standard universal URL deep linking (`https://www.google.com/maps/search/?api=1&query=...`), opening Google Maps natively on Android and iOS without requiring a client API key.
- **Zero Native Permissions:** No device location permission dialogs or GPS drains.

---

## 2. Optional: Enabling Google Places Autocomplete

If you wish to enable live address autocomplete search suggestions in `LocationPicker`:

### Step 2.1: Enable Google Cloud APIs
1. Log in to the [Google Cloud Console](https://console.cloud.google.com/).
2. Select your Firebase project (e.g. `spare-driver-2df52`).
3. Navigate to **APIs & Services > Library** and enable **Places API (New)**.

### Step 2.2: Restrict the API Key
> [!IMPORTANT]
> Always apply application and API restrictions to mobile API keys.

1. Navigate to **APIs & Services > Credentials** and create an API key.
2. Under **API restrictions**, check **Places API (New)** only.
3. Under **Application restrictions**, select **Android apps**, adding package `com.sparedriver` and your keystore SHA-1 fingerprint.

### Step 2.3: Environment Variables
Configure `.env` in the root of `SpareDriver-Expo`:
```env
# Google Places API (New) Web Service Key
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=AIzaSyYourGeneratedApiKeyHere

# Optional: Android Certificate SHA-1 fingerprint
EXPO_PUBLIC_ANDROID_CERT_SHA1=A1:B2:C3:D4:E5:F6:12:34:56:78:90:AB:CD:EF:12:34:56:78:90:AB
```

---

## 3. Trusted Administrator Provisioning & Custom Claims Migration

### 3.1 Background & Risk Analysis
- Legacy admin creation relied on client-side scripts writing `role: 'admin'` directly into Firestore (`users/{uid}`).
- Client-writable admin flags are inherently vulnerable to tampering if security rules allow user updates.
- **Trusted Architecture:** Firebase Admin SDK custom claims (`request.auth.token.admin == true`) provide cryptographically signed, server-controlled administrative rights that cannot be forged by clients.

### 3.2 Provisioning Script
The recommended admin provisioning tool is located at `SpareDriver-Claude/functions/scripts/provisionAdmin.js`. It runs using the Firebase Admin SDK on a trusted workstation:

```bash
# Set environment variables
set GOOGLE_APPLICATION_CREDENTIALS=C:\path\to\service-account.json
set FIREBASE_PROJECT_ID=spare-driver-2df52
set ADMIN_EMAIL=admin@sparedriver.com

# Execute provisioning
node scripts/provisionAdmin.js
```

The script:
1. Locates or creates the admin account in Firebase Authentication.
2. Issues the custom claim `{ admin: true }`.
3. Writes the administrative profile to `users/{uid}`.
4. Requires the administrator to log in again to refresh their ID token.

### 3.3 Security Rules Alignment
`firestore.rules` and `storage.rules` in `SpareDriver-Expo` are configured to prefer custom claims:
```javascript
function isAdmin() {
  return request.auth != null && (
    request.auth.token.admin == true ||
    (exists(/databases/$(database)/documents/users/$(request.auth.uid)) &&
     get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin')
  );
}
```

---

## 4. Firebase Storage Rules Deployment

Driver profile photos and verification documents are stored in Firebase Cloud Storage.

`storage.rules` restricts access:
- Drivers can read/write only their own directory (`/drivers/{driverId}/*`).
- Max file size: 5MB. Content types: `image/(jpeg|png)` and `application/pdf`.
- Platform administrators have read access across all driver directories.

To deploy storage rules (when authorized):
```bash
firebase deploy --only storage
```

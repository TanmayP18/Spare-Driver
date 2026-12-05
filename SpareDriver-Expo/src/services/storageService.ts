import { MAX_SPARK_BASE64_BYTES, validateSparkBase64Size } from '../utils/verificationRules';

const STORAGE_BUCKET = 'spare-driver-2df52.firebasestorage.app';

export function assertSparkBase64WithinLimit(imageData: string): void {
  const check = validateSparkBase64Size(imageData, MAX_SPARK_BASE64_BYTES);
  if (!check.valid) {
    const kb = Math.ceil(check.sizeBytes / 1024);
    throw new Error(
      `SPARK_BASE64_TOO_LARGE: Image payload (${kb} KB) exceeds the 250 KB limit. Please choose a smaller or cropped image.`
    );
  }
}

export interface PhotoValidationResult {
  valid: boolean;
  error?: string;
}

export const StorageService = {
  /**
   * Validates photo format and size.
   * Allowed: jpg, jpeg, png. Max size: 5MB (5 * 1024 * 1024 bytes).
   */
  validatePhoto: (fileNameOrUrl: string, sizeInBytes?: number): PhotoValidationResult => {
    if (!fileNameOrUrl || fileNameOrUrl.trim() === '') {
      return { valid: false, error: 'Profile photo is required.' };
    }

    const clean = fileNameOrUrl.split('?')[0].toLowerCase();
    const validExts = ['.jpg', '.jpeg', '.png'];
    const hasValidExt = validExts.some((ext) => clean.endsWith(ext)) || clean.startsWith('data:image/');

    if (!hasValidExt && !clean.includes('firebasestorage') && !clean.includes('unsplash.com')) {
      return { valid: false, error: 'Only JPG, JPEG, and PNG image formats are supported.' };
    }

    if (sizeInBytes && sizeInBytes > 5 * 1024 * 1024) {
      return { valid: false, error: 'Photo file size exceeds maximum limit of 5MB.' };
    }

    return { valid: true };
  },

  /**
   * Validates document format and size (Driver onboarding / identity).
   * Allowed: JPG, JPEG, PNG, PDF. Max size: 5MB.
   */
  validateDocument: (fileNameOrUrl: string, sizeInBytes?: number): PhotoValidationResult => {
    if (!fileNameOrUrl || fileNameOrUrl.trim() === '') {
      return { valid: false, error: 'Document file is required.' };
    }

    const clean = fileNameOrUrl.split('?')[0].toLowerCase();
    const validExts = ['.jpg', '.jpeg', '.png', '.pdf'];
    const hasValidExt = validExts.some((ext) => clean.endsWith(ext)) || clean.startsWith('data:image/') || clean.startsWith('data:application/pdf');

    if (!hasValidExt && !clean.includes('firebasestorage')) {
      return { valid: false, error: 'Only JPG, JPEG, PNG, and PDF document formats are supported.' };
    }

    if (sizeInBytes && sizeInBytes > 5 * 1024 * 1024) {
      return { valid: false, error: 'Document file size exceeds maximum limit of 5MB.' };
    }

    return { valid: true };
  },

  /**
   * Uploads driver profile photo to Firebase Storage.
   * Returns the permanent Firebase Storage download URL.
   */
  uploadDriverPhoto: async (driverId: string, imageData: string): Promise<string> => {
    // If it's already a hosted URL on Firebase or verified HTTPS
    if (imageData.startsWith('https://firebasestorage.googleapis.com') || imageData.startsWith('https://')) {
      return imageData;
    }

    const path = `drivers/${driverId}/profile_${Date.now()}.jpg`;
    const encodedPath = encodeURIComponent(path);
    const uploadEndpoint = `https://firebasestorage.googleapis.com/v0/b/${STORAGE_BUCKET}/o?name=${encodedPath}`;

    try {
      let token: string | undefined;
      try {
        const { getAuth } = require('@react-native-firebase/auth');
        token = await getAuth().currentUser?.getIdToken();
      } catch {}

      const headers: Record<string, string> = {
        'Content-Type': 'image/jpeg',
      };
      if (token) {
        headers['Authorization'] = `Firebase ${token}`;
      }

      // If base64 data URI
      let bodyData: any = imageData;
      if (imageData.startsWith('data:image/')) {
        const base64Content = imageData.split(',')[1];
        headers['Content-Encoding'] = 'base64';
        bodyData = base64Content;
      }

      const response = await fetch(uploadEndpoint, {
        method: 'POST',
        headers,
        body: bodyData,
      });

      if (!response.ok) {
        const errText = await response.text().catch(() => 'Upload failed');
        if (response.status === 404) {
          assertSparkBase64WithinLimit(imageData);
          console.warn('Firebase Storage bucket not provisioned on Google Cloud (HTTP 404). Falling back to direct image payload.');
          return imageData;
        }
        console.warn('Firebase Storage upload response:', errText);
        throw new Error(`Storage upload failed with HTTP status ${response.status}: ${errText}`);
      }

      const result: any = await response.json().catch(() => ({}));
      const downloadToken = result.downloadTokens || Date.now();
      const downloadUrl = `https://firebasestorage.googleapis.com/v0/b/${STORAGE_BUCKET}/o/${encodedPath}?alt=media&token=${downloadToken}`;
      return downloadUrl;
    } catch (err: any) {
      console.warn('Direct upload error:', err.message || err);
      throw new Error(err.message || 'Storage upload failed');
    }
  },

  /**
   * Uploads driver verification document to private Firebase Storage path.
   * Path: driverVerification/{driverId}/{docType}/{timestamp}.jpg
   * Returns download URL, storagePath, and metadata matching Firestore security rules.
   */
  uploadVerificationDocument: async (
    driverId: string,
    docType: 'driving_licence_front' | 'driving_licence_back' | 'government_id_front' | 'government_id_back',
    imageData: string
  ): Promise<{ downloadUrl: string; storagePath: string; sizeBytes: number; contentType: string }> => {
    if (imageData.startsWith('https://firebasestorage.googleapis.com')) {
      return {
        downloadUrl: imageData,
        storagePath: `driverVerification/${driverId}/${docType}/${Date.now()}.jpg`,
        sizeBytes: 1024 * 50,
        contentType: 'image/jpeg',
      };
    }

    const timestamp = Date.now();
    const storagePath = `driverVerification/${driverId}/${docType}/${timestamp}.jpg`;
    const encodedPath = encodeURIComponent(storagePath);
    const uploadEndpoint = `https://firebasestorage.googleapis.com/v0/b/${STORAGE_BUCKET}/o?name=${encodedPath}`;

    try {
      let token: string | undefined;
      try {
        const { getAuth } = require('@react-native-firebase/auth');
        token = await getAuth().currentUser?.getIdToken();
      } catch {}

      const headers: Record<string, string> = {
        'Content-Type': 'image/jpeg',
      };
      if (token) {
        headers['Authorization'] = `Firebase ${token}`;
      }

      let bodyData: any = imageData;
      let approxSize = 1024 * 100;
      if (imageData.startsWith('data:image/')) {
        const base64Content = imageData.split(',')[1];
        headers['Content-Encoding'] = 'base64';
        bodyData = base64Content;
        approxSize = Math.round((base64Content.length * 3) / 4);
      }

      const response = await fetch(uploadEndpoint, {
        method: 'POST',
        headers,
        body: bodyData,
      });

      if (!response.ok) {
        const errText = await response.text().catch(() => 'Upload failed');
        if (response.status === 404) {
          assertSparkBase64WithinLimit(imageData);
          console.warn('Firebase Storage bucket not provisioned on Google Cloud (HTTP 404). Falling back to direct image payload.');
          return {
            downloadUrl: imageData,
            storagePath,
            sizeBytes: approxSize,
            contentType: 'image/jpeg',
          };
        }
        console.warn('Firebase Storage upload response:', errText);
        throw new Error(`Storage upload failed with HTTP status ${response.status}: ${errText}`);
      }

      const result: any = await response.json().catch(() => ({}));
      const downloadToken = result.downloadTokens || timestamp;
      const downloadUrl = `https://firebasestorage.googleapis.com/v0/b/${STORAGE_BUCKET}/o/${encodedPath}?alt=media&token=${downloadToken}`;
      return {
        downloadUrl,
        storagePath,
        sizeBytes: approxSize,
        contentType: 'image/jpeg',
      };
    } catch (err: any) {
      console.warn('Verification doc upload error:', err.message || err);
      throw new Error(err.message || 'Storage upload failed');
    }
  },
};

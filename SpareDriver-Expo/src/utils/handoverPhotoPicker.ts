import * as ImagePicker from 'expo-image-picker';
import { appAlert } from './appDialog';
import { validateSparkBase64Size } from './verificationRules';
import { MAX_HANDOVER_PHOTO_BYTES } from './postTripHandoverUtils';

type TFn = (key: string, params?: Record<string, string | number>) => string;

const launchCompressedPicker = async (
  source: 'camera' | 'gallery',
  t: TFn
): Promise<string | null> => {
  try {
    if (source === 'camera') {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        appAlert(t('permissionRequiredTitle'), t('cameraPermissionRequired'), undefined, {
          variant: 'warning',
        });
        return null;
      }
      const result = await ImagePicker.launchCameraAsync({
        quality: 0.2,
        base64: true,
        allowsEditing: false,
      });
      if (result.canceled || !result.assets?.length) return null;
      const asset = result.assets[0];
      if (asset.base64) {
        const dataUri = `data:image/jpeg;base64,${asset.base64}`;
        const check = validateSparkBase64Size(dataUri, MAX_HANDOVER_PHOTO_BYTES);
        if (!check.valid) {
          appAlert(
            t('handoverPhotoTooLargeTitle'),
            t('handoverPhotoTooLargeBody', { kb: Math.ceil(check.sizeBytes / 1024) }),
            undefined,
            { variant: 'warning' }
          );
          return null;
        }
        return dataUri;
      }
      return asset.uri || null;
    }

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      appAlert(t('permissionRequiredTitle'), t('galleryAccessRequired'), undefined, {
        variant: 'warning',
      });
      return null;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.2,
      base64: true,
    });
    if (result.canceled || !result.assets?.length) return null;
    const asset = result.assets[0];
    if (asset.base64) {
      const dataUri = `data:image/jpeg;base64,${asset.base64}`;
      const check = validateSparkBase64Size(dataUri, MAX_HANDOVER_PHOTO_BYTES);
      if (!check.valid) {
        appAlert(
          t('handoverPhotoTooLargeTitle'),
          t('handoverPhotoTooLargeBody', { kb: Math.ceil(check.sizeBytes / 1024) }),
          undefined,
          { variant: 'warning' }
        );
        return null;
      }
      return dataUri;
    }
    return asset.uri || null;
  } catch (err: any) {
    appAlert(t('error'), err?.message || t('couldNotOpenPhotoPicker'), undefined, {
      variant: 'danger',
    });
    return null;
  }
};

/**
 * Prompts Camera vs Gallery and returns a Spark-compatible compressed JPEG data URI
 * (capped at 140 KB decoded so it syncs reliably in Firestore booking docs).
 */
export const promptForHandoverDataUri = (t: TFn): Promise<string | null> =>
  new Promise((resolve) => {
    appAlert(
      t('carHandover_pickTitle'),
      undefined,
      [
        {
          text: t('takePhotoBtn'),
          onPress: () => launchCompressedPicker('camera', t).then(resolve),
        },
        {
          text: t('chooseFromGalleryBtn'),
          onPress: () => launchCompressedPicker('gallery', t).then(resolve),
        },
        { text: t('cancel'), style: 'cancel', onPress: () => resolve(null) },
      ],
      { variant: 'confirm', cancelable: true }
    );
  });

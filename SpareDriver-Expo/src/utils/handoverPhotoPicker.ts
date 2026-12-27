import * as ImagePicker from 'expo-image-picker';
import { appAlert } from './appDialog';
import { compressPhotoDataUri } from './photoCompressor';
import { MAX_HANDOVER_PHOTO_BYTES } from './postTripHandoverUtils';
import { MAX_PRE_TRIP_PHOTO_BYTES } from './safetySuiteUtils';

type TFn = (key: string, params?: Record<string, string | number>) => string;

const PICKER_QUALITY = 0.4;

const ensureCameraPermission = async (t: TFn): Promise<boolean> => {
  const { status } = await ImagePicker.requestCameraPermissionsAsync();
  if (status === 'granted') return true;
  appAlert(t('permissionRequiredTitle'), t('cameraPermissionRequired'), undefined, { variant: 'warning' });
  return false;
};

/** Shrinks the picked asset to the cap. Never returns a file path: the other party could not open it. */
const toCappedDataUri = async (
  result: ImagePicker.ImagePickerResult,
  t: TFn,
  maxBytes: number
): Promise<string | null> => {
  if (result.canceled || !result.assets?.length) return null;
  const { base64 } = result.assets[0];
  const compressed = base64
    ? await compressPhotoDataUri(`data:image/jpeg;base64,${base64}`, maxBytes)
    : null;
  if (!compressed) {
    appAlert(t('photoPrepareFailedTitle'), t('photoPrepareFailedBody'), undefined, { variant: 'warning' });
  }
  return compressed;
};

const reportPickerError = (err: any, t: TFn): null => {
  console.warn('Photo picker failed to open:', err?.message);
  appAlert(t('error'), t('couldNotOpenPhotoPicker'), undefined, { variant: 'danger' });
  return null;
};

const launchCompressedPicker = async (
  source: 'camera' | 'gallery',
  t: TFn,
  maxBytes: number
): Promise<string | null> => {
  try {
    if (source === 'camera') {
      if (!(await ensureCameraPermission(t))) return null;
      const shot = await ImagePicker.launchCameraAsync({
        quality: PICKER_QUALITY,
        base64: true,
        allowsEditing: false,
      });
      return await toCappedDataUri(shot, t, maxBytes);
    }

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      appAlert(t('permissionRequiredTitle'), t('galleryAccessRequired'), undefined, {
        variant: 'warning',
      });
      return null;
    }
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: PICKER_QUALITY,
      base64: true,
    });
    return await toCappedDataUri(picked, t, maxBytes);
  } catch (err: any) {
    return reportPickerError(err, t);
  }
};

/**
 * Prompts Camera vs Gallery and returns a compressed JPEG data URI small enough to be stored
 * on the booking document.
 */
export const promptForHandoverDataUri = (
  t: TFn,
  maxBytes: number = MAX_HANDOVER_PHOTO_BYTES
): Promise<string | null> =>
  new Promise((resolve) => {
    appAlert(
      t('carHandover_pickTitle'),
      undefined,
      [
        {
          text: t('takePhotoBtn'),
          onPress: () => launchCompressedPicker('camera', t, maxBytes).then(resolve),
        },
        {
          text: t('chooseFromGalleryBtn'),
          onPress: () => launchCompressedPicker('gallery', t, maxBytes).then(resolve),
        },
        { text: t('cancel'), style: 'cancel', onPress: () => resolve(null) },
      ],
      { variant: 'confirm', cancelable: true }
    );
  });

/**
 * Live driver identity selfie for trip start. Opens the front camera directly; there is
 * deliberately no gallery path here.
 */
export const captureLiveDriverSelfie = async (t: TFn): Promise<string | null> => {
  try {
    if (!(await ensureCameraPermission(t))) return null;
    const shot = await ImagePicker.launchCameraAsync({
      cameraType: ImagePicker.CameraType.front,
      allowsEditing: false,
      quality: PICKER_QUALITY,
      base64: true,
    });
    return await toCappedDataUri(shot, t, MAX_PRE_TRIP_PHOTO_BYTES);
  } catch (err: any) {
    return reportPickerError(err, t);
  }
};

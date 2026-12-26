/**
 * Downscales camera photos to fit the Firestore photo budget without a new native package.
 *
 * expo-image-picker lowers JPEG quality but keeps the full resolution, so a 12 MP photo stays far
 * above our caps. `<PhotoCompressorHost />` (mounted once in App.tsx) redraws it on a WebView canvas.
 */
import { getBase64PayloadBytes } from './verificationRules';

export interface PhotoCompressionJob {
  id: number;
  dataUri: string;
  maxBytes: number;
}

type JobListener = (job: PhotoCompressionJob | null) => void;

export const PHOTO_COMPRESSION_TIMEOUT_MS = 20000;

let nextId = 1;
let queue: { job: PhotoCompressionJob; resolve: (uri: string | null) => void }[] = [];
let host: JobListener | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;

const startCurrent = () => {
  if (timer) clearTimeout(timer);
  timer = null;
  const current = queue[0];
  if (current) {
    timer = setTimeout(() => finishPhotoCompression(current.job.id, null), PHOTO_COMPRESSION_TIMEOUT_MS);
  }
  host?.(current?.job ?? null);
};

/** Called by the host. A result still over the cap counts as a failure. */
export const finishPhotoCompression = (id: number, dataUri: string | null): void => {
  const current = queue[0];
  if (!current || current.job.id !== id) return;
  queue = queue.slice(1);
  const fits =
    typeof dataUri === 'string' &&
    dataUri.startsWith('data:image/jpeg;base64,') &&
    getBase64PayloadBytes(dataUri) <= current.job.maxBytes;
  current.resolve(fits ? dataUri : null);
  startCurrent();
};

export const registerPhotoCompressorHost = (listener: JobListener): (() => void) => {
  host = listener;
  listener(queue[0]?.job ?? null);
  return () => {
    if (host === listener) host = null;
  };
};

/** Resolves to a JPEG data URI of at most `maxBytes` decoded, or null when that is not possible. */
export const compressPhotoDataUri = (dataUri: string, maxBytes: number): Promise<string | null> => {
  if (getBase64PayloadBytes(dataUri) <= maxBytes) return Promise.resolve(dataUri);
  if (!host) return Promise.resolve(null);
  return new Promise(resolve => {
    queue = [...queue, { job: { id: nextId++, dataUri, maxBytes }, resolve }];
    if (queue.length === 1) startCurrent();
  });
};

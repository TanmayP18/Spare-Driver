/**
 * Live tracking manager: a module-level singleton that owns the GPS stream for a
 * live trip share. The stream lives outside any React component, so it keeps
 * running after the share sheet closes and only stops when the user taps
 * "Stop Sharing" or the booking reaches a final status (see LiveSharingBanner).
 */
import { useCallback, useEffect, useState } from 'react';
import * as Location from 'expo-location';
import {
  CreateLiveShareParams,
  LiveShareCoords,
  createLiveShareSession,
  isValidCoords,
  mpsToKmh,
  stopLiveShareSession,
  updateLiveShareLocation,
} from './liveTrackingUtils';

export const WATCH_TIME_INTERVAL_MS = 8000;
export const WATCH_DISTANCE_INTERVAL_M = 15;
/** Minimum gap between two Firestore location writes. */
export const MIN_WRITE_INTERVAL_MS = 7000;
const INITIAL_FIX_TIMEOUT_MS = 5000;
const LAST_KNOWN_TIMEOUT_MS = 1500;

export type LiveTrackingError = 'permission_denied' | 'session_failed';

export interface LiveTrackingSessionState {
  active: boolean;
  bookingId: string | null;
  token: string | null;
  url: string | null;
  startedAt: number | null;
  lastUpdatedAt: number | null;
  lastLat: number | null;
  lastLng: number | null;
  error: LiveTrackingError | null;
}

export type StartLiveTrackingParams = Omit<CreateLiveShareParams, 'coords'>;

export type StartLiveTrackingResult =
  | { ok: true; url: string; token: string; reused: boolean }
  | { ok: false; error: LiveTrackingError };

type Listener = (state: LiveTrackingSessionState) => void;

const INITIAL_STATE: LiveTrackingSessionState = {
  active: false,
  bookingId: null,
  token: null,
  url: null,
  startedAt: null,
  lastUpdatedAt: null,
  lastLat: null,
  lastLng: null,
  error: null,
};

let state: LiveTrackingSessionState = { ...INITIAL_STATE };
const listeners = new Set<Listener>();
let watcher: { remove: () => void } | null = null;
let lastWriteAt = 0;
let startPromise: Promise<StartLiveTrackingResult> | null = null;
let clock: () => number = () => Date.now();

const setState = (patch: Partial<LiveTrackingSessionState>) => {
  state = { ...state, ...patch };
  listeners.forEach(l => {
    try {
      l(state);
    } catch {
      // A bad listener must not break the stream.
    }
  });
};

export const getLiveTrackingState = (): LiveTrackingSessionState => state;

export const subscribeLiveTracking = (listener: Listener): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const withTimeout = <T,>(p: Promise<T>, ms: number): Promise<T | null> =>
  new Promise(resolve => {
    const timer = setTimeout(() => resolve(null), ms);
    p.then(
      v => {
        clearTimeout(timer);
        resolve(v);
      },
      () => {
        clearTimeout(timer);
        resolve(null);
      },
    );
  });

type RawPosition = {
  coords: {
    latitude: number;
    longitude: number;
    heading?: number | null;
    speed?: number | null;
  };
};

export const toLiveShareCoords = (pos: RawPosition | null | undefined): LiveShareCoords | null => {
  if (!pos?.coords) {
    return null;
  }
  const { latitude, longitude, heading, speed } = pos.coords;
  const coords: LiveShareCoords = { lat: latitude, lng: longitude };
  if (typeof heading === 'number' && Number.isFinite(heading) && heading >= 0) {
    coords.heading = heading;
  }
  if (typeof speed === 'number' && Number.isFinite(speed)) {
    const kmh = mpsToKmh(Math.max(0, speed));
    if (kmh !== null) {
      coords.speedKmh = kmh;
    }
  }
  return isValidCoords(coords) ? coords : null;
};

const getInitialFix = async (): Promise<LiveShareCoords | null> => {
  const current = await withTimeout(
    Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
    INITIAL_FIX_TIMEOUT_MS,
  );
  const fix = current || (await withTimeout(Location.getLastKnownPositionAsync(), LAST_KNOWN_TIMEOUT_MS));
  return toLiveShareCoords(fix as RawPosition | null);
};

const handlePosition = (token: string, pos: RawPosition) => {
  if (!watcher || state.token !== token) {
    return;
  }
  const now = clock();
  if (now - lastWriteAt < MIN_WRITE_INTERVAL_MS) {
    return;
  }
  const coords = toLiveShareCoords(pos);
  if (!coords) {
    return;
  }
  lastWriteAt = now;
  setState({ lastLat: coords.lat, lastLng: coords.lng });
  updateLiveShareLocation(token, coords).then(ok => {
    if (ok && state.token === token) {
      setState({ lastUpdatedAt: clock() });
    }
  });
};

const doStart = async (params: StartLiveTrackingParams): Promise<StartLiveTrackingResult> => {
  if (state.active && state.token && state.url) {
    if (state.bookingId === params.bookingId) {
      return { ok: true, url: state.url, token: state.token, reused: true };
    }
    await stopLiveTracking();
  }

  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') {
      setState({ error: 'permission_denied' });
      return { ok: false, error: 'permission_denied' };
    }
  } catch {
    setState({ error: 'permission_denied' });
    return { ok: false, error: 'permission_denied' };
  }

  let initial: LiveShareCoords | null = null;
  try {
    initial = await getInitialFix();
  } catch {
    initial = null;
  }

  let session: { token: string; url: string };
  try {
    session = await createLiveShareSession({ ...params, coords: initial || undefined });
  } catch {
    setState({ error: 'session_failed' });
    return { ok: false, error: 'session_failed' };
  }

  const startedAt = clock();
  lastWriteAt = initial ? startedAt : 0;
  setState({
    active: true,
    bookingId: params.bookingId,
    token: session.token,
    url: session.url,
    startedAt,
    lastUpdatedAt: initial ? startedAt : null,
    lastLat: initial?.lat ?? null,
    lastLng: initial?.lng ?? null,
    error: null,
  });

  try {
    const token = session.token;
    const sub = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        timeInterval: WATCH_TIME_INTERVAL_MS,
        distanceInterval: WATCH_DISTANCE_INTERVAL_M,
      },
      pos => handlePosition(token, pos as RawPosition),
    );
    if (state.token !== token) {
      // Stopped while the watcher was being created.
      sub.remove();
    } else {
      watcher = sub;
    }
  } catch {
    // The session link still works with the initial fix; nothing else to do.
  }

  return { ok: true, url: session.url, token: session.token, reused: false };
};

export const startLiveTracking = (params: StartLiveTrackingParams): Promise<StartLiveTrackingResult> => {
  if (startPromise) {
    return startPromise;
  }
  startPromise = doStart(params).finally(() => {
    startPromise = null;
  });
  return startPromise;
};

export const stopLiveTracking = async (): Promise<void> => {
  const token = state.token;
  if (watcher) {
    try {
      watcher.remove();
    } catch {
      // ignore
    }
    watcher = null;
  }
  lastWriteAt = 0;
  setState({ ...INITIAL_STATE });
  if (token) {
    await stopLiveShareSession(token);
  }
};

/** Test-only: reset singleton state and optionally inject a clock. */
export const __resetLiveTrackingForTests = (now?: () => number) => {
  if (watcher) {
    watcher.remove();
  }
  watcher = null;
  lastWriteAt = 0;
  startPromise = null;
  listeners.clear();
  state = { ...INITIAL_STATE };
  clock = now || (() => Date.now());
};

export const useLiveTracking = (bookingId?: string) => {
  const [session, setSession] = useState<LiveTrackingSessionState>(getLiveTrackingState);

  useEffect(() => {
    setSession(getLiveTrackingState());
    return subscribeLiveTracking(setSession);
  }, []);

  const startSharing = useCallback(
    (params: Omit<StartLiveTrackingParams, 'bookingId'>) => {
      if (!bookingId) {
        return Promise.resolve<StartLiveTrackingResult>({ ok: false, error: 'session_failed' });
      }
      return startLiveTracking({ ...params, bookingId });
    },
    [bookingId],
  );

  const stopSharing = useCallback(() => stopLiveTracking(), []);

  const isSharingThisBooking = Boolean(bookingId && session.active && session.bookingId === bookingId);

  return { isSharingThisBooking, session, startSharing, stopSharing };
};

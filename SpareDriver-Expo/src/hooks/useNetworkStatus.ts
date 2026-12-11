import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';

/** Lightweight connectivity probe: Google's 204 endpoint answers instantly with no body. */
export const REACHABILITY_URL = 'https://clients3.google.com/generate_204';
export const REACHABILITY_TIMEOUT_MS = 4000;
export const OFFLINE_RETRY_MS = 15000;

export interface NetworkStatus {
  isOffline: boolean;
  isChecking: boolean;
  /** Probe connectivity right away; resolves to `true` when online. */
  checkNow: () => Promise<boolean>;
}

/**
 * Zero-dependency reachability hook. Probes once on mount and whenever the app
 * returns to the foreground. While offline it re-probes every 15s; polling stops
 * as soon as the device is back online so it costs nothing when connected.
 */
export function useNetworkStatus(): NetworkStatus {
  const [isOffline, setIsOffline] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const mountedRef = useRef(true);
  const controllerRef = useRef<AbortController | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearProbe = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (controllerRef.current) {
      controllerRef.current.abort();
      controllerRef.current = null;
    }
  }, []);

  const checkNow = useCallback(async (): Promise<boolean> => {
    clearProbe();
    const controller = new AbortController();
    controllerRef.current = controller;
    timeoutRef.current = setTimeout(() => controller.abort(), REACHABILITY_TIMEOUT_MS);
    if (mountedRef.current) {
      setIsChecking(true);
    }

    let online: boolean;
    try {
      // Any HTTP response at all proves the network path works.
      // RN's AbortSignal type differs from lib.dom's; same cast as aiSummaryService.
      await fetch(REACHABILITY_URL, { method: 'HEAD', signal: controller.signal as any });
      online = true;
    } catch {
      online = false;
    }

    // A newer probe superseded this one (or we unmounted): leave state to it.
    if (controllerRef.current !== controller) {
      return online;
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    controllerRef.current = null;
    if (mountedRef.current) {
      setIsOffline(!online);
      setIsChecking(false);
    }
    return online;
  }, [clearProbe]);

  // Initial probe + re-probe on foreground.
  useEffect(() => {
    mountedRef.current = true;
    checkNow();
    const sub = AppState.addEventListener('change', (next: AppStateStatus) => {
      if (next === 'active') {
        checkNow();
      }
    });
    return () => {
      mountedRef.current = false;
      sub.remove();
      clearProbe();
    };
  }, [checkNow, clearProbe]);

  // Poll only while offline.
  useEffect(() => {
    if (!isOffline) {
      return undefined;
    }
    const id = setInterval(() => {
      checkNow();
    }, OFFLINE_RETRY_MS);
    return () => clearInterval(id);
  }, [isOffline, checkNow]);

  return { isOffline, isChecking, checkNow };
}

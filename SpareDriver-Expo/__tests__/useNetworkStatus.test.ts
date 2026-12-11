import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { AppState } from 'react-native';
import {
  NetworkStatus,
  OFFLINE_RETRY_MS,
  REACHABILITY_TIMEOUT_MS,
  REACHABILITY_URL,
  useNetworkStatus,
} from '../src/hooks/useNetworkStatus';

type FetchImpl = (url: string, init?: any) => Promise<any>;

describe('useNetworkStatus', () => {
  const originalFetch = global.fetch;
  let fetchMock: jest.Mock;
  let appStateHandler: ((s: string) => void) | null;
  let appStateRemove: jest.Mock;
  let appStateSpy: jest.SpyInstance;

  const online: FetchImpl = () => Promise.resolve({ status: 204 });
  const offline: FetchImpl = () => Promise.reject(new TypeError('Network request failed'));
  /** Never settles on its own; rejects only when the abort signal fires. */
  const hanging: FetchImpl = (_url, init) =>
    new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new Error('Aborted')));
    });

  beforeEach(() => {
    jest.useFakeTimers();
    fetchMock = jest.fn(online);
    (global as any).fetch = fetchMock;
    appStateHandler = null;
    appStateRemove = jest.fn();
    appStateSpy = jest
      .spyOn(AppState, 'addEventListener')
      .mockImplementation(((_evt: string, handler: (s: string) => void) => {
        appStateHandler = handler;
        return { remove: appStateRemove } as any;
      }) as any);
  });

  afterEach(() => {
    appStateSpy.mockRestore();
    (global as any).fetch = originalFetch;
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  const flush = async () => {
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
  };

  async function renderHook() {
    const latest: { current: NetworkStatus | null } = { current: null };
    const Probe = () => {
      latest.current = useNetworkStatus();
      return null;
    };
    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(React.createElement(Probe));
    });
    await flush();
    return { latest, unmount: () => act(() => tree.unmount()) };
  }

  it('reports online after a successful HEAD probe on mount', async () => {
    const { latest, unmount } = await renderHook();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      REACHABILITY_URL,
      expect.objectContaining({ method: 'HEAD', signal: expect.anything() }),
    );
    expect(latest.current?.isOffline).toBe(false);
    expect(latest.current?.isChecking).toBe(false);
    unmount();
  });

  it('reports offline when the probe throws a network error', async () => {
    fetchMock.mockImplementation(offline);
    const { latest, unmount } = await renderHook();
    expect(latest.current?.isOffline).toBe(true);
    unmount();
  });

  it('reports offline when the probe times out after 4s', async () => {
    fetchMock.mockImplementation(hanging);
    const { latest, unmount } = await renderHook();
    expect(latest.current?.isChecking).toBe(true);
    expect(latest.current?.isOffline).toBe(false);

    await act(async () => {
      jest.advanceTimersByTime(REACHABILITY_TIMEOUT_MS);
    });
    await flush();
    expect(latest.current?.isOffline).toBe(true);
    expect(latest.current?.isChecking).toBe(false);
    unmount();
  });

  it('recovers through a manual checkNow() once the network is back', async () => {
    fetchMock.mockImplementation(offline);
    const { latest, unmount } = await renderHook();
    expect(latest.current?.isOffline).toBe(true);

    fetchMock.mockImplementation(online);
    let result: boolean | undefined;
    await act(async () => {
      result = await latest.current!.checkNow();
    });
    expect(result).toBe(true);
    expect(latest.current?.isOffline).toBe(false);
    unmount();
  });

  it('polls every 15s only while offline and stops once back online', async () => {
    fetchMock.mockImplementation(offline);
    const { latest, unmount } = await renderHook();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      jest.advanceTimersByTime(OFFLINE_RETRY_MS);
    });
    await flush();
    expect(fetchMock).toHaveBeenCalledTimes(2);

    fetchMock.mockImplementation(online);
    await act(async () => {
      jest.advanceTimersByTime(OFFLINE_RETRY_MS);
    });
    await flush();
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(latest.current?.isOffline).toBe(false);

    await act(async () => {
      jest.advanceTimersByTime(OFFLINE_RETRY_MS * 4);
    });
    await flush();
    expect(fetchMock).toHaveBeenCalledTimes(3);
    unmount();
  });

  it('re-probes when the app returns to the foreground', async () => {
    const { unmount } = await renderHook();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await act(async () => {
      appStateHandler?.('background');
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await act(async () => {
      appStateHandler?.('active');
    });
    await flush();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    unmount();
  });

  it('cleans up listeners, timers and in-flight probes on unmount', async () => {
    fetchMock.mockImplementation(hanging);
    const setSpy = jest.spyOn(global, 'setTimeout');
    const clearSpy = jest.spyOn(global, 'clearTimeout');
    const { unmount } = await renderHook();

    const probeTimerIdx = setSpy.mock.calls.findIndex((c) => c[1] === REACHABILITY_TIMEOUT_MS);
    expect(probeTimerIdx).toBeGreaterThanOrEqual(0);
    const probeTimerId = setSpy.mock.results[probeTimerIdx].value;
    const signal: AbortSignal = fetchMock.mock.calls[0][1].signal;
    expect(signal.aborted).toBe(false);

    unmount();
    expect(appStateRemove).toHaveBeenCalledTimes(1);
    expect(signal.aborted).toBe(true);
    expect(clearSpy).toHaveBeenCalledWith(probeTimerId);

    // Nothing the hook scheduled may fire after unmount.
    const callsBefore = fetchMock.mock.calls.length;
    await act(async () => {
      jest.advanceTimersByTime(OFFLINE_RETRY_MS * 4);
    });
    await flush();
    expect(fetchMock).toHaveBeenCalledTimes(callsBefore);

    setSpy.mockRestore();
    clearSpy.mockRestore();
  });
});

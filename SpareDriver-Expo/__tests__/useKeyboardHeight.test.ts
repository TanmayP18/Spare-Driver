import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Keyboard, Platform } from 'react-native';
import {
  computeKeyboardLift,
  KeyboardState,
  useKeyboardHeight,
} from '../src/hooks/useKeyboardHeight';

type Handler = (e?: any) => void;

describe('useKeyboardHeight', () => {
  let handlers: Record<string, Handler>;
  let removers: jest.Mock[];
  let addListenerSpy: jest.SpyInstance;
  const originalOS = Platform.OS;

  beforeEach(() => {
    handlers = {};
    removers = [];
    addListenerSpy = jest
      .spyOn(Keyboard, 'addListener')
      .mockImplementation(((event: string, handler: Handler) => {
        handlers[event] = handler;
        const remove = jest.fn();
        removers.push(remove);
        return { remove } as any;
      }) as any);
  });

  afterEach(() => {
    addListenerSpy.mockRestore();
    Object.defineProperty(Platform, 'OS', { configurable: true, get: () => originalOS });
  });

  const setOS = (os: 'ios' | 'android') =>
    Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });

  function renderHook() {
    const latest: { current: KeyboardState | null } = { current: null };
    const Probe = () => {
      latest.current = useKeyboardHeight();
      return null;
    };
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(React.createElement(Probe));
    });
    return { latest, unmount: () => act(() => tree.unmount()) };
  }

  it.each([
    ['android', 'keyboardDidShow', 'keyboardDidHide'],
    ['ios', 'keyboardWillShow', 'keyboardWillHide'],
  ] as const)('on %s updates height on show and resets on hide', (os, showEvt, hideEvt) => {
    setOS(os);
    const { latest, unmount } = renderHook();

    expect(latest.current).toEqual({ keyboardHeight: 0, keyboardTop: 0, keyboardVisible: false });
    expect(Object.keys(handlers).sort()).toEqual([showEvt, hideEvt].sort());

    act(() => handlers[showEvt]({ endCoordinates: { height: 301.6, screenY: 540, width: 360, screenX: 0 } }));
    expect(latest.current).toEqual({ keyboardHeight: 302, keyboardTop: 540, keyboardVisible: true });

    act(() => handlers[hideEvt]());
    expect(latest.current).toEqual({ keyboardHeight: 0, keyboardTop: 0, keyboardVisible: false });

    unmount();
  });

  it('removes both subscriptions on unmount', () => {
    setOS('android');
    const { unmount } = renderHook();
    expect(removers).toHaveLength(2);
    removers.forEach(r => expect(r).not.toHaveBeenCalled());

    unmount();
    removers.forEach(r => expect(r).toHaveBeenCalledTimes(1));
  });
});

describe('computeKeyboardLift', () => {
  it('is zero when the keyboard is hidden', () => {
    expect(computeKeyboardLift(0, 800, 800)).toBe(0);
  });

  it('lifts by the full keyboard height when the window is not resized (edge-to-edge)', () => {
    expect(computeKeyboardLift(300, 800, 800)).toBe(300);
  });

  it('subtracts any resize already applied by the system to avoid double padding', () => {
    expect(computeKeyboardLift(300, 800, 550)).toBe(50);
    expect(computeKeyboardLift(300, 800, 400)).toBe(0);
  });

  it('falls back to the keyboard height when layout is unknown', () => {
    expect(computeKeyboardLift(280, 0, 0)).toBe(280);
  });
});

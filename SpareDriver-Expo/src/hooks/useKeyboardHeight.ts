import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardEvent,
  LayoutChangeEvent,
  Platform,
} from 'react-native';

export interface KeyboardState {
  /** Height of the on-screen keyboard in dp (0 when hidden). */
  keyboardHeight: number;
  /** Window-relative Y of the keyboard's top edge (0 when hidden). */
  keyboardTop: number;
  keyboardVisible: boolean;
}

const HIDDEN: KeyboardState = { keyboardHeight: 0, keyboardTop: 0, keyboardVisible: false };

/**
 * Tracks the software keyboard. Android only emits the `Did` events, iOS
 * emits `Will` events early enough to animate alongside the keyboard.
 */
export function useKeyboardHeight(): KeyboardState {
  const [state, setState] = useState<KeyboardState>(HIDDEN);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const onShow = (e: KeyboardEvent) => {
      const height = Math.max(0, Math.round(e?.endCoordinates?.height ?? 0));
      const top = Math.max(0, Math.round(e?.endCoordinates?.screenY ?? 0));
      setState(height > 0 ? { keyboardHeight: height, keyboardTop: top, keyboardVisible: true } : HIDDEN);
    };
    const onHide = () => setState(HIDDEN);

    const showSub = Keyboard.addListener(showEvent, onShow);
    const hideSub = Keyboard.addListener(hideEvent, onHide);
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  return state;
}

/**
 * How much of the keyboard still overlaps a container after the OS has done
 * its own resizing. With Android edge-to-edge (Android 15+/One UI 7) the
 * window is no longer resized, so the whole keyboard height overlaps; on
 * devices that still resize, the container shrinks and the overlap drops,
 * which avoids double padding.
 */
export function computeKeyboardLift(
  keyboardHeight: number,
  baselineHeight: number,
  currentHeight: number,
): number {
  if (keyboardHeight <= 0) {
    return 0;
  }
  const systemResize =
    baselineHeight > 0 && currentHeight > 0 ? Math.max(0, baselineHeight - currentHeight) : 0;
  return Math.max(0, Math.round(keyboardHeight - systemResize));
}

/**
 * Keyboard lift for a full-height container. Attach `onLayout` to a view that
 * fills the space the keyboard can cover (a screen root or a modal root) and
 * apply `lift` as bottom padding/margin to keep content above the keyboard.
 */
export function useKeyboardLift() {
  const keyboard = useKeyboardHeight();
  const baseline = useRef({ width: 0, height: 0 });
  const [layoutHeight, setLayoutHeight] = useState(0);

  const onLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const { width, height } = e.nativeEvent.layout;
      const b = baseline.current;
      // A width change means rotation/fold: start a fresh baseline. Otherwise
      // only grow it, so an OS resize that lands before keyboardDidShow is
      // never mistaken for the un-shrunk height.
      if (width !== b.width) {
        baseline.current = { width, height };
      } else if (height > b.height) {
        baseline.current = { width, height };
      }
      setLayoutHeight(height);
    },
    [],
  );

  const lift = computeKeyboardLift(keyboard.keyboardHeight, baseline.current.height, layoutHeight);
  return { ...keyboard, lift, layoutHeight, onLayout };
}

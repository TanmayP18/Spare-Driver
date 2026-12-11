import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import {
  KeyboardAvoidingView,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  ScrollView,
  ScrollViewProps,
  StyleProp,
  StyleSheet,
  TextInput,
  View,
  ViewStyle,
} from 'react-native';
import { useKeyboardHeight, useKeyboardLift } from '../hooks/useKeyboardHeight';
import { theme } from '../theme';

/** Gap kept between a focused input and the keyboard / visible bottom edge. */
const FOCUS_MARGIN = theme.spacing.lg;

/**
 * ScrollView that keeps the focused TextInput visible once the keyboard is
 * open. It does not pad itself for the keyboard: place it inside a
 * `KeyboardAvoidingContainer` (screens) or a `BottomSheetModal` (sheets),
 * which shrink the available area above the keyboard. When the viewport
 * shrinks, the focused input is scrolled back into view if it was hidden.
 */
export const KeyboardAwareScrollView = forwardRef<ScrollView, ScrollViewProps>(
  ({ onScroll, onLayout, scrollEventThrottle, keyboardShouldPersistTaps, ...rest }, ref) => {
    const scrollRef = useRef<ScrollView>(null);
    const offsetY = useRef(0);
    const { keyboardVisible, keyboardHeight } = useKeyboardHeight();
    useImperativeHandle(ref, () => scrollRef.current as ScrollView);

    const ensureFocusedVisible = useCallback(() => {
      const input = TextInput.State?.currentlyFocusedInput?.() as
        | { measureInWindow?: (cb: (x: number, y: number, w: number, h: number) => void) => void }
        | null
        | undefined;
      const scroll = scrollRef.current as unknown as {
        measureInWindow?: (cb: (x: number, y: number, w: number, h: number) => void) => void;
      } | null;
      if (!input?.measureInWindow || !scroll?.measureInWindow) {
        return;
      }
      scroll.measureInWindow((_sx, sy, _sw, sh) => {
        input.measureInWindow!((_ix, iy, _iw, ih) => {
          const visibleBottom = sy + sh;
          const inputBottom = iy + ih;
          // Only act on inputs that live inside this scroll view.
          if (sh <= 0 || iy < sy - ih || iy > visibleBottom + 2000) {
            return;
          }
          if (inputBottom + FOCUS_MARGIN > visibleBottom) {
            scrollRef.current?.scrollTo({
              y: offsetY.current + (inputBottom + FOCUS_MARGIN - visibleBottom),
              animated: true,
            });
          } else if (iy < sy) {
            scrollRef.current?.scrollTo({
              y: Math.max(0, offsetY.current - (sy - iy) - FOCUS_MARGIN),
              animated: true,
            });
          }
        });
      });
    }, []);

    useEffect(() => {
      if (!keyboardVisible) {
        return;
      }
      const timer = setTimeout(ensureFocusedVisible, 160);
      return () => clearTimeout(timer);
    }, [keyboardVisible, keyboardHeight, ensureFocusedVisible]);

    const handleScroll = useCallback(
      (e: NativeSyntheticEvent<NativeScrollEvent>) => {
        offsetY.current = e.nativeEvent.contentOffset.y;
        onScroll?.(e);
      },
      [onScroll],
    );

    const handleLayout = useCallback(
      (e: LayoutChangeEvent) => {
        onLayout?.(e);
        if (keyboardVisible) {
          requestAnimationFrame(ensureFocusedVisible);
        }
      },
      [onLayout, keyboardVisible, ensureFocusedVisible],
    );

    return (
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps={keyboardShouldPersistTaps ?? 'handled'}
        nestedScrollEnabled
        automaticallyAdjustKeyboardInsets={false}
        scrollEventThrottle={scrollEventThrottle ?? 16}
        onScroll={handleScroll}
        onLayout={handleLayout}
        {...rest}
      />
    );
  },
);
KeyboardAwareScrollView.displayName = 'KeyboardAwareScrollView';

/**
 * Scroll body for `BottomSheetModal` content. `flexGrow: 0` keeps short
 * sheets compact while `flexShrink: 1` lets long ones shrink to the sheet's
 * max height and scroll instead of clipping their last controls.
 */
export const SheetScrollView = forwardRef<ScrollView, ScrollViewProps>(
  ({ style, contentContainerStyle, showsVerticalScrollIndicator, ...rest }, ref) => (
    <KeyboardAwareScrollView
      ref={ref}
      style={[styles.sheetScroll, style]}
      contentContainerStyle={[styles.sheetContent, contentContainerStyle]}
      showsVerticalScrollIndicator={showsVerticalScrollIndicator ?? true}
      {...rest}
    />
  ),
);
SheetScrollView.displayName = 'SheetScrollView';

interface KeyboardAvoidingContainerProps {
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
  /** iOS only: offset for headers above the container. */
  keyboardVerticalOffset?: number;
  testID?: string;
}

/**
 * Full-height screen wrapper that keeps its content (scroll area and any
 * pinned footer) above the keyboard. iOS uses KeyboardAvoidingView padding;
 * Android pads by the measured keyboard overlap, which also works on
 * edge-to-edge devices where the window is no longer resized.
 */
export const KeyboardAvoidingContainer: React.FC<KeyboardAvoidingContainerProps> = ({
  style,
  children,
  keyboardVerticalOffset,
  testID,
}) => {
  const { lift, onLayout } = useKeyboardLift();

  if (Platform.OS === 'ios') {
    return (
      <KeyboardAvoidingView
        style={[styles.flex, style]}
        behavior="padding"
        keyboardVerticalOffset={keyboardVerticalOffset}
        testID={testID}
      >
        {children}
      </KeyboardAvoidingView>
    );
  }

  return (
    <View style={[styles.flex, style]} onLayout={onLayout} testID={testID}>
      {/* Inner frame shrinks by the keyboard overlap, so absolutely pinned
          footers (bottom: 0) ride above the keyboard along with the scroll area. */}
      <View style={[styles.flex, { marginBottom: lift }]}>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  sheetScroll: { flexGrow: 0, flexShrink: 1, minHeight: 0 },
  sheetContent: { paddingBottom: theme.spacing.lg },
});

import React, { useMemo, useRef, useState } from 'react';
import {
  AccessibilityActionEvent,
  Animated,
  LayoutChangeEvent,
  PanResponder,
  StyleSheet,
  View,
} from 'react-native';
import { ChevronRight, ShieldAlert } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';

const THUMB_SIZE = 56;
const TRACK_PADDING = 4;
const ACTIVATE_RATIO = 0.8;

interface SlideToSosTrackProps {
  onActivate: () => void;
  disabled?: boolean;
  testID?: string;
}

export const SlideToSosTrack: React.FC<SlideToSosTrackProps> = ({ onActivate, disabled, testID }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [trackWidth, setTrackWidth] = useState(0);
  const [locked, setLocked] = useState(false);
  const translateX = useRef(new Animated.Value(0)).current;
  const lockedRef = useRef(false);
  const maxRef = useRef(0);
  const onActivateRef = useRef(onActivate);
  onActivateRef.current = onActivate;

  const maxTravel = Math.max(0, trackWidth - THUMB_SIZE - TRACK_PADDING * 2);
  maxRef.current = maxTravel;

  const activate = () => {
    if (lockedRef.current) {
      return;
    }
    lockedRef.current = true;
    setLocked(true);
    Animated.timing(translateX, {
      toValue: maxRef.current,
      duration: 120,
      useNativeDriver: false,
    }).start();
    onActivateRef.current();
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !lockedRef.current && !disabled,
        onMoveShouldSetPanResponder: (_e, g) =>
          !lockedRef.current && !disabled && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_e, g) => {
          const x = Math.min(Math.max(0, g.dx), maxRef.current);
          translateX.setValue(x);
        },
        onPanResponderRelease: (_e, g) => {
          const max = maxRef.current;
          if (max > 0 && g.dx >= max * ACTIVATE_RATIO) {
            activate();
          } else {
            Animated.spring(translateX, {
              toValue: 0,
              useNativeDriver: false,
              bounciness: 6,
            }).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.spring(translateX, { toValue: 0, useNativeDriver: false }).start();
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [disabled, translateX],
  );

  const onLayout = (e: LayoutChangeEvent) => setTrackWidth(e.nativeEvent.layout.width);

  const fillWidth = translateX.interpolate({
    inputRange: [0, Math.max(1, maxTravel)],
    outputRange: [THUMB_SIZE + TRACK_PADDING, Math.max(THUMB_SIZE + TRACK_PADDING + 1, trackWidth - TRACK_PADDING)],
    extrapolate: 'clamp',
  });
  const labelOpacity = translateX.interpolate({
    inputRange: [0, Math.max(1, maxTravel * 0.6)],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const onAccessibilityAction = (e: AccessibilityActionEvent) => {
    if (e.nativeEvent.actionName === 'activate' && !disabled) {
      activate();
    }
  };

  return (
    <View
      onLayout={onLayout}
      style={[styles.track, { backgroundColor: colors.dangerSoft, borderColor: colors.danger }]}
      accessible
      accessibilityRole="button"
      accessibilityLabel={locked ? t('sos_activated') : t('sos_slideToTrigger')}
      accessibilityHint={t('sos_slideA11yHint')}
      accessibilityState={{ disabled: !!disabled || locked }}
      accessibilityActions={[{ name: 'activate', label: t('sos_slideToTrigger') }]}
      onAccessibilityAction={onAccessibilityAction}
      testID={testID}
    >
      <Animated.View
        pointerEvents="none"
        style={[styles.fill, { backgroundColor: colors.danger, width: fillWidth, opacity: 0.25 }]}
      />
      <Animated.Text
        pointerEvents="none"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        style={[
          theme.typography.label,
          styles.label,
          { color: colors.dangerSoftText, opacity: locked ? 1 : labelOpacity },
        ]}
      >
        {locked ? t('sos_activated') : t('sos_slideToTrigger')}
      </Animated.Text>
      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.thumb,
          { backgroundColor: colors.danger, transform: [{ translateX }] },
        ]}
      >
        {locked ? (
          <ShieldAlert size={24} color={colors.textOnDanger} />
        ) : (
          <View style={styles.thumbIcons}>
            <ShieldAlert size={20} color={colors.textOnDanger} />
            <ChevronRight size={16} color={colors.textOnDanger} />
          </View>
        )}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  track: {
    height: THUMB_SIZE + TRACK_PADDING * 2,
    borderRadius: theme.radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    padding: TRACK_PADDING,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: theme.radii.pill,
  },
  label: {
    position: 'absolute',
    left: THUMB_SIZE + TRACK_PADDING * 2,
    right: TRACK_PADDING * 2,
    textAlign: 'center',
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbIcons: { flexDirection: 'row', alignItems: 'center' },
});

export default SlideToSosTrack;

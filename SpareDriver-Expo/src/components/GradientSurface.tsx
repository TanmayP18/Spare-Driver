import React, { useState } from 'react';
import { LayoutChangeEvent, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useAppTheme } from '../context/ThemeContext';
import { theme, GradientPreset } from '../theme';

interface GradientBackdropProps {
  preset: GradientPreset;
  /** Match the parent's corners, since the parent itself does not clip (that would cut its shadow). */
  style?: StyleProp<ViewStyle>;
  /** Soft light rings in the top-right corner. */
  sheen?: boolean;
}

/** Fills its parent with a palette gradient. Render it as the parent's first child. */
export const GradientBackdrop: React.FC<GradientBackdropProps> = ({ preset, style, sheen = false }) => {
  const { colors } = useAppTheme();
  const stops = colors.gradients[preset];
  // A percentage-sized Svg is not redrawn on Android when its parent grows (badges loading in, for
  // example), which left a flat strip below the gradient. Measured sizes redraw it.
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize((prev) => (prev && prev.width === width && prev.height === height ? prev : { width, height }));
  };
  const width = size?.width ?? '100%';
  const height = size?.height ?? '100%';
  return (
    <View
      onLayout={onLayout}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, styles.clip, { backgroundColor: stops[1] }, style]}
    >
      <Svg key={`${width}x${height}`} width={width} height={height}>
        <Defs>
          <LinearGradient id={preset} x1="0" y1="0" x2="1" y2="1">
            {stops.map((color, i) => (
              <Stop key={color} offset={i / (stops.length - 1)} stopColor={color} />
            ))}
          </LinearGradient>
        </Defs>
        <Rect width={width} height={height} fill={`url(#${preset})`} />
        {sheen ? (
          <>
            <Circle cx="100%" cy="0" r="120" fill={colors.textOnHero} fillOpacity={0.05} />
            <Circle cx="100%" cy="0" r="72" fill={colors.textOnHero} fillOpacity={0.05} />
          </>
        ) : null}
      </Svg>
    </View>
  );
};

interface GradientSurfaceProps {
  preset?: GradientPreset;
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** A container filled with one of the palette gradients. Corner radii in `style` are respected. */
export const GradientSurface: React.FC<GradientSurfaceProps> = ({ preset = 'hero', children, style, testID }) => {
  const { colors } = useAppTheme();
  // Android only draws elevation for views that have a background of their own.
  const flat: ViewStyle = StyleSheet.flatten([
    styles.surface,
    { backgroundColor: colors.gradients[preset][1] },
    style,
  ]);
  return (
    <View style={flat} testID={testID}>
      <GradientBackdrop
        preset={preset}
        sheen={preset === 'hero' || preset === 'emeraldTrust'}
        style={{
          borderRadius: flat.borderRadius,
          borderTopLeftRadius: flat.borderTopLeftRadius,
          borderTopRightRadius: flat.borderTopRightRadius,
        }}
      />
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  surface: { borderRadius: theme.radii.xl },
});

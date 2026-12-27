import React from 'react';
import {
  Platform,
  StyleSheet,
  Text as RNText,
  TextInput as RNTextInput,
  TextInputProps,
  TextProps,
} from 'react-native';
import { useAppTheme } from '../context/ThemeContext';
import { addDevanagariSlack, getTypographyOverrides, hasDevanagari } from '../utils/typographyUtils';

/**
 * Drop-in replacements for React Native's Text and TextInput that follow the font style and
 * text size chosen in Profile. Import them as `AppText as Text` / `AppTextInput as TextInput`.
 */
export const AppText = ({ style, children, ...rest }: TextProps & { ref?: React.Ref<RNText> }) => {
  const { fontPreset, textScale } = useAppTheme();
  const overrides = getTypographyOverrides(StyleSheet.flatten(style), fontPreset, textScale, Platform.OS, hasDevanagari(children));
  return (
    <RNText {...rest} style={overrides ? [style, overrides] : style}>
      {addDevanagariSlack(children, Platform.OS)}
    </RNText>
  );
};

export const AppTextInput = ({ style, ...rest }: TextInputProps & { ref?: React.Ref<RNTextInput> }) => {
  const { fontPreset, textScale } = useAppTheme();
  const overrides = getTypographyOverrides(StyleSheet.flatten(style), fontPreset, textScale, Platform.OS);
  // Android inputs keep the old fontFamily when it is unset again, so a preset change remounts them.
  return <RNTextInput key={fontPreset} {...rest} style={overrides ? [style, overrides] : style} />;
};

/** Lets `useRef<TextInput>` keep working where AppTextInput is imported as TextInput. */
export type AppTextInput = RNTextInput;

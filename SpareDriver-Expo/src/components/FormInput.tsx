import React, { useState } from 'react';
import { View, StyleSheet, TextInputProps, ViewStyle } from 'react-native';
import { AppText as Text, AppTextInput as TextInput } from './AppText';
import { theme } from '../theme';
import { useAppTheme } from '../context/ThemeContext';

interface FormInputProps extends TextInputProps {
  label: string;
  error?: string;
  containerStyle?: ViewStyle;
  prefix?: string;
}

export const FormInput: React.FC<FormInputProps> = ({
  label,
  error,
  containerStyle,
  prefix,
  placeholderTextColor,
  style,
  ...props
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const { colors, isDark } = useAppTheme();

  return (
    <View style={[styles.container, containerStyle]}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      <View
        style={[
          styles.inputContainer,
          {
            backgroundColor: colors.inputBackground,
            borderColor: error ? colors.danger : isFocused ? colors.primary : colors.border,
          },
        ]}
      >
        {prefix ? (
          <Text style={[styles.prefix, { color: colors.textSecondary, borderRightColor: colors.border }]}>
            {prefix}
          </Text>
        ) : null}
        <TextInput
          style={[styles.input, { color: colors.inputText }, style]}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholderTextColor={placeholderTextColor || colors.inputPlaceholder}
          {...props}
        />
      </View>
      {error ? <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: theme.spacing.md,
  },
  label: {
    fontSize: theme.typography.caption.fontSize as number,
    marginBottom: theme.spacing.xs,
    fontWeight: '500',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: theme.radii.standard,
    paddingHorizontal: theme.spacing.md,
  },
  prefix: {
    fontSize: theme.typography.body.fontSize as number,
    marginRight: 8,
    fontWeight: '500',
    borderRightWidth: 1,
    paddingRight: 8,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
    fontSize: theme.typography.body.fontSize as number,
  },
  errorText: {
    fontSize: 12,
    marginTop: theme.spacing.xs,
  },
});

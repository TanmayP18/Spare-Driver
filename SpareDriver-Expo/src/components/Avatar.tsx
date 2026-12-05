import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ViewStyle, Image } from 'react-native';
import { theme } from '../theme';

interface AvatarProps {
  initials?: string;
  name?: string;
  photoUrl?: string;
  size?: number;
  style?: ViewStyle;
}

export const Avatar: React.FC<AvatarProps> = ({ initials, name, photoUrl, size = 48, style }) => {
  const [imageError, setImageError] = useState(false);

  // Reset error state when the photoUrl prop changes or is updated
  useEffect(() => {
    setImageError(false);
  }, [photoUrl]);

  const cleanPhotoUrl = typeof photoUrl === 'string' ? photoUrl.trim() : '';
  const hasValidUrl =
    cleanPhotoUrl.length > 0 &&
    cleanPhotoUrl !== 'null' &&
    cleanPhotoUrl !== 'undefined';
  const shouldRenderImage = hasValidUrl && !imageError;

  const displayInitials =
    initials ||
    (name
      ? name
          .trim()
          .split(/\s+/)
          .map((n) => n[0])
          .join('')
          .toUpperCase()
          .slice(0, 2)
      : 'SD');

  return (
    <View
      style={[styles.container, { width: size, height: size, borderRadius: size / 2 }, style]}
      accessibilityRole="image"
      accessibilityLabel={name ? `${name} avatar` : 'Profile avatar'}
    >
      {shouldRenderImage ? (
        <Image
          source={{ uri: cleanPhotoUrl }}
          style={{ width: size, height: size, borderRadius: size / 2 }}
          onError={() => setImageError(true)}
          resizeMode="cover"
        />
      ) : (
        <Text style={[styles.text, { fontSize: size * 0.4 }]}>{displayInitials}</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#DBEAFE', // Light blue background for avatar
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  text: {
    color: theme.colors.primary,
    fontWeight: 'bold',
  },
});

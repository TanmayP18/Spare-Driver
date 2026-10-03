import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../../theme';

export const PlaceholderTabScreen = ({ route }: any) => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{route.name} Tab</Text>
      <Text style={styles.subtitle}>Placeholder UI - Under Construction</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', color: theme.colors.primary },
  subtitle: { color: theme.colors.textSecondary, marginTop: 8 }
});

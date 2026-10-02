import React, { useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, Text } from 'react-native';
import { theme } from '../../theme';
import { NotificationPayload } from '../../types';
import { BaseCard } from '../../components/BaseCard';

const DRIVER_MOCK_NOTIFS: NotificationPayload[] = [
  { id: 'dn_1', title: 'New Booking Request', body: 'Anil Sharma requested a trip on 15 Oct.', timestamp: new Date().toISOString(), read: false, type: 'new_request' },
  { id: 'dn_2', title: 'Trip Cancelled', body: 'Customer cancelled the booking for tomorrow.', timestamp: new Date().toISOString(), read: true, type: 'trip_cancelled' },
  { id: 'dn_3', title: 'Verification Approved', body: 'Your profile has been verified.', timestamp: new Date().toISOString(), read: true, type: 'verification' }
];

export const DriverNotifications = () => {
  return (
    <View style={styles.container}>
      <FlatList
        data={DRIVER_MOCK_NOTIFS}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <BaseCard style={[styles.card, !item.read && styles.unread]}>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.body}>{item.body}</Text>
          </BaseCard>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  list: { padding: theme.spacing.md },
  card: { padding: theme.spacing.md, marginBottom: theme.spacing.sm },
  unread: { borderLeftWidth: 4, borderLeftColor: theme.colors.primary },
  title: { fontWeight: 'bold', color: theme.colors.textPrimary, marginBottom: 4 },
  body: { color: theme.colors.textSecondary, fontSize: 12 }
});

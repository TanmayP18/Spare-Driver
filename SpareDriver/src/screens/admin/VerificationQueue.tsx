import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { theme } from '../../theme';
import { AdminService } from '../../services/adminService';
import { UserSummary } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';

export const VerificationQueue = ({ navigation }: any) => {
  const [queue, setQueue] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = navigation.addListener('focus', async () => {
      setLoading(true);
      const data = await AdminService.getPendingVerifications();
      setQueue(data);
      setLoading(false);
    });
    return unsub;
  }, [navigation]);

  if (loading) return <View style={styles.center}><ActivityIndicator color={theme.colors.primary} /></View>;

  return (
    <View style={styles.container}>
      <FlatList
        data={queue}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <BaseCard style={styles.card}>
            <View style={styles.row}>
              <View>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.status}>Status: {item.verificationStatus?.toUpperCase()}</Text>
                <Text style={styles.date}>Submitted: Recent</Text>
              </View>
              <PrimaryButton title="Review" onPress={() => navigation.navigate('VerificationDetails', { userId: item.id })} style={styles.btn} textStyle={styles.btnText} />
            </View>
          </BaseCard>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No pending verifications.</Text>}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: theme.spacing.md },
  card: { marginBottom: theme.spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 16, fontWeight: 'bold', color: theme.colors.textPrimary },
  status: { color: '#D97706', fontSize: 12, marginTop: 4, fontWeight: 'bold' },
  date: { color: theme.colors.textSecondary, fontSize: 12, marginTop: 4 },
  btn: { paddingVertical: 6, paddingHorizontal: 12 },
  btnText: { fontSize: 12 },
  empty: { textAlign: 'center', color: theme.colors.textSecondary, marginTop: 40 }
});

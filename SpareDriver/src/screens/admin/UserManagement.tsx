import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { theme } from '../../theme';
import { AdminService } from '../../services/adminService';
import { UserSummary } from '../../types';
import { BaseCard } from '../../components/BaseCard';

export const UserManagement = ({ navigation }: any) => {
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = navigation.addListener('focus', async () => {
      setLoading(true);
      const data = await AdminService.getUsers();
      setUsers(data);
      setLoading(false);
    });
    return unsub;
  }, [navigation]);

  if (loading) return <View style={styles.center}><ActivityIndicator color={theme.colors.primary} /></View>;

  return (
    <View style={styles.container}>
      <FlatList
        data={users}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity onPress={() => navigation.navigate('UserDetails', { userId: item.id })} activeOpacity={0.8}>
            <BaseCard style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.role}>{item.role.toUpperCase()}</Text>
              </View>
              <Text style={styles.detail}>Status: {item.status}</Text>
              {item.role === 'driver' && <Text style={styles.detail}>Verification: {item.verificationStatus}</Text>}
            </BaseCard>
          </TouchableOpacity>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: theme.spacing.md },
  card: { marginBottom: theme.spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 16, fontWeight: 'bold', color: theme.colors.textPrimary },
  role: { fontSize: 12, fontWeight: 'bold', color: theme.colors.primary, backgroundColor: '#EFF6FF', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  detail: { fontSize: 12, color: theme.colors.textSecondary, marginTop: 4 }
});

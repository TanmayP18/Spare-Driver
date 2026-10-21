import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { theme } from '../../theme';
import { AdminService } from '../../services/adminService';
import { Report } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { StatusBadge } from '../../components/StatusBadge';

export const ReportsList = ({ navigation }: any) => {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = navigation.addListener('focus', async () => {
      setLoading(true);
      const data = await AdminService.getReports();
      setReports(data);
      setLoading(false);
    });
    return unsub;
  }, [navigation]);

  if (loading) return <View style={styles.center}><ActivityIndicator color={theme.colors.primary} /></View>;

  return (
    <View style={styles.container}>
      <FlatList
        data={reports}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity onPress={() => navigation.navigate('ReportDetails', { reportId: item.id })} activeOpacity={0.8}>
            <BaseCard style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.category}>{item.category.replace('_', ' ').toUpperCase()}</Text>
                <StatusBadge status={item.status as any} /> 
              </View>
              <Text style={styles.users}>Reporter: {item.reporterName}</Text>
              <Text style={styles.users}>Reported: {item.reportedUserName}</Text>
              <Text style={styles.date}>{item.date}</Text>
            </BaseCard>
          </TouchableOpacity>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No reports found.</Text>}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: theme.spacing.md },
  card: { marginBottom: theme.spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8, alignItems: 'center' },
  category: { fontSize: 14, fontWeight: 'bold', color: theme.colors.textPrimary },
  users: { fontSize: 14, color: theme.colors.textSecondary, marginBottom: 2 },
  date: { fontSize: 12, color: theme.colors.textSecondary, marginTop: 8 },
  empty: { textAlign: 'center', color: theme.colors.textSecondary, marginTop: 40 }
});

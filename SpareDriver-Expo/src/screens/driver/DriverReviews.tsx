import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { theme } from '../../theme';
import { BaseCard } from '../../components/BaseCard';
import { ReviewService } from '../../services/reviewService';
import { Review } from '../../types';
import { getAuth } from '@react-native-firebase/auth';

export const DriverReviews = ({ navigation }: any) => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReviews = async () => {
      setLoading(true);
      const uid = getAuth().currentUser?.uid;
      if (uid) {
        const data = await ReviewService.getDriverReviews(uid);
        setReviews(data);
      }
      setLoading(false);
    };

    const unsub = navigation.addListener('focus', fetchReviews);
    fetchReviews();
    return unsub;
  }, [navigation]);

  if (loading) return <View style={styles.center}><ActivityIndicator color={theme.colors.primary} /></View>;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.sectionTitle}>Recent Reviews</Text>
      
      {reviews.length === 0 ? (
        <Text style={styles.empty}>No reviews yet.</Text>
      ) : (
        reviews.map(review => (
          <BaseCard key={review.id} style={styles.reviewCard}>
            <View style={styles.row}>
              <Text style={styles.name}>{review.reviewerName || 'Customer'}</Text>
              <Text style={styles.rating}>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</Text>
            </View>
            <Text style={styles.date}>{new Date(review.createdAt).toLocaleDateString()}</Text>
            <Text style={styles.text}>{review.reviewText}</Text>
          </BaseCard>
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: theme.colors.textPrimary, marginBottom: theme.spacing.md },
  reviewCard: { marginBottom: theme.spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontWeight: 'bold', color: theme.colors.textPrimary },
  rating: { color: theme.colors.secondary, letterSpacing: 2 },
  date: { fontSize: 12, color: theme.colors.textSecondary, marginBottom: theme.spacing.sm, marginTop: 4 },
  text: { color: theme.colors.textSecondary, lineHeight: 20 },
  empty: { textAlign: 'center', marginTop: 40, color: theme.colors.textSecondary }
});

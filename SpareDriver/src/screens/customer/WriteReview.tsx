import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { theme } from '../../theme';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import { RatingInput } from '../../components/RatingInput';
import { InteractionService } from '../../services/interactionService';

export const WriteReview = ({ route, navigation }: any) => {
  const { booking } = route.params;
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (rating === 0) {
      setError('Please select a rating from 1 to 5 stars.');
      return;
    }
    setSubmitting(true);
    await InteractionService.submitReview({
      bookingId: booking.id,
      driverId: booking.driverId,
      rating,
      text: reviewText
    });
    setSubmitting(false);
    navigation.goBack();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Rate Your Trip</Text>
      <Text style={styles.subtitle}>Driver: {booking.driverSummary?.name}</Text>

      <RatingInput value={rating} onChange={(val) => { setRating(val); setError(''); }} />
      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <FormInput
        label="Leave a Review (Optional)"
        placeholder="How was the ride?"
        value={reviewText}
        onChangeText={setReviewText}
        multiline
        numberOfLines={4}
        containerStyle={{ marginTop: theme.spacing.lg }}
        style={{ height: 100, textAlignVertical: 'top' }}
      />

      <PrimaryButton 
        title={submitting ? "Submitting..." : "Submit Review"} 
        onPress={handleSubmit} 
        disabled={submitting} 
        style={styles.btn}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.lg },
  title: { fontSize: 24, fontWeight: 'bold', color: theme.colors.textPrimary, textAlign: 'center' },
  subtitle: { color: theme.colors.textSecondary, textAlign: 'center', marginTop: 8, marginBottom: theme.spacing.xl },
  errorText: { color: theme.colors.danger, textAlign: 'center' },
  btn: { marginTop: theme.spacing.xl }
});

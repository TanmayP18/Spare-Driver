import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, TouchableOpacity } from 'react-native';
import { theme } from '../../theme';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import { RatingInput } from '../../components/RatingInput';
import { ReviewService } from '../../services/reviewService';
import { ReferenceService } from '../../services/referenceService';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const WriteReview = ({ route, navigation }: any) => {
  const { booking } = route.params;
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [agreeToReference, setAgreeToReference] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  const handleSubmit = async () => {
    if (rating === 0) {
      setError(t('selectRatingError') || 'Please select a rating');
      return;
    }
    try {
      setSubmitting(true);
      setError('');
      await ReviewService.submitReview(booking.id, rating, reviewText, agreeToReference);

      // If customer agreed to be a reference, record reference
      if (agreeToReference) {
        const customerName = getAuth().currentUser?.displayName || booking.customerName || t('customerLabel');
        await ReferenceService.addReference({
          driverId: booking.driverId,
          customerId: booking.customerId,
          customerName,
          bookingId: booking.id,
          rating,
          quote: reviewText || t('writeReviewFallbackQuote'),
          tripDate: booking.date || booking.startDate,
          consentGiven: true,
        }).catch((e) => console.warn('Could not save customer reference:', e));
      }

      Alert.alert(t('success') || 'Success', t('reviewSubmittedSuccess') || 'Review submitted successfully!', [
        { text: t('ok') || 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (e: any) {
      setError(e.message || t('reviewSubmitError') || 'Failed to submit review.');
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{t('writeReview')}</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        {t('assignedDriver')}: {booking.driverSummary?.name || t('driverLabel')}
      </Text>

      <RatingInput value={rating} onChange={(val) => { setRating(val); setError(''); }} />
      {error ? <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text> : null}

      <FormInput
        label={t('reviewOptional')}
        placeholder={t('howWasRide')}
        value={reviewText}
        onChangeText={setReviewText}
        multiline
        numberOfLines={4}
        containerStyle={{ marginTop: theme.spacing.lg }}
        style={{ height: 100, textAlignVertical: 'top' }}
      />

      {/* PREVIOUS CUSTOMER REFERENCE CONSENT CARD */}
      <TouchableOpacity
        style={[
          styles.referenceConsentCard,
          {
            backgroundColor: isDark ? colors.surfaceVariant : agreeToReference ? '#F0FDF4' : '#F8FAFC',
            borderColor: agreeToReference ? '#10B981' : colors.border,
          },
        ]}
        onPress={() => setAgreeToReference(!agreeToReference)}
        activeOpacity={0.8}
      >
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <Text style={{ fontSize: 18, marginRight: 10 }}>
            {agreeToReference ? '☑️' : '⬜'}
          </Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.consentTitle, { color: colors.textPrimary }]}>
              {t('agreeToReferenceTitle') || 'Act as a Previous Customer Reference'}
            </Text>
            <Text style={[styles.consentDescription, { color: colors.textSecondary }]}>
              {t('agreeToReferenceDesc') || 'Allow this driver to showcase your rating and testimonial on their profile. Prospective customers can send in-app contact requests. Your phone number is NEVER shared.'}
            </Text>
          </View>
        </View>
      </TouchableOpacity>

      <PrimaryButton 
        title={submitting ? t('loading') : t('submitReview')} 
        onPress={handleSubmit} 
        disabled={submitting} 
        style={styles.btn}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.lg },
  title: { fontSize: 24, fontWeight: 'bold', textAlign: 'center' },
  subtitle: { textAlign: 'center', marginTop: 8, marginBottom: theme.spacing.xl, fontSize: 14 },
  errorText: { textAlign: 'center' },
  referenceConsentCard: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginTop: theme.spacing.lg,
  },
  consentTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  consentDescription: {
    fontSize: 12,
    lineHeight: 18,
  },
  btn: { marginTop: theme.spacing.xl },
});
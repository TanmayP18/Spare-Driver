import React, { useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  Animated,
} from 'react-native';
import { AppText as Text, AppTextInput as TextInput } from '../../components/AppText';
import { appAlert } from '../../utils/appDialog';
import { KeyboardAvoidingContainer, KeyboardAwareScrollView } from '../../components/KeyboardAwareScrollView';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Star, CheckSquare, ListPlus, Square, MessageSquareHeart } from 'lucide-react-native';
import { theme } from '../../theme';
import { PrimaryButton } from '../../components/PrimaryButton';
import { CollapsibleCard } from '../../components/CollapsibleCard';
import { AppCard } from '../../components/AppCard';
import { IconBadge } from '../../components/IconBadge';
import { ReviewService } from '../../services/reviewService';
import { ReferenceService } from '../../services/referenceService';
import { CustomerEtiquetteFlag, CustomerSkillEndorsementTag } from '../../types';
import { SKILL_ENDORSEMENT_TAGS } from '../../utils/driverSkillBadgesUtils';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { OptionChips } from '../../components/OptionChips';
import { createSubmitLock } from '../../utils/submitGuard';

/** One-tap phrases, saved as the start of the review text. */
const QUICK_FEEDBACK = ['on_time', 'safe_driving', 'polite', 'knows_roads'] as const;
type QuickFeedback = (typeof QUICK_FEEDBACK)[number];

const RATING_LABEL_KEYS = [
  'c5b_tapToRate',
  'c5b_ratingPoor',
  'c5b_ratingFair',
  'c5b_ratingGood',
  'c5b_ratingGreat',
  'c5b_ratingExcellent',
] as const;

const StarButton = ({
  index,
  filled,
  onPress,
  activeColor,
  inactiveColor,
  label,
}: {
  index: number;
  filled: boolean;
  onPress: (value: number) => void;
  activeColor: string;
  inactiveColor: string;
  label: string;
}) => {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scale, { toValue: 1.25, duration: 110, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
    onPress(index);
  };

  return (
    <Pressable
      onPress={handlePress}
      hitSlop={theme.hitSlop}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: filled }}
      style={styles.starHit}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Star
          size={40}
          color={filled ? activeColor : inactiveColor}
          fill={filled ? activeColor : 'transparent'}
          strokeWidth={1.75}
        />
      </Animated.View>
    </Pressable>
  );
};

export const WriteReview = ({ route, navigation }: any) => {
  const { booking } = route.params;
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [quickFeedback, setQuickFeedback] = useState<QuickFeedback[]>([]);
  const [agreeToReference, setAgreeToReference] = useState(false);
  const [skillTags, setSkillTags] = useState<CustomerSkillEndorsementTag[]>([]);
  const [smokingObserved, setSmokingObserved] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submitLock = useRef(createSubmitLock()).current;
  const [error, setError] = useState('');

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const handleSubmit = async () => {
    if (rating === 0) {
      setError(t('selectRatingError') || 'Please select a rating');
      return;
    }
    const reviewText = [quickFeedback.map((key) => t(`qf_${key}`)).join(', '), comment.trim()]
      .filter(Boolean)
      .join('. ');
    try {
      if (!submitLock.acquire()) return;
      setSubmitting(true);
      setError('');
      await ReviewService.submitReview(booking.id, rating, reviewText, agreeToReference, {
        skillTags,
        etiquetteFlags: smokingObserved ? (['smoking_or_tobacco'] as CustomerEtiquetteFlag[]) : [],
      });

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

      appAlert(t('success') || 'Success', t('reviewSubmittedSuccess') || 'Review submitted successfully!', [
        { text: t('ok') || 'OK', onPress: () => navigation.goBack() }
      ], { variant: 'success' });
    } catch (e: any) {
      setError(e.message || t('reviewSubmitError') || 'Failed to submit review.');
      submitLock.release();
      setSubmitting(false);
    }
  };

  const ConsentIcon = agreeToReference ? CheckSquare : Square;

  return (
    <KeyboardAvoidingContainer
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <KeyboardAwareScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <AppCard variant="elevated" padding="lg">
          <View style={styles.headerRow}>
            <IconBadge icon={MessageSquareHeart} tone="primary" size="lg" />
            <View style={styles.headerText}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>{t('writeReview')}</Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                {t('assignedDriver')}: {booking.driverSummary?.name || t('driverLabel')}
              </Text>
            </View>
          </View>

          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map((i) => (
              <StarButton
                key={i}
                index={i}
                filled={i <= rating}
                activeColor={colors.starActive}
                inactiveColor={colors.starInactive}
                label={`${i} / 5`}
                onPress={(val) => {
                  setRating(val);
                  setError('');
                }}
              />
            ))}
          </View>
          <Text
            style={[
              styles.ratingLabel,
              { color: rating > 0 ? colors.textPrimary : colors.textSecondary },
            ]}
          >
            {t(RATING_LABEL_KEYS[rating])}
          </Text>
          {error ? <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text> : null}
        </AppCard>

        <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>{t('qfTitle')}</Text>
        <OptionChips
          options={QUICK_FEEDBACK.map((key) => ({ key, label: t(`qf_${key}`) }))}
          selected={quickFeedback}
          onSelect={(key) =>
            setQuickFeedback((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]))
          }
        />
        <TextInput
          value={comment}
          onChangeText={setComment}
          placeholder={t('qfOneLine')}
          placeholderTextColor={colors.textMuted}
          maxLength={200}
          returnKeyType="done"
          style={[
            styles.input,
            {
              backgroundColor: colors.surfaceSunken,
              color: colors.textPrimary,
              borderColor: colors.borderSubtle,
            },
          ]}
          accessibilityLabel={t('qfOneLine')}
        />

        {/* OPTIONAL: skill endorsements, cabin etiquette and reference consent */}
        <CollapsibleCard title={t('wrMore')} icon={ListPlus} style={styles.moreCard} testID="review-more-feedback">
          <Text style={[styles.fieldLabel, { color: colors.textPrimary, marginTop: 0 }]}>
            {t('reviewSkillEndorseTitle')}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs, marginBottom: theme.spacing.sm }}>
            {SKILL_ENDORSEMENT_TAGS.map((tag) => {
              const active = skillTags.includes(tag);
              return (
                <Pressable
                  key={tag}
                  onPress={() =>
                    setSkillTags((prev) =>
                      prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]
                    )
                  }
                  style={{
                    paddingHorizontal: theme.spacing.sm,
                    paddingVertical: 6,
                    borderRadius: theme.radii.pill,
                    borderWidth: 1,
                    borderColor: active ? colors.success : colors.border,
                    backgroundColor: active ? colors.successSoft : colors.surfaceTinted,
                  }}
                >
                  <Text style={{ ...theme.typography.micro, fontWeight: '600', color: active ? colors.successSoftText : colors.textSecondary }}>
                    {t(`revSkillTag_${tag}`)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable
            onPress={() => setSmokingObserved((v) => !v)}
            style={{
              alignSelf: 'flex-start',
              paddingHorizontal: theme.spacing.sm,
              paddingVertical: 6,
              borderRadius: theme.radii.pill,
              borderWidth: 1,
              borderColor: smokingObserved ? colors.warning : colors.border,
              backgroundColor: smokingObserved ? colors.warningSoft : colors.surfaceTinted,
            }}
          >
            <Text style={{ ...theme.typography.micro, fontWeight: '600', color: smokingObserved ? colors.warningSoftText : colors.textSecondary }}>
              {t('revFlagSmokingObserved')}
            </Text>
          </Pressable>

          {/* PREVIOUS CUSTOMER REFERENCE CONSENT CARD */}
          <AppCard
            variant="outlined"
            padding="md"
            selected={agreeToReference}
            onPress={() => setAgreeToReference(!agreeToReference)}
            style={styles.consentCard}
            accessibilityLabel={t('agreeToReferenceTitle')}
          >
            <View style={styles.consentRow}>
              <ConsentIcon
                size={22}
                color={agreeToReference ? colors.primary : colors.textSecondary}
                strokeWidth={2}
              />
              <View style={styles.consentTextWrap}>
                <Text style={[styles.consentTitle, { color: colors.textPrimary }]}>
                  {t('agreeToReferenceTitle') || 'Act as a Previous Customer Reference'}
                </Text>
                <Text style={[styles.consentDescription, { color: colors.textSecondary }]}>
                  {t('agreeToReferenceDesc') || 'Allow this driver to showcase your rating and testimonial on their profile. Prospective customers can send in-app contact requests. Your phone number is NEVER shared.'}
                </Text>
              </View>
            </View>
          </AppCard>
        </CollapsibleCard>
      </KeyboardAwareScrollView>

      <View
        style={[
          styles.footer,
          {
            backgroundColor: colors.background,
            borderTopColor: colors.borderSubtle,
            paddingBottom: insets.bottom + theme.spacing.md,
          },
        ]}
      >
        <PrimaryButton
          title={submitting ? t('loading') : t('submitReview')}
          onPress={handleSubmit}
          disabled={submitting}
          loading={submitting}
          fullWidth
        />
      </View>
    </KeyboardAvoidingContainer>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md, paddingBottom: theme.spacing.xl },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  headerText: { flex: 1 },
  title: { ...theme.typography.heading },
  subtitle: { ...theme.typography.bodyMd, marginTop: theme.spacing.xxs },
  starsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: theme.spacing.lg,
    gap: theme.spacing.xs,
  },
  starHit: { padding: theme.spacing.xs },
  ratingLabel: { ...theme.typography.subheading, textAlign: 'center', marginTop: theme.spacing.sm },
  errorText: { ...theme.typography.small, textAlign: 'center', marginTop: theme.spacing.sm },
  fieldLabel: { ...theme.typography.label, marginTop: theme.spacing.lg, marginBottom: theme.spacing.sm },
  input: {
    ...theme.typography.bodyMd,
    minHeight: theme.minTouch,
    borderWidth: 1,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
  },
  moreCard: { marginTop: theme.spacing.md },
  consentCard: { marginTop: theme.spacing.lg },
  consentRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm },
  consentTextWrap: { flex: 1 },
  consentTitle: { ...theme.typography.label, marginBottom: theme.spacing.xxs },
  consentDescription: { ...theme.typography.small },
  footer: {
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});

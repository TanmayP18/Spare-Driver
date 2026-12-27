import React, { useEffect, useState } from 'react';
import { StyleSheet, Switch, TouchableOpacity, View } from 'react-native';
import { AppText as Text, AppTextInput as TextInput } from './AppText';
import { Info, ShieldAlert, Star } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import { CustomerCautionTag, CustomerPositiveTag } from '../types';
import {
  CUSTOMER_CAUTION_TAGS,
  CUSTOMER_POSITIVE_TAGS,
} from '../utils/twoWayReviewUtils';
import { BottomSheetModal } from './BottomSheetModal';
import { SheetScrollView } from './KeyboardAwareScrollView';
import { PrimaryButton } from './PrimaryButton';

const POSITIVE_LABEL_KEY: Record<CustomerPositiveTag, string> = {
  paid_on_time: 'custTag_paid_on_time',
  respectful: 'custTag_respectful',
  good_car_condition: 'custTag_good_car_condition',
  clear_schedule: 'custTag_clear_schedule',
};

const CAUTION_LABEL_KEY: Record<CustomerCautionTag, string> = {
  payment_dispute: 'custTag_payment_dispute',
  rude_behavior: 'custTag_rude_behavior',
  excessive_unpaid_wait: 'custTag_excessive_unpaid_wait',
  unsafe_car: 'custTag_unsafe_car',
};

export interface RateCustomerSubmission {
  rating: number;
  positiveTags: CustomerPositiveTag[];
  cautionTags: CustomerCautionTag[];
  privateAdminNote?: string;
  avoidCustomer: boolean;
}

interface RateCustomerModalProps {
  visible: boolean;
  onClose: () => void;
  customerName: string;
  submitting?: boolean;
  onSubmit: (payload: RateCustomerSubmission) => Promise<void> | void;
}

export const RateCustomerModal: React.FC<RateCustomerModalProps> = ({
  visible,
  onClose,
  customerName,
  submitting = false,
  onSubmit,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [rating, setRating] = useState(5);
  const [positiveTags, setPositiveTags] = useState<CustomerPositiveTag[]>([]);
  const [cautionTags, setCautionTags] = useState<CustomerCautionTag[]>([]);
  const [privateNote, setPrivateNote] = useState('');
  const [avoidCustomer, setAvoidCustomer] = useState(false);

  useEffect(() => {
    if (visible) {
      setRating(5);
      setPositiveTags([]);
      setCautionTags([]);
      setPrivateNote('');
      setAvoidCustomer(false);
    }
  }, [visible]);

  const togglePositive = (tag: CustomerPositiveTag) => {
    setPositiveTags((prev) =>
      prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]
    );
  };

  const toggleCaution = (tag: CustomerCautionTag) => {
    setCautionTags((prev) =>
      prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = async () => {
    if (submitting) return;
    await onSubmit({
      rating,
      positiveTags,
      cautionTags,
      ...(privateNote.trim() ? { privateAdminNote: privateNote.trim().slice(0, 500) } : {}),
      avoidCustomer: rating <= 2 ? avoidCustomer : false,
    });
  };

  return (
    <BottomSheetModal visible={visible} onClose={onClose} showClose testID="rate-customer-modal">
      <SheetScrollView>
        <Text style={[styles.title, { color: colors.textPrimary }]}>
          {t('rateCustModalTitle')}
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {t('rateCustModalSubtitle', { name: customerName })}
        </Text>

        {/* Star Selector */}
        <View style={styles.starsRow}>
          {[1, 2, 3, 4, 5].map((star) => {
            const active = star <= rating;
            return (
              <TouchableOpacity
                key={`cust-star-${star}`}
                testID={`rate-cust-star-${star}`}
                onPress={() => {
                  setRating(star);
                  if (star > 2) setAvoidCustomer(false);
                }}
                style={styles.starBtn}
                accessibilityRole="button"
                accessibilityLabel={t('s2StarsA11y', { count: star })}
              >
                <Star
                  size={34}
                  color={active ? colors.warning : colors.borderStrong}
                  fill={active ? colors.warning : 'transparent'}
                />
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Positive Quick Tags */}
        <Text style={[styles.sectionLabel, { color: colors.textPrimary }]}>
          {t('rateCustPositiveLabel')}
        </Text>
        <View style={styles.tagsWrap}>
          {CUSTOMER_POSITIVE_TAGS.map((tag) => {
            const active = positiveTags.includes(tag);
            return (
              <TouchableOpacity
                key={tag}
                testID={`cust-pos-tag-${tag}`}
                onPress={() => togglePositive(tag)}
                style={[
                  styles.tagChip,
                  {
                    backgroundColor: active ? colors.successSoft : colors.surfaceTinted,
                    borderColor: active ? colors.success : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tagText,
                    { color: active ? colors.successSoftText : colors.textSecondary },
                  ]}
                >
                  {t(POSITIVE_LABEL_KEY[tag])}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Caution Quick Tags */}
        <Text style={[styles.sectionLabel, { color: colors.textPrimary }]}>
          {t('rateCustCautionLabel')}
        </Text>
        <View style={styles.tagsWrap}>
          {CUSTOMER_CAUTION_TAGS.map((tag) => {
            const active = cautionTags.includes(tag);
            return (
              <TouchableOpacity
                key={tag}
                testID={`cust-caution-tag-${tag}`}
                onPress={() => toggleCaution(tag)}
                style={[
                  styles.tagChip,
                  {
                    backgroundColor: active ? colors.warningSoft : colors.surfaceTinted,
                    borderColor: active ? colors.warning : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tagText,
                    { color: active ? colors.warningSoftText : colors.textSecondary },
                  ]}
                >
                  {t(CAUTION_LABEL_KEY[tag])}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Silent Avoid Toggle (shown ONLY on 1–2 stars) */}
        {rating <= 2 && (
          <View
            style={[
              styles.avoidBox,
              { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
            ]}
          >
            <View style={styles.avoidTextCol}>
              <View style={styles.avoidHeader}>
                <ShieldAlert size={16} color={colors.dangerSoftText} />
                <Text style={[styles.avoidTitle, { color: colors.dangerSoftText }]}>
                  {t('rateCustAvoidToggleTitle')}
                </Text>
              </View>
              <Text style={[styles.avoidDesc, { color: colors.dangerSoftText }]}>
                {t('rateCustAvoidToggleDesc')}
              </Text>
            </View>
            <Switch
              testID="rate-cust-avoid-switch"
              value={avoidCustomer}
              onValueChange={setAvoidCustomer}
            />
          </View>
        )}

        {/* Private Admin-Only Note */}
        <Text style={[styles.sectionLabel, { color: colors.textPrimary }]}>
          {t('rateCustPrivateNoteLabel')}
        </Text>
        <TextInput
          testID="rate-cust-private-note"
          value={privateNote}
          onChangeText={(txt) => setPrivateNote(txt.slice(0, 500))}
          placeholder={t('rateCustPrivateNotePlaceholder')}
          placeholderTextColor={colors.textSecondary}
          multiline
          maxLength={500}
          style={[
            styles.noteInput,
            {
              color: colors.textPrimary,
              backgroundColor: colors.surfaceTinted,
              borderColor: colors.border,
            },
          ]}
        />

        <View style={styles.disclaimerRow}>
          <Info size={14} color={colors.textSecondary} />
          <Text style={[styles.disclaimerText, { color: colors.textSecondary }]}>
            {t('rateCustInformationalDisclaimer')}
          </Text>
        </View>

        <PrimaryButton
          title={t('rateCustSubmitBtn')}
          onPress={handleSubmit}
          loading={submitting}
          disabled={submitting}
          style={styles.submitBtn}
        />
      </SheetScrollView>
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create({
  title: { ...theme.typography.heading, marginBottom: 4 },
  subtitle: { ...theme.typography.small, marginBottom: theme.spacing.md },
  starsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  starBtn: { padding: theme.spacing.xs },
  sectionLabel: { ...theme.typography.small, fontWeight: '700', marginTop: theme.spacing.sm, marginBottom: 6 },
  tagsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs },
  tagChip: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 6,
    borderRadius: theme.radii.pill,
    borderWidth: 1,
  },
  tagText: { ...theme.typography.micro, fontWeight: '600' },
  avoidBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: theme.spacing.md,
  },
  avoidTextCol: { flex: 1 },
  avoidHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  avoidTitle: { ...theme.typography.small, fontWeight: '700', flexShrink: 1 },
  avoidDesc: { ...theme.typography.micro, marginTop: 2 },
  noteInput: {
    borderWidth: 1,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
    minHeight: 72,
    textAlignVertical: 'top',
    ...theme.typography.small,
  },
  disclaimerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: theme.spacing.md,
  },
  disclaimerText: { ...theme.typography.micro, flex: 1, lineHeight: 16 },
  submitBtn: { marginTop: theme.spacing.md, marginBottom: theme.spacing.sm },
});

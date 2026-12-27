import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { AppText as Text, AppTextInput as TextInput } from './AppText';
import { CarFront, ShieldCheck, User, Users } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import { BookingMode, CarDropDetails, GuardianDetails } from '../types';
import { MODE_NOTE_MAX_LENGTH } from '../utils/bookingModeUtils';
import { AppCard } from './AppCard';

interface BookingModeSelectorProps {
  mode: BookingMode;
  onModeChange: (mode: BookingMode) => void;
  guardianDetails: GuardianDetails;
  onGuardianChange: (next: GuardianDetails) => void;
  carDropDetails: CarDropDetails;
  onCarDropChange: (next: CarDropDetails) => void;
}

export const BookingModeSelector: React.FC<BookingModeSelectorProps> = ({
  mode,
  onModeChange,
  guardianDetails,
  onGuardianChange,
  carDropDetails,
  onCarDropChange,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const modes: { id: BookingMode; labelKey: string; Icon: typeof User }[] = [
    { id: 'self', labelKey: 'modeSelfLabel', Icon: User },
    { id: 'guardian', labelKey: 'modeGuardianLabel', Icon: Users },
    { id: 'car_drop', labelKey: 'modeCarDropLabel', Icon: CarFront },
  ];

  const renderSubPill = (active: boolean, label: string, onPress: () => void, testID: string) => (
    <TouchableOpacity
      testID={testID}
      onPress={onPress}
      style={[
        styles.subPill,
        {
          backgroundColor: active ? colors.primarySoft : colors.surfaceTinted,
          borderColor: active ? colors.primary : colors.border,
        },
      ]}
    >
      <Text
        style={[
          styles.subPillText,
          { color: active ? colors.primarySoftText : colors.textSecondary },
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <AppCard variant="elevated" padding="md" style={styles.card}>
      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
        {t('modeSelectorTitle')}
      </Text>
      <View style={styles.modeGrid}>
        {modes.map(({ id, labelKey, Icon }) => {
          const active = mode === id;
          return (
            <TouchableOpacity
              key={id}
              testID={`booking-mode-${id}`}
              onPress={() => onModeChange(id)}
              activeOpacity={0.85}
              style={[
                styles.modeOption,
                {
                  backgroundColor: active ? colors.primarySoft : colors.surfaceTinted,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Icon size={16} color={active ? colors.primarySoftText : colors.textSecondary} />
              <Text
                style={[
                  styles.modeLabel,
                  { color: active ? colors.primarySoftText : colors.textPrimary },
                ]}
              >
                {t(labelKey)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {mode === 'guardian' && (
        <View style={[styles.expandBox, { borderTopColor: colors.borderSubtle }]}>
          <Text style={[styles.hint, { color: colors.textSecondary }]}>
            {t('modeGuardianHint')}
          </Text>
          <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>
            {t('modePassengerNameLabel')}
          </Text>
          <TextInput
            testID="guardian-name-input"
            value={guardianDetails.passengerName}
            onChangeText={(txt) => onGuardianChange({ ...guardianDetails, passengerName: txt })}
            placeholder={t('modePassengerNamePlaceholder')}
            placeholderTextColor={colors.textSecondary}
            style={[
              styles.input,
              { color: colors.textPrimary, backgroundColor: colors.surfaceTinted, borderColor: colors.border },
            ]}
          />
          <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>
            {t('modePassengerPhoneLabel')}
          </Text>
          <TextInput
            testID="guardian-phone-input"
            value={guardianDetails.passengerPhone}
            onChangeText={(txt) =>
              onGuardianChange({ ...guardianDetails, passengerPhone: txt.replace(/[^\d+]/g, '').slice(0, 13) })
            }
            keyboardType="phone-pad"
            placeholder={t('modePhonePlaceholder')}
            placeholderTextColor={colors.textSecondary}
            style={[
              styles.input,
              { color: colors.textPrimary, backgroundColor: colors.surfaceTinted, borderColor: colors.border },
            ]}
          />
          <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>
            {t('modePickupNoteLabel')}
          </Text>
          <TextInput
            testID="guardian-note-input"
            value={guardianDetails.pickupNote || ''}
            onChangeText={(txt) =>
              onGuardianChange({ ...guardianDetails, pickupNote: txt.slice(0, MODE_NOTE_MAX_LENGTH) })
            }
            placeholder={t('modePickupNotePlaceholder')}
            placeholderTextColor={colors.textSecondary}
            maxLength={MODE_NOTE_MAX_LENGTH}
            style={[
              styles.input,
              { color: colors.textPrimary, backgroundColor: colors.surfaceTinted, borderColor: colors.border },
            ]}
          />
        </View>
      )}

      {mode === 'car_drop' && (
        <View style={[styles.expandBox, { borderTopColor: colors.borderSubtle }]}>
          <View style={[styles.verifiedBanner, { backgroundColor: colors.successSoft }]}>
            <ShieldCheck size={15} color={colors.successSoftText} />
            <Text style={[styles.verifiedBannerText, { color: colors.successSoftText }]}>
              {t('modeCarDropVerifiedBanner')}
            </Text>
          </View>

          <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>
            {t('modeSenderLabel')}
          </Text>
          <View style={styles.pillRow}>
            {renderSubPill(
              carDropDetails.senderType === 'self',
              t('modeSenderSelf'),
              () => onCarDropChange({ ...carDropDetails, senderType: 'self' }),
              'cardrop-sender-self'
            )}
            {renderSubPill(
              carDropDetails.senderType === 'other',
              t('modeSenderOther'),
              () => onCarDropChange({ ...carDropDetails, senderType: 'other' }),
              'cardrop-sender-other'
            )}
          </View>
          {carDropDetails.senderType === 'other' && (
            <>
              <TextInput
                value={carDropDetails.senderName || ''}
                onChangeText={(txt) => onCarDropChange({ ...carDropDetails, senderName: txt })}
                placeholder={t('modeSenderNamePlaceholder')}
                placeholderTextColor={colors.textSecondary}
                style={[
                  styles.input,
                  styles.mtXs,
                  { color: colors.textPrimary, backgroundColor: colors.surfaceTinted, borderColor: colors.border },
                ]}
              />
              <TextInput
                value={carDropDetails.senderPhone || ''}
                onChangeText={(txt) =>
                  onCarDropChange({ ...carDropDetails, senderPhone: txt.replace(/[^\d+]/g, '').slice(0, 13) })
                }
                keyboardType="phone-pad"
                placeholder={t('modePhonePlaceholder')}
                placeholderTextColor={colors.textSecondary}
                style={[
                  styles.input,
                  styles.mtXs,
                  { color: colors.textPrimary, backgroundColor: colors.surfaceTinted, borderColor: colors.border },
                ]}
              />
            </>
          )}

          <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>
            {t('modeDropHandoverLabel')}
          </Text>
          <View style={styles.pillRow}>
            {renderSubPill(
              carDropDetails.dropoffHandoverType === 'receiver',
              t('modeHandoverReceiver'),
              () => onCarDropChange({ ...carDropDetails, dropoffHandoverType: 'receiver' }),
              'cardrop-handover-receiver'
            )}
            {renderSubPill(
              carDropDetails.dropoffHandoverType === 'park_at_drop',
              t('modeHandoverPark'),
              () => onCarDropChange({ ...carDropDetails, dropoffHandoverType: 'park_at_drop' }),
              'cardrop-handover-park'
            )}
          </View>
          {carDropDetails.dropoffHandoverType === 'receiver' ? (
            <>
              <TextInput
                testID="cardrop-receiver-name"
                value={carDropDetails.receiverName || ''}
                onChangeText={(txt) => onCarDropChange({ ...carDropDetails, receiverName: txt })}
                placeholder={t('modeReceiverNamePlaceholder')}
                placeholderTextColor={colors.textSecondary}
                style={[
                  styles.input,
                  styles.mtXs,
                  { color: colors.textPrimary, backgroundColor: colors.surfaceTinted, borderColor: colors.border },
                ]}
              />
              <TextInput
                testID="cardrop-receiver-phone"
                value={carDropDetails.receiverPhone || ''}
                onChangeText={(txt) =>
                  onCarDropChange({ ...carDropDetails, receiverPhone: txt.replace(/[^\d+]/g, '').slice(0, 13) })
                }
                keyboardType="phone-pad"
                placeholder={t('modePhonePlaceholder')}
                placeholderTextColor={colors.textSecondary}
                style={[
                  styles.input,
                  styles.mtXs,
                  { color: colors.textPrimary, backgroundColor: colors.surfaceTinted, borderColor: colors.border },
                ]}
              />
            </>
          ) : (
            <TextInput
              testID="cardrop-parking-inst"
              value={carDropDetails.parkingInstructions || ''}
              onChangeText={(txt) =>
                onCarDropChange({ ...carDropDetails, parkingInstructions: txt.slice(0, MODE_NOTE_MAX_LENGTH) })
              }
              placeholder={t('modeParkingInstPlaceholder')}
              placeholderTextColor={colors.textSecondary}
              maxLength={MODE_NOTE_MAX_LENGTH}
              multiline
              style={[
                styles.input,
                styles.mtXs,
                { color: colors.textPrimary, backgroundColor: colors.surfaceTinted, borderColor: colors.border },
              ]}
            />
          )}

          <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>
            {t('modeReturnTravelLabel')}
          </Text>
          <View style={styles.pillRow}>
            {renderSubPill(
              carDropDetails.returnTravelAllowanceNote === t('modeReturnIncludedQuick'),
              t('modeReturnIncludedQuick'),
              () =>
                onCarDropChange({
                  ...carDropDetails,
                  returnTravelAllowanceNote: t('modeReturnIncludedQuick'),
                  returnAllowanceAmount: 0,
                }),
              'cardrop-return-included'
            )}
            {renderSubPill(
              carDropDetails.returnTravelAllowanceNote === t('modeReturnSeparateQuick'),
              t('modeReturnSeparateQuick'),
              () =>
                onCarDropChange({
                  ...carDropDetails,
                  returnTravelAllowanceNote: t('modeReturnSeparateQuick'),
                }),
              'cardrop-return-separate'
            )}
          </View>
          <TextInput
            value={carDropDetails.returnTravelAllowanceNote}
            onChangeText={(txt) =>
              onCarDropChange({ ...carDropDetails, returnTravelAllowanceNote: txt.slice(0, MODE_NOTE_MAX_LENGTH) })
            }
            placeholder={t('modeReturnNotePlaceholder')}
            placeholderTextColor={colors.textSecondary}
            maxLength={MODE_NOTE_MAX_LENGTH}
            style={[
              styles.input,
              styles.mtXs,
              { color: colors.textPrimary, backgroundColor: colors.surfaceTinted, borderColor: colors.border },
            ]}
          />
          <TextInput
            value={
              carDropDetails.returnAllowanceAmount && carDropDetails.returnAllowanceAmount > 0
                ? String(carDropDetails.returnAllowanceAmount)
                : ''
            }
            onChangeText={(txt) => {
              const clean = txt.replace(/[^\d]/g, '');
              onCarDropChange({
                ...carDropDetails,
                returnAllowanceAmount: clean ? Number(clean) : 0,
              });
            }}
            keyboardType="number-pad"
            placeholder={t('modeReturnAmtPlaceholder')}
            placeholderTextColor={colors.textSecondary}
            style={[
              styles.input,
              styles.mtXs,
              { color: colors.textPrimary, backgroundColor: colors.surfaceTinted, borderColor: colors.border },
            ]}
          />
        </View>
      )}
    </AppCard>
  );
};

const styles = StyleSheet.create({
  card: { marginBottom: theme.spacing.md },
  sectionTitle: { ...theme.typography.subheading, marginBottom: theme.spacing.xs },
  modeGrid: { gap: theme.spacing.xs },
  modeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    borderWidth: 1,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
  },
  modeLabel: { ...theme.typography.small, fontWeight: '600', flex: 1 },
  expandBox: {
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: theme.spacing.sm,
    paddingTop: theme.spacing.sm,
  },
  hint: { ...theme.typography.micro, marginBottom: theme.spacing.xs },
  fieldLabel: { ...theme.typography.small, fontWeight: '700', marginTop: theme.spacing.xs, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    ...theme.typography.small,
  },
  mtXs: { marginTop: 6 },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs },
  subPill: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 6,
    borderRadius: theme.radii.pill,
    borderWidth: 1,
  },
  subPillText: { ...theme.typography.micro, fontWeight: '600' },
  verifiedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
    marginBottom: theme.spacing.xs,
  },
  verifiedBannerText: { ...theme.typography.micro, fontWeight: '700', flex: 1 },
});

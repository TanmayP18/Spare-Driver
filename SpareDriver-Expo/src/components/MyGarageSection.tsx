import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { CarFront, Plus } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { UserPrivateService } from '../services/userPrivateService';
import { theme } from '../theme';
import { appAlert } from '../utils/appDialog';
import {
  GARAGE_FUEL_TYPES,
  GARAGE_VEHICLE_TYPES,
  MAX_DEFAULT_PICKUP_AREA_LENGTH,
  MAX_GARAGE_CAR_MODEL_LENGTH,
  MAX_SAVED_GARAGE_CARS,
  SavedGarageCar,
  formatIndianRegistrationNumber,
  removeGarageCar,
  setDefaultGarageCar,
  upsertGarageCar,
  validateGarageCar,
} from '../utils/customerTrustUtils';
import { AppCard } from './AppCard';
import { BottomSheetModal } from './BottomSheetModal';
import { EmptyState } from './EmptyState';
import { FormInput } from './FormInput';
import { IconBadge } from './IconBadge';
import { SheetScrollView } from './KeyboardAwareScrollView';
import { OptionChips } from './OptionChips';
import { PrimaryButton } from './PrimaryButton';

interface MyGarageSectionProps {
  uid: string;
  cars: SavedGarageCar[];
  onChange: (cars: SavedGarageCar[]) => void;
}

type GarageDraft = Omit<SavedGarageCar, 'isDefault' | 'defaultPickupArea'> & { defaultPickupArea: string };

const EMPTY_DRAFT: GarageDraft = {
  id: '',
  carModel: '',
  registrationNumber: '',
  fuelType: 'petrol',
  transmission: 'manual',
  vehicleType: 'hatchback',
  defaultPickupArea: '',
};

const newCarId = () => `car_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

/** Profile section where customers keep the cars they book drivers for. */
export const MyGarageSection: React.FC<MyGarageSectionProps> = ({ uid, cars, onChange }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [draft, setDraft] = useState<GarageDraft | null>(null);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const persist = async (next: SavedGarageCar[]): Promise<boolean> => {
    if (saving) return false;
    setSaving(true);
    try {
      await UserPrivateService.savePrivateGarage(uid, { savedCars: next });
      onChange(next);
      return true;
    } catch {
      appAlert(t('error'), t('garageSaveFailed'), undefined, { variant: 'danger' });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const openEditor = (car?: SavedGarageCar) => {
    setErrorKey(null);
    setDraft(car ? { ...car, defaultPickupArea: car.defaultPickupArea ?? '' } : EMPTY_DRAFT);
  };

  const patchDraft = (patch: Partial<GarageDraft>) => {
    setErrorKey(null);
    setDraft((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const handleSave = async () => {
    if (!draft) return;
    const check = validateGarageCar({
      ...draft,
      id: draft.id || newCarId(),
      isDefault: cars.some((c) => c.id === draft.id && c.isDefault),
    });
    if (!check.ok) {
      setErrorKey(check.errorKey);
      return;
    }
    const result = upsertGarageCar(cars, check.car);
    if (!result.ok) {
      setErrorKey(result.errorKey);
      return;
    }
    if (await persist(result.cars)) setDraft(null);
  };

  const confirmDelete = (car: SavedGarageCar) =>
    appAlert(
      t('garageDeleteTitle'),
      t('garageDeleteBody', { car: `${car.carModel} (${car.registrationNumber})` }),
      [
        { text: t('cancel'), style: 'cancel' },
        { text: t('garageDeleteBtn'), style: 'destructive', onPress: () => persist(removeGarageCar(cars, car.id)) },
      ],
      { variant: 'danger' },
    );

  const isPlateError = errorKey === 'garageErrPlate' || errorKey === 'garageErrDuplicate';
  const isFieldError = isPlateError || errorKey === 'garageErrModel' || errorKey === 'garageErrPickup';

  return (
    <>
      <AppCard variant="elevated" padding="md" testID="my-garage-section">
        {cars.length === 0 ? (
          <EmptyState
            icon={CarFront}
            title={t('s1GarageEmptyTitle')}
            body={t('s1GarageEmptyBody')}
            actionLabel={t('s1GarageEmptyCta')}
            onAction={() => openEditor()}
            style={styles.empty}
            testID="garage-empty"
          />
        ) : null}

        {cars.map((car, index) => (
          <View
            key={car.id}
            style={[styles.car, index > 0 && styles.carGap, { backgroundColor: colors.surfaceSunken }]}
          >
            <View style={styles.carTitleRow}>
              <IconBadge icon={CarFront} tone={car.isDefault ? 'success' : 'primary'} size="sm" />
              <Text style={[styles.carModel, { color: colors.textPrimary }]}>{car.carModel}</Text>
              {car.isDefault ? (
                <View style={[styles.pill, { backgroundColor: colors.successSoft }]}>
                  <Text style={[styles.pillText, { color: colors.successSoftText }]}>{t('garageDefaultPill')}</Text>
                </View>
              ) : null}
            </View>
            <Text style={[styles.plate, { color: colors.textPrimary }]}>{car.registrationNumber}</Text>
            <Text style={[styles.sub, { color: colors.textSecondary }]}>
              {[
                t(`garageType_${car.vehicleType}`),
                t(`garageFuel_${car.fuelType}`),
                t(car.transmission === 'automatic' ? 'autoTransmission' : 'manualTransmission'),
                car.defaultPickupArea,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
            <View style={styles.actions}>
              <PrimaryButton title={t('garageEditBtn')} variant="outline" size="sm" disabled={saving} onPress={() => openEditor(car)} />
              {car.isDefault ? null : (
                <PrimaryButton
                  title={t('garageSetDefaultBtn')}
                  variant="ghost"
                  size="sm"
                  disabled={saving}
                  onPress={() => persist(setDefaultGarageCar(cars, car.id))}
                />
              )}
              <PrimaryButton title={t('garageDeleteBtn')} variant="ghost" size="sm" disabled={saving} onPress={() => confirmDelete(car)} />
            </View>
          </View>
        ))}

        {cars.length === 0 ? null : cars.length < MAX_SAVED_GARAGE_CARS ? (
          <PrimaryButton
            title={t('garageAddBtn')}
            icon={Plus}
            variant="outline"
            size="sm"
            fullWidth
            disabled={saving}
            onPress={() => openEditor()}
            style={styles.addBtn}
            testID="garage-add-car"
          />
        ) : (
          <Text style={[styles.sub, styles.addBtn, { color: colors.textSecondary }]}>{t('garageErrFull')}</Text>
        )}
      </AppCard>

      <BottomSheetModal
        visible={draft !== null}
        onClose={() => setDraft(null)}
        title={t(draft?.id ? 'garageEditTitle' : 'garageAddBtn')}
      >
        {draft ? (
          <SheetScrollView>
            <FormInput
              label={t('garageModelLabel')}
              value={draft.carModel}
              onChangeText={(carModel) => patchDraft({ carModel })}
              maxLength={MAX_GARAGE_CAR_MODEL_LENGTH}
              autoCapitalize="words"
              error={errorKey === 'garageErrModel' ? t(errorKey) : undefined}
              testID="garage-model-input"
            />
            <FormInput
              label={t('carNumberLabel')}
              value={draft.registrationNumber}
              onChangeText={(registrationNumber) => patchDraft({ registrationNumber })}
              onEndEditing={() =>
                patchDraft({ registrationNumber: formatIndianRegistrationNumber(draft.registrationNumber) })
              }
              placeholder="MH 09 AB 1234"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={16}
              error={isPlateError && errorKey ? t(errorKey) : undefined}
              testID="garage-plate-input"
            />
            <OptionChips
              label={t('vehicleTypeLabel')}
              options={GARAGE_VEHICLE_TYPES.map((key) => ({ key, label: t(`garageType_${key}`) }))}
              selected={draft.vehicleType}
              onSelect={(vehicleType) => patchDraft({ vehicleType })}
            />
            <OptionChips
              label={t('transmissionLabel')}
              options={[
                { key: 'manual' as const, label: t('manualTransmission') },
                { key: 'automatic' as const, label: t('autoTransmission') },
              ]}
              selected={draft.transmission}
              onSelect={(transmission) => patchDraft({ transmission })}
            />
            <OptionChips
              label={t('garageFuelLabel')}
              options={GARAGE_FUEL_TYPES.map((key) => ({ key, label: t(`garageFuel_${key}`) }))}
              selected={draft.fuelType}
              onSelect={(fuelType) => patchDraft({ fuelType })}
            />
            <FormInput
              label={t('garagePickupLabel')}
              value={draft.defaultPickupArea}
              onChangeText={(defaultPickupArea) => patchDraft({ defaultPickupArea })}
              placeholder={t('dpPlaceholder')}
              maxLength={MAX_DEFAULT_PICKUP_AREA_LENGTH}
              error={errorKey === 'garageErrPickup' ? t(errorKey) : undefined}
            />
            {errorKey && !isFieldError ? (
              <Text style={[styles.error, { color: colors.danger }]}>{t(errorKey)}</Text>
            ) : null}
            <PrimaryButton
              title={t('save')}
              onPress={handleSave}
              loading={saving}
              disabled={saving}
              fullWidth
              testID="garage-save-car"
            />
          </SheetScrollView>
        ) : null}
      </BottomSheetModal>
    </>
  );
};

const styles = StyleSheet.create({
  empty: { paddingHorizontal: 0, paddingVertical: theme.spacing.md },
  sub: { ...theme.typography.small, marginTop: theme.spacing.xxs },
  car: { borderRadius: theme.radii.md, padding: theme.spacing.md },
  carGap: { marginTop: theme.spacing.md },
  carTitleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: theme.spacing.sm },
  carModel: { ...theme.typography.label, flexShrink: 1 },
  plate: { ...theme.typography.bodyMd, fontVariant: ['tabular-nums'], marginTop: theme.spacing.xxs },
  pill: { borderRadius: theme.radii.pill, paddingHorizontal: theme.spacing.sm, paddingVertical: 2 },
  pillText: { ...theme.typography.micro },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm, marginTop: theme.spacing.sm },
  addBtn: { marginTop: theme.spacing.md },
  error: { ...theme.typography.small, marginBottom: theme.spacing.sm },
});

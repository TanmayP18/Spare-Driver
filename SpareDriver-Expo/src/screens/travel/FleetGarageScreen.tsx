import React, { useCallback, useEffect, useState, useRef } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { getAuth } from '@react-native-firebase/auth';
import { Car, Pencil, Plus, Trash2 } from 'lucide-react-native';
import { AppCard } from '../../components/AppCard';
import { BottomSheetModal } from '../../components/BottomSheetModal';
import { FormInput } from '../../components/FormInput';
import { IconBadge } from '../../components/IconBadge';
import { SheetScrollView } from '../../components/KeyboardAwareScrollView';
import { OptionChips } from '../../components/OptionChips';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { TravelCompanyService } from '../../services/travelCompanyService';
import { theme } from '../../theme';
import { appAlert } from '../../utils/appDialog';
import { isActiveBooking } from '../../utils/bookingLifecycleUtils';
import {
  GARAGE_FUEL_TYPES,
  GARAGE_VEHICLE_TYPES,
  MAX_GARAGE_CAR_MODEL_LENGTH,
  formatIndianRegistrationNumber,
} from '../../utils/customerTrustUtils';
import { FleetVehicle, MAX_NICKNAME_LENGTH, formatFleetCar, validateFleetVehicle } from '../../utils/travelCompanyUtils';
import { createSubmitLock } from '../../utils/submitGuard';
import { EmptyState, LoadFailedState } from '../../components/EmptyState';
import { ScreenHero } from '../../components/ScreenHero';

const EMPTY: FleetVehicle = {
  id: '',
  carModel: '',
  registrationNumber: '',
  vehicleType: 'suv',
  transmission: 'manual',
  fuelType: 'diesel',
  nickname: '',
};

/** The company's cars, without a limit. Available while verification is still pending. */
export const FleetGarageScreen = ({ navigation }: any) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const uid = getAuth().currentUser?.uid ?? '';
  const [cars, setCars] = useState<FleetVehicle[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [draft, setDraft] = useState<FleetVehicle | null>(null);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const saveLock = useRef(createSubmitLock()).current;

  // Without the saved list a duplicate plate cannot be caught, so nothing is editable until it loads.
  const load = useCallback(async () => {
    setLoadFailed(false);
    try {
      setCars(await TravelCompanyService.listFleetVehicles(uid));
      setLoadFailed(false);
    } catch (e) {
      console.warn('Fleet garage not loaded:', e);
      setLoadFailed(true);
    }
  }, [uid]);

  useEffect(() => {
    load();
    return navigation.addListener('focus', load);
  }, [navigation, load]);

  const patch = (next: Partial<FleetVehicle>) => {
    setErrorKey(null);
    setDraft((prev) => (prev ? { ...prev, ...next } : prev));
  };

  const openEditor = (car?: FleetVehicle) => {
    setErrorKey(null);
    setDraft(car ? { nickname: '', ...car } : EMPTY);
  };

  const save = async () => {
    if (!draft || saving) return;
    const check = validateFleetVehicle(draft, cars ?? []);
    if (!check.ok) {
      setErrorKey(check.errorKey);
      return;
    }
    if (!saveLock.acquire()) return;
    setSaving(true);
    try {
      if (draft.id) await TravelCompanyService.updateFleetVehicle(uid, draft.id, check.vehicle);
      else await TravelCompanyService.addFleetVehicle(uid, check.vehicle);
      setDraft(null);
      await load();
    } catch {
      appAlert(t('error'), t('garageSaveFailed'), undefined, { variant: 'danger' });
    } finally {
      saveLock.release();
      setSaving(false);
    }
  };

  const remove = async (car: FleetVehicle) => {
    if (saving) return;
    if (!saveLock.acquire()) return;
    setSaving(true);
    try {
      const bookings = await TravelCompanyService.getCompanyBookings(uid);
      const onTrip = bookings.some(
        (b) => b.fleetVehicleId === car.id && isActiveBooking(b),
      );
      if (onTrip) {
        appAlert(t('fdCarBusy'), t('fgDeleteBusy'), undefined, { variant: 'warning' });
        return;
      }
      await TravelCompanyService.deleteFleetVehicle(uid, car.id);
      await load();
    } catch {
      appAlert(t('error'), t('garageSaveFailed'), undefined, { variant: 'danger' });
    } finally {
      saveLock.release();
      setSaving(false);
    }
  };

  const confirmDelete = (car: FleetVehicle) =>
    appAlert(
      t('garageDeleteTitle'),
      t('garageDeleteBody', { car: formatFleetCar(car) }),
      [
        { text: t('cancel'), style: 'cancel' },
        { text: t('garageDeleteBtn'), style: 'destructive', onPress: () => remove(car) },
      ],
      { variant: 'danger' },
    );

  if (!cars) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        {loadFailed ? (
          <LoadFailedState onRetry={load} />
        ) : (
          <ActivityIndicator size="large" color={colors.primary} />
        )}
      </View>
    );
  }

  const isPlateError = errorKey === 'garageErrPlate' || errorKey === 'garageErrDuplicate';

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <FlatList
        data={cars}
        keyExtractor={(car) => car.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.header}>
            <ScreenHero
              icon={Car}
              title={t('s2GarageHeroTitle')}
              subtitle={t('fgSub', { count: cars.length })}
              style={styles.hero}
              testID="garage-hero"
            />
            {cars.length > 0 ? (
              <PrimaryButton
                title={t('fgAddBtn')}
                icon={Plus}
                fullWidth
                disabled={saving}
                onPress={() => openEditor()}
                testID="fleet-add-car"
              />
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon={Car}
            title={t('s2GarageEmptyTitle')}
            body={t('s2GarageEmptyBody')}
            actionLabel={t('fgAddBtn')}
            actionIcon={Plus}
            onAction={() => openEditor()}
            testID="garage-empty"
          />
        }
        renderItem={({ item: car }) => (
          <AppCard variant="elevated" padding="md" style={styles.card}>
            <View style={styles.car}>
              <IconBadge icon={Car} tone="primary" size="md" />
              <View style={styles.flex}>
                <Text style={[styles.model, { color: colors.textPrimary }]}>
                  {[car.carModel, car.nickname].filter(Boolean).join(' · ')}
                </Text>
                <Text style={[styles.plate, theme.tabularNums, { color: colors.textPrimary }]}>{car.registrationNumber}</Text>
                <Text style={[styles.sub, { color: colors.textSecondary }]}>
                  {[
                    t(`garageType_${car.vehicleType}`),
                    t(`garageFuel_${car.fuelType}`),
                    t(car.transmission === 'automatic' ? 'autoTransmission' : 'manualTransmission'),
                  ].join(' · ')}
                </Text>
              </View>
            </View>
            <View style={styles.actions}>
              <PrimaryButton
                title={t('garageEditBtn')}
                icon={Pencil}
                variant="outline"
                size="sm"
                disabled={saving}
                onPress={() => openEditor(car)}
                style={styles.flex}
              />
              <PrimaryButton
                title={t('garageDeleteBtn')}
                icon={Trash2}
                variant="ghost"
                size="sm"
                disabled={saving}
                onPress={() => confirmDelete(car)}
                style={styles.flex}
              />
            </View>
          </AppCard>
        )}
      />

      <BottomSheetModal
        visible={draft !== null}
        onClose={() => setDraft(null)}
        title={t(draft?.id ? 'garageEditTitle' : 'fgAddBtn')}
      >
        {draft ? (
          <SheetScrollView>
            <FormInput
              label={t('garageModelLabel')}
              value={draft.carModel}
              onChangeText={(carModel) => patch({ carModel })}
              maxLength={MAX_GARAGE_CAR_MODEL_LENGTH}
              autoCapitalize="words"
              error={errorKey === 'garageErrModel' ? t(errorKey) : undefined}
            />
            <FormInput
              label={t('carNumberLabel')}
              value={draft.registrationNumber}
              onChangeText={(registrationNumber) => patch({ registrationNumber })}
              onEndEditing={() => patch({ registrationNumber: formatIndianRegistrationNumber(draft.registrationNumber) })}
              placeholder="MH 09 AB 1234"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={16}
              error={isPlateError && errorKey ? t(errorKey) : undefined}
            />
            <OptionChips
              label={t('vehicleTypeLabel')}
              options={GARAGE_VEHICLE_TYPES.map((key) => ({ key, label: t(`garageType_${key}`) }))}
              selected={draft.vehicleType}
              onSelect={(vehicleType) => patch({ vehicleType })}
            />
            <OptionChips
              label={t('transmissionLabel')}
              options={[
                { key: 'manual' as const, label: t('manualTransmission') },
                { key: 'automatic' as const, label: t('autoTransmission') },
              ]}
              selected={draft.transmission}
              onSelect={(transmission) => patch({ transmission })}
            />
            <OptionChips
              label={t('garageFuelLabel')}
              options={GARAGE_FUEL_TYPES.map((key) => ({ key, label: t(`garageFuel_${key}`) }))}
              selected={draft.fuelType}
              onSelect={(fuelType) => patch({ fuelType })}
            />
            <FormInput
              label={t('fgNicknameLabel')}
              value={draft.nickname}
              onChangeText={(nickname) => patch({ nickname })}
              placeholder={t('fgNicknamePlaceholder')}
              maxLength={MAX_NICKNAME_LENGTH}
            />
            {errorKey === 'garageErrOptions' ? (
              <Text style={[styles.error, { color: colors.danger }]}>{t(errorKey)}</Text>
            ) : null}
            <PrimaryButton title={t('save')} onPress={save} loading={saving} disabled={saving} fullWidth testID="fleet-save-car" />
          </SheetScrollView>
        ) : null}
      </BottomSheetModal>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: theme.spacing.md, paddingBottom: theme.spacing.xl },
  header: { gap: theme.spacing.md, marginBottom: theme.spacing.md },
  sub: { ...theme.typography.small },
  card: { marginBottom: theme.spacing.sm },
  model: { ...theme.typography.subheading },
  plate: { ...theme.typography.bodyMd, marginTop: theme.spacing.xxs },
  car: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  actions: { flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.sm },
  hero: { marginBottom: 0 },
  error: { ...theme.typography.small, marginBottom: theme.spacing.sm },
});

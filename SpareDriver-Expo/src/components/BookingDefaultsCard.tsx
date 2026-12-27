import React, { useEffect, useState } from 'react';
import { appAlert } from '../utils/appDialog';
import { useLanguage } from '../context/LanguageContext';
import { UserPrivateService } from '../services/userPrivateService';
import { MAX_DEFAULT_PICKUP_AREA_LENGTH } from '../utils/customerTrustUtils';
import { AppCard } from './AppCard';
import { FormInput } from './FormInput';
import { PrimaryButton } from './PrimaryButton';

interface BookingDefaultsCardProps {
  uid: string;
  defaultPickupArea: string;
  onSaved: (area: string) => void;
}

/** Saved pickup area, offered as a one-tap choice when booking. */
export const BookingDefaultsCard: React.FC<BookingDefaultsCardProps> = ({ uid, defaultPickupArea, onSaved }) => {
  const { t } = useLanguage();
  const [area, setArea] = useState(defaultPickupArea);
  const [saving, setSaving] = useState(false);

  useEffect(() => setArea(defaultPickupArea), [defaultPickupArea]);

  const clean = area.trim();
  const handleSave = async () => {
    setSaving(true);
    try {
      await UserPrivateService.savePrivateGarage(uid, { defaultPickupArea: clean });
      onSaved(clean);
      appAlert(t('success'), t('dpSaved'), undefined, { variant: 'success' });
    } catch {
      appAlert(t('error'), t('dpSaveFailed'), undefined, { variant: 'danger' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppCard variant="elevated" padding="md">
      <FormInput
        label={t('dpLabel')}
        value={area}
        onChangeText={setArea}
        placeholder={t('dpPlaceholder')}
        maxLength={MAX_DEFAULT_PICKUP_AREA_LENGTH}
        testID="default-pickup-input"
      />
      <PrimaryButton
        title={t('save')}
        variant="outline"
        size="sm"
        fullWidth
        loading={saving}
        disabled={saving || clean === defaultPickupArea}
        onPress={handleSave}
      />
    </AppCard>
  );
};

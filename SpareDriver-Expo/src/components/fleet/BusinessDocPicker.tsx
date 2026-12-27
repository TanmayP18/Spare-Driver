import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { AppText as Text } from '../AppText';
import { Camera, ShieldCheck } from 'lucide-react-native';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { theme } from '../../theme';
import { promptForHandoverDataUri } from '../../utils/handoverPhotoPicker';
import { BUSINESS_DOC_TYPES, BusinessDocType, MAX_BUSINESS_DOC_BYTES } from '../../utils/travelCompanyUtils';
import { OptionChips } from '../OptionChips';
import { PrimaryButton } from '../PrimaryButton';

interface BusinessDocPickerProps {
  docType: BusinessDocType | null;
  photoUri: string | null;
  onChangeType: (type: BusinessDocType) => void;
  onChangePhoto: (uri: string) => void;
}

/** One business proof (visiting card, Shop Act / Gumasta, or GST certificate). Never Aadhaar. */
export const BusinessDocPicker: React.FC<BusinessDocPickerProps> = ({
  docType,
  photoUri,
  onChangeType,
  onChangePhoto,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const pick = async () => {
    const uri = await promptForHandoverDataUri(t, MAX_BUSINESS_DOC_BYTES);
    if (uri) onChangePhoto(uri);
  };

  return (
    <View testID="business-doc-picker">
      <OptionChips
        label={t('tcDocLabel')}
        options={BUSINESS_DOC_TYPES.map((key) => ({ key, label: t(`tcDoc_${key}`) }))}
        selected={docType}
        onSelect={onChangeType}
      />
      <View style={[styles.notice, { backgroundColor: colors.infoSoft }]}>
        <ShieldCheck size={16} color={colors.infoSoftText} />
        <Text style={[styles.noticeText, { color: colors.infoSoftText }]}>
          {t('tcNoAadhaar')} {t('ctPrivacyNote')}
        </Text>
      </View>
      {photoUri ? (
        <Image
          source={{ uri: photoUri }}
          style={[styles.photo, { backgroundColor: colors.surfaceSunken }]}
          resizeMode="contain"
          accessibilityLabel={docType ? t(`tcDoc_${docType}`) : t('tcDocLabel')}
        />
      ) : null}
      <PrimaryButton
        title={t(photoUri ? 'ctChangePhoto' : 'ctAddPhoto')}
        icon={Camera}
        variant="outline"
        size="md"
        fullWidth
        onPress={pick}
        style={styles.btn}
        testID="business-doc-photo"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  notice: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
    marginBottom: theme.spacing.md,
  },
  noticeText: { ...theme.typography.small, flex: 1 },
  photo: { width: '100%', height: 200, borderRadius: theme.radii.md, marginBottom: theme.spacing.md },
  btn: { marginBottom: theme.spacing.md },
});

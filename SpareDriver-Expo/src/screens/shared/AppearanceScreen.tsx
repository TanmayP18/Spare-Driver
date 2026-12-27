import React from 'react';
import { AppearanceCustomizationCard } from '../../components/AppearanceCustomizationCard';
import { NotificationPermissionRow } from '../../components/NotificationPermissionRow';
import { SettingsPage } from '../../components/SettingsPage';

/** Theme, language, font, text size and alerts. The same screen opens from every role's hub. */
export const AppearanceScreen = () => (
  <SettingsPage>
    <AppearanceCustomizationCard>
      <NotificationPermissionRow />
    </AppearanceCustomizationCard>
  </SettingsPage>
);

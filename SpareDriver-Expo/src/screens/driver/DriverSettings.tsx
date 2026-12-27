import React from 'react';
import { DriverRateCardEditor } from '../../components/DriverRateCardEditor';
import { DriverSkillsEditor } from '../../components/DriverSkillsEditor';
import { LoadState, SettingsPage, useLoaded } from '../../components/SettingsPage';
import { DriverService } from '../../services/driverService';
import { DriverSummary } from '../../types';

const loadDriver = async (uid: string): Promise<DriverSummary | null> =>
  (await DriverService.getDriverById(uid)) ?? null;

/** The driver's own day rates, always at or above the Admin minimum. */
export const DriverRates = () => {
  const { data: driver, setData, failed, reload } = useLoaded(loadDriver);
  return (
    <SettingsPage>
      {driver ? <DriverRateCardEditor driver={driver} onSaved={setData} /> : <LoadState failed={failed} onRetry={reload} />}
    </SettingsPage>
  );
};

/** Drivetrain, route and etiquette badges. */
export const DriverSkills = () => {
  const { data: driver, setData, failed, reload } = useLoaded(loadDriver);
  return (
    <SettingsPage>
      {driver ? (
        <DriverSkillsEditor
          driverId={driver.id}
          initialProfile={driver.skillProfile}
          endorsedBadges={driver.endorsedBadges || []}
          nonSmokerAdminClearedAt={driver.nonSmokerAdminClearedAt}
          onSaved={(skillProfile) => setData((prev) => (prev ? { ...prev, skillProfile } : prev))}
        />
      ) : (
        <LoadState failed={failed} onRetry={reload} />
      )}
    </SettingsPage>
  );
};

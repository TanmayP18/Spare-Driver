import { useEffect, useState } from 'react';
import { getAuth } from '@react-native-firebase/auth';
import { TravelCompanyService } from '../services/travelCompanyService';
import type { TravelCompanyProfile } from '../utils/travelCompanyUtils';

/**
 * The signed-in travel company, live. `undefined` while loading, and `null` for Car Owners,
 * so shared booking screens keep their normal behaviour for them.
 */
export function useTravelCompany(): TravelCompanyProfile | null | undefined {
  const [company, setCompany] = useState<TravelCompanyProfile | null | undefined>(undefined);
  const uid = getAuth().currentUser?.uid;
  useEffect(() => {
    if (!uid) {
      setCompany(null);
      return undefined;
    }
    return TravelCompanyService.subscribeProfile(uid, setCompany);
  }, [uid]);
  return company;
}

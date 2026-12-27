import { useEffect, useState } from 'react';
import { getAuth } from '@react-native-firebase/auth';
import { RateCardService } from '../services/rateCardService';
import { StandardRateCard } from '../types';

/**
 * Platform rate card kept in sync with `system_settings/rate_card` through one document listener.
 * Starts from the cached card, and stays on it when offline or signed out.
 */
export function useLiveRateCard(): StandardRateCard {
  const [rateCard, setRateCard] = useState<StandardRateCard>(() => RateCardService.getCachedRateCard());
  // The sign-up form also uses this hook, and guests may not read system_settings.
  useEffect(() => (getAuth().currentUser ? RateCardService.subscribeRateCard(setRateCard) : undefined), []);
  return rateCard;
}

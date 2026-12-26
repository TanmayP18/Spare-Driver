import { useEffect, useState } from 'react';
import { RateCardService } from '../services/rateCardService';
import { StandardRateCard } from '../types';

/**
 * Platform rate card kept in sync with `system_settings/rate_card` through one document listener.
 * Starts from the cached card, and stays on it when offline or signed out.
 */
export function useLiveRateCard(): StandardRateCard {
  const [rateCard, setRateCard] = useState<StandardRateCard>(() => RateCardService.getCachedRateCard());
  useEffect(() => RateCardService.subscribeRateCard(setRateCard), []);
  return rateCard;
}

import { TripLocation } from '../types';
import { areaFromAddressComponents, isValidCoordinate } from '../utils/locationUtils';
import { withTimeout } from '../utils/async';

/**
 * Location search through Google Places API (New) web service: Autocomplete + Place Details.
 * Uses fetch only, requiring zero native dependencies.
 *
 * If no key is configured in EXPO_PUBLIC_GOOGLE_MAPS_API_KEY, every call throws PlacesError('not_configured')
 * and the UI gracefully falls back to manual entry.
 */

const AUTOCOMPLETE_URL = 'https://places.googleapis.com/v1/places:autocomplete';
const DETAILS_URL = 'https://places.googleapis.com/v1/places/';
const DETAILS_FIELD_MASK = 'id,formattedAddress,location,addressComponents,displayName';
export const PLACES_TIMEOUT_MS = 8000;
export const MIN_QUERY_LENGTH = 3;
const ANDROID_PACKAGE = 'com.sparedriver';

export type PlacesErrorCode = 'not_configured' | 'network' | 'denied' | 'quota' | 'invalid_response' | 'timeout';

export class PlacesError extends Error {
  code: PlacesErrorCode;
  constructor(code: PlacesErrorCode, message: string) {
    super(message);
    this.name = 'PlacesError';
    this.code = code;
  }
}

export interface PlaceSuggestion {
  placeId: string;
  primaryText: string;
  secondaryText: string;
}

function apiKey(): string | undefined {
  const key = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
  return key && key.trim() ? key.trim() : undefined;
}

function headers(key: string, extra: Record<string, string> = {}): Record<string, string> {
  const h: Record<string, string> = { 'X-Goog-Api-Key': key, ...extra };
  const certSha1 = process.env.EXPO_PUBLIC_ANDROID_CERT_SHA1 || '5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25';
  if (certSha1 && certSha1.trim()) {
    h['X-Android-Package'] = ANDROID_PACKAGE;
    h['X-Android-Cert'] = certSha1.trim().replace(/:/g, '').toUpperCase();
  }
  return h;
}

async function request(url: string, init: RequestInit): Promise<any> {
  let response: Response;
  try {
    response = await withTimeout(fetch(url, init), PLACES_TIMEOUT_MS, 'timeout', 'Location search timed out.');
  } catch (e: any) {
    if (e?.code === 'timeout') throw new PlacesError('timeout', 'Location search timed out.');
    throw new PlacesError('network', 'Location search is unavailable. Check your connection.');
  }
  if (!response.ok) {
    const errorBody = await response.text().catch(() => '');
    console.warn(`Places API HTTP ${response.status}:`, errorBody);
    if (response.status === 401 || response.status === 403) {
      throw new PlacesError('denied', 'Location search is not authorized for this app.');
    }
    if (response.status === 429) {
      throw new PlacesError('quota', 'Location search is temporarily unavailable.');
    }
    throw new PlacesError('invalid_response', `Location search failed (${response.status}).`);
  }
  try {
    return await response.json();
  } catch {
    throw new PlacesError('invalid_response', 'Location search returned an unreadable response.');
  }
}

export const PlacesService = {
  isConfigured: (): boolean => Boolean(apiKey()),

  newSessionToken: (): string =>
    'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = Math.floor(Math.random() * 16);
      return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
    }),

  autocomplete: async (input: string, sessionToken: string, languageCode = 'en'): Promise<PlaceSuggestion[]> => {
    const key = apiKey();
    if (!key) throw new PlacesError('not_configured', 'Location search is not configured.');
    const text = input.trim();
    if (text.length < MIN_QUERY_LENGTH) return [];

    const body = await request(AUTOCOMPLETE_URL, {
      method: 'POST',
      headers: headers(key, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({ input: text, sessionToken, includedRegionCodes: ['in'], languageCode }),
    });
    const suggestions: any[] = Array.isArray(body?.suggestions) ? body.suggestions : [];
    return suggestions
      .map((s) => s?.placePrediction)
      .filter((p) => p && typeof p.placeId === 'string')
      .map((p) => ({
        placeId: p.placeId,
        primaryText: p.structuredFormat?.mainText?.text || p.text?.text || '',
        secondaryText: p.structuredFormat?.secondaryText?.text || '',
      }));
  },

  getPlaceLocation: async (placeId: string, sessionToken: string, languageCode = 'en'): Promise<TripLocation> => {
    const key = apiKey();
    if (!key) throw new PlacesError('not_configured', 'Location search is not configured.');
    const url = `${DETAILS_URL}${encodeURIComponent(placeId)}?sessionToken=${encodeURIComponent(sessionToken)}&languageCode=${encodeURIComponent(languageCode)}`;
    const place = await request(url, { method: 'GET', headers: headers(key, { 'X-Goog-FieldMask': DETAILS_FIELD_MASK }) });

    const address = typeof place?.formattedAddress === 'string' ? place.formattedAddress.trim() : '';
    const area = areaFromAddressComponents(place?.addressComponents) || place?.displayName?.text || '';
    if (!address || !area) {
      throw new PlacesError('invalid_response', 'The selected place has no usable address.');
    }
    const loc: TripLocation = { address, area, placeId, source: 'places' };
    const lat = place?.location?.latitude;
    const lng = place?.location?.longitude;
    if (isValidCoordinate(lat, lng)) {
      loc.lat = lat;
      loc.lng = lng;
    }
    return loc;
  },
};

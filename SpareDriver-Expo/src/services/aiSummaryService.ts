import { doc, getFirestore, updateDoc } from '@react-native-firebase/firestore';
import { DriverSummary, Review } from '../types';

export const MIN_REVIEWS_FOR_SUMMARY = 3;
export const SUMMARY_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface DriverReviewSummaryResult {
  summary: string;
  source: 'gemini' | 'extractive';
  reviewCount: number;
  updatedAt: string;
  fromCache: boolean;
}

const POSITIVE_KEYWORDS: Array<{ token: string; label: string }> = [
  { token: 'punctual', label: 'punctual' },
  { token: 'on time', label: 'punctual' },
  { token: 'safe', label: 'safe driving' },
  { token: 'polite', label: 'polite' },
  { token: 'courteous', label: 'polite' },
  { token: 'smooth', label: 'smooth ride' },
  { token: 'calm', label: 'calm driving' },
  { token: 'clean', label: 'clean presentation' },
  { token: 'helpful', label: 'helpful' },
  { token: 'highway', label: 'highway-experienced' },
  { token: 'careful', label: 'careful driving' },
];

/**
 * Checks whether a driver's cached summary in Firestore is fresh (< 7 days old),
 * matches the current verified review count, and satisfies the Gemini source preference
 * when Gemini is configured.
 */
export function isSummaryCacheFresh(
  driver: Pick<
    DriverSummary,
    'aiReviewSummary' | 'aiReviewSummaryUpdatedAt' | 'aiReviewSummaryReviewCount' | 'aiReviewSummarySource'
  >,
  currentReviewCount: number,
  preferGemini: boolean = false,
  nowMs: number = Date.now()
): boolean {
  if (!driver.aiReviewSummary || !driver.aiReviewSummaryUpdatedAt) {
    return false;
  }
  if (preferGemini && driver.aiReviewSummarySource !== 'gemini') {
    return false;
  }
  if (driver.aiReviewSummaryReviewCount !== currentReviewCount) {
    return false;
  }
  const updatedMs = Date.parse(driver.aiReviewSummaryUpdatedAt);
  if (isNaN(updatedMs)) {
    return false;
  }
  const ageMs = nowMs - updatedMs;
  return ageMs >= 0 && ageMs < SUMMARY_CACHE_TTL_MS;
}

/**
 * Deterministic extractive fallback computed strictly from actual verified reviews.
 * Tagged as `source: 'extractive'` so UI presents "Verified Review Highlights" rather
 * than claiming an LLM generated the text.
 */
export function buildDeterministicReviewHighlights(reviews: Review[]): string {
  const count = reviews.length;
  if (count === 0) return '';

  const avg = reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / count;
  const positiveCount = reviews.filter((r) => (r.rating || 0) >= 4).length;
  const watchOutCount = reviews.filter((r) => (r.rating || 0) <= 2).length;

  const tagCounts = new Map<string, number>();
  for (const r of reviews) {
    const lower = (r.reviewText || '').toLowerCase();
    if (!lower) continue;
    for (const kw of POSITIVE_KEYWORDS) {
      if (lower.includes(kw.token)) {
        tagCounts.set(kw.label, (tagCounts.get(kw.label) || 0) + 1);
      }
    }
  }

  const topThemes = Array.from(tagCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([label]) => label);

  const parts: string[] = [
    `Across ${count} verified customer reviews, this driver holds a ${avg.toFixed(1)}/5 average (${positiveCount} positive${watchOutCount > 0 ? `, ${watchOutCount} critical` : ''}).`,
  ];

  if (topThemes.length > 0) {
    parts.push(`Recurring feedback highlights: ${topThemes.join(', ')}.`);
  } else {
    parts.push('Feedback reflects verified completed trips without recurring issues.');
  }

  return parts.join(' ');
}

/**
 * Verifies whether `EXPO_PUBLIC_GEMINI_API_KEY` is configured via static member access
 * compatible with Expo's Babel inline-env plugin.
 */
export function isGeminiSummaryConfigured(): boolean {
  return Boolean(process.env.EXPO_PUBLIC_GEMINI_API_KEY?.trim());
}

/**
 * Calls the Gemini REST API to summarize verified driver reviews into 2-3 neutral sentences.
 * Reads API key strictly from `process.env.EXPO_PUBLIC_GEMINI_API_KEY`.
 * Returns `null` safely if key is missing, network fails, or response is invalid.
 */
export async function generateGeminiReviewSummary(
  reviews: Review[],
  language: string = 'en'
): Promise<string | null> {
  const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY?.trim();
  if (!apiKey || reviews.length === 0) {
    return null;
  }

  const primaryModel = process.env.EXPO_PUBLIC_GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
  const candidateModels =
    primaryModel === 'gemini-3.5-flash-lite'
      ? ['gemini-3.5-flash-lite', 'gemini-flash-latest']
      : [primaryModel, 'gemini-3.5-flash-lite'];

  const targetLang =
    language === 'mr' ? 'Marathi' : language === 'hi' ? 'Hindi' : 'English';

  const snippets = reviews
    .slice(0, 20)
    .map((r, i) => `Review ${i + 1} (${r.rating}/5): ${(r.reviewText || 'No text provided').trim()}`)
    .join('\n');

  const prompt = [
    `Summarize the following verified customer reviews for a driver in 2 to 3 concise, neutral plain-text sentences in ${targetLang}.`,
    'Do not use bullet points, headings, or markdown formatting. Strictly use ONLY facts explicitly stated in the reviews below.',
    '',
    snippets,
  ].join('\n');

  for (const model of candidateModels) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    try {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : undefined;
      if (controller) {
        timeoutId = setTimeout(() => controller.abort(), 8000);
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 220,
          },
        }),
        ...(controller ? { signal: controller.signal as any } : {}),
      });

      if (!res || !res.ok) {
        console.warn(`Gemini summary request failed (${model}) with HTTP status:`, res ? res.status : 'no_response');
        if (res?.status === 404) {
          continue;
        }
        return null;
      }

      const data: any = await res.json();
      const text: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      const cleaned =
        typeof text === 'string'
          ? text
              .trim()
              .replace(/^```[\w-]*\s*|\s*```$/g, '')
              .replace(/^["']+|["']+$/g, '')
              .trim()
          : '';
      return cleaned.length > 0 ? cleaned.slice(0, 1200) : null;
    } catch (err: any) {
      console.warn(`Gemini summary request error (${model}):`, err?.name || err?.message || 'unknown_error');
      return null;
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  }
  return null;
}

/**
 * Returns a cached or freshly generated review summary for a driver.
 * - Returns `null` when fewer than MIN_REVIEWS_FOR_SUMMARY (3) reviews exist.
 * - Uses 7-day cached summary from `driver` when fresh and count matches
 *   (auto-upgrading `'extractive'` caches when Gemini is configured).
 * - Otherwise calls Gemini (when configured) or builds honest extractive highlights,
 *   best-effort caching the result back on `users/{driverId}`.
 */
export async function getOrRefreshDriverReviewSummary(
  driver: DriverSummary,
  reviews: Review[],
  language: string = 'en'
): Promise<DriverReviewSummaryResult | null> {
  if (!reviews || reviews.length < MIN_REVIEWS_FOR_SUMMARY) {
    return null;
  }

  if (isSummaryCacheFresh(driver, reviews.length, isGeminiSummaryConfigured())) {
    return {
      summary: driver.aiReviewSummary!,
      source: driver.aiReviewSummarySource || 'extractive',
      reviewCount: reviews.length,
      updatedAt: driver.aiReviewSummaryUpdatedAt!,
      fromCache: true,
    };
  }

  const geminiText = await generateGeminiReviewSummary(reviews, language);
  const summary = geminiText || buildDeterministicReviewHighlights(reviews);
  const source: 'gemini' | 'extractive' = geminiText ? 'gemini' : 'extractive';
  const updatedAt = new Date().toISOString();

  try {
    const db = getFirestore();
    await updateDoc(doc(db, 'users', driver.id), {
      aiReviewSummary: summary,
      aiReviewSummaryUpdatedAt: updatedAt,
      aiReviewSummaryReviewCount: reviews.length,
      aiReviewSummarySource: source,
    });
  } catch (cacheErr) {
    console.warn('Could not cache driver review summary:', cacheErr);
  }

  return {
    summary,
    source,
    reviewCount: reviews.length,
    updatedAt,
    fromCache: false,
  };
}

import { translations, TranslationKey } from '../src/i18n/translations';
import * as fs from 'fs';
import * as path from 'path';

describe('Translations & UI Quality Assurance', () => {
  // Without the joiner, phones draw a dotted circle inside words such as app and admin.
  test('Marathi words that start with the short a sound keep their joiner', () => {
    const broken = Object.entries(translations).filter(([, text]) => /\u0905\u0945/.test(text.mr));
    expect(broken.map(([key]) => key)).toEqual([]);
  });

  test('all defined keys have en, mr, and hi translations populated', () => {
    const keys = Object.keys(translations) as TranslationKey[];
    expect(keys.length).toBeGreaterThan(400);

    const missingEn: string[] = [];
    const missingMr: string[] = [];
    const missingHi: string[] = [];

    for (const key of keys) {
      const entry = translations[key];
      if (!entry.en || entry.en.trim() === '') missingEn.push(key);
      if (!entry.mr || entry.mr.trim() === '') missingMr.push(key);
      if (!entry.hi || entry.hi.trim() === '') missingHi.push(key);
    }

    expect(missingEn).toEqual([]);
    expect(missingMr).toEqual([]);
    expect(missingHi).toEqual([]);
  });

  test('critical trip start & completion dialog keys are present and human-readable', () => {
    const criticalKeys: TranslationKey[] = [
      'tripStartedTitle',
      'tripStartedMessage',
      'tripStartRequestedTitle',
      'tripStartRequestedMessage',
      'driverArrivedSentDesc',
      'completionRequestedTitle',
      'completionRequestedMessage',
      'completionSentDesc',
      'driverCompletedTitle',
      'driverCompletePrompt',
      'confirmTripCompleted',
      'driverHasArrivedTitle',
      'driverStartPrompt',
      'confirmAndStartTrip',
      'waitingCustomerConfirmation',
      'waitingCompletionConfirmation',
      'pickupLocation',
      'destinationLocation',
      'chatAndNegotiate',
      'respondToOffer',
      'status_driver_arrived',
      'status_safety_paused',
      'status_confirm_arrival',
      'reportSafetyConcernTitle',
      'safetyConcernPrompt',
      'haltStart',
      'safetyConcernReportedTitle',
      'safetyConcernReportedMessage',
    ];

    for (const key of criticalKeys) {
      expect(translations[key]).toBeDefined();
      expect(translations[key].en).not.toMatch(/^[a-z][a-zA-Z0-9_]*$/); // Must not be raw variable name
      expect(translations[key].mr.length).toBeGreaterThan(0);
      expect(translations[key].hi.length).toBeGreaterThan(0);
    }
  });

  test('humanizeKey transforms code identifiers to readable text', () => {
    function humanizeKey(rawKey: string): string {
      const spaced = rawKey
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/[_\-]+/g, ' ')
        .trim();
      if (!spaced) return rawKey;
      return spaced.charAt(0).toUpperCase() + spaced.slice(1);
    }

    expect(humanizeKey('tripStartedTitle')).toBe('Trip Started Title');
    expect(humanizeKey('safety_concern_prompt')).toBe('Safety concern prompt');
    expect(humanizeKey('driverArrivedSentDesc')).toBe('Driver Arrived Sent Desc');
  });

  test('no source file under src/ references a missing translation key', () => {
    const definedKeys = new Set(Object.keys(translations));
    const srcDir = path.join(__dirname, '..', 'src');
    const missingUsages: { file: string; key: string }[] = [];

    function scanDir(dir: string) {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          scanDir(fullPath);
        } else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx'))) {
          // Skip translation file itself
          if (entry.name === 'translations.ts') continue;

          const content = fs.readFileSync(fullPath, 'utf8');
          const tRegex = /\bt\(\s*['"]([a-zA-Z0-9_]+)['"]/g;
          let match;
          while ((match = tRegex.exec(content)) !== null) {
            const key = match[1];
            if (!definedKeys.has(key)) {
              missingUsages.push({ file: path.relative(srcDir, fullPath), key });
            }
          }
        }
      }
    }

    scanDir(srcDir);
    expect(missingUsages).toEqual([]);
  });

  test('parameter interpolation works correctly for approxKm', () => {
    const rawEn = translations.approxKm.en;
    expect(rawEn).toContain('{km}');
    const formatted = rawEn.replace('{km}', '14.2');
    expect(formatted).toBe('≈ 14.2 km (approx.)');
  });

  test('RegisterFormScreen rate-card keys exist in en, mr, and hi and interpolate the live food allowance', () => {
    const rateKeys: TranslationKey[] = [
      'platformStandardRatesApply',
      'platformStandardRatesSummary',
      'allDriversStandardRatesNote',
    ];
    for (const key of rateKeys) {
      expect(translations[key]).toBeDefined();
      expect(translations[key].en.trim().length).toBeGreaterThan(0);
      expect(translations[key].mr.trim().length).toBeGreaterThan(0);
      expect(translations[key].hi.trim().length).toBeGreaterThan(0);
    }
    expect(translations.platformStandardRatesSummary.en).toContain('{food}');
    expect(translations.platformStandardRatesSummary.mr).toContain('{food}');
    expect(translations.platformStandardRatesSummary.hi).toContain('{food}');
  });

  test('all translation entries have matching {param} placeholders across en, mr, and hi', () => {
    const keys = Object.keys(translations) as TranslationKey[];
    const extractPlaceholders = (text: string) =>
      Array.from(new Set(Array.from(text.matchAll(/\{(\w+)\}/g), (m) => m[1]))).sort();

    const mismatches: { key: string; en: string[]; mr: string[]; hi: string[] }[] = [];
    for (const key of keys) {
      const entry = translations[key];
      const enParams = extractPlaceholders(entry.en);
      const mrParams = extractPlaceholders(entry.mr);
      const hiParams = extractPlaceholders(entry.hi);
      if (
        JSON.stringify(enParams) !== JSON.stringify(mrParams) ||
        JSON.stringify(enParams) !== JSON.stringify(hiParams)
      ) {
        mismatches.push({ key, en: enParams, mr: mrParams, hi: hiParams });
      }
    }
    expect(mismatches).toEqual([]);
  });

  test('every t(key, { ... }) call passes all required placeholders defined by translations', () => {
    const srcDir = path.join(__dirname, '..', 'src');
    const mismatches: { file: string; key: string; missing: string[] }[] = [];

    function extractTopLevelObjectKeys(objLiteral: string): Set<string> {
      const result = new Set<string>();
      // Strip outer { }
      const inner = objLiteral.slice(1, -1);
      let depthParen = 0;
      let depthBrace = 0;
      let depthBracket = 0;
      let inQuote: string | null = null;
      let start = 0;

      const pushSegment = (segment: string) => {
        const trimmed = segment.trim();
        if (!trimmed) return;
        const colonMatch = /^([a-zA-Z0-9_]+)\s*:/.exec(trimmed);
        if (colonMatch) {
          result.add(colonMatch[1]);
          return;
        }
        const shorthandMatch = /^([a-zA-Z0-9_]+)$/.exec(trimmed);
        if (shorthandMatch) {
          result.add(shorthandMatch[1]);
        }
      };

      for (let i = 0; i < inner.length; i++) {
        const ch = inner[i];
        const prev = i > 0 ? inner[i - 1] : '';
        if (inQuote) {
          if (ch === inQuote && prev !== '\\') inQuote = null;
          continue;
        }
        if (ch === '\'' || ch === '"' || ch === '`') {
          inQuote = ch;
        } else if (ch === '(') {
          depthParen++;
        } else if (ch === ')') {
          depthParen = Math.max(0, depthParen - 1);
        } else if (ch === '{') {
          depthBrace++;
        } else if (ch === '}') {
          depthBrace = Math.max(0, depthBrace - 1);
        } else if (ch === '[') {
          depthBracket++;
        } else if (ch === ']') {
          depthBracket = Math.max(0, depthBracket - 1);
        } else if (ch === ',' && depthParen === 0 && depthBrace === 0 && depthBracket === 0) {
          pushSegment(inner.slice(start, i));
          start = i + 1;
        }
      }
      pushSegment(inner.slice(start));
      return result;
    }

    function checkFile(fullPath: string) {
      const content = fs.readFileSync(fullPath, 'utf8');
      const callRegex = /\bt\(\s*['"]([a-zA-Z0-9_]+)['"]\s*,\s*\{/g;
      let match;
      while ((match = callRegex.exec(content)) !== null) {
        const key = match[1] as TranslationKey;
        const entry = translations[key];
        if (!entry) continue;

        const openBraceIdx = match.index + match[0].length - 1;
        let depth = 0;
        let inQuote: string | null = null;
        let closeBraceIdx = -1;
        for (let i = openBraceIdx; i < content.length; i++) {
          const ch = content[i];
          const prev = i > 0 ? content[i - 1] : '';
          if (inQuote) {
            if (ch === inQuote && prev !== '\\') inQuote = null;
            continue;
          }
          if (ch === '\'' || ch === '"' || ch === '`') {
            inQuote = ch;
          } else if (ch === '{') {
            depth++;
          } else if (ch === '}') {
            depth--;
            if (depth === 0) {
              closeBraceIdx = i;
              break;
            }
          }
        }
        if (closeBraceIdx === -1) continue;

        const objLiteral = content.slice(openBraceIdx, closeBraceIdx + 1);
        const passedKeys = extractTopLevelObjectKeys(objLiteral);
        const requiredParams = Array.from(entry.en.matchAll(/\{(\w+)\}/g), (m) => m[1]);
        const missing = requiredParams.filter((p) => !passedKeys.has(p));
        if (missing.length > 0) {
          mismatches.push({
            file: path.relative(srcDir, fullPath),
            key,
            missing,
          });
        }
      }
    }

    function walk(dir: string) {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(fullPath);
        } else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx'))) {
          checkFile(fullPath);
        }
      }
    }

    walk(srcDir);
    expect(mismatches).toEqual([]);
  });

  test('zero Unicode replacement characters or broken ?500/?800 currency encoding in source files', () => {
    const rootDir = path.join(__dirname, '..');
    const srcDir = path.join(rootDir, 'src');
    const appFile = path.join(rootDir, 'App.tsx');
    const findings: string[] = [];

    const inspectFile = (filePath: string) => {
      const content = fs.readFileSync(filePath, 'utf8');
      if (content.includes('\uFFFD')) {
        findings.push(`${path.relative(rootDir, filePath)}: contains U+FFFD`);
      }
      if (/\?(?:200|500|800|900|1,?000)\b/.test(content)) {
        findings.push(`${path.relative(rootDir, filePath)}: contains broken ?currency`);
      }
    };

    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(fullPath);
        else if (entry.isFile() && /\.(ts|tsx|js)$/.test(entry.name)) inspectFile(fullPath);
      }
    };

    walk(srcDir);
    if (fs.existsSync(appFile)) inspectFile(appFile);
    expect(findings).toEqual([]);
  });

  test('zero SafeAreaView imports from react-native remain in src/ or App.tsx', () => {
    const rootDir = path.join(__dirname, '..');
    const srcDir = path.join(rootDir, 'src');
    const appFile = path.join(rootDir, 'App.tsx');
    const deprecatedImports: string[] = [];

    const inspectFile = (filePath: string) => {
      const content = fs.readFileSync(filePath, 'utf8');
      const importRegex = /import\s*\{[^}]*\bSafeAreaView\b[^}]*\}\s*from\s*['"]react-native['"]/s;
      if (importRegex.test(content)) {
        deprecatedImports.push(path.relative(rootDir, filePath));
      }
    };

    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(fullPath);
        else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) inspectFile(fullPath);
      }
    };

    walk(srcDir);
    if (fs.existsSync(appFile)) inspectFile(appFile);
    expect(deprecatedImports).toEqual([]);
  });
});

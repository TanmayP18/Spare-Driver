const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, '..', 'src');
const transPath = path.join(srcDir, 'i18n', 'translations.ts');

const transContent = fs.readFileSync(transPath, 'utf8');

// Match top-level keys inside export const translations = { ... }
const transKeyMatches = [...transContent.matchAll(/^\s{2}([a-zA-Z0-9_]+):\s*\{/gm)].map(m => m[1]);
const transKeys = new Set(transKeyMatches);
console.log('Total translation keys defined in translations.ts:', transKeys.size);

function getFiles(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(getFiles(file));
    } else if (file.endsWith('.ts') || file.endsWith('.tsx')) {
      results.push(file);
    }
  });
  return results;
}

const allFiles = getFiles(srcDir);
const usedKeys = new Map(); // key -> [files]
const keyUsages = [];
const notifKeys = new Map();

allFiles.forEach(file => {
  const content = fs.readFileSync(file, 'utf8');
  const rel = path.relative(path.join(__dirname, '..'), file);

  // Match t('key' or t("key"
  const matches = [...content.matchAll(/\bt\(\s*['"]([a-zA-Z0-9_]+)['"]/g)];
  matches.forEach(m => {
    const k = m[1];
    if (!usedKeys.has(k)) usedKeys.set(k, []);
    usedKeys.get(k).push(rel);
    keyUsages.push({ key: k, file: rel });
  });

  // Match titleKey / messageKey
  const nMatches = [...content.matchAll(/(?:titleKey|messageKey)\s*:\s*['"]([^'"]+)['"]/g)];
  nMatches.forEach(m => {
    const k = m[1];
    if (!notifKeys.has(k)) notifKeys.set(k, []);
    notifKeys.get(k).push(rel);
  });
});

console.log('Total unique keys used with t(...):', usedKeys.size);

const missingKeys = [];
for (const [k, files] of usedKeys.entries()) {
  if (!transKeys.has(k)) {
    missingKeys.push({ key: k, files: [...new Set(files)] });
  }
}

console.log('MISSING KEYS COUNT:', missingKeys.length);
console.log('MISSING KEYS:');
missingKeys.forEach(m => {
  console.log(`- ${m.key} (in ${m.files.join(', ')})`);
});

const missingNotif = [];
for (const [k, files] of notifKeys.entries()) {
  if (!transKeys.has(k)) {
    missingNotif.push({ key: k, files: [...new Set(files)] });
  }
}
console.log('\nMISSING NOTIF KEYS COUNT:', missingNotif.length);
missingNotif.forEach(m => {
  console.log(`- ${m.key} (in ${m.files.join(', ')})`);
});

// Check if any defined keys are missing en, mr, or hi by inspecting each key block properly
const lines = transContent.split('\n');
const incompleteKeys = [];
let currentKey = null;
let currentBlock = [];

lines.forEach((line) => {
  const keyMatch = line.match(/^\s{2}([a-zA-Z0-9_]+):\s*\{/);
  if (keyMatch) {
    if (currentKey) {
      const blockStr = currentBlock.join('\n');
      const hasEn = /en\s*:/.test(blockStr);
      const hasMr = /mr\s*:/.test(blockStr);
      const hasHi = /hi\s*:/.test(blockStr);
      if (!hasEn || !hasMr || !hasHi) {
        incompleteKeys.push({ key: currentKey, hasEn, hasMr, hasHi });
      }
    }
    currentKey = keyMatch[1];
    currentBlock = [line];
  } else if (currentKey) {
    currentBlock.push(line);
    if (/^\s{2}\},?/.test(line)) {
      const blockStr = currentBlock.join('\n');
      const hasEn = /en\s*:/.test(blockStr);
      const hasMr = /mr\s*:/.test(blockStr);
      const hasHi = /hi\s*:/.test(blockStr);
      if (!hasEn || !hasMr || !hasHi) {
        incompleteKeys.push({ key: currentKey, hasEn, hasMr, hasHi });
      }
      currentKey = null;
      currentBlock = [];
    }
  }
});

console.log('\nACTUAL INCOMPLETE ENTRIES IN translations.ts:', incompleteKeys.length);
incompleteKeys.forEach(e => {
  console.log(`- ${e.key}: en=${e.hasEn}, mr=${e.hasMr}, hi=${e.hasHi}`);
});




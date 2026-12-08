const fs = require('fs');
const path = require('path');

const rawArg = process.argv[2];
if (!rawArg) {
  console.error('Usage: npm run bump <version>   (e.g. npm run bump 1.4.2)');
  process.exit(1);
}

const nextVersion = rawArg.replace(/^v/i, '').trim();
if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(nextVersion)) {
  console.error(`Invalid semantic version: "${rawArg}". Expected format like 1.4.2 or 1.4.2-beta.1`);
  process.exit(1);
}

const baseCore = nextVersion.split('-')[0];
const assemblyVersion = `${baseCore}.0`;
const rootDir = path.join(__dirname, '..');

function updateFile(relPath, replacer) {
  const fullPath = path.join(rootDir, relPath);
  if (!fs.existsSync(fullPath)) {
    console.warn(`⚠️  Skipped missing file: ${relPath}`);
    return;
  }
  const original = fs.readFileSync(fullPath, 'utf-8');
  const updated = replacer(original);
  if (updated === original) {
    console.log(`•  Unchanged: ${relPath}`);
    return;
  }
  fs.writeFileSync(fullPath, updated, 'utf-8');
  console.log(`✅ Updated:   ${relPath}`);
}

// 1. package.json
updateFile('package.json', (content) =>
  content.replace(/("version"\s*:\s*")[^"]+(")/, `$1${nextVersion}$2`)
);

// 2. dalamud-plugin/EorzeaLootLedger.csproj
updateFile('dalamud-plugin/EorzeaLootLedger.csproj', (content) =>
  content
    .replace(/(<Version>)[^<]+(<\/Version>)/, `$1${nextVersion}$2`)
    .replace(/(<AssemblyVersion>)[^<]+(<\/AssemblyVersion>)/, `$1${assemblyVersion}$2`)
    .replace(/(<FileVersion>)[^<]+(<\/FileVersion>)/, `$1${assemblyVersion}$2`)
    .replace(
      /(<Description>Live Dalamud sync plugin for Eorzea Loot Ledger v)[^<]+(<\/Description>)/,
      `$1${nextVersion}$2`
    )
);

// 3. dalamud-plugin/EorzeaLootLedger.json
updateFile('dalamud-plugin/EorzeaLootLedger.json', (content) =>
  content
    .replace(/("AssemblyVersion"\s*:\s*")[^"]+(")/, `$1${assemblyVersion}$2`)
    .replace(
      /("Punchline"\s*:\s*"Live inventory sync relay for Eorzea Loot Ledger v)[^"]+(")/,
      `$1${nextVersion}$2`
    )
);

// 4. dalamud-plugin/PluginUI.cs
updateFile('dalamud-plugin/PluginUI.cs', (content) =>
  content.replace(
    /(Eorzea Loot Ledger Sync v)[^#"]+(###EorzeaLootLedgerStatusWindow)/,
    `$1${nextVersion}$2`
  )
);

// 5. dalamud-plugin/Plugin.cs
updateFile('dalamud-plugin/Plugin.cs', (content) =>
  content.replace(
    /(Assembly\.GetName\(\)\.Version\?\.ToString\(3\)\s*\?\?\s*")[^"]+(")/g,
    `$1${nextVersion}$2`
  )
);

// 6. src/services/updateService.ts
updateFile('src/services/updateService.ts', (content) =>
  content
    .replace(/(import\.meta\.env\?\.VITE_APP_VERSION[\s\S]*?:\s*')[^']+(')/, `$1${nextVersion}$2`)
    .replace(
      /(export const CURRENT_APP_VERSION\s*=\s*RAW_ENV_VERSION\.replace\([^)]+\)\.trim\(\)\s*\|\|\s*')[^']+(')/,
      `$1${nextVersion}$2`
    )
);

// 7. scripts/build-custom-installer.cjs
updateFile('scripts/build-custom-installer.cjs', (content) =>
  content.replace(/(pkg\.version\s*\|\|\s*')[^']+(')/, `$1${nextVersion}$2`)
);

// 8. index.html
updateFile('index.html', (content) =>
  content.replace(/(<title>Eorzea Loot Ledger v)[^<]+(<\/title>)/, `$1${nextVersion}$2`)
);

console.log(`\nVersion synchronized to v${nextVersion} (AssemblyVersion ${assemblyVersion}).`);

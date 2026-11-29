const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const rootDir = path.join(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf-8'));
const appVersion = String(pkg.version || '1.4.1').trim();
const releaseDir = path.join(rootDir, 'release');
const winUnpackedDir = path.join(releaseDir, 'win-unpacked');
const iconPath = path.join(rootDir, 'electron', 'icon.ico');
const installerFilename = `Eorzea-Loot-Ledger-SETUP-Installer-${appVersion}.exe`;
const installerOutPath = path.join(releaseDir, installerFilename);
const nsiOutPath = path.join(rootDir, 'build', 'custom-installer-sfx.nsi');

function toWinFourPartVersion(ver) {
  const clean = String(ver).split('-')[0].split('+')[0];
  const parts = clean
    .split('.')
    .map((n) => parseInt(n, 10))
    .filter((n) => !Number.isNaN(n) && n >= 0);
  while (parts.length < 4) parts.push(0);
  return parts.slice(0, 4).join('.');
}

function findFileRecursive(dir, targetName, maxDepth = 4) {
  if (!dir || !fs.existsSync(dir) || maxDepth < 0) return null;
  let entries = [];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return null;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isFile() && entry.name.toLowerCase() === targetName.toLowerCase()) {
      return full;
    }
  }
  for (const entry of entries) {
    if (entry.isDirectory()) {
      const found = findFileRecursive(path.join(dir, entry.name), targetName, maxDepth - 1);
      if (found) return found;
    }
  }
  return null;
}

function findMakensis() {
  if (process.env.MAKENSIS_PATH && fs.existsSync(process.env.MAKENSIS_PATH)) {
    return process.env.MAKENSIS_PATH;
  }

  const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
  const candidateRoots = [
    path.join(localAppData, 'electron-builder', 'Cache', 'nsis'),
    path.join(os.homedir(), '.cache', 'electron-builder', 'nsis'),
    'C:\\Program Files (x86)\\NSIS',
    'C:\\Program Files\\NSIS',
    '/usr/bin',
    '/usr/local/bin',
  ];

  const exeName = process.platform === 'win32' ? 'makensis.exe' : 'makensis';
  for (const root of candidateRoots) {
    const found = findFileRecursive(root, exeName, 4);
    if (found) return found;
  }

  try {
    const whichCmd = process.platform === 'win32' ? 'where' : 'which';
    const out = execFileSync(whichCmd, [exeName], { encoding: 'utf-8' }).trim();
    const first = out.split(/\r?\n/)[0]?.trim();
    if (first && fs.existsSync(first)) return first;
  } catch {}

  return null;
}

if (!fs.existsSync(winUnpackedDir)) {
  console.error(`❌ Unpacked Electron directory not found at ${winUnpackedDir}. Run electron-builder --win portable dir first.`);
  process.exit(1);
}

if (!fs.existsSync(iconPath)) {
  console.error(`❌ Installer icon not found at ${iconPath}. Run scripts/generate-installer-assets.cjs first.`);
  process.exit(1);
}

const makensisBin = findMakensis();
if (!makensisBin) {
  console.error('❌ Could not locate makensis executable in electron-builder NSIS cache or system PATH.');
  process.exit(1);
}

const nsisEscape = (p) => String(p).replace(/"/g, '$\\"');
const fourPartVersion = toWinFourPartVersion(appVersion);

const nsiScript = `; Headless SFX bootstrapper launching the borderless Electron Installer UI
Unicode True
Name "Eorzea Loot Ledger Setup"
OutFile "${nsisEscape(installerOutPath)}"
Icon "${nsisEscape(iconPath)}"
SilentInstall silent
RequestExecutionLevel user
SetCompressor /SOLID lzma
ShowInstDetails nevershow
AutoCloseWindow true

VIProductVersion "${fourPartVersion}"
VIAddVersionKey "ProductName" "Eorzea Loot Ledger"
VIAddVersionKey "CompanyName" "Stamoose"
VIAddVersionKey "FileDescription" "Eorzea Loot Ledger Setup"
VIAddVersionKey "FileVersion" "${appVersion}"
VIAddVersionKey "ProductVersion" "${appVersion}"

Section "Install"
  InitPluginsDir
  SetOutPath "$PLUGINSDIR\\app"
  File /r "${nsisEscape(winUnpackedDir)}\\*.*"
  ExecWait '"$PLUGINSDIR\\app\\Eorzea Loot Ledger.exe" --installer --installer-source="$PLUGINSDIR\\app"'
SectionEnd
`;

fs.mkdirSync(path.dirname(nsiOutPath), { recursive: true });
fs.writeFileSync(nsiOutPath, nsiScript, 'utf-8');

console.log(`Building custom borderless installer using makensis: ${makensisBin}`);
execFileSync(makensisBin, [nsiOutPath], { stdio: 'inherit' });

if (!fs.existsSync(installerOutPath)) {
  console.error(`❌ Expected installer output missing: ${installerOutPath}`);
  process.exit(1);
}

const fileBuffer = fs.readFileSync(installerOutPath);
const sha512 = crypto.createHash('sha512').update(fileBuffer).digest('base64');
const size = fileBuffer.length;

const latestYml = [
  `version: ${appVersion}`,
  'files:',
  `  - url: ${installerFilename}`,
  `    sha512: ${sha512}`,
  `    size: ${size}`,
  `path: ${installerFilename}`,
  `sha512: ${sha512}`,
  `releaseDate: '${new Date().toISOString()}'`,
  '',
].join('\n');

fs.writeFileSync(path.join(releaseDir, 'latest.yml'), latestYml, 'utf-8');

console.log(`✅ Built custom borderless installer: ${installerOutPath} (${(size / (1024 * 1024)).toFixed(2)} MB)`);
console.log(`✅ Updated ${path.join(releaseDir, 'latest.yml')}`);

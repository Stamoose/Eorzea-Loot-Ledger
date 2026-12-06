const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const rootDir = path.join(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf-8'));
const appVersion = String(pkg.version || '1.5.4').trim();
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

function findFileRecursive(dir, targetNames, maxDepth = 6) {
  if (!dir || !fs.existsSync(dir) || maxDepth < 0) return null;
  let entries = [];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return null;
  }
  const targetsLower = targetNames.map((n) => n.toLowerCase());
  for (const targetLower of targetsLower) {
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isFile() && entry.name.toLowerCase() === targetLower) {
        return full;
      }
    }
  }
  for (const entry of entries) {
    if (entry.isDirectory()) {
      const found = findFileRecursive(path.join(dir, entry.name), targetNames, maxDepth - 1);
      if (found) return found;
    }
  }
  return null;
}

async function resolveMakensis() {
  const checkedPaths = [];

  if (process.env.MAKENSIS_PATH) {
    checkedPaths.push(`ENV MAKENSIS_PATH: ${process.env.MAKENSIS_PATH}`);
    if (fs.existsSync(process.env.MAKENSIS_PATH)) {
      return { bin: process.env.MAKENSIS_PATH, env: {} };
    }
  }

  const exeNames = process.platform === 'win32' ? ['makensis.exe', 'makensis.cmd'] : ['makensis'];

  const explicitFiles = process.platform === 'win32'
    ? [
        'C:\\Program Files (x86)\\NSIS\\makensis.exe',
        'C:\\Program Files\\NSIS\\makensis.exe',
        'C:\\ProgramData\\chocolatey\\bin\\makensis.exe',
      ]
    : ['/usr/bin/makensis', '/usr/local/bin/makensis'];

  for (const candidate of explicitFiles) {
    checkedPaths.push(candidate);
    if (fs.existsSync(candidate)) {
      return { bin: candidate, env: {} };
    }
  }

  const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
  const candidateRoots = [
    path.join(localAppData, 'electron-builder', 'Cache'),
    path.join(os.homedir(), '.cache', 'electron-builder'),
    'C:\\ProgramData\\chocolatey\\lib\\nsis',
    'C:\\Program Files (x86)\\NSIS',
    'C:\\Program Files\\NSIS',
  ];

  for (const root of candidateRoots) {
    checkedPaths.push(`Recursive scan (${root})`);
    const found = findFileRecursive(root, exeNames, 6);
    if (found) {
      const nsisDir = path.basename(path.dirname(found)).toLowerCase() === 'bin'
        ? path.dirname(path.dirname(found))
        : undefined;
      return { bin: found, env: nsisDir ? { NSISDIR: nsisDir } : {} };
    }
  }

  try {
    const whichCmd = process.platform === 'win32' ? 'where' : 'which';
    checkedPaths.push(`PATH lookup (${whichCmd} makensis)`);
    const out = execFileSync(whichCmd, ['makensis'], { encoding: 'utf-8' }).trim();
    const first = out.split(/\r?\n/)[0]?.trim();
    if (first && fs.existsSync(first)) {
      return { bin: first, env: {} };
    }
  } catch {}

  // Fallback: use electron-builder's own app-builder-lib NSIS toolset downloader (extracts nsis-bundle-3.12 or nsis-3.0.4.1)
  const toolsetErrors = [];
  try {
    const winTools = require('app-builder-lib/out/toolsets/windows');
    if (typeof winTools.getMakeNsisPath === 'function') {
      for (const nsisVer of ['1.2.1', '0.0.0']) {
        try {
          checkedPaths.push(`app-builder-lib getMakeNsisPath('${nsisVer}')`);
          console.log(`Downloading/resolving official electron-builder NSIS bundle (${nsisVer})...`);
          const toolInfo = await winTools.getMakeNsisPath(nsisVer);
          if (toolInfo && toolInfo.path && fs.existsSync(toolInfo.path)) {
            return { bin: toolInfo.path, env: toolInfo.env || {} };
          }
        } catch (err) {
          toolsetErrors.push(`nsis@${nsisVer}: ${err?.message || err}`);
        }
      }
    }
  } catch (err) {
    toolsetErrors.push(`app-builder-lib load error: ${err?.message || err}`);
  }

  return { bin: null, checkedPaths, toolsetErrors };
}

async function main() {
  if (!fs.existsSync(winUnpackedDir)) {
    console.error(`❌ Unpacked Electron directory not found at ${winUnpackedDir}. Run electron-builder --win portable dir first.`);
    process.exit(1);
  }

  if (!fs.existsSync(iconPath)) {
    console.error(`❌ Installer icon not found at ${iconPath}. Run scripts/generate-installer-assets.cjs first.`);
    process.exit(1);
  }

  const resolved = await resolveMakensis();
  if (!resolved.bin) {
    console.error('❌ Could not locate or download makensis executable.');
    console.error('Checked paths:');
    for (const p of resolved.checkedPaths || []) {
      console.error(`  - ${p}`);
    }
    if (resolved.toolsetErrors && resolved.toolsetErrors.length > 0) {
      console.error('Toolset auto-download attempts:');
      for (const e of resolved.toolsetErrors) {
        console.error(`  - ${e}`);
      }
    }
    process.exit(1);
  }

  const nsisEscape = (p) => String(p).replace(/"/g, '$\\"');
  const fourPartVersion = toWinFourPartVersion(appVersion);
  const isCmd = resolved.bin.toLowerCase().endsWith('.cmd') || resolved.bin.toLowerCase().endsWith('.bat');
  const execEnv = {
    ...process.env,
    ...(resolved.env || {}),
  };

  // 1. Build lightweight branded Uninstall Eorzea Loot Ledger.exe inside win-unpacked
  const uninstallerExePath = path.join(winUnpackedDir, 'Uninstall Eorzea Loot Ledger.exe');
  const uninstallerNsiPath = path.join(rootDir, 'build', 'custom-uninstaller-stub.nsi');
  const uninstallerNsiScript = `; Branded uninstaller launcher invoking custom borderless Electron Uninstaller UI
Unicode True
Name "Uninstall Eorzea Loot Ledger"
OutFile "${nsisEscape(uninstallerExePath)}"
Icon "${nsisEscape(iconPath)}"
SilentInstall silent
RequestExecutionLevel user
ShowInstDetails nevershow
AutoCloseWindow true

VIProductVersion "${fourPartVersion}"
VIAddVersionKey "ProductName" "Eorzea Loot Ledger"
VIAddVersionKey "CompanyName" "Stamoose"
VIAddVersionKey "FileDescription" "Uninstall Eorzea Loot Ledger"
VIAddVersionKey "FileVersion" "${appVersion}"
VIAddVersionKey "ProductVersion" "${appVersion}"

Section "Main"
  SetOutPath "$TEMP"
  nsExec::ExecToLog 'taskkill /F /IM "Eorzea Loot Ledger.exe" /T'
  Sleep 350
  InitPluginsDir
  CreateDirectory "$PLUGINSDIR\\uninst"
  CopyFiles /SILENT "$EXEDIR\\*.*" "$PLUGINSDIR\\uninst"
  SetOutPath "$TEMP"
  Exec '"$PLUGINSDIR\\uninst\\Eorzea Loot Ledger.exe" --uninstall --install-dir="$EXEDIR"'
SectionEnd
`;

  fs.mkdirSync(path.dirname(nsiOutPath), { recursive: true });
  fs.writeFileSync(uninstallerNsiPath, uninstallerNsiScript, 'utf-8');
  console.log(`Building branded uninstaller launcher using makensis: ${resolved.bin}`);
  execFileSync(resolved.bin, [uninstallerNsiPath], {
    stdio: 'inherit',
    shell: isCmd,
    env: execEnv,
  });

  // 2. Build headless SFX bootstrapper launching the custom borderless Electron Installer UI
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

  fs.writeFileSync(nsiOutPath, nsiScript, 'utf-8');

  console.log(`Building custom borderless installer using makensis: ${resolved.bin}`);
  execFileSync(resolved.bin, [nsiOutPath], {
    stdio: 'inherit',
    shell: isCmd,
    env: execEnv,
  });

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
}

main().catch((err) => {
  console.error('❌ Failed to build custom borderless installer:', err);
  process.exit(1);
});

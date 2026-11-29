import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronRight,
  FolderOpen,
  Minus,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  User,
  Users,
  X,
  AlertTriangle,
} from 'lucide-react';
import { CURRENT_APP_VERSION } from '../services/updateService';

type InstallerStep = 'configure' | 'installing' | 'complete';
type InstallScope = 'current_user' | 'all_users';

interface ProgressState {
  percent: number;
  stage: string;
  detail: string;
}

const DEFAULT_CURRENT_USER_DIR = '%LocalAppData%\\Programs\\Eorzea Loot Ledger';
const DEFAULT_ALL_USERS_DIR = '%ProgramFiles%\\Eorzea Loot Ledger';

export const InstallerWizard: React.FC = () => {
  const [step, setStep] = useState<InstallerStep>('configure');
  const [appVersion, setAppVersion] = useState<string>(CURRENT_APP_VERSION);
  const [scope, setScope] = useState<InstallScope>('current_user');
  const [currentUserDir, setCurrentUserDir] = useState<string>(DEFAULT_CURRENT_USER_DIR);
  const [allUsersDir, setAllUsersDir] = useState<string>(DEFAULT_ALL_USERS_DIR);
  const [customDir, setCustomDir] = useState<string>('');
  const [createDesktopShortcut, setCreateDesktopShortcut] = useState<boolean>(true);
  const [launchOnStartup, setLaunchOnStartup] = useState<boolean>(false);

  const [progress, setProgress] = useState<ProgressState>({
    percent: 0,
    stage: 'Preparing installation environment...',
    detail: '',
  });
  const [installError, setInstallError] = useState<string | null>(null);
  const [installedExePath, setInstalledExePath] = useState<string>('');
  const [installedDirPath, setInstalledDirPath] = useState<string>('');
  const [isLaunching, setIsLaunching] = useState<boolean>(false);
  const [autoElevatedHint, setAutoElevatedHint] = useState<boolean>(false);

  const effectiveInstallDir = useMemo(() => {
    if (customDir.trim()) return customDir.trim();
    return scope === 'all_users' ? allUsersDir : currentUserDir;
  }, [customDir, scope, allUsersDir, currentUserDir]);

  useEffect(() => {
    let active = true;
    const api = window.electronAPI;
    if (api?.getInstallerInfo) {
      api
        .getInstallerInfo()
        .then((info) => {
          if (!active || !info) return;
          if (info.appVersion) setAppVersion(info.appVersion);
          if (info.currentUserDir) setCurrentUserDir(info.currentUserDir);
          if (info.allUsersDir) setAllUsersDir(info.allUsersDir);
        })
        .catch(() => {});
    } else if (api?.getVersion) {
      api
        .getVersion()
        .then((ver) => {
          if (active && ver) setAppVersion(ver);
        })
        .catch(() => {});
    }

    const unsubscribe = api?.onInstallerProgress?.((payload) => {
      if (!active || !payload) return;
      setProgress({
        percent: Math.max(0, Math.min(100, Number(payload.percent) || 0)),
        stage: payload.stage || 'Installing...',
        detail: payload.detail || '',
      });
    });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  const handleMinimize = useCallback(() => {
    window.electronAPI?.minimizeWindow?.();
  }, []);

  const handleClose = useCallback(() => {
    if (step === 'installing' && !installError) return;
    if (window.electronAPI?.closeWindow) {
      window.electronAPI.closeWindow();
    } else {
      window.close();
    }
  }, [step, installError]);

  const handleSelectScope = useCallback((nextScope: InstallScope) => {
    setScope(nextScope);
    setCustomDir('');
    setAutoElevatedHint(false);
  }, []);

  const handleBrowseFolder = useCallback(async () => {
    const api = window.electronAPI;
    if (!api?.selectInstallDir) return;
    const res = await api.selectInstallDir(effectiveInstallDir);
    if (res && !res.canceled && res.dir) {
      setCustomDir(res.dir);
      const isProtectedPath =
        Boolean(res.isProtected) ||
        /\\(program files( \(x86\))?|programdata|windows)(\\|$)/i.test(res.dir);
      if (isProtectedPath) {
        setScope('all_users');
        setAutoElevatedHint(true);
      } else {
        setAutoElevatedHint(false);
      }
    }
  }, [effectiveInstallDir]);

  const handleStartInstall = useCallback(async () => {
    setInstallError(null);
    setStep('installing');
    setProgress({
      percent: 4,
      stage: 'Preparing installation environment...',
      detail: effectiveInstallDir,
    });

    const api = window.electronAPI;
    if (api?.runInstaller) {
      try {
        const result = await api.runInstaller({
          scope,
          installDir: effectiveInstallDir,
          createDesktopShortcut,
          launchOnStartup,
        });

        if (result?.success) {
          setInstalledDirPath(result.installDir || effectiveInstallDir);
          setInstalledExePath(result.exePath || '');
          setProgress({
            percent: 100,
            stage: 'Installation complete',
            detail: result.installDir || effectiveInstallDir,
          });
          setStep('complete');
        } else {
          setInstallError(result?.error || 'Installation could not be completed.');
        }
      } catch (err) {
        setInstallError(err instanceof Error ? err.message : 'Unexpected installation error.');
      }
      return;
    }

    // Browser preview fallback when viewing ?mode=installer outside Electron
    const previewStages: ProgressState[] = [
      { percent: 22, stage: 'Extracting core modules...', detail: 'resources/app.asar' },
      { percent: 54, stage: 'Extracting core modules...', detail: 'resources/dalamud-plugin/EorzeaLootLedger.dll' },
      { percent: 78, stage: 'Writing uninstaller...', detail: 'Registering Windows Uninstall metadata' },
      {
        percent: 93,
        stage: 'Registering shortcuts...',
        detail: createDesktopShortcut ? 'Start Menu & Desktop shortcuts' : 'Start Menu shortcut',
      },
      { percent: 100, stage: 'Installation complete', detail: effectiveInstallDir },
    ];
    for (const s of previewStages) {
      await new Promise((r) => setTimeout(r, 340));
      setProgress(s);
    }
    setInstalledDirPath(effectiveInstallDir);
    setStep('complete');
  }, [scope, effectiveInstallDir, createDesktopShortcut, launchOnStartup]);

  const handleLaunchApp = useCallback(async () => {
    if (isLaunching) return;
    setIsLaunching(true);
    if (window.electronAPI?.launchInstalledApp && installedExePath) {
      await window.electronAPI.launchInstalledApp(installedExePath);
    } else if (window.electronAPI?.closeWindow) {
      window.electronAPI.closeWindow();
    }
  }, [installedExePath, isLaunching]);

  return (
    <div className="w-screen h-screen overflow-hidden bg-[#0c1118] text-slate-100 flex flex-col relative select-none border border-amber-500/25 shadow-[inset_0_0_40px_rgba(6,182,212,0.06)]">
      {/* Atmospheric Radial Glows & Pure Vector Astrolabe Backdrop */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-24 -left-20 w-80 h-80 rounded-full bg-cyan-500/[0.08] blur-3xl" />
        <div className="absolute -bottom-24 -right-16 w-96 h-96 rounded-full bg-amber-500/[0.08] blur-3xl" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/50 to-transparent" />

        <svg
          viewBox="0 0 680 460"
          className="w-full h-full block"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="installerAstrolabeGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.22" />
              <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.18" />
            </linearGradient>
          </defs>

          {/* Outer Astrolabe Rings centered behind the wizard */}
          <g transform="translate(340, 240)">
            <circle r="275" fill="none" stroke="url(#installerAstrolabeGold)" strokeWidth="1" strokeDasharray="3 7" />
            <circle r="215" fill="none" stroke="#38bdf8" strokeOpacity="0.08" strokeWidth="1" />
            <circle r="165" fill="none" stroke="#f59e0b" strokeOpacity="0.09" strokeWidth="0.9" strokeDasharray="8 5" />
            <circle r="110" fill="none" stroke="#38bdf8" strokeOpacity="0.06" strokeWidth="0.8" />

            {/* Subtle diagonal & cardinal sightlines */}
            <line x1="-340" y1="0" x2="340" y2="0" stroke="#38bdf8" strokeOpacity="0.05" strokeWidth="0.75" />
            <line x1="0" y1="-240" x2="0" y2="240" stroke="#38bdf8" strokeOpacity="0.05" strokeWidth="0.75" />
            <line x1="-220" y1="-220" x2="220" y2="220" stroke="#f59e0b" strokeOpacity="0.045" strokeWidth="0.7" />
            <line x1="220" y1="-220" x2="-220" y2="220" stroke="#f59e0b" strokeOpacity="0.045" strokeWidth="0.7" />

            {/* Cardinal diamond nodes */}
            <polygon points="0,-220 4,-215 0,-210 -4,-215" fill="#f59e0b" fillOpacity="0.24" />
            <polygon points="0,210 4,215 0,220 -4,215" fill="#f59e0b" fillOpacity="0.24" />
            <polygon points="-220,0 -215,-4 -210,0 -215,4" fill="#38bdf8" fillOpacity="0.22" />
            <polygon points="210,0 215,-4 220,0 215,4" fill="#38bdf8" fillOpacity="0.22" />

            {/* Sparse star / aether motes */}
            <circle cx="-250" cy="-130" r="1.2" fill="#38bdf8" fillOpacity="0.25" />
            <circle cx="245" cy="-120" r="1.3" fill="#f59e0b" fillOpacity="0.28" />
            <circle cx="-235" cy="145" r="1.1" fill="#f59e0b" fillOpacity="0.22" />
            <circle cx="260" cy="135" r="1.2" fill="#38bdf8" fillOpacity="0.24" />
          </g>
        </svg>
      </div>

      {/* Custom Borderless Draggable Header Bar */}
      <header
        className="relative z-20 flex items-center justify-between h-14 pl-5 pr-0 border-b border-slate-800/80 bg-[#080c12]/90 backdrop-blur-md app-drag-region"
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#C9A227] via-[#06B6D4] to-[#E5C358] p-[1.5px] shadow-[0_0_16px_rgba(6,182,212,0.28)] flex items-center justify-center flex-shrink-0">
            <div className="w-full h-full bg-[#07090E] rounded-[9px] flex items-center justify-center relative overflow-hidden">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(34,211,238,0.22)_0%,transparent_72%)]" />
              <svg viewBox="0 0 32 32" fill="none" className="w-5 h-5 relative z-10" aria-hidden="true">
                <defs>
                  <linearGradient id="setupGoldRing" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#E5C358" />
                    <stop offset="50%" stopColor="#C9A227" />
                    <stop offset="100%" stopColor="#FDE68A" />
                  </linearGradient>
                  <linearGradient id="setupAetherMain" x1="16" y1="3" x2="16" y2="29" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#CFFAFE" />
                    <stop offset="45%" stopColor="#22D3EE" />
                    <stop offset="100%" stopColor="#0891B2" />
                  </linearGradient>
                  <linearGradient id="setupAetherDark" x1="16" y1="6" x2="22" y2="27" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#06B6D4" />
                    <stop offset="100%" stopColor="#164E63" />
                  </linearGradient>
                </defs>
                <circle cx="16" cy="16" r="12.2" stroke="url(#setupGoldRing)" strokeWidth="0.9" strokeOpacity="0.7" strokeDasharray="4.5 2.5" />
                <path d="M16 1.8 L16 4.4 M16 27.6 L16 30.2 M1.8 16 L4.4 16 M27.6 16 L30.2 16" stroke="url(#setupGoldRing)" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.9" />
                <path d="M6.4 12.2 L8.1 16 L6.4 19.8 L4.7 16 Z" fill="#22D3EE" fillOpacity="0.85" />
                <path d="M25.6 12.2 L27.3 16 L25.6 19.8 L23.9 16 Z" fill="#22D3EE" fillOpacity="0.85" />
                <polygon points="16,4.2 10.6,14.8 16,27.8" fill="url(#setupAetherMain)" />
                <polygon points="16,4.2 21.4,14.8 16,27.8" fill="url(#setupAetherDark)" />
                <polygon points="16,8.2 13.1,14.8 16,23.2 18.9,14.8" fill="#A5F3FC" fillOpacity="0.35" />
                <polygon points="16,4.2 21.4,14.8 16,27.8 10.6,14.8" stroke="#A5F3FC" strokeWidth="0.85" strokeLinejoin="round" />
                <line x1="16" y1="4.4" x2="16" y2="27.6" stroke="#ECFEFF" strokeWidth="0.7" strokeOpacity="0.75" />
                <circle cx="16" cy="14.8" r="1.4" fill="#FDE68A" stroke="#07090E" strokeWidth="0.5" />
              </svg>
            </div>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-display font-bold text-[15px] tracking-[0.03em] bg-gradient-to-r from-cyan-300 via-slate-100 to-amber-300 bg-clip-text text-transparent">
                Eorzea Loot Ledger
              </h1>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/35">
                v{appVersion}
              </span>
            </div>
            <p className="text-[10.5px] text-slate-400 tracking-[0.02em] -mt-0.5">
              FFXIV Companion Desktop Installer
            </p>
          </div>
        </div>

        {/* Custom Minimize / Close Controls */}
        <div
          className="flex items-stretch h-full app-no-drag"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        >
          <button
            type="button"
            onClick={handleMinimize}
            title="Minimize"
            className="w-11 h-full flex items-center justify-center text-slate-400 hover:text-slate-100 hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleClose}
            disabled={step === 'installing' && !installError}
            title={step === 'installing' && !installError ? 'Installation in progress' : 'Close Setup'}
            className={`w-11 h-full flex items-center justify-center transition-colors ${
              step === 'installing' && !installError
                ? 'text-slate-600 cursor-not-allowed'
                : 'text-slate-400 hover:text-white hover:bg-rose-600/85 cursor-pointer'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Wizard Content */}
      <main className="relative z-10 flex-1 px-6 py-4 flex flex-col justify-between min-h-0">
        {step === 'configure' && (
          <>
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-sm font-bold text-slate-100 tracking-wide">
                    Installation Options
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Select how Eorzea Loot Ledger will be installed on this Windows PC.
                  </p>
                </div>
                <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-1 rounded bg-slate-900/90 text-cyan-300/90 border border-cyan-500/20">
                  Win64 Setup
                </span>
              </div>

              {/* Scope Selection Cards */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleSelectScope('current_user')}
                  className={`text-left rounded-xl p-3.5 border transition-all cursor-pointer relative overflow-hidden ${
                    scope === 'current_user'
                      ? 'bg-[#121a28]/95 border-[#f59e0b]/75 shadow-[0_0_20px_rgba(245,158,11,0.16)]'
                      : 'bg-[#101622]/80 border-slate-800/90 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center border ${
                          scope === 'current_user'
                            ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
                            : 'bg-slate-900 border-slate-700/80 text-slate-400'
                        }`}
                      >
                        <User className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-100">Only for me</div>
                        <div className="text-[10px] text-amber-300/90 font-medium">Current User</div>
                      </div>
                    </div>
                    <div
                      className={`w-4 h-4 rounded-full border flex items-center justify-center mt-0.5 ${
                        scope === 'current_user'
                          ? 'border-[#f59e0b] bg-[#f59e0b]/20'
                          : 'border-slate-600 bg-slate-900'
                      }`}
                    >
                      {scope === 'current_user' && <div className="w-2 h-2 rounded-full bg-[#f59e0b]" />}
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">
                    Fast per-user setup in LocalAppData. No administrator prompt required.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectScope('all_users')}
                  className={`text-left rounded-xl p-3.5 border transition-all cursor-pointer relative overflow-hidden ${
                    scope === 'all_users'
                      ? 'bg-[#121a28]/95 border-[#f59e0b]/75 shadow-[0_0_20px_rgba(245,158,11,0.16)]'
                      : 'bg-[#101622]/80 border-slate-800/90 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center border ${
                          scope === 'all_users'
                            ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
                            : 'bg-slate-900 border-slate-700/80 text-slate-400'
                        }`}
                      >
                        <Users className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-100 flex items-center gap-1">
                          Anyone on this PC
                          <Shield className="w-3 h-3 text-cyan-400/80" />
                        </div>
                        <div className="text-[10px] text-slate-400 font-medium">All Users</div>
                      </div>
                    </div>
                    <div
                      className={`w-4 h-4 rounded-full border flex items-center justify-center mt-0.5 ${
                        scope === 'all_users'
                          ? 'border-[#f59e0b] bg-[#f59e0b]/20'
                          : 'border-slate-600 bg-slate-900'
                      }`}
                    >
                      {scope === 'all_users' && <div className="w-2 h-2 rounded-full bg-[#f59e0b]" />}
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">
                    Installs to Program Files for all Windows accounts (requests UAC).
                  </p>
                </button>
              </div>

              {/* Destination Path Bar */}
              <div className="rounded-lg bg-[#090d14]/95 border border-slate-800/90 px-3 py-2 flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[9.5px] uppercase tracking-wider text-slate-500 font-semibold">
                      Install Location
                    </span>
                    {autoElevatedHint && (
                      <span className="text-[9.5px] font-medium text-cyan-300">
                        Protected folder &bull; switched to All Users (UAC)
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-slate-300 truncate" title={effectiveInstallDir}>
                    {effectiveInstallDir}
                  </div>
                </div>
                {window.electronAPI?.selectInstallDir && (
                  <button
                    type="button"
                    onClick={handleBrowseFolder}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium bg-slate-800/90 hover:bg-slate-700/90 text-slate-200 border border-slate-700/80 transition-colors cursor-pointer shrink-0"
                  >
                    <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
                    Change
                  </button>
                )}
              </div>

              {/* Custom HUD Checkboxes */}
              <div className="grid grid-cols-2 gap-3 pt-0.5">
                <button
                  type="button"
                  onClick={() => setCreateDesktopShortcut((prev) => !prev)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#101622]/70 hover:bg-[#141c2b] border border-slate-800/80 transition-colors cursor-pointer text-left"
                >
                  <div
                    className={`w-4 h-4 rounded flex items-center justify-center border transition-colors shrink-0 ${
                      createDesktopShortcut
                        ? 'bg-[#f59e0b] border-amber-300 text-[#0c1118]'
                        : 'bg-[#080c12] border-slate-600'
                    }`}
                  >
                    {createDesktopShortcut && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                  <span className="text-xs font-medium text-slate-200">Create Desktop Shortcut</span>
                </button>

                <button
                  type="button"
                  onClick={() => setLaunchOnStartup((prev) => !prev)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#101622]/70 hover:bg-[#141c2b] border border-slate-800/80 transition-colors cursor-pointer text-left"
                >
                  <div
                    className={`w-4 h-4 rounded flex items-center justify-center border transition-colors shrink-0 ${
                      launchOnStartup
                        ? 'bg-[#f59e0b] border-amber-300 text-[#0c1118]'
                        : 'bg-[#080c12] border-slate-600'
                    }`}
                  >
                    {launchOnStartup && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                  <span className="text-xs font-medium text-slate-200">Launch on Windows Startup</span>
                </button>
              </div>
            </div>

            {/* Step 1 Footer */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-800/75">
              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#f59e0b] shadow-[0_0_8px_#f59e0b]" />
                <span>Includes bundled Dalamud Live Sync plugin</span>
              </div>
              <button
                type="button"
                onClick={handleStartInstall}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-bold text-[#090d14] bg-gradient-to-r from-[#f59e0b] via-amber-400 to-[#f59e0b] hover:brightness-110 shadow-[0_0_22px_rgba(245,158,11,0.4)] transition-all cursor-pointer"
              >
                <span>Install</span>
                <ChevronRight className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>
          </>
        )}

        {step === 'installing' && (
          <>
            <div className="flex-1 flex flex-col justify-center">
              <div className="rounded-2xl bg-[#101723]/92 border border-amber-500/30 p-6 shadow-[0_0_35px_rgba(245,158,11,0.08)] space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/12 border border-amber-400/40 flex items-center justify-center shrink-0">
                      <Sparkles className={`w-5 h-5 text-[#f59e0b] ${installError ? '' : 'animate-pulse'}`} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono uppercase tracking-widest text-amber-400/85">
                        {installError ? 'Installation Interrupted' : 'Installing Eorzea Loot Ledger'}
                      </div>
                      <h2 className="font-display text-base font-bold text-slate-100 truncate">
                        {installError ? 'Setup could not finish' : progress.stage}
                      </h2>
                    </div>
                  </div>
                  <div className="text-2xl font-mono font-bold text-[#f59e0b] tabular-nums shrink-0">
                    {progress.percent}%
                  </div>
                </div>

                {/* Animated Amber-Gold Progress Bar */}
                <div className="space-y-2">
                  <div className="w-full h-3 rounded-full bg-[#070a10] border border-slate-800/90 overflow-hidden p-[2px]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-600 via-[#f59e0b] to-amber-300 shadow-[0_0_14px_rgba(245,158,11,0.65)] transition-all duration-200 relative overflow-hidden"
                      style={{ width: `${Math.max(4, progress.percent)}%` }}
                    >
                      {!installError && (
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer" />
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 gap-3">
                    <span className="truncate">{progress.detail || effectiveInstallDir}</span>
                    <span className="text-slate-500 shrink-0">
                      {scope === 'all_users' ? 'All Users' : 'Current User'}
                    </span>
                  </div>
                </div>

                {installError && (
                  <div className="rounded-lg bg-rose-950/50 border border-rose-500/40 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-rose-200">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <span className="leading-snug">{installError}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-800/75">
              <span className="text-[11px] font-mono text-slate-500 truncate max-w-[380px]">
                Target: {effectiveInstallDir}
              </span>
              {installError ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setInstallError(null);
                      setStep('configure');
                    }}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleStartInstall}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold text-[#090d14] bg-[#f59e0b] hover:brightness-110 transition-all cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Retry
                  </button>
                </div>
              ) : (
                <span className="text-[11px] text-amber-300/80 font-medium">
                  Please wait while files are written...
                </span>
              )}
            </div>
          </>
        )}

        {step === 'complete' && (
          <>
            <div className="flex-1 flex flex-col justify-center">
              <div className="rounded-2xl bg-[#101723]/92 border border-emerald-500/30 p-6 shadow-[0_0_35px_rgba(16,185,129,0.08)] space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-amber-500/20 border border-emerald-400/50 flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.25)] shrink-0">
                    <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                  </div>
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-widest text-emerald-400">
                      Setup Complete
                    </div>
                    <h2 className="font-display text-lg font-bold text-slate-100">
                      Eorzea Loot Ledger is Ready
                    </h2>
                    <p className="text-xs text-slate-400">
                      Version {appVersion} has been installed with Start Menu &amp; uninstaller integration.
                    </p>
                  </div>
                </div>

                <div className="rounded-lg bg-[#080c13] border border-slate-800/90 px-3.5 py-2.5 space-y-1">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                    Installed Directory
                  </div>
                  <div className="text-[11.5px] font-mono text-amber-300/95 truncate">
                    {installedDirPath || effectiveInstallDir}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-300">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900/90 border border-slate-800">
                    <Check className="w-3 h-3 text-emerald-400" />
                    Start Menu Shortcut
                  </span>
                  {createDesktopShortcut && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900/90 border border-slate-800">
                      <Check className="w-3 h-3 text-emerald-400" />
                      Desktop Shortcut
                    </span>
                  )}
                  {launchOnStartup && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900/90 border border-slate-800">
                      <Check className="w-3 h-3 text-emerald-400" />
                      Windows Startup Enabled
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-800/75">
              <span className="text-[11px] text-slate-500">
                Uninstall anytime from Windows Settings &rarr; Apps
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={handleLaunchApp}
                  disabled={isLaunching}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-bold text-[#090d14] bg-gradient-to-r from-[#f59e0b] via-amber-400 to-[#f59e0b] hover:brightness-110 shadow-[0_0_22px_rgba(245,158,11,0.4)] transition-all cursor-pointer disabled:opacity-60"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Launch Eorzea Loot Ledger</span>
                </button>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
};

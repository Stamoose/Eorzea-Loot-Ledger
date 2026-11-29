import React, { useEffect, useState, useCallback } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  FolderMinus,
  Minus,
  RotateCcw,
  Shield,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import { CURRENT_APP_VERSION } from '../services/updateService';

type UninstallerStep = 'confirm' | 'uninstalling' | 'complete';
type InstallScope = 'current_user' | 'all_users';

interface ProgressState {
  percent: number;
  stage: string;
  detail: string;
}

export const UninstallerWizard: React.FC = () => {
  const [step, setStep] = useState<UninstallerStep>('confirm');
  const [appVersion, setAppVersion] = useState<string>(CURRENT_APP_VERSION);
  const [installDir, setInstallDir] = useState<string>('%LocalAppData%\\Programs\\Eorzea Loot Ledger');
  const [scope, setScope] = useState<InstallScope>('current_user');
  const [appDataDir, setAppDataDir] = useState<string>('%AppData%\\eorzea-loot-ledger');
  const [removeAppData, setRemoveAppData] = useState<boolean>(false);

  const [progress, setProgress] = useState<ProgressState>({
    percent: 0,
    stage: 'Preparing removal...',
    detail: '',
  });
  const [uninstallError, setUninstallError] = useState<string | null>(null);
  const [isFinalizing, setIsFinalizing] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    const api = window.electronAPI;
    if (api?.getUninstallerInfo) {
      api
        .getUninstallerInfo()
        .then((info) => {
          if (!active || !info) return;
          if (info.appVersion) setAppVersion(info.appVersion);
          if (info.installDir) setInstallDir(info.installDir);
          if (info.scope === 'all_users' || info.scope === 'current_user') {
            setScope(info.scope);
          }
          if (info.appDataDir) setAppDataDir(info.appDataDir);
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

    const unsubscribe = api?.onUninstallerProgress?.((payload) => {
      if (!active || !payload) return;
      setProgress({
        percent: Math.max(0, Math.min(100, Number(payload.percent) || 0)),
        stage: payload.stage || 'Uninstalling...',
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

  const handleFinalizeAndClose = useCallback(async () => {
    if (isFinalizing) return;
    setIsFinalizing(true);
    if (window.electronAPI?.finalizeUninstall) {
      await window.electronAPI.finalizeUninstall();
    } else if (window.electronAPI?.closeWindow) {
      window.electronAPI.closeWindow();
    } else {
      window.close();
    }
  }, [isFinalizing]);

  const handleClose = useCallback(() => {
    if (step === 'uninstalling' && !uninstallError) return;
    if (step === 'complete') {
      void handleFinalizeAndClose();
      return;
    }
    if (window.electronAPI?.closeWindow) {
      window.electronAPI.closeWindow();
    } else {
      window.close();
    }
  }, [step, uninstallError, handleFinalizeAndClose]);

  const handleStartUninstall = useCallback(async () => {
    setUninstallError(null);
    setStep('uninstalling');
    setProgress({
      percent: 8,
      stage: 'Closing running application instances...',
      detail: installDir,
    });

    const api = window.electronAPI;
    if (api?.runUninstaller) {
      try {
        const result = await api.runUninstaller({
          installDir,
          scope,
          removeAppData,
        });
        if (result?.success) {
          setProgress({
            percent: 100,
            stage: 'Uninstallation complete',
            detail: result.installDir || installDir,
          });
          setStep('complete');
        } else {
          setUninstallError(result?.error || 'Uninstallation could not be completed.');
        }
      } catch (err) {
        setUninstallError(err instanceof Error ? err.message : 'Unexpected uninstallation error.');
      }
      return;
    }

    // Browser preview fallback when viewing ?mode=uninstall outside Electron
    const previewStages: ProgressState[] = [
      { percent: 34, stage: 'Removing Desktop & Start Menu shortcuts...', detail: 'Eorzea Loot Ledger.lnk' },
      { percent: 58, stage: 'Cleaning Windows Startup registry...', detail: 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run' },
      { percent: 82, stage: 'Removing Add/Remove Programs entry...', detail: 'Uninstall\\EorzeaLootLedger' },
      { percent: 100, stage: 'Uninstallation complete', detail: installDir },
    ];
    for (const s of previewStages) {
      await new Promise((r) => setTimeout(r, 300));
      setProgress(s);
    }
    setStep('complete');
  }, [installDir, scope, removeAppData]);

  return (
    <div className="w-screen h-screen overflow-hidden bg-[#0c1118] text-slate-100 flex flex-col relative select-none border border-amber-500/25 shadow-[inset_0_0_40px_rgba(244,63,94,0.05)]">
      {/* Atmospheric Radial Glows & Pure Vector Astrolabe Backdrop */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-24 -left-20 w-80 h-80 rounded-full bg-cyan-500/[0.06] blur-3xl" />
        <div className="absolute -bottom-24 -right-16 w-96 h-96 rounded-full bg-amber-500/[0.08] blur-3xl" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/50 to-transparent" />

        <svg
          viewBox="0 0 680 460"
          className="w-full h-full block"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="uninstallerAstrolabeGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.22" />
              <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.13" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.18" />
            </linearGradient>
          </defs>

          <g transform="translate(340, 240)">
            <circle r="275" fill="none" stroke="url(#uninstallerAstrolabeGold)" strokeWidth="1" strokeDasharray="3 7" />
            <circle r="215" fill="none" stroke="#38bdf8" strokeOpacity="0.08" strokeWidth="1" />
            <circle r="165" fill="none" stroke="#f59e0b" strokeOpacity="0.09" strokeWidth="0.9" strokeDasharray="8 5" />
            <circle r="110" fill="none" stroke="#38bdf8" strokeOpacity="0.06" strokeWidth="0.8" />

            <line x1="-340" y1="0" x2="340" y2="0" stroke="#38bdf8" strokeOpacity="0.05" strokeWidth="0.75" />
            <line x1="0" y1="-240" x2="0" y2="240" stroke="#38bdf8" strokeOpacity="0.05" strokeWidth="0.75" />
            <line x1="-220" y1="-220" x2="220" y2="220" stroke="#f59e0b" strokeOpacity="0.045" strokeWidth="0.7" />
            <line x1="220" y1="-220" x2="-220" y2="220" stroke="#f59e0b" strokeOpacity="0.045" strokeWidth="0.7" />

            <polygon points="0,-220 4,-215 0,-210 -4,-215" fill="#f59e0b" fillOpacity="0.24" />
            <polygon points="0,210 4,215 0,220 -4,215" fill="#f59e0b" fillOpacity="0.24" />
            <polygon points="-220,0 -215,-4 -210,0 -215,4" fill="#38bdf8" fillOpacity="0.22" />
            <polygon points="210,0 215,-4 220,0 215,4" fill="#38bdf8" fillOpacity="0.22" />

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
                  <linearGradient id="uninstallGoldRing" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#E5C358" />
                    <stop offset="50%" stopColor="#C9A227" />
                    <stop offset="100%" stopColor="#FDE68A" />
                  </linearGradient>
                  <linearGradient id="uninstallAetherMain" x1="16" y1="3" x2="16" y2="29" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#CFFAFE" />
                    <stop offset="45%" stopColor="#22D3EE" />
                    <stop offset="100%" stopColor="#0891B2" />
                  </linearGradient>
                  <linearGradient id="uninstallAetherDark" x1="16" y1="6" x2="22" y2="27" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#06B6D4" />
                    <stop offset="100%" stopColor="#164E63" />
                  </linearGradient>
                </defs>
                <circle cx="16" cy="16" r="12.2" stroke="url(#uninstallGoldRing)" strokeWidth="0.9" strokeOpacity="0.7" strokeDasharray="4.5 2.5" />
                <path d="M16 1.8 L16 4.4 M16 27.6 L16 30.2 M1.8 16 L4.4 16 M27.6 16 L30.2 16" stroke="url(#uninstallGoldRing)" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.9" />
                <path d="M6.4 12.2 L8.1 16 L6.4 19.8 L4.7 16 Z" fill="#22D3EE" fillOpacity="0.85" />
                <path d="M25.6 12.2 L27.3 16 L25.6 19.8 L23.9 16 Z" fill="#22D3EE" fillOpacity="0.85" />
                <polygon points="16,4.2 10.6,14.8 16,27.8" fill="url(#uninstallAetherMain)" />
                <polygon points="16,4.2 21.4,14.8 16,27.8" fill="url(#uninstallAetherDark)" />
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
              FFXIV Companion Desktop Uninstaller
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
            disabled={step === 'uninstalling' && !uninstallError}
            title={step === 'uninstalling' && !uninstallError ? 'Uninstallation in progress' : 'Close Uninstaller'}
            className={`w-11 h-full flex items-center justify-center transition-colors ${
              step === 'uninstalling' && !uninstallError
                ? 'text-slate-600 cursor-not-allowed'
                : 'text-slate-400 hover:text-white hover:bg-rose-600/85 cursor-pointer'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Uninstaller Content */}
      <main className="relative z-10 flex-1 px-6 py-4 flex flex-col justify-between min-h-0">
        {step === 'confirm' && (
          <>
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-sm font-bold text-slate-100 tracking-wide">
                    Confirm Removal
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Remove Eorzea Loot Ledger, shortcuts, and Windows registry entries from this PC.
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 text-[10.5px] font-semibold px-2.5 py-1 rounded border shrink-0 ${
                    scope === 'all_users'
                      ? 'bg-cyan-950/60 text-cyan-200 border-cyan-500/35'
                      : 'bg-amber-950/50 text-amber-200 border-amber-500/35'
                  }`}
                >
                  {scope === 'all_users' ? (
                    <>
                      <Users className="w-3 h-3" />
                      <span>All Users</span>
                      <Shield className="w-3 h-3 text-cyan-300" />
                    </>
                  ) : (
                    <>
                      <User className="w-3 h-3" />
                      <span>Current User</span>
                    </>
                  )}
                </span>
              </div>

              {/* Detected Install Folder */}
              <div className="rounded-xl bg-[#101723]/92 border border-slate-800/90 p-3.5 space-y-2">
                <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                  <FolderMinus className="w-3.5 h-3.5 text-amber-400" />
                  <span>Detected Installation Folder</span>
                </div>
                <div className="rounded-lg bg-[#080c13] border border-slate-800/80 px-3 py-2 text-[11.5px] font-mono text-amber-300/95 truncate" title={installDir}>
                  {installDir}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[10.5px] text-slate-400 pt-0.5">
                  <span className="px-2 py-0.5 rounded bg-slate-900/90 border border-slate-800/80">
                    Application Binaries
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-900/90 border border-slate-800/80">
                    Desktop &amp; Start Menu Shortcuts
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-900/90 border border-slate-800/80">
                    Startup &amp; Apps Registry
                  </span>
                </div>
              </div>

              {/* Optional User Data Checkbox */}
              <button
                type="button"
                onClick={() => setRemoveAppData((prev) => !prev)}
                className={`w-full flex items-start gap-3 px-3.5 py-3 rounded-xl border transition-all cursor-pointer text-left ${
                  removeAppData
                    ? 'bg-rose-950/25 border-rose-500/50 shadow-[0_0_18px_rgba(244,63,94,0.1)]'
                    : 'bg-[#101622]/80 hover:bg-[#141c2b] border-slate-800/85'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded flex items-center justify-center border transition-colors shrink-0 mt-0.5 ${
                    removeAppData
                      ? 'bg-rose-500 border-rose-300 text-white'
                      : 'bg-[#080c12] border-slate-600'
                  }`}
                >
                  {removeAppData && <Check className="w-3 h-3 stroke-[3]" />}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-200">
                    Also remove saved local profiles &amp; cache in{' '}
                    <span className="font-mono text-amber-300/90">%AppData%\eorzea-loot-ledger</span>
                  </div>
                  <div className="text-[10.5px] text-slate-400 truncate mt-0.5" title={appDataDir}>
                    Leave unchecked to preserve your Dalamud plugin folder link and cached ledger data during updates.
                  </div>
                </div>
              </button>
            </div>

            {/* Step 1 Footer */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-800/75">
              <span className="text-[11px] text-slate-500">
                {scope === 'all_users'
                  ? 'Administrator approval (UAC) will be requested.'
                  : 'Your Dalamud game files will not be modified.'}
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleStartUninstall}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-bold text-white bg-gradient-to-r from-rose-600 via-rose-500 to-amber-500 hover:brightness-110 shadow-[0_0_22px_rgba(244,63,94,0.38)] transition-all cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Uninstall</span>
                </button>
              </div>
            </div>
          </>
        )}

        {step === 'uninstalling' && (
          <>
            <div className="flex-1 flex flex-col justify-center">
              <div className="rounded-2xl bg-[#101723]/92 border border-amber-500/30 p-6 shadow-[0_0_35px_rgba(245,158,11,0.08)] space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-400/40 flex items-center justify-center shrink-0">
                      <Trash2 className={`w-5 h-5 text-amber-400 ${uninstallError ? '' : 'animate-pulse'}`} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono uppercase tracking-widest text-amber-400/85">
                        {uninstallError ? 'Removal Interrupted' : 'Removing Eorzea Loot Ledger'}
                      </div>
                      <h2 className="font-display text-base font-bold text-slate-100 truncate">
                        {uninstallError ? 'Uninstall could not finish' : progress.stage}
                      </h2>
                    </div>
                  </div>
                  <div className="text-2xl font-mono font-bold text-[#f59e0b] tabular-nums shrink-0">
                    {progress.percent}%
                  </div>
                </div>

                {/* Animated Progress Bar */}
                <div className="space-y-2">
                  <div className="w-full h-3 rounded-full bg-[#070a10] border border-slate-800/90 overflow-hidden p-[2px]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-rose-600 via-[#f59e0b] to-amber-300 shadow-[0_0_14px_rgba(245,158,11,0.65)] transition-all duration-200 relative overflow-hidden"
                      style={{ width: `${Math.max(4, progress.percent)}%` }}
                    >
                      {!uninstallError && (
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer" />
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 gap-3">
                    <span className="truncate">{progress.detail || installDir}</span>
                    <span className="text-slate-500 shrink-0">
                      {scope === 'all_users' ? 'All Users' : 'Current User'}
                    </span>
                  </div>
                </div>

                {uninstallError && (
                  <div className="rounded-lg bg-rose-950/50 border border-rose-500/40 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-rose-200">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <span className="leading-snug">{uninstallError}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-800/75">
              <span className="text-[11px] font-mono text-slate-500 truncate max-w-[380px]">
                Target: {installDir}
              </span>
              {uninstallError ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setUninstallError(null);
                      setStep('confirm');
                    }}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleStartUninstall}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold text-[#090d14] bg-[#f59e0b] hover:brightness-110 transition-all cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Retry
                  </button>
                </div>
              ) : (
                <span className="text-[11px] text-amber-300/80 font-medium">
                  Cleaning shortcuts and registry entries...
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
                      Uninstallation Complete
                    </div>
                    <h2 className="font-display text-lg font-bold text-slate-100">
                      Eorzea Loot Ledger Has Been Removed
                    </h2>
                    <p className="text-xs text-slate-400">
                      All shortcuts and Windows registry entries were cleaned up. Remaining program files will finish deleting upon closing.
                    </p>
                  </div>
                </div>

                <div className="rounded-lg bg-[#080c13] border border-slate-800/90 px-3.5 py-2.5 space-y-1">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                    Removed Installation Folder
                  </div>
                  <div className="text-[11.5px] font-mono text-slate-300 truncate" title={installDir}>
                    {installDir}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-300">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900/90 border border-slate-800">
                    <Check className="w-3 h-3 text-emerald-400" />
                    Shortcuts Removed
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900/90 border border-slate-800">
                    <Check className="w-3 h-3 text-emerald-400" />
                    Registry Entries Cleaned
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900/90 border border-slate-800">
                    <Check className="w-3 h-3 text-emerald-400" />
                    {removeAppData ? 'Local AppData Removed' : 'Local Profiles Preserved'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-800/75">
              <span className="text-[11px] text-slate-500">
                Click Close to finalize folder cleanup.
              </span>
              <button
                type="button"
                onClick={handleFinalizeAndClose}
                disabled={isFinalizing}
                className="px-5 py-2 rounded-lg text-xs font-bold text-[#090d14] bg-gradient-to-r from-[#f59e0b] via-amber-400 to-[#f59e0b] hover:brightness-110 shadow-[0_0_22px_rgba(245,158,11,0.4)] transition-all cursor-pointer disabled:opacity-60"
              >
                Close
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
};

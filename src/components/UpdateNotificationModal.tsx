import React, { useState, useEffect } from 'react';
import {
  RefreshCw,
  ArrowUpCircle,
  ExternalLink,
  Download,
  X,
  CheckCircle2,
  Calendar,
  Tag,
  ShieldCheck,
} from 'lucide-react';
import {
  AppReleaseInfo,
  CURRENT_APP_VERSION,
  formatLastCheckedLabel,
} from '../services/updateService';

interface UpdateNotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  releaseInfo: AppReleaseInfo | null;
  appVersion?: string;
  isPortable?: boolean;
  isChecking: boolean;
  lastCheckedAt: number | null;
  cooldownUntil: number;
  onManualCheck: () => void;
}

export function UpdateNotificationModal({
  isOpen,
  onClose,
  releaseInfo,
  appVersion = CURRENT_APP_VERSION,
  isPortable = false,
  isChecking,
  lastCheckedAt,
  cooldownUntil,
  onManualCheck,
}: UpdateNotificationModalProps) {
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!isOpen) return;
    setNow(Date.now());
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 500);
    return () => window.clearInterval(timer);
  }, [isOpen, lastCheckedAt, cooldownUntil, isChecking]);

  if (!isOpen) return null;

  const displayVersion = (appVersion || CURRENT_APP_VERSION).replace(/^v/i, '').trim();
  const hasUpdate = releaseInfo?.hasUpdate;
  const cooldownRemainingMs = Math.max(0, cooldownUntil - now);
  const cooldownSeconds = Math.ceil(cooldownRemainingMs / 1000);
  const isButtonDisabled = isChecking || cooldownRemainingMs > 0;
  const lastCheckedLabel = formatLastCheckedLabel(lastCheckedAt, now);
  const isElectron =
    typeof window !== 'undefined' && Boolean(window.electronAPI?.isElectron);
  const githubReleasesUrl =
    releaseInfo?.htmlUrl || 'https://github.com/Stamoose/Eorzea-Loot-Ledger/releases';

  return (
    <div
      id="update-modal-backdrop"
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in app-no-drag"
      style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
      onClick={onClose}
    >
      <div
        id="update-modal-container"
        className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-cyan-500/30 bg-[#0B0F19] text-slate-100 shadow-2xl shadow-cyan-950/50 app-no-drag"
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-1.5 w-full bg-gradient-to-r from-[#C9A227] via-cyan-400 to-[#38BDF8]" />

        <div className="p-6 space-y-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className={`p-2.5 rounded-xl border ${
                hasUpdate 
                  ? 'border-amber-500/50 bg-amber-950/40 text-amber-400 shadow-lg shadow-amber-500/20' 
                  : 'border-emerald-500/40 bg-emerald-950/30 text-emerald-400'
              }`}>
                {hasUpdate ? (
                  <ArrowUpCircle className="w-6 h-6 animate-pulse text-amber-400" />
                ) : (
                  <ShieldCheck className="w-6 h-6 text-emerald-400" />
                )}
              </div>
              <div>
                <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                  {hasUpdate ? 'Update Available' : 'Eorzea Loot Ledger is Up to Date'}
                  {hasUpdate && (
                    <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-[0_0_8px_rgba(251,191,36,0.3)]">
                      v{releaseInfo.version}
                    </span>
                  )}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Current installed version: <span className="font-mono text-slate-300">v{displayVersion}</span>
                </p>
              </div>
            </div>

            <button
              id="update-modal-close-button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {isElectron && (
            <div
              id="update-modal-edition-banner"
              className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs ${
                isPortable
                  ? 'border-amber-500/35 bg-amber-950/25 text-amber-200'
                  : 'border-emerald-500/35 bg-emerald-950/20 text-emerald-200'
              }`}
            >
              <div className="min-w-0">
                <span className="font-bold">
                  {isPortable ? 'Portable Edition:' : 'Installed Edition:'}
                </span>{' '}
                <span className={isPortable ? 'text-amber-100/90' : 'text-emerald-100/90'}>
                  {isPortable
                    ? 'Portable standalone build — visit GitHub Releases to download updates manually'
                    : 'Automatic in-app updates enabled'}
                </span>
              </div>
              {isPortable && (
                <a
                  id="update-modal-open-releases-btn"
                  href={githubReleasesUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-100 font-semibold whitespace-nowrap shrink-0 transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open GitHub Releases
                </a>
              )}
            </div>
          )}

          {hasUpdate && releaseInfo ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-800/80 pb-2">
                  <div className="flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-cyan-400" />
                    <span className="font-semibold text-slate-200">{releaseInfo.releaseName || `Version ${releaseInfo.version}`}</span>
                  </div>
                  {releaseInfo.publishedAt && (
                    <div className="flex items-center gap-1 text-slate-400">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{new Date(releaseInfo.publishedAt).toLocaleDateString()}</span>
                    </div>
                  )}
                </div>

                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Release Notes & Highlights
                  </h4>
                  <div className="max-h-44 overflow-y-auto pr-1 text-xs text-slate-300 leading-relaxed space-y-1 font-sans whitespace-pre-wrap bg-[#06080E]/70 p-3 rounded-lg border border-slate-800/60">
                    {releaseInfo.releaseNotes || 'No specific release notes provided for this update.'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <a
                  id="update-modal-download-exe"
                  href={releaseInfo.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-600 hover:from-cyan-400 hover:to-sky-500 text-slate-950 font-semibold text-sm shadow-lg shadow-cyan-500/20 transition-all hover:scale-[1.01]"
                >
                  <Download className="w-4 h-4" />
                  Download Update (.exe)
                </a>

                <a
                  id="update-modal-view-github"
                  href={releaseInfo.htmlUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200 font-medium text-sm transition"
                >
                  <ExternalLink className="w-4 h-4" />
                  GitHub Release
                </a>
              </div>
            </div>
          ) : (
            <div className="space-y-4 text-center py-4">
              <div className="mx-auto w-12 h-12 rounded-full bg-emerald-950/40 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-slate-200">
                  {releaseInfo?.statusMessage || 'You are running the latest version of Eorzea Loot Ledger.'}
                </p>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  {releaseInfo?.statusMessage
                    ? 'No release artifacts have been published on GitHub yet for Stamoose/Eorzea-Loot-Ledger.'
                    : 'Click below to check GitHub Releases for newer desktop builds and patch notes.'}
                </p>
              </div>

              <div className="pt-2 flex flex-col items-center gap-2">
                <button
                  id="update-modal-manual-recheck"
                  onClick={onManualCheck}
                  disabled={isButtonDisabled}
                  className="inline-flex items-center justify-center gap-2 py-2 px-4 rounded-xl border border-slate-700 bg-slate-800/70 hover:bg-slate-700 disabled:hover:bg-slate-800/70 text-xs font-medium text-slate-300 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${isChecking ? 'animate-spin' : ''}`} />
                  {isChecking
                    ? 'Checking GitHub Releases...'
                    : cooldownSeconds > 0
                    ? `Check for Updates Now (${cooldownSeconds}s)`
                    : 'Check for Updates Now'}
                </button>
                <p
                  id="update-modal-last-checked"
                  className="text-[11px] text-slate-400"
                >
                  {lastCheckedLabel}
                </p>
              </div>
            </div>
          )}

          <div className="border-t border-slate-800/80 pt-3 flex items-center justify-between text-[11px] text-slate-400">
            <span>Repository: Stamoose/Eorzea-Loot-Ledger</span>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-200 transition cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

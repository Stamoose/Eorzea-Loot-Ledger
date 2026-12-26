import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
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
  FileText,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import {
  AppReleaseInfo,
  CURRENT_APP_VERSION,
  formatLastCheckedLabel,
  formatBytesMB,
  formatTransferSpeed,
  hasElectronAutoUpdater,
  normalizeUpdaterState,
} from '../services/updateService';
import type { AppTabId } from './SideNav';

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
  activeSectionTab?: AppTabId;
  updaterStatus?: ElectronUpdaterStatus | null;
  onDownloadUpdate?: () => Promise<void> | void;
  onInstallUpdate?: () => Promise<void> | void;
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
  updaterStatus,
  onDownloadUpdate,
  onInstallUpdate,
}: UpdateNotificationModalProps) {
  const [now, setNow] = useState<number>(() => Date.now());
  const [detectedPortable, setDetectedPortable] = useState<boolean>(isPortable);
  const [isTriggeringDownload, setIsTriggeringDownload] = useState<boolean>(false);
  const [isTriggeringRestart, setIsTriggeringRestart] = useState<boolean>(false);

  useEffect(() => {
    setDetectedPortable(isPortable);
  }, [isPortable]);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    if (typeof window !== 'undefined' && window.electronAPI?.isPortable) {
      window.electronAPI
        .isPortable()
        .then((portable) => {
          if (active) setDetectedPortable(Boolean(portable));
        })
        .catch(() => {});
    }
    setNow(Date.now());
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 500);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [isOpen, lastCheckedAt, cooldownUntil, isChecking]);

  const ipcState = normalizeUpdaterState(updaterStatus?.status);

  useEffect(() => {
    if (ipcState === 'progress' || ipcState === 'downloaded' || ipcState === 'error') {
      setIsTriggeringDownload(false);
    }
  }, [ipcState]);

  if (!isOpen) return null;

  const displayVersion = (appVersion || CURRENT_APP_VERSION).replace(/^v/i, '').trim();
  const isElectron =
    typeof window !== 'undefined' && Boolean(window.electronAPI?.isElectron);
  const effectiveIsPortable = isPortable || detectedPortable;
  const canUseInAppUpdater =
    isElectron && !effectiveIsPortable && hasElectronAutoUpdater();

  const isNativeChecking = canUseInAppUpdater && ipcState === 'checking';
  const isAnyChecking = isChecking || isNativeChecking;
  const isDownloading =
    canUseInAppUpdater && (ipcState === 'progress' || isTriggeringDownload);
  const isDownloaded = canUseInAppUpdater && ipcState === 'downloaded';
  const isError = canUseInAppUpdater && ipcState === 'error';

  const hasNativeUpdate =
    canUseInAppUpdater &&
    (ipcState === 'available' || ipcState === 'progress' || ipcState === 'downloaded');
  const hasUpdate = Boolean(releaseInfo?.hasUpdate || hasNativeUpdate);

  const targetVersion = String(
    updaterStatus?.version || releaseInfo?.version || displayVersion
  )
    .replace(/^v/i, '')
    .trim();

  const rawPercent = Number(
    updaterStatus?.percent ?? updaterStatus?.progress ?? 0
  );
  const progressPercent = Math.max(0, Math.min(100, rawPercent));
  const transferredBytes = Number(updaterStatus?.transferred || 0);
  const totalBytes = Number(updaterStatus?.total || 0);
  const transferSpeed = formatTransferSpeed(updaterStatus?.bytesPerSecond);

  const effectiveReleaseNotes =
    (releaseInfo?.releaseNotes && releaseInfo.releaseNotes.trim()) ||
    (updaterStatus?.releaseNotes && updaterStatus.releaseNotes.trim()) ||
    '';
  const effectiveReleaseName =
    releaseInfo?.releaseName ||
    updaterStatus?.releaseName ||
    `Version ${targetVersion}`;
  const effectiveReleaseDate =
    releaseInfo?.publishedAt || updaterStatus?.releaseDate || '';

  const cooldownRemainingMs = Math.max(0, cooldownUntil - now);
  const cooldownSeconds = Math.ceil(cooldownRemainingMs / 1000);
  const isButtonDisabled =
    isAnyChecking || isDownloading || cooldownRemainingMs > 0;
  const lastCheckedLabel = formatLastCheckedLabel(lastCheckedAt, now);
  const githubReleasesUrl =
    releaseInfo?.htmlUrl ||
    'https://github.com/Stamoose/Eorzea-Loot-Ledger/releases';

  const handleStartDownload = async () => {
    if (!canUseInAppUpdater || isDownloading || isDownloaded) return;
    setIsTriggeringDownload(true);
    try {
      if (onDownloadUpdate) {
        await onDownloadUpdate();
      } else if (window.electronAPI?.downloadUpdate) {
        await window.electronAPI.downloadUpdate();
      }
    } finally {
      setIsTriggeringDownload(false);
    }
  };

  const handleRestartToInstall = async () => {
    if (!canUseInAppUpdater || isTriggeringRestart) return;
    setIsTriggeringRestart(true);
    try {
      if (onInstallUpdate) {
        await onInstallUpdate();
      } else if (window.electronAPI?.quitAndInstall) {
        await window.electronAPI.quitAndInstall();
      }
    } catch {
      setIsTriggeringRestart(false);
    }
  };

  const headerTitle = isDownloaded
    ? 'Update Ready to Install'
    : isDownloading
    ? 'Downloading Update...'
    : isError
    ? 'Update Check Failed'
    : isAnyChecking
    ? 'Checking for Updates...'
    : hasUpdate
    ? 'Update Available'
    : 'Eorzea Loot Ledger';

  const headerSubtitle = isDownloaded
    ? `v${targetVersion} downloaded and verified — restart to apply.`
    : isDownloading
    ? `Fetching v${targetVersion} directly in the background.`
    : isError
    ? `Installed version: v${displayVersion}`
    : isAnyChecking
    ? `Installed version: v${displayVersion} · Contacting release channel`
    : hasUpdate
    ? `Installed version: v${displayVersion} · Ready to upgrade`
    : `Up to date · Installed version v${displayVersion}`;

  return (
    <div
      id="update-modal-backdrop"
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/82 backdrop-blur-md animate-fade-in app-no-drag"
      style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
      onClick={onClose}
    >
      <div className="relative w-full max-w-xl pointer-events-none">
        {/* Subtle teal/gold ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-10 sm:-inset-12 rounded-[44px] blur-3xl opacity-80 bg-[radial-gradient(ellipse_at_center,rgba(45,212,191,0.18)_0%,rgba(200,162,74,0.08)_48%,transparent_76%)]"
        />

        <div
          id="update-modal-container"
          className="pointer-events-auto relative z-10 w-full overflow-hidden rounded-2xl border border-[#c8a24a]/45 bg-[#080d16] text-slate-100 shadow-[0_28px_80px_rgba(0,0,0,0.88),0_0_48px_rgba(45,212,191,0.12)] app-no-drag"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Thin inner teal-gold bevel frame & flush corner brackets */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[5px] rounded-[11px] border border-teal-400/20"
          >
            <span className="absolute -top-px -left-px h-3 w-3 border-t border-l border-[#c8a24a]/70 rounded-tl-[11px]" />
            <span className="absolute -top-px -right-px h-3 w-3 border-t border-r border-[#c8a24a]/70 rounded-tr-[11px]" />
            <span className="absolute -bottom-px -left-px h-3 w-3 border-b border-l border-[#c8a24a]/70 rounded-bl-[11px]" />
            <span className="absolute -bottom-px -right-px h-3 w-3 border-b border-r border-[#c8a24a]/70 rounded-br-[11px]" />
          </div>

          {/* Crisp top accent rule */}
          <div className="h-[2px] w-full bg-gradient-to-r from-[#c8a24a]/80 via-teal-400 to-[#c8a24a]/80" />

          <div className="relative z-10 p-6 space-y-5 max-h-[88vh] overflow-y-auto custom-scrollbar">
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className={`p-2.5 rounded-xl border shrink-0 transition-colors ${
                    isDownloaded
                      ? 'border-teal-400/60 bg-teal-950/50 text-teal-300 shadow-[0_0_16px_rgba(45,212,191,0.28)]'
                      : isDownloading
                      ? 'border-cyan-400/50 bg-cyan-950/40 text-cyan-300 shadow-[0_0_14px_rgba(34,211,238,0.22)]'
                      : isError
                      ? 'border-rose-500/45 bg-rose-950/35 text-rose-300'
                      : isAnyChecking
                      ? 'border-cyan-500/40 bg-slate-900/80 text-cyan-300'
                      : hasUpdate
                      ? 'border-[#c8a24a]/60 bg-amber-950/35 text-[#f0d88b] shadow-[0_0_14px_rgba(200,162,74,0.2)]'
                      : 'border-teal-500/35 bg-teal-950/30 text-teal-300'
                  }`}
                >
                  {isDownloaded ? (
                    <RotateCcw className="w-5 h-5" />
                  ) : isDownloading || isAnyChecking ? (
                    <RefreshCw className="w-5 h-5 animate-spin" />
                  ) : isError ? (
                    <AlertTriangle className="w-5 h-5" />
                  ) : hasUpdate ? (
                    <ArrowUpCircle className="w-5 h-5" />
                  ) : (
                    <ShieldCheck className="w-5 h-5" />
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-display text-lg sm:text-[19px] font-bold tracking-[0.04em] text-[#faf0d7]">
                      {headerTitle}
                    </h2>
                    {(hasUpdate || isDownloaded || isDownloading) && (
                      <span className="px-2 py-0.5 text-[11px] font-mono font-semibold rounded bg-[#c8a24a]/15 text-[#f0d88b] border border-[#c8a24a]/50">
                        v{targetVersion}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5 font-sans">
                    {headerSubtitle}
                  </p>
                </div>
              </div>

              <button
                id="update-modal-close-button"
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg border border-transparent text-slate-400 hover:text-[#faf0d7] hover:border-slate-700 hover:bg-slate-800/70 transition cursor-pointer shrink-0"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Edition status strip */}
            {isElectron && (
              <div
                id="update-modal-edition-banner"
                className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs ${
                  effectiveIsPortable
                    ? 'border-[#c8a24a]/35 bg-[#121014] text-amber-100/90'
                    : 'border-teal-500/30 bg-[#0b1520] text-teal-100/90'
                }`}
              >
                <div className="min-w-0">
                  <span className="font-semibold text-[#faf0d7]">
                    {effectiveIsPortable ? 'Portable Edition:' : 'Desktop Edition:'}
                  </span>{' '}
                  <span className="text-slate-300">
                    {effectiveIsPortable
                      ? 'Standalone build — download updates manually from GitHub Releases.'
                      : 'In-app automatic updates enabled.'}
                  </span>
                </div>
                {effectiveIsPortable && (
                  <a
                    id="update-modal-open-releases-btn"
                    href={githubReleasesUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0d1722] hover:bg-slate-800 border border-[#c8a24a]/45 text-[#f0d88b] font-medium whitespace-nowrap shrink-0 transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    GitHub Releases
                  </a>
                )}
              </div>
            )}

            {/* Inline Downloading Progress Card */}
            {isDownloading && (
              <div
                id="update-modal-progress-panel"
                className="rounded-xl border border-teal-500/35 bg-[#0a131f] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="font-display font-semibold tracking-[0.04em] text-teal-200 uppercase text-[11px]">
                    Downloading v{targetVersion}
                  </span>
                  <span className="font-mono font-semibold text-cyan-200 tabular-nums">
                    {progressPercent.toFixed(0)}%
                  </span>
                </div>

                {/* Glowing teal progress bar */}
                <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-[#050910] border border-cyan-500/25">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-teal-500 via-cyan-400 to-sky-400 shadow-[0_0_14px_rgba(45,212,191,0.65)] transition-[width] duration-200 ease-out"
                    style={{ width: `${Math.max(2, progressPercent)}%` }}
                  />
                </div>

                <div className="flex items-center justify-between gap-3 text-[11px] font-mono text-slate-400 tabular-nums">
                  <span>
                    {totalBytes > 0
                      ? `${formatBytesMB(transferredBytes)} / ${formatBytesMB(totalBytes)}`
                      : 'Preparing installer package...'}
                  </span>
                  <span>{transferSpeed || (progressPercent > 0 ? 'Streaming...' : '')}</span>
                </div>
              </div>
            )}

            {/* Inline Error State */}
            {isError && (
              <div
                id="update-modal-error-panel"
                className="rounded-xl border border-rose-500/35 bg-[#150c12] p-4 space-y-3"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs font-semibold text-rose-200">
                      Unable to complete update operation
                    </p>
                    <p className="text-xs text-slate-300/90 break-words leading-relaxed">
                      {updaterStatus?.message ||
                        'Could not reach the release feed. Please check your connection and try again.'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    id="update-modal-retry-btn"
                    type="button"
                    onClick={hasUpdate ? handleStartDownload : onManualCheck}
                    disabled={isAnyChecking}
                    className="inline-flex items-center gap-1.5 py-2 px-3.5 rounded-lg border border-teal-400/45 bg-[#0c1a24] hover:bg-teal-950/70 text-xs font-semibold text-teal-100 transition cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-teal-300 ${isAnyChecking ? 'animate-spin' : ''}`} />
                    {hasUpdate ? 'Retry Download' : 'Retry Check'}
                  </button>

                  <a
                    id="update-modal-error-fallback-link"
                    href={githubReleasesUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 py-2 px-3.5 rounded-lg border border-slate-700/80 bg-[#0c121d] hover:bg-slate-800 text-xs font-medium text-slate-300 hover:text-white transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    GitHub Releases
                  </a>
                </div>
              </div>
            )}

            {/* Main Update Available / Downloaded Body */}
            {hasUpdate ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-slate-800/90 bg-[#0c1320]/90 p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-800/80 pb-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Tag className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                      <span className="font-semibold text-[#faf0d7] truncate">
                        {effectiveReleaseName}
                      </span>
                    </div>
                    {effectiveReleaseDate && (
                      <div className="flex items-center gap-1 text-slate-400 shrink-0">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{new Date(effectiveReleaseDate).toLocaleDateString()}</span>
                      </div>
                    )}
                  </div>

                  <div>
                    <h4 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400 mb-1.5">
                      Release Notes &amp; Highlights
                    </h4>
                    <div className="max-h-52 overflow-y-auto pr-2 text-xs text-slate-300 leading-relaxed font-sans bg-[#060a12]/80 p-3.5 rounded-lg border border-slate-800/70 custom-scrollbar">
                      {effectiveReleaseNotes ? (
                        <ReactMarkdown
                          components={{
                            h1: ({ children }) => (
                              <h5 className="font-display text-sm font-bold text-[#faf0d7] mt-2.5 first:mt-0 mb-1.5">
                                {children}
                              </h5>
                            ),
                            h2: ({ children }) => (
                              <h5 className="text-[13px] font-bold text-teal-300 mt-2.5 first:mt-0 mb-1">
                                {children}
                              </h5>
                            ),
                            h3: ({ children }) => (
                              <h6 className="text-xs font-bold text-[#f0d88b] mt-2 first:mt-0 mb-1">
                                {children}
                              </h6>
                            ),
                            h4: ({ children }) => (
                              <h6 className="text-xs font-semibold text-slate-200 mt-1.5 first:mt-0 mb-1">
                                {children}
                              </h6>
                            ),
                            p: ({ children }) => (
                              <p className="text-xs text-slate-300 leading-relaxed mb-2 last:mb-0">
                                {children}
                              </p>
                            ),
                            strong: ({ children }) => (
                              <strong className="font-semibold text-white">{children}</strong>
                            ),
                            em: ({ children }) => (
                              <em className="italic text-slate-200">{children}</em>
                            ),
                            code: ({ children }) => (
                              <code className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">
                                {children}
                              </code>
                            ),
                            pre: ({ children }) => (
                              <pre className="font-mono text-[11px] bg-[#0B101B] border border-slate-800 rounded-lg p-2.5 overflow-x-auto my-2 text-cyan-200">
                                {children}
                              </pre>
                            ),
                            ul: ({ children }) => (
                              <ul className="list-disc pl-4 space-y-1 my-1.5 text-slate-300">
                                {children}
                              </ul>
                            ),
                            ol: ({ children }) => (
                              <ol className="list-decimal pl-4 space-y-1 my-1.5 text-slate-300">
                                {children}
                              </ol>
                            ),
                            li: ({ children }) => (
                              <li className="leading-relaxed marker:text-teal-400">{children}</li>
                            ),
                            a: ({ href, children }) => (
                              <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
                              >
                                {children}
                              </a>
                            ),
                            blockquote: ({ children }) => (
                              <blockquote className="border-l-2 border-teal-500/50 pl-3 text-slate-400 italic my-2">
                                {children}
                              </blockquote>
                            ),
                            hr: () => <hr className="border-slate-800 my-2.5" />,
                          }}
                        >
                          {effectiveReleaseNotes.replace(/\r\n/g, '\n').trim()}
                        </ReactMarkdown>
                      ) : (
                        <p className="text-slate-400">
                          Release v{targetVersion} is ready to install. Check GitHub Releases for full details if needed.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Primary & Secondary Actions */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {canUseInAppUpdater ? (
                    isDownloaded ? (
                      <button
                        id="update-modal-restart-install-btn"
                        type="button"
                        onClick={handleRestartToInstall}
                        disabled={isTriggeringRestart}
                        className="flex-1 min-w-[200px] inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-[#c8a24a]/70 bg-gradient-to-r from-[#1a2c38] via-[#13323b] to-[#1a2c38] hover:border-[#f0d88b] hover:shadow-[0_0_20px_rgba(45,212,191,0.28)] text-[#faf0d7] font-display font-semibold tracking-[0.04em] text-sm transition cursor-pointer disabled:opacity-60"
                      >
                        <RotateCcw className={`w-4 h-4 text-teal-300 ${isTriggeringRestart ? 'animate-spin' : ''}`} />
                        {isTriggeringRestart ? 'Restarting...' : 'Restart to Update'}
                      </button>
                    ) : isDownloading ? (
                      <button
                        id="update-modal-downloading-btn"
                        type="button"
                        disabled
                        className="flex-1 min-w-[200px] inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-teal-500/40 bg-[#0b1824] text-teal-200 font-semibold text-sm opacity-90 cursor-not-allowed"
                      >
                        <RefreshCw className="w-4 h-4 text-teal-300 animate-spin" />
                        Downloading ({progressPercent.toFixed(0)}%)
                      </button>
                    ) : (
                      <button
                        id="update-modal-download-inapp-btn"
                        type="button"
                        onClick={handleStartDownload}
                        className="flex-1 min-w-[200px] inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-teal-400/65 bg-gradient-to-r from-[#0e2630] via-[#11313c] to-[#0e2630] hover:border-teal-300 hover:shadow-[0_0_20px_rgba(45,212,191,0.3)] text-teal-100 font-display font-semibold tracking-[0.04em] text-sm transition cursor-pointer"
                      >
                        <Download className="w-4 h-4 text-teal-300" />
                        Download Update
                      </button>
                    )
                  ) : (
                    <a
                      id="update-modal-download-exe"
                      href={releaseInfo?.downloadUrl || githubReleasesUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 min-w-[200px] inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-teal-400/60 bg-gradient-to-r from-[#0e2630] via-[#11313c] to-[#0e2630] hover:border-teal-300 hover:shadow-[0_0_18px_rgba(45,212,191,0.28)] text-teal-100 font-display font-semibold tracking-[0.04em] text-sm transition"
                    >
                      <Download className="w-4 h-4 text-teal-300" />
                      Download from GitHub
                    </a>
                  )}

                  <a
                    id="update-modal-view-github"
                    href={releaseInfo?.htmlUrl || githubReleasesUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl border border-slate-700/90 bg-[#0d1420] hover:bg-slate-800/90 hover:border-[#c8a24a]/40 text-slate-200 font-medium text-xs transition whitespace-nowrap"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[#c8a24a]" />
                    Release Notes
                  </a>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {!isError && (
                  <div className="text-center py-2 space-y-3">
                    <div className="mx-auto w-11 h-11 rounded-full bg-[#0c1b24] border border-teal-500/40 flex items-center justify-center text-teal-300 shadow-[0_0_16px_rgba(45,212,191,0.16)]">
                      {isAnyChecking ? (
                        <RefreshCw className="w-5 h-5 animate-spin text-cyan-300" />
                      ) : (
                        <CheckCircle2 className="w-5 h-5" />
                      )}
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-[#faf0d7]">
                        {isAnyChecking
                          ? 'Checking for newer releases...'
                          : releaseInfo?.statusMessage ||
                            'You are running the latest version of Eorzea Loot Ledger.'}
                      </p>
                      <p className="text-xs text-slate-400 max-w-sm mx-auto">
                        {isAnyChecking
                          ? canUseInAppUpdater
                            ? 'Verifying latest desktop release metadata.'
                            : 'Querying GitHub Releases for newer builds.'
                          : releaseInfo?.statusMessage
                          ? 'No release artifacts have been published on GitHub yet for Stamoose/Eorzea-Loot-Ledger.'
                          : canUseInAppUpdater
                          ? 'Check anytime to download and install updates without leaving the app.'
                          : 'Click below to check GitHub Releases for newer desktop builds, or review the changelog.'}
                      </p>
                    </div>

                    <div className="pt-1 flex flex-col items-center gap-2">
                      <div className="flex flex-wrap items-center justify-center gap-2.5">
                        <button
                          id="update-modal-manual-recheck"
                          type="button"
                          onClick={onManualCheck}
                          disabled={isButtonDisabled}
                          className="inline-flex items-center justify-center gap-2 py-2 px-4 rounded-xl border border-teal-500/35 bg-[#0c1722] hover:bg-[#102231] hover:border-teal-400/55 text-xs font-medium text-teal-100 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <RefreshCw
                            className={`w-3.5 h-3.5 text-teal-300 ${
                              isAnyChecking ? 'animate-spin' : ''
                            }`}
                          />
                          {isAnyChecking
                            ? 'Checking...'
                            : cooldownSeconds > 0
                            ? `Check for Updates (${cooldownSeconds}s)`
                            : 'Check for Updates'}
                        </button>

                        <a
                          id="update-modal-view-patch-notes"
                          href={githubReleasesUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-xl border border-[#c8a24a]/35 bg-[#121319] hover:bg-[#191a22] hover:border-[#c8a24a]/60 text-xs font-medium text-[#e5cf8e] transition"
                        >
                          <FileText className="w-3.5 h-3.5 text-[#c8a24a]" />
                          GitHub Releases
                          <ExternalLink className="w-3 h-3 opacity-80" />
                        </a>
                      </div>
                      <p
                        id="update-modal-last-checked"
                        className="text-[11px] text-slate-400"
                      >
                        {lastCheckedLabel}
                      </p>
                    </div>
                  </div>
                )}

                {/* Release Notes / Changelog History */}
                <div className="rounded-xl border border-slate-800/90 bg-[#0b121e]/85 p-4 space-y-3 text-left">
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
                      <FileText className="w-3.5 h-3.5 text-teal-400" />
                      <span>Changelog &amp; Release Notes</span>
                    </div>
                    <span className="text-[11px] font-mono text-teal-300">v{displayVersion}</span>
                  </div>

                  <div className="max-h-56 overflow-y-auto pr-2 space-y-4 text-xs text-slate-300 leading-relaxed custom-scrollbar">
                  {/* v1.7.3 */}
                  <div className="space-y-2 pb-3 border-b border-slate-700/50">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-bold text-teal-300 font-mono">v1.7.3</span>
                        <span className="text-[11px] text-slate-400">Dec 25, 2026</span>
                      </div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-teal-500/15 text-teal-300 border border-teal-500/35">
                        Current
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      <h5 className="text-[11px] font-bold uppercase tracking-wider text-teal-300">
                        Added &amp; Changed
                      </h5>
                      <ul className="list-disc pl-4 space-y-1.5 text-slate-300">
                        <li className="leading-relaxed marker:text-teal-400">
                          <strong className="font-semibold text-white">Equipment Inspector &amp; Upgrade Recommendations:</strong> Prioritized character-level capstone and owned-storage upgrades over low-level stepping-stone gear (tucking lower-level alternatives into a collapsible <em>Leveling Alternatives</em> section in the modal), sorted the top 3 inline cards ascending left-to-right by iLvl, and added equip level requirements (<code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">Lv XX • iLvl XXX</code>) across both views.
                        </li>
                        <li className="leading-relaxed marker:text-teal-400">
                          <strong className="font-semibold text-white">Sidebar Theme-Matched Hover Highlights:</strong> Applied per-section theme-matched hover background washes, borders, and icon/text accents across all sidebar navigation items (including bags and retainers), matching the existing <strong className="font-semibold text-white">Lifestyle Progression</strong> and <strong className="font-semibold text-white">Limited Jobs Codex</strong> behavior.
                        </li>
                      </ul>
                    </div>
                    <div className="space-y-1.5 pt-1">
                      <h5 className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                        Fixed
                      </h5>
                      <ul className="list-disc pl-4 space-y-1.5 text-slate-300">
                        <li className="leading-relaxed marker:text-teal-400">
                          <strong className="font-semibold text-white">Gear Paperdoll Border Consistency:</strong> Removed the dominant-color override (<code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">sampleIconBorderColor</code>) on <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">GearCalloutCard</code> that caused the <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">HANDS</code> slot (<strong className="font-semibold text-white">Augmented Scaevan Armguards of Striking</strong>) to render with a red border; all equipped cards now use standard rarity/slot border styling.
                        </li>
                      </ul>
                    </div>
                  </div>

                  {/* v1.7.2 */}
                  <div className="space-y-2 pb-3 border-b border-slate-700/50">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-bold text-cyan-300 font-mono">v1.7.2</span>
                        <span className="text-[11px] text-slate-400">Dec 25, 2026</span>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <h5 className="text-[11px] font-bold uppercase tracking-wider text-teal-300">
                        Added &amp; Changed
                      </h5>
                      <ul className="list-disc pl-4 space-y-1.5 text-slate-300">
                        <li className="leading-relaxed marker:text-teal-400">
                          <strong className="font-semibold text-white">In-App Auto-Updater (<code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">electron-updater</code>):</strong> Replaced the plain GitHub Releases link in the Electron desktop app with an inline auto-updater wired via main/preload IPC (<code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">checkForUpdates</code>, <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">downloadUpdate</code>, <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">quitAndInstall</code>) against <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">Stamoose/Eorzea-Loot-Ledger</code>.
                        </li>
                        <li className="leading-relaxed marker:text-teal-400">
                          <strong className="font-semibold text-white">Custom-Themed Updater UI:</strong> Built all update states (<code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">Checking...</code>, <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">Update Available</code>, download progress bar with %/MB/speed, <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">Restart to Update</code>, and retryable errors) directly into the app&apos;s dark-slate, teal/cyan, gold-bordered, serif-titled modal and footer badge with zero native OS popups. Browser and portable builds keep the GitHub Releases fallback link.
                        </li>
                        <li className="leading-relaxed marker:text-teal-400">
                          <strong className="font-semibold text-white">Installer Compatibility:</strong> Disabled differential blockmap downloads so updates apply cleanly with the custom Windows installer.
                        </li>
                      </ul>
                    </div>
                  </div>

                  {/* v1.7.1 */}
                  <div className="space-y-2 pb-3 border-b border-slate-700/50">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-bold text-cyan-300 font-mono">v1.7.1</span>
                        <span className="text-[11px] text-slate-400">Dec 23, 2026</span>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <h5 className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                        Added &amp; Changed
                      </h5>
                      <ul className="list-disc pl-4 space-y-1.5 text-slate-300">
                        <li className="leading-relaxed marker:text-cyan-400">
                          <strong className="font-semibold text-white">Lifestyle Progression:</strong> Added the <strong className="font-semibold text-white">Island Sanctuary &amp; Cosmic Exploration</strong> tracker with a dedicated Pink/Fuchsia theme, flush corner tick brackets, radial header wash, enlarged <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">64×64</code> icons for Rare Pasture Animals and collectibles, currency icons replacing raw ID badges, and a compact Cosmic Tools jump card linking to <strong className="font-semibold text-white">Relic Weapon &amp; Tool Planner</strong>.
                        </li>
                        <li className="leading-relaxed marker:text-cyan-400">
                          <strong className="font-semibold text-white">Item Details &amp; Classification:</strong> Fixed <strong className="font-semibold text-white">Forgotten Fragment of Tenacity</strong> classification/styling, updated <strong className="font-semibold text-white">Uolon Horn Token</strong> acquisition text, and stacked slash-separated multi-location <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">RECOMMENDED ACTION</code> entries vertically.
                        </li>
                      </ul>
                    </div>
                    <div className="space-y-1.5 pt-1">
                      <h5 className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                        Fixed
                      </h5>
                      <ul className="list-disc pl-4 space-y-1.5 text-slate-300">
                        <li className="leading-relaxed marker:text-cyan-400">
                          <strong className="font-semibold text-white">Market Board:</strong> Fixed <strong className="font-semibold text-white">Excalibur</strong> data center mapping (<code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">Aether</code> → <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">Primal</code>), raised the active listings cap on <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">All NA</code> / DC queries to ~50 listings inside a scrollable container, and added a relative &ldquo;Last updated&rdquo; timestamp (sourced from Universalis <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">lastUploadTime</code>) next to the Sale History / Active Listings header with the exact date/time on hover.
                        </li>
                        <li className="leading-relaxed marker:text-cyan-400">
                          <strong className="font-semibold text-white">Inventory Sync Baseline:</strong> Fixed initial login/relay snapshot handling and added a bulk-change guard so existing items are no longer falsely flagged as <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">New!</code>.
                        </li>
                      </ul>
                    </div>
                  </div>

                  {/* v1.7.0 */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-bold text-cyan-300 font-mono">v1.7.0</span>
                        <span className="text-[11px] text-slate-400">Dec 20, 2026</span>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <h5 className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                        Added
                      </h5>
                      <ul className="list-disc pl-4 space-y-1.5 text-slate-300">
                        <li className="leading-relaxed marker:text-cyan-400">
                          <strong className="font-semibold text-white">Limited Jobs Codex Tab:</strong> Added a dedicated sidebar tab tracking <strong className="font-semibold text-white">Blue Mage Spellbook</strong> (#001–#124) and <strong className="font-semibold text-white">Beastmaster</strong> (#01–#50) with segmented sub-tab navigation and unified Grid/Cards views.
                        </li>
                        <li className="leading-relaxed marker:text-cyan-400">
                          <strong className="font-semibold text-white">Blue Mage Spellbook &amp; Inspection Modal:</strong> Full read-only spell codex with official action icons (via <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">/api/icon</code> proxy with fallbacks), compact metadata, corner-aligned <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">Soloable</code> / <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">Party Req.</code> indicators, and a click-to-inspect modal with stacked acquisition sources and unlock notes.
                        </li>
                        <li className="leading-relaxed marker:text-cyan-400">
                          <strong className="font-semibold text-white">Beastmaster Tracker &amp; Inspection Modal:</strong> Read-only bestiary checklist with official FFXIV icons, compact metadata, <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">Tamed</code>/<code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">Untamed</code> and <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">Unlocked</code>/<code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">Locked</code> indicators, and a click-to-inspect modal showing habitat conditions, weather, unlock &amp; Kornago Gourd notes, and companion ability status.
                        </li>
                      </ul>
                    </div>
                    <div className="space-y-1.5 pt-1">
                      <h5 className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                        Changed
                      </h5>
                      <ul className="list-disc pl-4 space-y-1.5 text-slate-300">
                        <li className="leading-relaxed marker:text-cyan-400">
                          <strong className="font-semibold text-white">Icon Sizing:</strong> Enlarged Limited Jobs Codex icons to edge-to-edge <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">64×64</code> on Grid cards and inspection modal headers, and <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">48×48</code> on compact Cards/List rows.
                        </li>
                        <li className="leading-relaxed marker:text-cyan-400">
                          <strong className="font-semibold text-white">Field Operations (Bozja &amp; Zadnor):</strong> Enlarged the Resistance Honors / Rays official status icons (Ray of Valor, Ray of Fortitude, Ray of Succor) for clearer stack and emblem legibility.
                        </li>
                        <li className="leading-relaxed marker:text-cyan-400">
                          <strong className="font-semibold text-white">Card Density &amp; De-Pilling:</strong> Replaced pill-box clutter with clean dot-separated metadata lines, moved inline Beastmaster unlock notes exclusively into the inspection modal for uniform row heights, and made the <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">Utility &amp; Verdict</code> tab non-interactive when it is the only tab.
                        </li>
                      </ul>
                    </div>
                  </div>

                  {/* v1.6.0 */}
                  <div className="space-y-2 border-t border-slate-800/80 pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-bold text-slate-200 font-mono">v1.6.0</span>
                        <span className="text-[11px] text-slate-400">Dec 18, 2026</span>
                      </div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Previous
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      <h5 className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                        UI &amp; Layout Overhaul
                      </h5>
                      <ul className="list-disc pl-4 space-y-1.5 text-slate-300">
                        <li className="leading-relaxed marker:text-cyan-400">
                          <strong className="font-semibold text-white">Outer Window Frame (<code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">RpgFrame</code>):</strong> Added the double-line gunmetal-and-gold outer rim with metallic gradient bevels, corner brackets with cyan diamond cores, and top-center filigree crest.
                        </li>
                        <li className="leading-relaxed marker:text-cyan-400">
                          <strong className="font-semibold text-white">Centered Footer Bar:</strong> Unified <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">DAWNTRAIL 7.5 | v1.6.0 | Dalamud Relay · Offline</code> and made <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">Offline</code> plain, non-clickable inline text.
                        </li>
                        <li className="leading-relaxed marker:text-cyan-400">
                          <strong className="font-semibold text-white">Per-Page Color Themes:</strong> Applied clean dark recessed cards with distinct per-page accents — Raid Gear &amp; Tokens (indigo), Relic Weapon &amp; Tool Planner (amber), Currency Exchange (cyan/sky), and Duty Loot &amp; Collectibles (emerald/teal).
                        </li>
                        <li className="leading-relaxed marker:text-cyan-400">
                          <strong className="font-semibold text-white">Raid Gear &amp; Tokens Redesign:</strong> Rebuilt tier headers into clean dark accordion cards matching Triple Triad &amp; Gold Saucer and Quest Progression, with left-aligned text and a slim bottom progress bar.
                        </li>
                        <li className="leading-relaxed marker:text-cyan-400">
                          <strong className="font-semibold text-white">Relic Weapon &amp; Tool Planner:</strong> Cleaned up the 4-column <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">PER-JOB PROGRESS</code> grid, defaulted to Step 1 on load, removed truncated job names/unlock pills, and locked emerald green for completed pips and amber for the active step.
                        </li>
                        <li className="leading-relaxed marker:text-cyan-400">
                          <strong className="font-semibold text-white">Duty Loot &amp; Collectibles:</strong> Enlarged item icons to flush 80×80 left-side cards with no inner horizontal divider.
                        </li>
                        <li className="leading-relaxed marker:text-cyan-400">
                          <strong className="font-semibold text-white">Gear &amp; Upgrades:</strong> Made the bottom character stat bar non-interactive and added CORS-safe <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">&lt;canvas&gt;</code> border color sampling with <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">/api/icon</code> fallback (WIP).
                        </li>
                      </ul>
                    </div>
                    <div className="space-y-1.5 pt-1">
                      <h5 className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                        Performance &amp; Sync Fixes
                      </h5>
                      <ul className="list-disc pl-4 space-y-1.5 text-slate-300">
                        <li className="leading-relaxed marker:text-cyan-400">
                          <strong className="font-semibold text-white">Fixed Preview Proxy Rate-Limiting (<code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">429</code>):</strong> Replaced 1-second full-snapshot polling (<code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">~7.58 MB</code>/response) with compacted summary entries, incremental <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">?since=</code> filtering (<code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">~240 bytes</code>), and a 20-second SSE-backed heartbeat (60s in background tabs) with exponential backoff. Real-time loot events still push immediately over SSE.
                        </li>
                        <li className="leading-relaxed marker:text-cyan-400">
                          <strong className="font-semibold text-white">Lazy-Loading:</strong> Deferred inactive tabs, modals, <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">Gear &amp; Upgrades</code>, setup wizards, and the 1.6 MB quest catalog.
                        </li>
                      </ul>
                    </div>
                  </div>

                  {/* v1.5.6 */}
                  <div className="space-y-2 border-t border-slate-800/80 pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-bold text-slate-200 font-mono">v1.5.6</span>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Previous
                      </span>
                    </div>
                    <ul className="list-disc pl-4 space-y-1.5 text-slate-300">
                      <li className="leading-relaxed marker:text-cyan-400">
                        <strong className="font-semibold text-white">Live Bozja &amp; Zadnor Lost Finds Cache Sync:</strong> Added live scanning and in-memory snapshot persistence of your Bozja &amp; Zadnor Lost Finds Cache inventory and unlocked/discovered progress via the C# Dalamud plugin.
                      </li>
                      <li className="leading-relaxed marker:text-cyan-400">
                        <strong className="font-semibold text-white">1:1 7-Category Lost Actions Codex:</strong> Reorganized all 99 Lost Actions into the 7 official FFXIV categories (Offensive, Defensive, Restorative, Beneficial, Tactical, Detrimental, Item-Related) with category icons, accurate source Forgotten Fragment mappings, and exact in-game Cache slot ordering.
                      </li>
                      <li className="leading-relaxed marker:text-cyan-400">
                        <strong className="font-semibold text-white">Streamlined Action Counters &amp; Unified 2-State Cards:</strong> Replaced cluttered per-card counters with clean <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">X / 200</code> Cache stock indicators and standardized all Field Operations cards into a consistent 2-state Owned vs. Unowned color system.
                      </li>
                      <li className="leading-relaxed marker:text-cyan-400">
                        <strong className="font-semibold text-white">Clickable Forgotten Fragment Appraisal Outcomes:</strong> Added clickable <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">Appraises Into</code> Lost Action links with official icons inside the Item Inspector modal while keeping overview grid cards compact.
                      </li>
                      <li className="leading-relaxed marker:text-cyan-400">
                        <strong className="font-semibold text-white">Live Bozjan Cluster Tracking &amp; Cleaner Headers:</strong> Mapped Bozjan Clusters to sync directly from FFXIV&apos;s Special Currency storage (updating both the Bozja currency grid and map pin tracker) and removed redundant progress bars and summary strips from Field Operations headers.
                      </li>
                    </ul>
                  </div>

                  {/* v1.5.5 */}
                  <div className="space-y-2 border-t border-slate-800/80 pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-bold text-slate-200 font-mono">v1.5.5</span>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Previous
                      </span>
                    </div>
                    <ul className="list-disc pl-4 space-y-1.5 text-slate-300">
                      <li className="leading-relaxed marker:text-cyan-400">
                        <strong className="font-semibold text-white">Retired &amp; Legacy Item Completionist Exclusion:</strong> Kept legacy/unobtainable items (such as removed Belts and unaugmented Tomestone gear) in the item database and Item Inspector while excluding unowned retired items from completionist progress bar denominators.
                      </li>
                      <li className="leading-relaxed marker:text-cyan-400">
                        <strong className="font-semibold text-white">Compact Card Exchange Pills &amp; Click-to-Copy Inspector Coordinates:</strong> Simplified inventory card exchange badges by keeping coordinates inside the Item Inspector (with click-to-copy), redesigned <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">Shops &amp; Trade-ins</code> rows into 3-line cards, listed exact per-location stock rows, and tightened <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">RECOMMENDED ACTION</code> verdicts.
                      </li>
                      <li className="leading-relaxed marker:text-cyan-400">
                        <strong className="font-semibold text-white">Glamour Dye Channel Filter &amp; Tooltip Footer Polish:</strong> Added a Dye Channels dropdown (<code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">All Dyes</code>, <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">2 Dye Channels</code>, <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">1 Dye Channel</code>, <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">Undyeable</code>), tightened sub-tab count spacing, and prevented hover tooltip footers from wrapping on multi-digit NPC prices.
                      </li>
                    </ul>
                  </div>

                  {/* v1.5.4 */}
                  <div className="space-y-2 border-t border-slate-800/80 pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-bold text-slate-200 font-mono">v1.5.4</span>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Previous
                      </span>
                    </div>
                    <ul className="list-disc pl-4 space-y-1.5 text-slate-300">
                      <li className="leading-relaxed marker:text-cyan-400">
                        <strong className="font-semibold text-white">Responsive Page Headers &amp; Narrow-Viewport Support:</strong> Unified page headers into a compact 2-line layout without redundant subtitle copy, added responsive 2-column stat wrapping on compressed viewports, and collapsed the sidebar into a toggleable drawer below 1024px.
                      </li>
                      <li className="leading-relaxed marker:text-cyan-400">
                        <strong className="font-semibold text-white">Currency Exchange Overhaul &amp; Market Board Profit Spender:</strong> Added full vendor catalogs (including the <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">Other</code> tab, Framer&apos;s Kits, and crafting reagents), scoped completion bars strictly to permanent collectibles, and added live Universalis <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">Sales</code> velocity, <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">Qty</code>, <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">Sells for</code>, and <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">Total Gil</code> profit tables per currency.
                      </li>
                      <li className="leading-relaxed marker:text-cyan-400">
                        <strong className="font-semibold text-white">Bozja &amp; Zadnor Codex Expansion &amp; Ray Emblems:</strong> Expanded the Lost Actions Codex to all 99 official Bozja/Zadnor actions and 36 Forgotten Fragments with compact <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">Holster · Bag</code> counters, a structured Lost Finds Holster grid, and official in-game <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">Ray of Valor</code>, <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">Ray of Fortitude</code>, and <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40">Ray of Succor</code> buff icons.
                      </li>
                      <li className="leading-relaxed marker:text-cyan-400">
                        <strong className="font-semibold text-white">Automated Relic Unlocks &amp; Streamlined Character Header:</strong> Automated one-time relic prerequisites directly from synced Quest and Achievement data, removed the manual Lodestone sync modal and header sync button, and wired the top-right character badge directly to <em>Gear &amp; Upgrades</em>.
                      </li>
                      <li className="leading-relaxed marker:text-cyan-400">
                        <strong className="font-semibold text-white">Item Inspector Recipe Chains &amp; Icon Fallbacks:</strong> Added mini item icons, hover tooltips, and click-to-inspect drilldown links for crafted outputs and required recipe ingredients, added automatic XIVAPI v2/GarlandTools icon fallbacks for Patch 7.4 materials, cleaned up stat readouts on upgrade cards, and fixed desynthesis text wrapping.
                      </li>
                      <li className="leading-relaxed marker:text-cyan-400">
                        <strong className="font-semibold text-white">Accurate Acquisition Source Detection &amp; Uninstaller Fix:</strong> Added same-tick currency/token spend correlation and Dalamud shop/market/duty context tracking to distinguish vendor exchanges from duty drops in <em>Recently Looted &amp; Acquired</em>, and fixed process/cache locks in the Windows NSIS uninstaller.
                      </li>
                    </ul>
                  </div>

                  {/* v1.5.3 */}
                  <div className="space-y-2 border-t border-slate-800/80 pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-bold text-slate-200 font-mono">v1.5.3</span>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Previous
                      </span>
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-slate-400">
                      <li className="leading-relaxed marker:text-slate-500">
                        <strong className="font-semibold text-slate-200">Coffer Contents &amp; Reward Preview:</strong> Gear, weapon, and attire coffers now display all selectable reward items in the Item Inspector with job tags, item levels, owned badges, hover tooltips, and click-to-inspect navigation with a header Back button.
                      </li>
                      <li className="leading-relaxed marker:text-slate-500">
                        <strong className="font-semibold text-slate-200">Upgrade &amp; Relic Item Progression Chains:</strong> Upgradeable non-relic gear (Primal weapons, Augmented Tomestone, Crafted) and all combat/DoH/DoL relic series now preview exact next-stage items with icons, item level jumps, materials, vendor locations, ownership status, and bidirectional drilldown navigation.
                      </li>
                      <li className="leading-relaxed marker:text-slate-500">
                        <strong className="font-semibold text-slate-200">Inventory MB vs. NPC Price Comparison Overhaul:</strong> Unified Market Board and NPC sell lines into clean <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-slate-800/90 text-slate-300">MB (World): X Gil</code> and <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-slate-800/90 text-slate-300">NPC: X Gil</code> rows without redundant pills, dynamically highlighting whichever sell route yields more Gil in green.
                      </li>
                      <li className="leading-relaxed marker:text-slate-500">
                        <strong className="font-semibold text-slate-200">Market Board HQ/NQ Sale History &amp; Chart Framing:</strong> Normalized Universalis queries to base item IDs so HQ items fetch live prices and plot combined HQ/NQ sale history; added top price row dividers and anchored the sparkline chart with X/Y axes and gridlines.
                      </li>
                      <li className="leading-relaxed marker:text-slate-500">
                        <strong className="font-semibold text-slate-200">Quest Progression Header &amp; Hierarchy Overhaul:</strong> Rebuilt Quest Progression with crisp unboxed stat blocks, responsive wrap filters, and clean sub-tab hierarchy.
                      </li>
                      <li className="leading-relaxed marker:text-slate-500">
                        <strong className="font-semibold text-slate-200">Specific Shop Currencies, Inspector Dividers &amp; Metadata Stability:</strong> Displayed exact exchange currency names instead of generic tokens, added top price dividers in Market Board, and fixed endless metadata spinners with proper AbortController timeouts.
                      </li>
                      <li className="leading-relaxed marker:text-slate-500">
                        <strong className="font-semibold text-slate-200">Inventory <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-slate-800/90 text-slate-300">New!</code> Snapshot &amp; Bozja Sync Updates:</strong> Improved live bag snapshot comparisons and Bozja/Field Operations live sync accuracy.
                      </li>
                    </ul>
                  </div>

                  {/* v1.5.2 */}
                  <div className="space-y-2 border-t border-slate-800/80 pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-bold text-slate-200 font-mono">v1.5.2</span>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Previous</span>
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-slate-400">
                      <li className="leading-relaxed marker:text-slate-500">
                        <strong className="font-semibold text-slate-200">Live Dalamud Sync &amp; Storage Snapshots:</strong> Enhanced multi-container synchronization across Armoury Chest, Retainers, Saddlebag, Glamour Dresser, and Armoire with <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-slate-800/90 text-slate-300">New!</code> acquisition tracking and Market Board valuation.
                      </li>
                      <li className="leading-relaxed marker:text-slate-500">
                        <strong className="font-semibold text-slate-200">Field Operations &amp; Completionist Tracking:</strong> Expanded Bozja, Eureka, Occult Crescent, Raid Gear, Duty Loot, and Triple Triad tracking with real-time progress metrics.
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="border-t border-slate-800/80 pt-3 flex items-center justify-between text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span>Repository:</span>
              <a
                id="update-modal-repo-link"
                href="https://github.com/Stamoose/Eorzea-Loot-Ledger"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-cyan-400/90 hover:text-amber-300 underline decoration-cyan-500/35 hover:decoration-amber-400/70 underline-offset-2 transition-colors"
              >
                Stamoose/Eorzea-Loot-Ledger
                <ExternalLink className="w-3 h-3" />
              </a>
            </span>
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
    </div>
  );
}

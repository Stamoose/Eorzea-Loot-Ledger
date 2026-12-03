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
} from 'lucide-react';
import {
  AppReleaseInfo,
  CURRENT_APP_VERSION,
  formatLastCheckedLabel,
} from '../services/updateService';
import type { AppTabId } from './SideNav';
import { getTabModalGlowPreset } from '../utils/modalThemeGlow';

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
  activeSectionTab,
}: UpdateNotificationModalProps) {
  const [now, setNow] = useState<number>(() => Date.now());
  const [detectedPortable, setDetectedPortable] = useState<boolean>(isPortable);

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

  if (!isOpen) return null;

  const displayVersion = (appVersion || CURRENT_APP_VERSION).replace(/^v/i, '').trim();
  const hasUpdate = releaseInfo?.hasUpdate;
  const cooldownRemainingMs = Math.max(0, cooldownUntil - now);
  const cooldownSeconds = Math.ceil(cooldownRemainingMs / 1000);
  const isButtonDisabled = isChecking || cooldownRemainingMs > 0;
  const lastCheckedLabel = formatLastCheckedLabel(lastCheckedAt, now);
  const isElectron =
    typeof window !== 'undefined' && Boolean(window.electronAPI?.isElectron);
  const effectiveIsPortable = isPortable || detectedPortable;
  const githubReleasesUrl =
    releaseInfo?.htmlUrl || 'https://github.com/Stamoose/Eorzea-Loot-Ledger/releases';

  const modalGlow = getTabModalGlowPreset(activeSectionTab);

  return (
    <div
      id="update-modal-backdrop"
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in app-no-drag"
      style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
      onClick={onClose}
    >
      <div className="relative w-full max-w-lg pointer-events-none">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-10 sm:-inset-12 rounded-[44px] blur-3xl opacity-85 ${modalGlow.radialBgClass}`}
        />
        <div
          id="update-modal-container"
          className={`pointer-events-auto relative z-10 w-full overflow-hidden rounded-2xl border bg-[#0B0F19] text-slate-100 app-no-drag ${modalGlow.cardBorderClass} ${modalGlow.cardShadowClass}`}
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
                effectiveIsPortable
                  ? 'border-amber-500/35 bg-amber-950/25 text-amber-200'
                  : 'border-emerald-500/35 bg-emerald-950/20 text-emerald-200'
              }`}
            >
              <div className="min-w-0">
                <span className="font-bold">
                  {effectiveIsPortable ? 'Portable Edition:' : 'Installed Edition:'}
                </span>{' '}
                <span className={effectiveIsPortable ? 'text-amber-100/90' : 'text-emerald-100/90'}>
                  {effectiveIsPortable
                    ? 'Portable standalone build — visit GitHub Releases to download updates manually'
                    : 'Automatic in-app updates enabled'}
                </span>
              </div>
              {effectiveIsPortable && (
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
                  <div className="max-h-52 overflow-y-auto pr-2 text-xs text-slate-300 leading-relaxed font-sans bg-[#06080E]/70 p-3.5 rounded-lg border border-slate-800/60 custom-scrollbar">
                    {releaseInfo.releaseNotes ? (
                      <ReactMarkdown
                        components={{
                          h1: ({ children }) => (
                            <h5 className="text-sm font-bold text-white mt-2.5 first:mt-0 mb-1.5">
                              {children}
                            </h5>
                          ),
                          h2: ({ children }) => (
                            <h5 className="text-[13px] font-bold text-cyan-300 mt-2.5 first:mt-0 mb-1">
                              {children}
                            </h5>
                          ),
                          h3: ({ children }) => (
                            <h6 className="text-xs font-bold text-amber-300 mt-2 first:mt-0 mb-1">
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
                            <li className="leading-relaxed marker:text-cyan-400">{children}</li>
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
                            <blockquote className="border-l-2 border-cyan-500/50 pl-3 text-slate-400 italic my-2">
                              {children}
                            </blockquote>
                          ),
                          hr: () => <hr className="border-slate-800 my-2.5" />,
                        }}
                      >
                        {releaseInfo.releaseNotes.replace(/\r\n/g, '\n').trim()}
                      </ReactMarkdown>
                    ) : (
                      <p className="text-slate-400">
                        No specific release notes provided for this update.
                      </p>
                    )}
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
                    : 'Click below to check GitHub Releases for newer desktop builds, or view the latest patch notes on GitHub.'}
                </p>
              </div>

              <div className="pt-2 flex flex-col items-center gap-2.5">
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    id="update-modal-manual-recheck"
                    onClick={onManualCheck}
                    disabled={isButtonDisabled}
                    className="inline-flex items-center justify-center gap-2 py-2 px-4 rounded-xl border border-slate-700 bg-slate-800/70 hover:bg-slate-700 disabled:hover:bg-slate-800/70 text-xs font-medium text-slate-200 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${isChecking ? 'animate-spin' : ''}`} />
                    {isChecking
                      ? 'Checking GitHub Releases...'
                      : cooldownSeconds > 0
                      ? `Check for Updates Now (${cooldownSeconds}s)`
                      : 'Check for Updates Now'}
                  </button>

                  <a
                    id="update-modal-view-patch-notes"
                    href={githubReleasesUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-xl border border-cyan-500/30 bg-cyan-950/30 hover:bg-cyan-900/40 hover:border-cyan-400/50 text-xs font-medium text-cyan-200 hover:text-cyan-100 transition"
                  >
                    <FileText className="w-3.5 h-3.5 text-cyan-400" />
                    View Patch Notes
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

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
      <div className="relative w-full max-w-xl pointer-events-none">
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

        <div className="p-6 space-y-5 max-h-[88vh] overflow-y-auto custom-scrollbar">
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
            <div className="space-y-4">
              <div className="text-center py-2 space-y-3">
                <div className="mx-auto w-11 h-11 rounded-full bg-emerald-950/40 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-slate-200">
                    {releaseInfo?.statusMessage || 'You are running the latest version of Eorzea Loot Ledger.'}
                  </p>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    {releaseInfo?.statusMessage
                      ? 'No release artifacts have been published on GitHub yet for Stamoose/Eorzea-Loot-Ledger.'
                      : 'Click below to check GitHub Releases for newer desktop builds, or review the release notes below.'}
                  </p>
                </div>

                <div className="pt-1 flex flex-col items-center gap-2">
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

              {/* Release Notes / Changelog History */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 space-y-3 text-left">
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
                    <FileText className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Changelog &amp; Release Notes</span>
                  </div>
                  <span className="text-[11px] font-mono text-emerald-300">v{displayVersion}</span>
                </div>

                <div className="max-h-56 overflow-y-auto pr-2 space-y-4 text-xs text-slate-300 leading-relaxed custom-scrollbar">
                  {/* v1.7.1 */}
                  <div className="space-y-2 pb-3 border-b border-slate-700/50">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-bold text-cyan-300 font-mono">v1.7.1</span>
                        <span className="text-[11px] text-slate-400">Dec 23, 2026</span>
                      </div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        Current
                      </span>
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

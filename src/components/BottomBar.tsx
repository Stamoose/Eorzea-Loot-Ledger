import React from 'react';
import {
  AppReleaseInfo,
  CURRENT_APP_VERSION,
  normalizeUpdaterState,
} from '../services/updateService';
import { RelayConnectionStatus } from '../types/relay';

interface BottomBarProps {
  releaseInfo?: AppReleaseInfo | null;
  updaterStatus?: ElectronUpdaterStatus | null;
  appVersion?: string;
  onOpenUpdateModal: () => void;
  onOpenLiveRelay?: () => void;
  onReconnectRelay?: () => void;
  isBridgePollingPaused?: boolean;
  isBridgeReconnecting?: boolean;
  relayStatus?: RelayConnectionStatus;
  isGameRunning?: boolean;
  isPluginOutdated?: boolean;
  connectedPluginVersion?: string;
  isDarkMode?: boolean;
}

export const BottomBar: React.FC<BottomBarProps> = ({
  releaseInfo,
  updaterStatus,
  appVersion = CURRENT_APP_VERSION,
  onOpenUpdateModal,
  onOpenLiveRelay,
  relayStatus = 'disconnected',
  isGameRunning = false,
  isPluginOutdated = false,
  connectedPluginVersion = '',
  isDarkMode = true,
}) => {
  const displayVersion = (appVersion || CURRENT_APP_VERSION).replace(/^v/i, '').trim();
  const updaterState = normalizeUpdaterState(updaterStatus?.status);
  const hasUpdate = Boolean(releaseInfo?.hasUpdate || updaterState === 'available');
  const isDownloadingUpdate = updaterState === 'progress';
  const isUpdateDownloaded = updaterState === 'downloaded';
  const isCheckingUpdate = updaterState === 'checking';
  const downloadPct = Math.max(
    0,
    Math.min(100, Math.round(Number(updaterStatus?.percent ?? updaterStatus?.progress ?? 0)))
  );
  const isRelayConnected =
    isGameRunning && (relayStatus === 'in_game_active' || relayStatus === 'simulated');

  return (
    <footer
      id="app-bottom-bar"
      className={`shrink-0 relative z-30 flex flex-wrap items-center justify-center gap-3 min-h-[38px] px-6 py-1.5 border-t transition-colors select-none ${
        isDarkMode
          ? 'border-[#c8a24a]/40 bg-gradient-to-b from-[#0d1722] to-[#080f17] text-slate-300'
          : 'border-[#c8a24a]/45 bg-gradient-to-b from-slate-100 to-slate-200/90 text-slate-700'
      }`}
    >
      {/* Centered Cluster Item 1: Plain Uppercase Patch Label */}
      <span
        id="bottom-dawntrail-badge"
        className={`text-[11px] leading-none uppercase font-bold tracking-[0.14em] whitespace-nowrap shrink-0 ${
          isDarkMode ? 'text-[#e5cf8e]' : 'text-amber-800'
        }`}
      >
        DAWNTRAIL 7.5
      </span>

      <span
        aria-hidden="true"
        className="h-3.5 w-px bg-[#c8a24a]/35 shrink-0"
      />

      {/* Centered Cluster Item 2: Compact Version Text */}
      <button
        id="bottom-version-badge-btn"
        type="button"
        onClick={onOpenUpdateModal}
        className={`inline-flex items-center gap-1.5 text-[11px] leading-none font-mono tabular-nums transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          isUpdateDownloaded
            ? 'text-teal-300 hover:text-teal-200 font-semibold'
            : isDownloadingUpdate
            ? 'text-cyan-300 hover:text-cyan-200 font-semibold'
            : hasUpdate
            ? isDarkMode
              ? 'text-amber-300 hover:text-amber-200 font-semibold'
              : 'text-amber-700 hover:text-amber-800 font-semibold'
            : isDarkMode
            ? 'text-slate-400 hover:text-[#faf0d7]'
            : 'text-slate-600 hover:text-slate-900'
        }`}
        title={
          isUpdateDownloaded
            ? `Update v${updaterStatus?.version || releaseInfo?.version || ''} is ready! Click to restart and install.`
            : isDownloadingUpdate
            ? `Downloading update (${downloadPct}%). Click to view progress.`
            : hasUpdate
            ? `Update v${updaterStatus?.version || releaseInfo?.version || ''} is available! Click to update.`
            : isCheckingUpdate
            ? 'Checking for updates...'
            : `Installed version v${displayVersion}. Click to check for updates.`
        }
      >
        <span>v{displayVersion}</span>
        {isUpdateDownloaded ? (
          <span className="h-4 px-1.5 py-0 inline-flex items-center rounded-[3px] font-sans font-extrabold text-[9px] leading-none bg-teal-500/20 border border-teal-400/70 text-teal-200 uppercase tracking-wider shadow-[0_0_8px_rgba(45,212,191,0.3)]">
            RESTART
          </span>
        ) : isDownloadingUpdate ? (
          <span className="h-4 px-1.5 py-0 inline-flex items-center rounded-[3px] font-mono font-bold text-[9px] leading-none bg-cyan-500/20 border border-cyan-400/60 text-cyan-200 tabular-nums">
            {downloadPct}%
          </span>
        ) : hasUpdate ? (
          <span className="h-4 px-1.5 py-0 inline-flex items-center rounded-[3px] font-sans font-extrabold text-[9px] leading-none bg-amber-500/25 border border-amber-400/70 text-amber-300 uppercase tracking-wider">
            NEW
          </span>
        ) : null}
      </button>

      {/* Centered Cluster Item 3: Dalamud Relay Status */}
      {onOpenLiveRelay && (
        <>
          <span
            aria-hidden="true"
            className="h-3.5 w-px bg-[#c8a24a]/35 shrink-0"
          />

          <div className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 text-[11px] leading-none">
            {isPluginOutdated && (
              <button
                id="header-plugin-update-badge"
                type="button"
                onClick={onOpenLiveRelay}
                className="h-4 px-1.5 py-0 inline-flex items-center rounded-[3px] text-[10px] leading-none font-semibold bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 border border-amber-400/60 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                title={`Dalamud plugin v${connectedPluginVersion} is older than Eorzea Loot Ledger. Click to update.`}
              >
                Plugin Update
              </button>
            )}

            {isRelayConnected ? (
              <button
                id="live-relay-trigger-btn"
                type="button"
                onClick={onOpenLiveRelay}
                className="inline-flex items-center gap-1.5 text-[11px] leading-none cursor-pointer group whitespace-nowrap shrink-0"
                title={
                  isPluginOutdated
                    ? `Dalamud plugin v${connectedPluginVersion} is older than Eorzea Loot Ledger. Click to update your plugin.`
                    : 'Dalamud Live Relay: Connected & streaming live from FFXIV.'
                }
              >
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400 shadow-[0_0_6px_#34d399]"></span>
                </span>
                <span
                  className={`font-semibold transition-colors ${
                    isDarkMode
                      ? 'text-slate-200 group-hover:text-white'
                      : 'text-slate-800 group-hover:text-slate-950'
                  }`}
                >
                  Dalamud Relay
                </span>
                <span
                  aria-hidden="true"
                  className={isDarkMode ? 'text-slate-500' : 'text-slate-400'}
                >
                  ·
                </span>
                <span
                  className={`font-semibold ${
                    isDarkMode ? 'text-emerald-400' : 'text-emerald-700'
                  }`}
                >
                  Online
                </span>
              </button>
            ) : (
              <div
                id="live-relay-trigger-card"
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <button
                  id="live-relay-trigger-btn"
                  type="button"
                  onClick={onOpenLiveRelay}
                  title="Open Dalamud Relay setup & plugin auto-sync"
                  className="inline-flex items-center gap-1.5 text-[11px] leading-none cursor-pointer group whitespace-nowrap"
                >
                  <span className="inline-flex rounded-full h-2 w-2 bg-amber-400 shadow-[0_0_6px_#fbbf24] shrink-0" />
                  <span
                    className={`font-semibold transition-colors ${
                      isDarkMode
                        ? 'text-slate-200 group-hover:text-[#faf0d7]'
                        : 'text-slate-800 group-hover:text-slate-950'
                    }`}
                  >
                    Dalamud Relay
                  </span>
                </button>

                <span
                  aria-hidden="true"
                  className={isDarkMode ? 'text-slate-500' : 'text-slate-400'}
                >
                  ·
                </span>

                <span
                  id="live-relay-status-text"
                  className={`font-semibold ${
                    isDarkMode ? 'text-amber-300' : 'text-amber-700'
                  }`}
                >
                  Offline
                </span>
              </div>
            )}
          </div>
        </>
      )}
    </footer>
  );
};

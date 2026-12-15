import React from 'react';
import { ChevronRight, RefreshCw } from 'lucide-react';
import { AppReleaseInfo, CURRENT_APP_VERSION } from '../services/updateService';
import { RelayConnectionStatus } from '../types/relay';

interface BottomBarProps {
  releaseInfo?: AppReleaseInfo | null;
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
  appVersion = CURRENT_APP_VERSION,
  onOpenUpdateModal,
  onOpenLiveRelay,
  onReconnectRelay,
  isBridgePollingPaused = false,
  isBridgeReconnecting = false,
  relayStatus = 'disconnected',
  isGameRunning = false,
  isPluginOutdated = false,
  connectedPluginVersion = '',
  isDarkMode = true,
}) => {
  const displayVersion = (appVersion || CURRENT_APP_VERSION).replace(/^v/i, '').trim();
  const isRelayConnected =
    isGameRunning && (relayStatus === 'in_game_active' || relayStatus === 'simulated');

  return (
    <footer
      id="app-bottom-bar"
      className={`fixed bottom-0 left-0 right-0 z-40 h-[48px] min-h-[48px] px-14 pb-1 flex items-center justify-between gap-4 border-t backdrop-blur-md transition-colors select-none ${
        isDarkMode
          ? 'bg-[#0B131D]/95 border-teal-400/15 text-slate-300 shadow-[0_-4px_24px_rgba(0,0,0,0.45)]'
          : 'bg-white/90 border-slate-200 text-slate-600 shadow-[0_-2px_10px_rgba(0,0,0,0.05)]'
      }`}
    >
      {/* Left Side: Dawntrail Patch & Version Badges (clear of bottom-left corner filigree) */}
      <div className="flex items-center gap-2.5 min-w-0">
        <span
          id="bottom-dawntrail-badge"
          className={`text-[10.5px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full border shrink-0 whitespace-nowrap ${
            isDarkMode
              ? 'bg-cyan-950/70 text-cyan-300 border-cyan-500/40 shadow-[0_0_8px_rgba(34,211,238,0.18)]'
              : 'bg-cyan-50 text-cyan-700 border-cyan-300'
          }`}
        >
          Dawntrail 7.5
        </span>

        <button
          id="bottom-version-badge-btn"
          type="button"
          onClick={onOpenUpdateModal}
          className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-sans tabular-nums border transition-all cursor-pointer shrink-0 whitespace-nowrap ${
            releaseInfo?.hasUpdate
              ? 'bg-amber-950/90 text-amber-200 border-amber-400/90 shadow-[0_0_14px_rgba(251,191,36,0.5)] ring-1 ring-amber-400/60 hover:bg-amber-900/90 hover:scale-105'
              : isDarkMode
              ? 'bg-[#101C28]/95 text-slate-300 hover:text-cyan-300 border-[rgba(148,197,233,0.22)] hover:border-cyan-500/50'
              : 'bg-slate-100 text-slate-700 hover:text-cyan-600 border-slate-300 hover:border-cyan-400'
          }`}
          title={
            releaseInfo?.hasUpdate
              ? `Update v${releaseInfo.version} is available! Click to view patch notes & download.`
              : `Installed version v${displayVersion}. Click to check for updates.`
          }
        >
          {releaseInfo?.hasUpdate ? (
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400 shadow-[0_0_6px_#fbbf24]"></span>
            </span>
          ) : (
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          )}
          <span className="font-semibold">v{displayVersion}</span>
          {releaseInfo?.hasUpdate && (
            <span className="px-1 py-0.2 rounded font-extrabold text-[8.5px] bg-amber-500/30 border border-amber-400 text-amber-300 uppercase tracking-wider animate-pulse shadow-[0_0_8px_rgba(251,191,36,0.6)]">
              NEW
            </span>
          )}
        </button>
      </div>

      {/* Right Side: Interactive Dalamud Relay Status Button (mr-2 inside pr-14 safe zone) */}
      {onOpenLiveRelay && (
        <div className="flex items-center gap-2 mr-2 shrink-0">
          {isPluginOutdated && (
            <button
              id="header-plugin-update-badge"
              type="button"
              onClick={onOpenLiveRelay}
              className="text-[10.5px] px-2 py-0.5 rounded-full font-semibold bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 border border-amber-400/60 shadow-[0_0_8px_rgba(251,191,36,0.22)] cursor-pointer transition-colors whitespace-nowrap shrink-0"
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
              className={`group inline-flex items-center gap-2 h-[28px] px-3 rounded-full border text-[11.5px] font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                isDarkMode
                  ? 'bg-emerald-950/75 hover:bg-emerald-900/85 border-emerald-500/60 hover:border-emerald-400 text-emerald-200 shadow-[0_0_14px_rgba(16,185,129,0.24)]'
                  : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-800 shadow-xs'
              }`}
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
              <span className={isDarkMode ? 'font-bold text-white' : 'font-bold text-emerald-950'}>
                Dalamud Relay
              </span>
              <span
                className={isDarkMode ? 'text-emerald-400/50' : 'text-emerald-500/70'}
                aria-hidden="true"
              >
                ·
              </span>
              <span
                className={`text-[10.5px] font-semibold ${
                  isDarkMode ? 'text-emerald-300' : 'text-emerald-700'
                }`}
              >
                Connected
              </span>
              <ChevronRight className="w-3.5 h-3.5 opacity-65 group-hover:translate-x-0.5 group-hover:opacity-100 transition-all shrink-0" />
            </button>
          ) : (
            <div
              id="live-relay-trigger-card"
              className={`inline-flex items-center gap-2 h-[28px] pl-3 pr-1.5 rounded-full border transition-all whitespace-nowrap shrink-0 ${
                isDarkMode
                  ? 'bg-[#101C28]/95 border-amber-400/55 hover:border-amber-300/85 text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.16)]'
                  : 'bg-amber-50 border-amber-300 text-amber-900 shadow-xs'
              }`}
            >
              <button
                id="live-relay-trigger-btn"
                type="button"
                onClick={onOpenLiveRelay}
                title="Open Dalamud Relay setup & plugin auto-sync"
                className="group inline-flex items-center gap-1.5 text-left cursor-pointer whitespace-nowrap"
              >
                <span className="inline-flex rounded-full h-2 w-2 bg-amber-400 shadow-[0_0_6px_#fbbf24] shrink-0" />
                <span
                  className={`font-bold text-[11.5px] transition-colors ${
                    isDarkMode ? 'text-white group-hover:text-amber-100' : 'text-slate-900'
                  }`}
                >
                  Dalamud Relay
                </span>
                <ChevronRight className="w-3 h-3 opacity-60 group-hover:translate-x-0.5 group-hover:opacity-100 transition-all shrink-0" />
              </button>

              <button
                id="live-relay-reconnect-pill"
                type="button"
                onClick={() => onReconnectRelay?.()}
                disabled={isBridgeReconnecting}
                title={
                  isBridgeReconnecting
                    ? 'Checking Dalamud plugin connection...'
                    : isBridgePollingPaused
                    ? 'Dalamud Relay Offline (polling paused) — Click to reconnect'
                    : 'Dalamud Relay Offline — Click to reconnect'
                }
                aria-label="Dalamud Relay Offline — Click to reconnect"
                className={`inline-flex items-center gap-1 text-[10.5px] px-2 py-0.5 rounded-full font-sans font-semibold tracking-tight whitespace-nowrap shrink-0 border transition-all cursor-pointer disabled:opacity-70 ${
                  isDarkMode
                    ? 'bg-amber-400/18 hover:bg-amber-400/32 text-amber-200 hover:text-white border-amber-400/55 hover:border-amber-300'
                    : 'bg-amber-200/70 hover:bg-amber-300 text-amber-900 border-amber-400'
                }`}
              >
                <RefreshCw
                  className={`w-2.5 h-2.5 shrink-0 ${isBridgeReconnecting ? 'animate-spin' : ''}`}
                />
                <span>{isBridgeReconnecting ? 'Checking' : 'Offline'}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </footer>
  );
};


import React from 'react';
import { AppReleaseInfo, CURRENT_APP_VERSION } from '../services/updateService';

interface BottomBarProps {
  releaseInfo?: AppReleaseInfo | null;
  appVersion?: string;
  onOpenUpdateModal: () => void;
  isDarkMode?: boolean;
}

export const BottomBar: React.FC<BottomBarProps> = ({
  releaseInfo,
  appVersion = CURRENT_APP_VERSION,
  onOpenUpdateModal,
  isDarkMode = true,
}) => {
  const displayVersion = (appVersion || CURRENT_APP_VERSION).replace(/^v/i, '').trim();

  return (
    <footer
      id="app-bottom-bar"
      className={`fixed bottom-0 left-0 right-0 z-40 h-8 sm:h-9 border-t backdrop-blur-md transition-colors select-none flex items-center px-4 ${
        isDarkMode
          ? 'bg-[#07090E]/90 border-cyan-950/70 text-slate-300 shadow-[0_-4px_20px_rgba(0,0,0,0.5)]'
          : 'bg-white/90 border-slate-200 text-slate-600 shadow-[0_-2px_10px_rgba(0,0,0,0.05)]'
      }`}
    >
      {/* Aligned to the bottom left */}
      <div className="flex items-center gap-2.5">
        {/* Dawntrail 7.5 Pill Box */}
        <span
          id="bottom-dawntrail-badge"
          className="text-[9.5px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full border bg-cyan-950/70 text-cyan-300 border-cyan-500/40 shadow-[0_0_8px_rgba(34,211,238,0.2)] flex-shrink-0"
        >
          Dawntrail 7.5
        </span>

        {/* Version Number / Updater Button */}
        <button
          id="bottom-version-badge-btn"
          onClick={onOpenUpdateModal}
          className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono border transition-all cursor-pointer flex-shrink-0 ${
            releaseInfo?.hasUpdate
              ? 'bg-amber-950/90 text-amber-200 border-amber-400/90 shadow-[0_0_14px_rgba(251,191,36,0.5)] ring-1 ring-amber-400/60 hover:bg-amber-900/90 hover:scale-105'
              : isDarkMode
              ? 'bg-slate-900/90 text-slate-300 hover:text-cyan-300 border-slate-700/80 hover:border-cyan-500/50'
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
    </footer>
  );
};

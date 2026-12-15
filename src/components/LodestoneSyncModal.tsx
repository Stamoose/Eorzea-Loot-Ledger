import React, { useState, useEffect } from 'react';
import {
  X,
  RefreshCw,
  UserCheck,
  CheckCircle2,
  Compass,
  AlertCircle,
} from 'lucide-react';
import { LodestoneCharacter } from '../types/ffxiv';
import { apiFetch } from '../services/apiConfig';
import { formatJobName, resolveJobRole } from '../utils/jobHelper';
import type { AppTabId } from './SideNav';
import { getTabModalGlowPreset } from '../utils/modalThemeGlow';

interface LodestoneSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentCharacter: LodestoneCharacter;
  onSelectCharacter: (char: LodestoneCharacter) => void;
  activeSectionTab?: AppTabId;
  isDarkMode: boolean;
}

export const LodestoneSyncModal: React.FC<LodestoneSyncModalProps> = ({
  isOpen,
  onClose,
  currentCharacter,
  onSelectCharacter,
  activeSectionTab,
  isDarkMode,
}) => {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshStatus, setRefreshStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setRefreshStatus(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const hasSyncedCharacter = Boolean(currentCharacter?.name?.trim());
  const modalGlow = getTabModalGlowPreset(activeSectionTab);

  const handleRefreshLodestonePhoto = async () => {
    if (!hasSyncedCharacter || isRefreshing) return;

    setIsRefreshing(true);
    setRefreshStatus(null);

    try {
      let targetCharId = (currentCharacter.id || '').replace(/\D/g, '');

      // If Dalamud synced the character without a numeric Lodestone ID yet, look up the ID automatically by Name + World
      if (!targetCharId && currentCharacter.name?.trim()) {
        let searchData: any = null;
        const cleanName = currentCharacter.name.trim();
        const cleanServer = (currentCharacter.server || '').trim();

        try {
          const res = await apiFetch(
            `/api/character/search?name=${encodeURIComponent(cleanName)}&server=${encodeURIComponent(cleanServer)}`
          );
          if (res.ok) {
            searchData = await res.json();
          }
        } catch {}

        if (!searchData?.Results?.length) {
          try {
            const directXiv = await fetch(
              `https://xivapi.com/character/search?name=${encodeURIComponent(cleanName)}&server=${encodeURIComponent(cleanServer)}&limit=10`
            );
            if (directXiv.ok) {
              searchData = await directXiv.json();
            }
          } catch {}
        }

        const results = Array.isArray(searchData?.Results) ? searchData.Results : [];
        const exactMatch =
          results.find(
            (r: any) =>
              String(r.Name || '').trim().toLowerCase() === cleanName.toLowerCase() &&
              (!cleanServer || String(r.Server || '').trim().toLowerCase() === cleanServer.toLowerCase())
          ) || results[0];

        if (exactMatch?.ID) {
          targetCharId = String(exactMatch.ID);
        }
      }

      if (!targetCharId) {
        setRefreshStatus({
          type: 'error',
          message: `Could not locate a Lodestone profile ID for ${currentCharacter.name}${currentCharacter.server ? ` (${currentCharacter.server})` : ''}.`,
        });
        return;
      }

      let char: any = null;
      try {
        const res = await apiFetch(`/api/character/${targetCharId}`);
        if (res.ok) {
          const data = await res.json();
          char = data?.Character;
        }
      } catch {}

      if (!char) {
        try {
          const directRes = await fetch(`https://xivapi.com/character/${targetCharId}`);
          if (directRes.ok) {
            const data = await directRes.json();
            char = data?.Character;
          }
        } catch {}
      }

      if (!char) {
        setRefreshStatus({
          type: 'error',
          message: `Could not fetch Lodestone profile #${targetCharId}. Lodestone may be temporarily unavailable.`,
        });
        return;
      }

      const existingGearCount = Object.keys(currentCharacter.equippedGear || {}).length;
      const incomingGear = char.EquippedGear || {};
      const incomingGearCount = Object.keys(incomingGear).length;
      const preserveExistingGear = existingGearCount > 0;
      const syncedGear = preserveExistingGear
        ? currentCharacter.equippedGear!
        : incomingGearCount > 0
        ? incomingGear
        : currentCharacter.equippedGear || {};
      const syncedRawEquipped = preserveExistingGear
        ? currentCharacter.rawEquipped ?? char.RawEquipped
        : char.RawEquipped ?? currentCharacter.rawEquipped;

      const rawJobName = char.ActiveClassJob?.UnlockedState?.Name || char.ActiveClassJob?.Name || '';
      const cleanJobName = rawJobName ? formatJobName(rawJobName) : '';
      const incomingJobLevel = Number(char.ActiveClassJob?.Level) || 0;
      const preserveExistingJob = Boolean(
        currentCharacter.activeJob?.name &&
          currentCharacter.activeJob.name !== 'Adventurer' &&
          (existingGearCount > 0 || !cleanJobName)
      );
      const resolvedJobName = preserveExistingJob
        ? currentCharacter.activeJob.name
        : cleanJobName || currentCharacter.activeJob?.name || '';
      const resolvedJobLevel = preserveExistingJob
        ? currentCharacter.activeJob.level || incomingJobLevel
        : incomingJobLevel || currentCharacter.activeJob?.level || 0;

      const fcName = char.FreeCompanyName || currentCharacter.freeCompany || '';
      const rawTitleName = char.Title?.Name || currentCharacter.title || '';
      const safeTitleName =
        rawTitleName && fcName && rawTitleName.trim().toLowerCase() === fcName.trim().toLowerCase()
          ? ''
          : rawTitleName;
      const incomingTitleTop =
        typeof char.Title?.Top === 'boolean' ? char.Title.Top : currentCharacter.titleTop;
      const incomingTitleIsPrefix =
        typeof char.Title?.Top === 'boolean' ? char.Title.Top : currentCharacter.titleIsPrefix;

      const refreshedChar: LodestoneCharacter = {
        ...currentCharacter,
        id: String(char.ID || targetCharId),
        name: char.Name || currentCharacter.name,
        server: char.Server || currentCharacter.server,
        datacenter: char.DC || currentCharacter.datacenter || '',
        avatar: char.Avatar || currentCharacter.avatar || '',
        portrait: char.Portrait || char.Avatar || currentCharacter.portrait || '',
        title: safeTitleName,
        titleTop: incomingTitleTop,
        titleIsPrefix: incomingTitleIsPrefix,
        freeCompany: fcName,
        companyTag: fcName,
        grandCompany: char.GrandCompanyName || currentCharacter.grandCompany || '',
        activeJob: {
          name: resolvedJobName,
          level: resolvedJobLevel,
          role: resolveJobRole(resolvedJobName || 'Adventurer', currentCharacter.activeJob?.role),
        },
        equippedGear: syncedGear,
        rawEquipped: syncedRawEquipped,
        lastSynced: new Date().toISOString(),
      };

      onSelectCharacter(refreshedChar);
      setRefreshStatus({
        type: 'success',
        message: `Refreshed official Lodestone photo & profile for ${refreshedChar.name}.`,
      });
    } catch {
      setRefreshStatus({
        type: 'error',
        message: 'Could not connect to Lodestone to refresh your character photo.',
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div
      id="lodestone-sync-modal"
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in app-no-drag"
      style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
    >
      <div className="relative w-full max-w-xl pointer-events-none">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-10 sm:-inset-12 rounded-[44px] blur-3xl opacity-85 ${modalGlow.radialBgClass}`}
        />
        <div
          className={`pointer-events-auto relative z-10 w-full rounded-2xl border overflow-hidden transition-all duration-300 flex flex-col app-no-drag ${
            isDarkMode
              ? `bg-[#0B101B]/95 backdrop-blur-2xl text-slate-100 ${modalGlow.cardBorderClass} ${modalGlow.cardShadowClass}`
              : `bg-white text-slate-900 ${modalGlow.lightBorderClass} ${modalGlow.lightShadowClass}`
          }`}
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        >
          {/* Modal Header */}
          <div
            className={`flex items-center justify-between px-6 py-4 border-b ${
              isDarkMode
                ? `${modalGlow.headerBgClass} ${modalGlow.headerBorderClass}`
                : 'border-slate-100 bg-slate-50'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center border ${
                  isDarkMode
                    ? 'bg-cyan-950/60 border-cyan-500/40 text-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.2)]'
                    : 'bg-amber-500/10 border border-amber-500/30 text-amber-600'
                }`}
              >
                <Compass className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-100">Lodestone Character Sync &amp; Photo</h2>
                <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  Automatically linked via your active Dalamud character session
                </p>
              </div>
            </div>
            <button
              id="close-lodestone-modal-btn"
              onClick={onClose}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                isDarkMode
                  ? 'hover:bg-[#121927] text-slate-400 hover:text-slate-100'
                  : 'hover:bg-slate-200 text-slate-600'
              }`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Modal Body */}
          <div className="p-6 space-y-4">
            {hasSyncedCharacter ? (
              <div
                className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  isDarkMode ? 'bg-[#07090E] border-cyan-950/80' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="relative flex-shrink-0">
                    <img
                      src={
                        currentCharacter.avatar ||
                        `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(currentCharacter.name)}`
                      }
                      alt={currentCharacter.name}
                      className="w-16 h-16 rounded-xl object-cover border-2 border-cyan-500/50 shadow-md bg-[#07090E]"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(
                          currentCharacter.name
                        )}`;
                      }}
                    />
                    <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-[#07090E] flex items-center justify-center">
                      <UserCheck className="w-2.5 h-2.5 text-white" />
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
                        Current Profile
                      </span>
                      {currentCharacter.id ? (
                        <span className="text-xs font-mono truncate text-slate-400">
                          ID: {currentCharacter.id}
                        </span>
                      ) : null}
                    </div>
                    <h3 className="font-bold text-base mt-1 truncate text-slate-100">
                      {currentCharacter.name}
                    </h3>
                    <p className={`text-xs truncate ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                      {currentCharacter.server || 'Lodestone'}
                      {currentCharacter.datacenter ? ` (${currentCharacter.datacenter})` : ''}
                      {currentCharacter.activeJob?.name
                        ? ` • ${
                            currentCharacter.activeJob.level > 0 ? `Lv${currentCharacter.activeJob.level} ` : ''
                          }${formatJobName(currentCharacter.activeJob.name)}`
                        : ''}
                    </p>
                  </div>
                </div>

                {currentCharacter.lastSynced ? (
                  <div className="text-left sm:text-right text-xs flex-shrink-0">
                    <span className="text-slate-400">Last Synced:</span>
                    <div className={`font-mono text-[11px] font-semibold ${isDarkMode ? 'text-cyan-400' : 'text-amber-600'}`}>
                      {new Date(currentCharacter.lastSynced).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <div
                className={`p-4 rounded-xl border flex items-center gap-3 ${
                  isDarkMode
                    ? 'bg-[#07090E] border-cyan-950/80 text-slate-300'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <Compass className="w-5 h-5 text-cyan-400 flex-shrink-0" />
                <div className="text-xs">
                  <strong className={isDarkMode ? 'text-slate-100' : 'text-slate-900'}>
                    No Character Synced Yet
                  </strong>
                  <p className="text-slate-400 mt-0.5">
                    Log into FFXIV with Dalamud enabled to automatically sync your character profile and Lodestone photo.
                  </p>
                </div>
              </div>
            )}

            {refreshStatus && (
              <div
                className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                  refreshStatus.type === 'success'
                    ? isDarkMode
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : isDarkMode
                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {refreshStatus.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                )}
                <span>{refreshStatus.message}</span>
              </div>
            )}

            <button
              id="refresh-lodestone-photo-btn"
              type="button"
              onClick={handleRefreshLodestonePhoto}
              disabled={!hasSyncedCharacter || isRefreshing}
              className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl disabled:opacity-50 text-xs font-bold shadow-lg transition-all cursor-pointer ${
                isDarkMode
                  ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white shadow-[0_0_15px_rgba(6,182,212,0.3)]'
                  : 'bg-amber-600 hover:bg-amber-500 text-white'
              }`}
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>{isRefreshing ? 'Refreshing Lodestone Photo...' : 'Refresh Lodestone Photo'}</span>
            </button>
          </div>

          {/* Modal Footer */}
          <div
            className={`px-6 py-3 border-t flex items-center justify-between text-xs ${
              isDarkMode
                ? 'border-cyan-950/80 bg-[#07090E]/90 text-slate-400'
                : 'border-slate-100 bg-slate-50 text-slate-500'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-pulse"></span>
              Direct Official Lodestone Live Scraper Connected
            </span>
            <button
              onClick={onClose}
              className={`px-3 py-1 rounded-lg border transition-colors cursor-pointer ${
                isDarkMode
                  ? 'border-cyan-950/80 hover:bg-[#121927] text-slate-200'
                  : 'border-slate-200 hover:bg-slate-100 text-slate-700'
              }`}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

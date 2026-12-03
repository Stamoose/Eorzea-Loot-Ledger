import React, { useEffect, useMemo, useState } from 'react';
import { Crown, Trophy } from 'lucide-react';
import { FFXIVItem, InventorySlot, LodestoneCharacter } from '../types/ffxiv';
import { SyncedCharacterUnlocks } from '../types/relay';
import {
  FFXIVTitle,
  fetchMasterTitleCatalog,
  loadCachedTitleCatalog,
} from '../services/titleService';
import {
  FFXIVAchievement,
  fetchMasterAchievementCatalog,
  loadCachedAchievementCatalog,
} from '../services/achievementService';
import { TitleTrackerView } from './TitleTrackerView';
import { AchievementsView } from './AchievementsView';

type TitlesAndAchievementsSubTab = 'titles' | 'achievements';

interface TitlesAndAchievementsViewProps {
  inventory: InventorySlot[];
  character?: LodestoneCharacter;
  syncedUnlocks?: SyncedCharacterUnlocks;
  onSelectItem: (item: FFXIVItem, slot?: InventorySlot | null) => void;
  onUnlockedCountChange?: (unlockedTitleCount: number) => void;
  onInspectTitle?: (title: FFXIVTitle) => void;
  onInspectAchievement?: (achievement: FFXIVAchievement) => void;
  externalJumpToTitleRequest?: { query: string; nonce: number } | null;
  starSyncNonce?: number;
  onStarChanged?: () => void;
  isDarkMode?: boolean;
}

export const TitlesAndAchievementsView: React.FC<TitlesAndAchievementsViewProps> = ({
  inventory,
  character,
  syncedUnlocks,
  onSelectItem,
  onUnlockedCountChange,
  onInspectTitle,
  onInspectAchievement,
  externalJumpToTitleRequest,
  starSyncNonce = 0,
  onStarChanged,
  isDarkMode = true,
}) => {
  const [subTab, setSubTab] = useState<TitlesAndAchievementsSubTab>('titles');
  const [titleCount, setTitleCount] = useState<number>(
    () => loadCachedTitleCatalog()?.titles?.length || 0
  );
  const [achievementCount, setAchievementCount] = useState<number>(
    () => loadCachedAchievementCatalog()?.achievements?.length || 0
  );
  const [titleSearchRequest, setTitleSearchRequest] = useState<{
    query: string;
    nonce: number;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (titleCount === 0) {
      fetchMasterTitleCatalog()
        .then((res) => {
          if (!cancelled && res.titles.length > 0) {
            setTitleCount(res.titles.length);
          }
        })
        .catch(() => {});
    }
    if (achievementCount === 0) {
      fetchMasterAchievementCatalog()
        .then((res) => {
          if (!cancelled && res.achievements.length > 0) {
            setAchievementCount(res.achievements.length);
          }
        })
        .catch(() => {});
    }
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!externalJumpToTitleRequest?.query) return;
    setTitleSearchRequest(externalJumpToTitleRequest);
    setSubTab('titles');
  }, [externalJumpToTitleRequest?.nonce, externalJumpToTitleRequest?.query]);

  const cachedTitles = useMemo(() => loadCachedTitleCatalog()?.titles || [], [titleCount]);

  const handleJumpToTitle = (titleName: string) => {
    setTitleSearchRequest({ query: titleName, nonce: Date.now() });
    setSubTab('titles');
  };

  return (
    <div id="titles-and-achievements-view" className="space-y-5">
      {/* Top Hero Header & Segmented Toggle */}
      <section className="rounded-2xl border border-orange-500/30 bg-[#0d1018] bg-gradient-to-r from-orange-950/50 via-[#111520] to-[#0d1018] px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-[0_4px_24px_rgba(0,0,0,0.5)]">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="p-2.5 rounded-xl bg-[#25130b] border border-orange-500/40 text-orange-400 shrink-0">
            {subTab === 'titles' ? (
              <Crown className="w-5 h-5" />
            ) : (
              <Trophy className="w-5 h-5" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-orange-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>Character Honors</span>
              <span aria-hidden="true">·</span>
              <span>Legacy &amp; Mastery</span>
            </div>
            <h1 className="font-display text-xl font-bold tracking-[0.02em] text-white truncate">
              Titles &amp; Achievements
            </h1>
            <p className="text-xs text-slate-400 truncate mt-0.5">
              Track character titles, achievement points, and collectible rewards synced via Dalamud Relay &amp; Lodestone
            </p>
          </div>
        </div>

        {/* Top-Right Segmented Toggle: Titles & Achievements */}
        <div
          role="tablist"
          aria-label="Titles and Achievements sections"
          className="inline-flex p-1 rounded-xl bg-[#070A12] border border-orange-500/25 shrink-0 self-start sm:self-auto"
        >
          <button
            id="titles-tab-btn"
            type="button"
            role="tab"
            aria-selected={subTab === 'titles'}
            onClick={() => setSubTab('titles')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              subTab === 'titles'
                ? 'bg-orange-500/20 border border-orange-500/50 text-orange-300 shadow-[0_0_12px_rgba(249,115,22,0.16)]'
                : 'text-slate-400 hover:text-orange-200 border border-transparent'
            }`}
          >
            <Crown
              className={`w-3.5 h-3.5 shrink-0 ${
                subTab === 'titles' ? 'text-orange-400' : 'text-orange-400/70'
              }`}
            />
            <span>Titles</span>
            {titleCount > 0 && (
              <span className="font-mono tabular-nums text-[11px] opacity-85">
                ({titleCount.toLocaleString()})
              </span>
            )}
          </button>

          <button
            id="achievements-tab-btn"
            type="button"
            role="tab"
            aria-selected={subTab === 'achievements'}
            onClick={() => setSubTab('achievements')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              subTab === 'achievements'
                ? 'bg-orange-500/20 border border-orange-500/50 text-orange-300 shadow-[0_0_12px_rgba(249,115,22,0.16)]'
                : 'text-slate-400 hover:text-orange-200 border border-transparent'
            }`}
          >
            <Trophy
              className={`w-3.5 h-3.5 shrink-0 ${
                subTab === 'achievements' ? 'text-orange-400' : 'text-orange-400/70'
              }`}
            />
            <span>Achievements</span>
            {achievementCount > 0 && (
              <span className="font-mono tabular-nums text-[11px] opacity-85">
                ({achievementCount.toLocaleString()})
              </span>
            )}
          </button>
        </div>
      </section>

      {subTab === 'titles' ? (
        <TitleTrackerView
          character={character}
          syncedUnlocks={syncedUnlocks}
          externalSearchRequest={titleSearchRequest}
          onCatalogLoaded={setTitleCount}
          onUnlockedCountChange={onUnlockedCountChange}
          onInspectTitle={onInspectTitle}
          starSyncNonce={starSyncNonce}
          onStarChanged={onStarChanged}
          isDarkMode={isDarkMode}
        />
      ) : (
        <AchievementsView
          inventory={inventory}
          character={character}
          syncedUnlocks={syncedUnlocks}
          titles={cachedTitles}
          onSelectItem={onSelectItem}
          onJumpToTitle={handleJumpToTitle}
          onCatalogLoaded={setAchievementCount}
          onInspectAchievement={onInspectAchievement}
          starSyncNonce={starSyncNonce}
          onStarChanged={onStarChanged}
          isDarkMode={isDarkMode}
        />
      )}
    </div>
  );
};

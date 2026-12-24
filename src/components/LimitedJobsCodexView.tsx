import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  CloudSun,
  MapPin,
  PawPrint,
  Search,
  Star,
  X,
} from 'lucide-react';
import { LodestoneCharacter } from '../types/ffxiv';
import { SyncedCharacterUnlocks } from '../types/relay';
import {
  BEASTMASTER_BEASTS,
  BEASTMASTER_META,
  BLUE_MAGE_META,
  BLUE_MAGE_SPELLS,
  BeastSourceType,
  BeastmasterBeastDef,
  BlueMageSpellDef,
  LimitedJobsProgressState,
  getBeastmasterBeastFallbackIconUrl,
  getBeastmasterBeastIconUrl,
  getBlueMageSpellFallbackIconUrl,
  getBlueMageSpellIconUrl,
  getLimitedJobsStorageKey,
  loadLimitedJobsProgress,
} from '../data/limitedJobsData';
import { PageHeader } from './PageHeader';
import { ThemedSelect } from './ThemedSelect';
import { ViewDensitySwitcher } from './ViewDensitySwitcher';
import { BlueMageSpellModal } from './BlueMageSpellModal';
import { BeastmasterBeastModal } from './BeastmasterBeastModal';

interface LimitedJobsCodexViewProps {
  character?: LodestoneCharacter | null;
  syncedUnlocks?: SyncedCharacterUnlocks | null;
  isDarkMode?: boolean;
}

type LimitedJobSubTab = 'blu' | 'bst';
type BluStatusFilter = 'all' | 'learned' | 'unlearned';
type BluSourceFilter =
  | 'all'
  | 'soloable'
  | 'party_required'
  | 'carnivale'
  | 'overworld'
  | 'dungeon'
  | 'trial'
  | 'raid'
  | 'totem';
type BstStatusFilter = 'all' | 'caught' | 'uncaught';
type BstSourceFilter = 'all' | 'overworld' | 'duty_gourd' | 'fate' | 'quest';
type CardViewMode = 'grid' | 'detailed';

const SOURCE_TYPE_LABELS: Record<BlueMageSpellDef['acquisitionType'], string> = {
  default: 'Starter',
  overworld: 'Overworld',
  fate: 'FATE',
  dungeon: 'Dungeon',
  trial: 'Trial',
  raid: 'Raid',
  totem: 'Whalaqee Totem',
  carnivale: 'Masked Carnivale',
};

const BEAST_SOURCE_LABELS: Record<BeastSourceType, string> = {
  quest: 'Job Quest',
  overworld: 'Overworld',
  duty: 'Duty',
  fate: 'Boss FATE',
  gourd: 'Duty / Gourd',
};

const BlueMageSpellIcon: React.FC<{
  spell: BlueMageSpellDef;
  sizeClassName?: string;
  isDarkMode?: boolean;
}> = ({ spell, sizeClassName = 'w-16 h-16', isDarkMode = true }) => {
  const primarySrc = spell.iconUrl || getBlueMageSpellIconUrl(spell.iconId);
  const fallbackSrc = getBlueMageSpellFallbackIconUrl(spell.iconId);
  const [stage, setStage] = useState<'primary' | 'fallback' | 'empty'>(
    primarySrc ? 'primary' : fallbackSrc ? 'fallback' : 'empty'
  );

  useEffect(() => {
    setStage(primarySrc ? 'primary' : fallbackSrc ? 'fallback' : 'empty');
  }, [primarySrc, fallbackSrc]);

  const activeSrc = stage === 'primary' ? primarySrc : stage === 'fallback' ? fallbackSrc : '';

  if (!activeSrc) {
    return (
      <div
        className={`${sizeClassName} p-0 rounded-xl flex items-center justify-center shrink-0 overflow-hidden border ${
          isDarkMode
            ? 'bg-slate-900/90 border-slate-700/60 text-amber-400/75'
            : 'bg-slate-100 border-slate-300 text-amber-600'
        }`}
      >
        <BookOpen className="w-7 h-7" />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClassName} p-0 rounded-xl overflow-hidden shrink-0 border shadow-[0_2px_10px_rgba(0,0,0,0.45)] ${
        isDarkMode ? 'bg-slate-950 border-slate-700/60' : 'bg-slate-200 border-slate-300'
      }`}
    >
      <img
        src={activeSrc}
        alt={spell.name}
        loading="lazy"
        decoding="async"
        onError={() => {
          if (stage === 'primary' && fallbackSrc) {
            setStage('fallback');
          } else {
            setStage('empty');
          }
        }}
        className="w-full h-full object-cover block"
      />
    </div>
  );
};

const BeastmasterBeastIcon: React.FC<{
  beast: BeastmasterBeastDef;
  sizeClassName?: string;
  isDarkMode?: boolean;
}> = ({ beast, sizeClassName = 'w-16 h-16', isDarkMode = true }) => {
  const primarySrc = beast.iconUrl || getBeastmasterBeastIconUrl(beast.iconId);
  const fallbackSrc = getBeastmasterBeastFallbackIconUrl(beast.iconId);
  const [stage, setStage] = useState<'primary' | 'fallback' | 'empty'>(
    primarySrc ? 'primary' : fallbackSrc ? 'fallback' : 'empty'
  );

  useEffect(() => {
    setStage(primarySrc ? 'primary' : fallbackSrc ? 'fallback' : 'empty');
  }, [primarySrc, fallbackSrc]);

  const activeSrc = stage === 'primary' ? primarySrc : stage === 'fallback' ? fallbackSrc : '';

  if (!activeSrc) {
    return (
      <div
        className={`${sizeClassName} p-0 rounded-xl flex items-center justify-center shrink-0 overflow-hidden border ${
          isDarkMode
            ? 'bg-slate-900/90 border-slate-700/60 text-amber-400/75'
            : 'bg-slate-100 border-slate-300 text-amber-600'
        }`}
      >
        <PawPrint className="w-7 h-7" />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClassName} p-0 rounded-xl overflow-hidden shrink-0 border shadow-[0_2px_10px_rgba(0,0,0,0.45)] ${
        isDarkMode ? 'bg-slate-950 border-slate-700/60' : 'bg-slate-200 border-slate-300'
      }`}
    >
      <img
        src={activeSrc}
        alt={beast.name}
        loading="lazy"
        decoding="async"
        onError={() => {
          if (stage === 'primary' && fallbackSrc) {
            setStage('fallback');
          } else {
            setStage('empty');
          }
        }}
        className="w-full h-full object-cover block"
      />
    </div>
  );
};

export const LimitedJobsCodexView: React.FC<LimitedJobsCodexViewProps> = ({
  character,
  syncedUnlocks,
  isDarkMode = true,
}) => {
  const [subTab, setSubTab] = useState<LimitedJobSubTab>('blu');
  const [searchQuery, setSearchQuery] = useState('');
  const [bluStatusFilter, setBluStatusFilter] = useState<BluStatusFilter>('all');
  const [bluSourceFilter, setBluSourceFilter] = useState<BluSourceFilter>('all');
  const [bstStatusFilter, setBstStatusFilter] = useState<BstStatusFilter>('all');
  const [bstSourceFilter, setBstSourceFilter] = useState<BstSourceFilter>('all');
  const [viewMode, setViewMode] = useState<CardViewMode>('grid');
  const [selectedSpell, setSelectedSpell] = useState<BlueMageSpellDef | null>(null);
  const [selectedBeast, setSelectedBeast] = useState<BeastmasterBeastDef | null>(null);

  const profileKey = useMemo(
    () => getLimitedJobsStorageKey(character || undefined),
    [character]
  );

  // Read-only fallback from cached character profile progress when Relay has not provided limitedJobs yet
  const [storedProgress, setStoredProgress] = useState<LimitedJobsProgressState>(() =>
    loadLimitedJobsProgress(character || undefined)
  );

  useEffect(() => {
    setStoredProgress(loadLimitedJobsProgress(character || undefined));
  }, [profileKey, character]);

  const hasSyncedLimitedJobs = Boolean(syncedUnlocks?.limitedJobs);

  const learnedSet = useMemo(() => {
    if (hasSyncedLimitedJobs) {
      return new Set<number>(syncedUnlocks?.limitedJobs?.learnedSpellNumbers ?? []);
    }
    return new Set<number>(storedProgress.learnedSpellNumbers);
  }, [hasSyncedLimitedJobs, syncedUnlocks, storedProgress.learnedSpellNumbers]);

  const caughtSet = useMemo(() => {
    if (hasSyncedLimitedJobs) {
      return new Set<string>(syncedUnlocks?.limitedJobs?.caughtBeastIds ?? []);
    }
    return new Set<string>(storedProgress.caughtBeastIds);
  }, [hasSyncedLimitedJobs, syncedUnlocks, storedProgress.caughtBeastIds]);

  const unlockedAbilitySet = useMemo(() => {
    if (hasSyncedLimitedJobs) {
      return new Set<string>(syncedUnlocks?.limitedJobs?.unlockedBeastAbilityIds ?? []);
    }
    return new Set<string>(storedProgress.unlockedBeastAbilityIds);
  }, [hasSyncedLimitedJobs, syncedUnlocks, storedProgress.unlockedBeastAbilityIds]);

  // Blue Mage metrics
  const bluTotal = BLUE_MAGE_SPELLS.length;
  const bluLearnedCount = useMemo(
    () => BLUE_MAGE_SPELLS.filter((s) => learnedSet.has(s.number)).length,
    [learnedSet]
  );
  const bluPct = bluTotal > 0 ? Math.round((bluLearnedCount / bluTotal) * 100) : 0;

  const filteredSpells = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return BLUE_MAGE_SPELLS.filter((spell) => {
      const isLearned = learnedSet.has(spell.number);
      if (bluStatusFilter === 'learned' && !isLearned) return false;
      if (bluStatusFilter === 'unlearned' && isLearned) return false;

      if (bluSourceFilter === 'soloable' && !spell.soloable) return false;
      if (bluSourceFilter === 'party_required' && !spell.partyRequired) return false;
      if (
        bluSourceFilter === 'carnivale' &&
        spell.acquisitionType !== 'carnivale' &&
        typeof spell.carnivaleStage !== 'number'
      ) {
        return false;
      }
      if (
        (bluSourceFilter === 'overworld' ||
          bluSourceFilter === 'dungeon' ||
          bluSourceFilter === 'trial' ||
          bluSourceFilter === 'raid' ||
          bluSourceFilter === 'totem') &&
        spell.acquisitionType !== bluSourceFilter
      ) {
        return false;
      }

      if (!q) return true;
      return (
        String(spell.number).includes(q) ||
        spell.name.toLowerCase().includes(q) ||
        spell.aspect.toLowerCase().includes(q) ||
        spell.spellType.toLowerCase().includes(q) ||
        spell.sourceLabel.toLowerCase().includes(q) ||
        (spell.zone || '').toLowerCase().includes(q) ||
        (spell.mobOrBoss || '').toLowerCase().includes(q) ||
        (spell.totemRequirement || '').toLowerCase().includes(q) ||
        spell.patch.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, bluStatusFilter, bluSourceFilter, learnedSet]);

  // Beastmaster metrics
  const bstTotal = BEASTMASTER_BEASTS.length;
  const bstCaughtCount = useMemo(
    () => BEASTMASTER_BEASTS.filter((b) => caughtSet.has(b.id)).length,
    [caughtSet]
  );
  const bstAbilitiesCount = useMemo(
    () => BEASTMASTER_BEASTS.filter((b) => unlockedAbilitySet.has(b.id)).length,
    [unlockedAbilitySet]
  );
  const bstPct = bstTotal > 0 ? Math.round((bstCaughtCount / bstTotal) * 100) : 0;
  const bstAbilityPct = bstTotal > 0 ? Math.round((bstAbilitiesCount / bstTotal) * 100) : 0;

  const filteredBeasts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return BEASTMASTER_BEASTS.filter((beast) => {
      const isCaught = caughtSet.has(beast.id);
      if (bstStatusFilter === 'caught' && !isCaught) return false;
      if (bstStatusFilter === 'uncaught' && isCaught) return false;

      if (bstSourceFilter === 'overworld' && beast.sourceType !== 'overworld') return false;
      if (
        bstSourceFilter === 'duty_gourd' &&
        beast.sourceType !== 'duty' &&
        beast.sourceType !== 'gourd'
      ) {
        return false;
      }
      if (bstSourceFilter === 'fate' && beast.sourceType !== 'fate') return false;
      if (bstSourceFilter === 'quest' && beast.sourceType !== 'quest') return false;

      if (!q) return true;
      return (
        String(beast.number).includes(q) ||
        beast.name.toLowerCase().includes(q) ||
        beast.family.toLowerCase().includes(q) ||
        beast.zone.toLowerCase().includes(q) ||
        beast.companionAbility.toLowerCase().includes(q) ||
        beast.kinshipTrait.toLowerCase().includes(q) ||
        beast.damageElement.toLowerCase().includes(q) ||
        beast.weatherCondition.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, bstStatusFilter, bstSourceFilter, caughtSet]);

  const handleSubTabChange = (next: LimitedJobSubTab) => {
    setSubTab(next);
    setSearchQuery('');
  };

  return (
    <div id="limited-jobs-codex-view" className="space-y-5">
      {/* Unified Header Container matching Duty Loot & Collectibles */}
      <PageHeader
        id="limited-jobs-header"
        eyebrow="LIMITED JOBS CODEX"
        title={subTab === 'blu' ? 'BLUE MAGE SPELLBOOK' : 'BEASTMASTER'}
        accent="amber"
        isDarkMode={isDarkMode}
        stats={
          subTab === 'blu'
            ? [
                {
                  label: 'Spells Learned',
                  value: `${bluLearnedCount} / ${bluTotal}`,
                  subValue: `(${bluPct}%)`,
                },
                {
                  label: 'Remaining',
                  value: `${bluTotal - bluLearnedCount}`,
                },
              ]
            : [
                {
                  label: 'Beasts Tamed',
                  value: `${bstCaughtCount} / ${bstTotal}`,
                  subValue: `(${bstPct}%)`,
                },
                {
                  label: 'Abilities Unlocked',
                  value: `${bstAbilitiesCount} / ${bstTotal}`,
                  subValue: `(${bstAbilityPct}%)`,
                },
              ]
        }
        rightExtra={
          <div
            role="tablist"
            aria-label="Limited Job codex sections"
            className={`inline-flex items-center h-9 p-0.5 rounded-xl border text-xs font-semibold shrink-0 ${
              isDarkMode
                ? 'bg-[#101C28] border-[rgba(148,197,233,0.22)]'
                : 'bg-slate-100 border-slate-200'
            }`}
          >
            <button
              id="limited-subtab-blu"
              type="button"
              role="tab"
              aria-selected={subTab === 'blu'}
              onClick={() => handleSubTabChange('blu')}
              className={`h-full px-3 rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                subTab === 'blu'
                  ? isDarkMode
                    ? 'bg-amber-500/20 text-amber-200 border-amber-400/50 shadow-[0_0_8px_rgba(245,158,11,0.2)]'
                    : 'bg-white text-amber-700 border-amber-300 shadow-sm'
                  : isDarkMode
                  ? 'border-transparent text-slate-400 hover:text-slate-200'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Blue Mage
            </button>
            <button
              id="limited-subtab-bst"
              type="button"
              role="tab"
              aria-selected={subTab === 'bst'}
              onClick={() => handleSubTabChange('bst')}
              className={`h-full px-3 rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                subTab === 'bst'
                  ? isDarkMode
                    ? 'bg-amber-500/20 text-amber-200 border-amber-400/50 shadow-[0_0_8px_rgba(245,158,11,0.2)]'
                    : 'bg-white text-amber-700 border-amber-300 shadow-sm'
                  : isDarkMode
                  ? 'border-transparent text-slate-400 hover:text-slate-200'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Beastmaster
            </button>
          </div>
        }
      >
        {/* Single-row Filter Bar matching Duty Loot & Collectibles */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                subTab === 'blu'
                  ? 'Filter spells, #, boss, or zone...'
                  : 'Filter beasts, family, zone, or ability...'
              }
              aria-label={
                subTab === 'blu' ? 'Filter Blue Mage spells' : 'Filter Beastmaster beasts'
              }
              className={`w-full h-9 pl-9 pr-8 text-xs rounded-xl border outline-none transition-colors ${
                isDarkMode
                  ? 'bg-[#070A12] border-slate-800 text-slate-100 placeholder-slate-500 focus:border-amber-400/70 focus:ring-1 focus:ring-amber-400/25'
                  : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-amber-500'
              }`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {subTab === 'blu' ? (
            <>
              <ThemedSelect
                ariaLabel="Filter spells by status"
                accentColor="amber"
                isDarkMode={isDarkMode}
                triggerClassName="h-9 font-semibold"
                value={bluStatusFilter}
                onChange={(val) => setBluStatusFilter(val as BluStatusFilter)}
                options={[
                  { value: 'all', label: 'All Statuses' },
                  { value: 'learned', label: 'Learned' },
                  { value: 'unlearned', label: 'Not Learned' },
                ]}
              />
              <ThemedSelect
                ariaLabel="Filter spells by acquisition source"
                accentColor="amber"
                isDarkMode={isDarkMode}
                triggerClassName="h-9 font-semibold"
                value={bluSourceFilter}
                onChange={(val) => setBluSourceFilter(val as BluSourceFilter)}
                options={[
                  { value: 'all', label: 'All Sources' },
                  { value: 'soloable', label: 'Soloable' },
                  { value: 'party_required', label: 'Party Required' },
                  { value: 'carnivale', label: 'Masked Carnivale' },
                  { value: 'overworld', label: 'Overworld' },
                  { value: 'dungeon', label: 'Dungeon' },
                  { value: 'trial', label: 'Trial' },
                  { value: 'raid', label: 'Raid' },
                  { value: 'totem', label: 'Whalaqee Totem' },
                ]}
              />
            </>
          ) : (
            <>
              <ThemedSelect
                ariaLabel="Filter beasts by status"
                accentColor="amber"
                isDarkMode={isDarkMode}
                triggerClassName="h-9 font-semibold"
                value={bstStatusFilter}
                onChange={(val) => setBstStatusFilter(val as BstStatusFilter)}
                options={[
                  { value: 'all', label: 'All Statuses' },
                  { value: 'caught', label: 'Tamed' },
                  { value: 'uncaught', label: 'Untamed' },
                ]}
              />
              <ThemedSelect
                ariaLabel="Filter beasts by habitat source"
                accentColor="amber"
                isDarkMode={isDarkMode}
                triggerClassName="h-9 font-semibold"
                value={bstSourceFilter}
                onChange={(val) => setBstSourceFilter(val as BstSourceFilter)}
                options={[
                  { value: 'all', label: 'All Sources' },
                  { value: 'overworld', label: 'Overworld' },
                  { value: 'duty_gourd', label: 'Duty / Gourd' },
                  { value: 'fate', label: 'Boss FATE' },
                  { value: 'quest', label: 'Job Quest' },
                ]}
              />
            </>
          )}

          <div className="ml-auto flex items-center gap-2 flex-wrap">
            <ViewDensitySwitcher
              isDarkMode={isDarkMode}
              accent="amber"
              modes={['grid', 'detailed']}
              value={viewMode}
              onChange={(mode) => setViewMode(mode === 'grid' ? 'grid' : 'detailed')}
            />
          </div>
        </div>
      </PageHeader>

      {/* Compact Meta & Progress Strip */}
      <div
        className={`rounded-2xl border px-4 py-3 space-y-2 ${
          isDarkMode
            ? 'bg-[#0B101B]/95 border-slate-800/90 text-slate-300'
            : 'bg-white border-slate-200 text-slate-700'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 text-[11.5px]">
          {subTab === 'blu' ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>
                <strong className={isDarkMode ? 'text-amber-300' : 'text-amber-700'}>
                  Unlock:
                </strong>{' '}
                {BLUE_MAGE_META.unlockQuest} · {BLUE_MAGE_META.npcLocation}
              </span>
              <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>
                Showing{' '}
                <strong className={isDarkMode ? 'text-slate-100' : 'text-slate-900'}>
                  {filteredSpells.length}
                </strong>{' '}
                of {bluTotal} spells
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>
                <strong className={isDarkMode ? 'text-amber-300' : 'text-amber-700'}>
                  Unlock:
                </strong>{' '}
                {BEASTMASTER_META.unlockQuest} · {BEASTMASTER_META.npcLocation}
              </span>
              <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>
                Showing{' '}
                <strong className={isDarkMode ? 'text-slate-100' : 'text-slate-900'}>
                  {filteredBeasts.length}
                </strong>{' '}
                of {bstTotal} beasts
              </span>
            </div>
          )}

          <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
            <span className={isDarkMode ? 'text-slate-400' : 'text-slate-600'}>
              {subTab === 'blu'
                ? `Level Cap ${BLUE_MAGE_META.levelCap}`
                : `Patch ${BEASTMASTER_META.releasePatch} · Lv. ${BEASTMASTER_META.levelCap}`}
            </span>
            <span className={isDarkMode ? 'text-amber-300 font-semibold' : 'text-amber-700 font-semibold'}>
              {subTab === 'blu' ? `${bluPct}%` : `${bstPct}%`}
            </span>
          </div>
        </div>

        <div
          className={`h-1.5 w-full rounded-full overflow-hidden ${
            isDarkMode ? 'bg-slate-800/90' : 'bg-slate-200'
          }`}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-600 via-amber-500 to-amber-300 transition-all duration-300"
            style={{ width: `${subTab === 'blu' ? bluPct : bstPct}%` }}
          />
        </div>
      </div>

      {/* --- SUB-TAB 1: BLUE MAGE SPELLBOOK --- */}
      {subTab === 'blu' &&
        (filteredSpells.length === 0 ? (
          <div
            className={`rounded-2xl border py-16 px-4 text-center space-y-1.5 ${
              isDarkMode
                ? 'border-slate-800/90 bg-[#0B101B]/95'
                : 'border-slate-200 bg-white'
            }`}
          >
            <p className={`text-sm font-bold ${isDarkMode ? 'text-slate-100' : 'text-slate-700'}`}>
              No matching spells
            </p>
            <p className="text-xs text-slate-400">
              Adjust your status, source, or search filter.
            </p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {filteredSpells.map((spell) => {
              const isLearned = learnedSet.has(spell.number);
              const sourceLabel = SOURCE_TYPE_LABELS[spell.acquisitionType];
              return (
                <div
                  key={spell.number}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedSpell(spell)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedSpell(spell);
                    }
                  }}
                  className={`rounded-2xl border p-3.5 transition-colors flex flex-col gap-2.5 cursor-pointer text-left focus:outline-none focus:ring-1 focus:ring-amber-400/50 ${
                    isLearned
                      ? isDarkMode
                        ? 'bg-[#0B101B]/95 border-emerald-500/35 hover:border-amber-500/50'
                        : 'bg-emerald-50/40 border-emerald-300 hover:border-amber-400'
                      : isDarkMode
                      ? 'bg-[#0B101B]/95 border-slate-800/90 hover:border-amber-500/50'
                      : 'bg-white border-slate-200 hover:border-amber-400'
                  }`}
                >
                  {/* Header Row with Spell Icon, Number, Name, Concise Metadata & Minimal Status */}
                  <div className="flex items-start gap-3.5">
                    <BlueMageSpellIcon
                      spell={spell}
                      sizeClassName="w-16 h-16"
                      isDarkMode={isDarkMode}
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`font-mono text-[10.5px] font-bold shrink-0 ${
                              isDarkMode ? 'text-amber-400' : 'text-amber-700'
                            }`}
                          >
                            #{String(spell.number).padStart(3, '0')}
                          </span>
                          <h3
                            className={`text-sm font-bold truncate ${
                              isDarkMode ? 'text-slate-100' : 'text-slate-900'
                            }`}
                            title={spell.name}
                          >
                            {spell.name}
                          </h3>
                        </div>

                        {isLearned ? (
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-semibold shrink-0 select-none ${
                              isDarkMode ? 'text-teal-300' : 'text-teal-700'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />
                            <span>Learned</span>
                          </span>
                        ) : (
                          <span className="text-[11px] font-medium shrink-0 select-none text-slate-500">
                            Not Learned
                          </span>
                        )}
                      </div>

                      {/* Concise metadata line: Aspect · Source Type (plus Carnivale stages if applicable) */}
                      <p
                        className={`text-[11px] leading-snug ${
                          isDarkMode ? 'text-slate-400' : 'text-slate-600'
                        }`}
                      >
                        <span>{spell.aspect}</span>
                        <span className="mx-1.5 opacity-50">·</span>
                        <span>{sourceLabel}</span>
                        {typeof spell.carnivaleStage === 'number' && (
                          <>
                            <span className="mx-1.5 opacity-50">·</span>
                            <span>{spell.carnivaleStage} Stages</span>
                          </>
                        )}
                      </p>

                      {/* Rank Stars */}
                      <div className="flex items-center gap-0.5 pt-0.5" aria-label={`Rank ${spell.rank} of 5`}>
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-2.5 h-2.5 ${
                              i < spell.rank
                                ? 'text-amber-400/90 fill-amber-400/90'
                                : isDarkMode
                                ? 'text-slate-800'
                                : 'text-slate-300'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Acquisition Source & Bottom-Right Soloable / Party Req. */}
                  <div
                    className={`mt-auto pt-2 border-t text-[11.5px] leading-snug space-y-1 ${
                      isDarkMode
                        ? 'border-slate-800/80 text-slate-300'
                        : 'border-slate-200 text-slate-700'
                    }`}
                  >
                    <div className="flex items-end justify-between gap-2.5">
                      <div className="flex items-start gap-1.5 min-w-0 flex-1">
                        <MapPin className="w-3.5 h-3.5 text-amber-400/80 shrink-0 mt-0.5" />
                        <span className="min-w-0">{spell.sourceLabel}</span>
                      </div>
                      <span
                        className={`text-[10.5px] font-semibold shrink-0 whitespace-nowrap ${
                          spell.partyRequired
                            ? isDarkMode
                              ? 'text-rose-300/90'
                              : 'text-rose-700'
                            : isDarkMode
                            ? 'text-teal-400/85'
                            : 'text-teal-700'
                        }`}
                      >
                        {spell.partyRequired ? 'Party Req.' : 'Soloable'}
                      </span>
                    </div>
                    {spell.notes && (
                      <p
                        className={`text-[10.5px] pl-5 line-clamp-1 ${
                          isDarkMode ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        {spell.notes}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Cards (Detailed Horizontal Row) View for Blue Mage */
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-2.5">
            {filteredSpells.map((spell) => {
              const isLearned = learnedSet.has(spell.number);
              const sourceLabel = SOURCE_TYPE_LABELS[spell.acquisitionType];
              return (
                <div
                  key={spell.number}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedSpell(spell)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedSpell(spell);
                    }
                  }}
                  className={`rounded-2xl border p-3 transition-colors flex items-center gap-3.5 cursor-pointer text-left focus:outline-none focus:ring-1 focus:ring-amber-400/50 ${
                    isLearned
                      ? isDarkMode
                        ? 'bg-[#0B101B]/95 border-emerald-500/35 hover:border-amber-500/50'
                        : 'bg-emerald-50/40 border-emerald-300 hover:border-amber-400'
                      : isDarkMode
                      ? 'bg-[#0B101B]/95 border-slate-800/90 hover:border-amber-500/50'
                      : 'bg-white border-slate-200 hover:border-amber-400'
                  }`}
                >
                  <BlueMageSpellIcon
                    spell={spell}
                    sizeClassName="w-12 h-12"
                    isDarkMode={isDarkMode}
                  />

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`font-mono text-[11px] font-bold shrink-0 ${
                            isDarkMode ? 'text-amber-400' : 'text-amber-700'
                          }`}
                        >
                          #{String(spell.number).padStart(3, '0')}
                        </span>
                        <h3
                          className={`text-sm font-bold truncate ${
                            isDarkMode ? 'text-slate-100' : 'text-slate-900'
                          }`}
                        >
                          {spell.name}
                        </h3>
                        <span
                          className="hidden sm:inline-flex items-center gap-0.5 shrink-0"
                          aria-label={`Rank ${spell.rank} of 5`}
                        >
                          {Array.from({ length: spell.rank }).map((_, i) => (
                            <Star
                              key={i}
                              className="w-2.5 h-2.5 text-amber-400/90 fill-amber-400/90"
                            />
                          ))}
                        </span>
                      </div>

                      {isLearned ? (
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-semibold shrink-0 select-none ${
                            isDarkMode ? 'text-teal-300' : 'text-teal-700'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />
                          <span>Learned</span>
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium shrink-0 select-none text-slate-500">
                          Not Learned
                        </span>
                      )}
                    </div>

                    <p
                      className={`text-[11px] leading-snug ${
                        isDarkMode ? 'text-slate-400' : 'text-slate-600'
                      }`}
                    >
                      <span>{spell.aspect}</span>
                      <span className="mx-1.5 opacity-50">·</span>
                      <span>{sourceLabel}</span>
                      {typeof spell.carnivaleStage === 'number' && (
                        <>
                          <span className="mx-1.5 opacity-50">·</span>
                          <span>{spell.carnivaleStage} Stages</span>
                        </>
                      )}
                    </p>

                    <div className="flex items-center justify-between gap-2.5">
                      <div
                        className={`text-[11px] flex items-start gap-1.5 truncate min-w-0 flex-1 ${
                          isDarkMode ? 'text-slate-300' : 'text-slate-600'
                        }`}
                        title={spell.sourceLabel}
                      >
                        <MapPin className="w-3 h-3 text-amber-400/80 shrink-0 mt-0.5" />
                        <span className="truncate">{spell.sourceLabel}</span>
                      </div>
                      <span
                        className={`text-[10.5px] font-semibold shrink-0 whitespace-nowrap ${
                          spell.partyRequired
                            ? isDarkMode
                              ? 'text-rose-300/90'
                              : 'text-rose-700'
                            : isDarkMode
                            ? 'text-teal-400/85'
                            : 'text-teal-700'
                        }`}
                      >
                        {spell.partyRequired ? 'Party Req.' : 'Soloable'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}

      {/* --- SUB-TAB 2: BEASTMASTER --- */}
      {subTab === 'bst' &&
        (filteredBeasts.length === 0 ? (
          <div
            className={`rounded-2xl border py-16 px-4 text-center space-y-1.5 ${
              isDarkMode
                ? 'border-slate-800/90 bg-[#0B101B]/95'
                : 'border-slate-200 bg-white'
            }`}
          >
            <p className={`text-sm font-bold ${isDarkMode ? 'text-slate-100' : 'text-slate-700'}`}>
              No matching beasts
            </p>
            <p className="text-xs text-slate-400">
              Adjust your status, source, or search filter.
            </p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {filteredBeasts.map((beast) => {
              const isCaught = caughtSet.has(beast.id);
              const isAbilityUnlocked = unlockedAbilitySet.has(beast.id);
              const srcLabel = BEAST_SOURCE_LABELS[beast.sourceType];

              return (
                <div
                  key={beast.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedBeast(beast)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedBeast(beast);
                    }
                  }}
                  className={`rounded-2xl border p-3.5 transition-colors flex flex-col gap-2.5 cursor-pointer text-left focus:outline-none focus:ring-1 focus:ring-amber-400/50 ${
                    isCaught
                      ? isDarkMode
                        ? 'bg-[#0B101B]/95 border-emerald-500/35 hover:border-amber-500/50'
                        : 'bg-emerald-50/40 border-emerald-300 hover:border-amber-400'
                      : isDarkMode
                      ? 'bg-[#0B101B]/95 border-slate-800/90 hover:border-amber-500/50'
                      : 'bg-white border-slate-200 hover:border-amber-400'
                  }`}
                >
                  {/* Header with Beast Icon, Number, Name, Concise Metadata & Minimal Status */}
                  <div className="flex items-start gap-3.5">
                    <BeastmasterBeastIcon
                      beast={beast}
                      sizeClassName="w-16 h-16"
                      isDarkMode={isDarkMode}
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`font-mono text-[10.5px] font-bold shrink-0 ${
                              isDarkMode ? 'text-amber-400' : 'text-amber-700'
                            }`}
                          >
                            #{String(beast.number).padStart(2, '0')}
                          </span>
                          <h3
                            className={`text-sm font-bold truncate ${
                              isDarkMode ? 'text-slate-100' : 'text-slate-900'
                            }`}
                            title={beast.name}
                          >
                            {beast.name}
                          </h3>
                        </div>

                        {isCaught ? (
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-semibold shrink-0 select-none ${
                              isDarkMode ? 'text-teal-300' : 'text-teal-700'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />
                            <span>Tamed</span>
                          </span>
                        ) : (
                          <span className="text-[11px] font-medium shrink-0 select-none text-slate-500">
                            Untamed
                          </span>
                        )}
                      </div>

                      <p
                        className={`text-[11px] leading-snug ${
                          isDarkMode ? 'text-slate-400' : 'text-slate-600'
                        }`}
                      >
                        <span>{beast.family}</span>
                        <span className="mx-1.5 opacity-50">·</span>
                        <span className="font-mono text-[10.5px]">Lv. {beast.minLevel}+</span>
                        <span className="mx-1.5 opacity-50">·</span>
                        <span>{srcLabel}</span>
                      </p>
                    </div>
                  </div>

                  {/* Habitat & Conditions */}
                  <div
                    className={`space-y-1 text-[11px] ${
                      isDarkMode ? 'text-slate-300' : 'text-slate-700'
                    }`}
                  >
                    <div className="flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-amber-400/80 shrink-0 mt-0.5" />
                      <span>
                        {beast.zone}
                        {beast.coords ? ` (${beast.coords})` : ''}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-slate-400 pl-5">
                      <span className="inline-flex items-center gap-1">
                        <CloudSun className="w-3 h-3 text-amber-300/80" />
                        {beast.weatherCondition}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-sky-300/80" />
                        {beast.timeCondition}
                      </span>
                    </div>
                  </div>

                  {/* Companion Ability & Kinship Trait */}
                  <div
                    className={`mt-auto pt-2.5 border-t grid grid-cols-2 gap-2 text-[11px] ${
                      isDarkMode ? 'border-slate-800/80' : 'border-slate-200'
                    }`}
                  >
                    <div
                      className={`px-2.5 py-1.5 rounded-lg border ${
                        isDarkMode
                          ? 'bg-[#070A12] border-slate-800/90'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="text-[9.5px] uppercase tracking-wider text-slate-400 font-bold">
                        Ability · {beast.damageElement}
                      </div>
                      <div
                        className={`font-semibold truncate mt-0.5 ${
                          isDarkMode ? 'text-amber-200' : 'text-amber-800'
                        }`}
                      >
                        {beast.companionAbility}
                      </div>
                      <div className="mt-1">
                        {isAbilityUnlocked ? (
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-semibold select-none ${
                              isDarkMode ? 'text-teal-300' : 'text-teal-700'
                            }`}
                          >
                            <CheckCircle2 className="w-3 h-3 text-teal-400" />
                            <span>Unlocked</span>
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium select-none text-slate-500">
                            Locked
                          </span>
                        )}
                      </div>
                    </div>

                    <div
                      className={`px-2.5 py-1.5 rounded-lg border flex flex-col justify-start ${
                        isDarkMode
                          ? 'bg-[#070A12] border-slate-800/90'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="text-[9.5px] uppercase tracking-wider text-slate-400 font-bold">
                        Kinship Trait
                      </div>
                      <div
                        className={`font-semibold truncate mt-0.5 ${
                          isDarkMode ? 'text-slate-100' : 'text-slate-800'
                        }`}
                      >
                        {beast.kinshipTrait}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Cards (Detailed Horizontal Row) View for Beastmaster */
          <div className="space-y-2">
            {filteredBeasts.map((beast) => {
              const isCaught = caughtSet.has(beast.id);
              const isAbilityUnlocked = unlockedAbilitySet.has(beast.id);
              const srcLabel = BEAST_SOURCE_LABELS[beast.sourceType];

              return (
                <div
                  key={beast.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedBeast(beast)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedBeast(beast);
                    }
                  }}
                  className={`rounded-2xl border px-4 py-3 transition-colors flex flex-col xl:flex-row xl:items-center justify-between gap-3 cursor-pointer text-left focus:outline-none focus:ring-1 focus:ring-amber-400/50 ${
                    isCaught
                      ? isDarkMode
                        ? 'bg-[#0B101B]/95 border-emerald-500/35 hover:border-amber-500/50'
                        : 'bg-emerald-50/40 border-emerald-300 hover:border-amber-400'
                      : isDarkMode
                      ? 'bg-[#0B101B]/95 border-slate-800/90 hover:border-amber-500/50'
                      : 'bg-white border-slate-200 hover:border-amber-400'
                  }`}
                >
                  {/* Left: Icon, Identity & Habitat */}
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                    <BeastmasterBeastIcon
                      beast={beast}
                      sizeClassName="w-12 h-12"
                      isDarkMode={isDarkMode}
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`font-mono text-[11px] font-bold shrink-0 ${
                              isDarkMode ? 'text-amber-400' : 'text-amber-700'
                            }`}
                          >
                            #{String(beast.number).padStart(2, '0')}
                          </span>
                          <h3
                            className={`text-sm font-bold truncate ${
                              isDarkMode ? 'text-slate-100' : 'text-slate-900'
                            }`}
                          >
                            {beast.name}
                          </h3>
                        </div>
                        <span className="xl:hidden shrink-0">
                          {isCaught ? (
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-semibold select-none ${
                                isDarkMode ? 'text-teal-300' : 'text-teal-700'
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />
                              <span>Tamed</span>
                            </span>
                          ) : (
                            <span className="text-[11px] font-medium text-slate-500 select-none">
                              Untamed
                            </span>
                          )}
                        </span>
                      </div>

                      <p
                        className={`text-[11px] leading-snug ${
                          isDarkMode ? 'text-slate-400' : 'text-slate-600'
                        }`}
                      >
                        <span>{beast.family}</span>
                        <span className="mx-1.5 opacity-50">·</span>
                        <span className="font-mono text-[10.5px]">Lv. {beast.minLevel}+</span>
                        <span className="mx-1.5 opacity-50">·</span>
                        <span>{srcLabel}</span>
                      </p>

                      <div
                        className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] ${
                          isDarkMode ? 'text-slate-300' : 'text-slate-700'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-amber-400/80" />
                          <span>
                            {beast.zone}
                            {beast.coords ? ` (${beast.coords})` : ''}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1 text-slate-400">
                          <CloudSun className="w-3 h-3 text-amber-300/80" />
                          {beast.weatherCondition}
                        </span>
                        <span className="inline-flex items-center gap-1 text-slate-400">
                          <Clock className="w-3 h-3 text-sky-300/80" />
                          {beast.timeCondition}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Middle: Companion Ability & Kinship Trait */}
                  <div className="flex flex-wrap items-center gap-2 xl:w-[320px] shrink-0 text-[11px]">
                    <div
                      className={`px-2.5 py-1.5 rounded-lg border flex-1 min-w-[140px] ${
                        isDarkMode
                          ? 'bg-[#070A12] border-slate-800/90'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="text-[9.5px] uppercase tracking-wider text-slate-400 font-bold">
                        Ability · {beast.damageElement}
                      </div>
                      <div
                        className={`font-semibold truncate ${
                          isDarkMode ? 'text-amber-200' : 'text-amber-800'
                        }`}
                      >
                        {beast.companionAbility}
                      </div>
                    </div>
                    <div
                      className={`px-2.5 py-1.5 rounded-lg border flex-1 min-w-[130px] ${
                        isDarkMode
                          ? 'bg-[#070A12] border-slate-800/90'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="text-[9.5px] uppercase tracking-wider text-slate-400 font-bold">
                        Kinship Trait
                      </div>
                      <div
                        className={`font-semibold truncate ${
                          isDarkMode ? 'text-slate-100' : 'text-slate-800'
                        }`}
                      >
                        {beast.kinshipTrait}
                      </div>
                    </div>
                  </div>

                  {/* Right: Minimal Borderless Read-Only Status Indicators */}
                  <div className="flex items-center gap-3 shrink-0 xl:w-[168px] xl:justify-end">
                    <span className="hidden xl:inline-flex">
                      {isCaught ? (
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-semibold select-none ${
                            isDarkMode ? 'text-teal-300' : 'text-teal-700'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />
                          <span>Tamed</span>
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-slate-500 select-none">
                          Untamed
                        </span>
                      )}
                    </span>

                    <span className="text-slate-600 hidden xl:inline" aria-hidden="true">
                      ·
                    </span>

                    {isAbilityUnlocked ? (
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold select-none ${
                          isDarkMode ? 'text-teal-300' : 'text-teal-700'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />
                        <span>Unlocked</span>
                      </span>
                    ) : (
                      <span className="text-[11px] font-medium text-slate-500 select-none">
                        Locked
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      <BlueMageSpellModal
        spell={selectedSpell}
        isLearned={selectedSpell ? learnedSet.has(selectedSpell.number) : false}
        onClose={() => setSelectedSpell(null)}
        isDarkMode={isDarkMode}
      />
      <BeastmasterBeastModal
        beast={selectedBeast}
        isCaught={selectedBeast ? caughtSet.has(selectedBeast.id) : false}
        isAbilityUnlocked={selectedBeast ? unlockedAbilitySet.has(selectedBeast.id) : false}
        onClose={() => setSelectedBeast(null)}
        isDarkMode={isDarkMode}
      />
    </div>
  );
};

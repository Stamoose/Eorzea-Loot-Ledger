import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Info,
  MapPin,
  Star,
  Trophy,
  Users,
  User,
  X,
} from 'lucide-react';
import {
  BLUE_MAGE_META,
  BlueMageSpellDef,
  getBlueMageSpellFallbackIconUrl,
  getBlueMageSpellIconUrl,
} from '../data/limitedJobsData';
import { getTabModalGlowPreset } from '../utils/modalThemeGlow';

interface BlueMageSpellModalProps {
  spell: BlueMageSpellDef | null;
  isLearned: boolean;
  onClose: () => void;
  isDarkMode?: boolean;
}

interface ParsedSourceEntry {
  kind: 'primary' | 'alternate';
  label: string;
  title: string;
  detail?: string;
}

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

function buildSpellAcquisitionSources(spell: BlueMageSpellDef): ParsedSourceEntry[] {
  const entries: ParsedSourceEntry[] = [];

  if (spell.acquisitionType === 'totem' || spell.acquisitionType === 'carnivale') {
    entries.push({
      kind: 'primary',
      label: spell.acquisitionType === 'carnivale' ? 'Masked Carnivale' : 'Whalaqee Totem',
      title: spell.totemRequirement || spell.sourceLabel,
      detail: `Claim from ${BLUE_MAGE_META.totemNpc}`,
    });
    if (spell.acquisitionType === 'carnivale') {
      entries.push({
        kind: 'alternate',
        label: 'Stage Access',
        title: 'The Masked Carnivale',
        detail: `Speak with ${BLUE_MAGE_META.carnivaleNpc}`,
      });
    }
  } else if (spell.acquisitionType === 'default') {
    entries.push({
      kind: 'primary',
      label: 'Starter Spell',
      title: spell.sourceLabel,
      detail: `Unlock quest "${BLUE_MAGE_META.unlockQuest}" · ${BLUE_MAGE_META.npcLocation}`,
    });
  } else if (spell.acquisitionType === 'overworld') {
    const zoneLine = spell.zone
      ? `${spell.zone}${spell.coords ? ` (${spell.coords})` : ''}`
      : spell.sourceLabel;
    entries.push({
      kind: 'primary',
      label: 'Overworld Mob',
      title: spell.mobOrBoss || spell.sourceLabel,
      detail: spell.zone ? zoneLine : undefined,
    });
  } else {
    // Duty / Trial / Raid / FATE — handle "Duty A / Duty B · Boss" or "(Hard/Extreme)" cleanly
    const [rawLocation, rawTarget] = spell.sourceLabel.split(/\s·\s/);
    const boss = rawTarget || spell.mobOrBoss;
    const altDutyParts = rawLocation
      ? rawLocation.split(/\s\/\s/).map((s) => s.trim()).filter(Boolean)
      : [];

    if (altDutyParts.length > 1) {
      altDutyParts.forEach((dutyPart, idx) => {
        entries.push({
          kind: idx === 0 ? 'primary' : 'alternate',
          label: idx === 0 ? SOURCE_TYPE_LABELS[spell.acquisitionType] : 'Alternate Duty',
          title: dutyPart,
          detail: boss ? `Target: ${boss}` : undefined,
        });
      });
    } else if (rawLocation && /\(Hard\/Extreme\)/i.test(rawLocation)) {
      const hardLabel = rawLocation.replace(/\(Hard\/Extreme\)/i, '(Hard)');
      const extremeLabel = rawLocation.replace(/\(Hard\/Extreme\)/i, '(Extreme)');
      entries.push({
        kind: 'primary',
        label: SOURCE_TYPE_LABELS[spell.acquisitionType],
        title: extremeLabel,
        detail: boss ? `Target: ${boss}` : undefined,
      });
      entries.push({
        kind: 'alternate',
        label: 'Alternate Difficulty',
        title: hardLabel,
        detail: boss ? `Target: ${boss} (also learnable in Hard mode)` : undefined,
      });
    } else {
      entries.push({
        kind: 'primary',
        label: SOURCE_TYPE_LABELS[spell.acquisitionType],
        title: rawLocation || spell.sourceLabel,
        detail: [
          boss ? `Target: ${boss}` : '',
          spell.dutyLevel && !(rawLocation || '').includes('Lv.') ? `Lv. ${spell.dutyLevel}` : '',
        ]
          .filter(Boolean)
          .join(' · ') || undefined,
      });
    }
  }

  // Extract explicit alternate sources from spell.notes ("Also learned from ...", "Also cast by ...", "Also from ...")
  if (spell.notes) {
    const altMatch = spell.notes.match(/Also\s+(?:learned\s+(?:from|in)|cast\s+by|from|learnable\s+from)\s+([^.]+)/i);
    if (altMatch && altMatch[1]) {
      const altText = altMatch[1].trim();
      const alreadyIncluded = entries.some((e) =>
        e.title.toLowerCase().includes(altText.toLowerCase()) ||
        (e.label === 'Alternate Difficulty' && /hard mode/i.test(altText))
      );
      if (!alreadyIncluded) {
        entries.push({
          kind: 'alternate',
          label: 'Alternate Source',
          title: altText,
        });
      }
    }
  }

  return entries;
}

function buildSyncTip(spell: BlueMageSpellDef): string {
  if (spell.acquisitionType === 'default') {
    return 'Automatically added to your Blue Mage Spellbook upon completing the job unlock quest.';
  }
  if (spell.acquisitionType === 'totem' || spell.acquisitionType === 'carnivale') {
    return 'Achievement-based Whalaqee Totem spell. No RNG drop or party required — claim the totem in Ul\'dah once the requirement is complete.';
  }
  if (spell.acquisitionType === 'overworld') {
    return 'Can be learned solo in the open world. Pull the target mob, wait until it finishes casting the spell, then defeat it for a chance to learn.';
  }
  if (spell.partyRequired) {
    return 'Guaranteed 100% drop when completed level-synced with a full Blue Mage party (no Unrestricted Party). Make sure you witness the cast before defeating the encounter.';
  }
  return 'Can be learned solo (often via Unrestricted Party or synced with Basic Instinct). Guaranteed 100% drop when cleared level-synced with a Blue Mage party.';
}

const ModalSpellIcon: React.FC<{
  spell: BlueMageSpellDef;
  isDarkMode: boolean;
}> = ({ spell, isDarkMode }) => {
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
        className={`w-16 h-16 p-0 rounded-xl flex items-center justify-center shrink-0 overflow-hidden border ${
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
      className={`w-16 h-16 p-0 rounded-xl overflow-hidden shrink-0 border shadow-[0_4px_14px_rgba(0,0,0,0.5)] ${
        isDarkMode ? 'bg-slate-950 border-slate-700/60' : 'bg-slate-200 border-slate-300'
      }`}
    >
      <img
        src={activeSrc}
        alt={spell.name}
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

export const BlueMageSpellModal: React.FC<BlueMageSpellModalProps> = ({
  spell,
  isLearned,
  onClose,
  isDarkMode = true,
}) => {
  useEffect(() => {
    if (!spell) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [spell, onClose]);

  const sources = useMemo(() => (spell ? buildSpellAcquisitionSources(spell) : []), [spell]);
  const syncTip = useMemo(() => (spell ? buildSyncTip(spell) : ''), [spell]);

  if (!spell || typeof document === 'undefined') return null;

  const modalGlow = getTabModalGlowPreset('limited_jobs');
  const sourceTypeLabel = SOURCE_TYPE_LABELS[spell.acquisitionType];

  return createPortal(
    <div
      id="blu-spell-detail-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="blu-spell-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-xl pointer-events-none">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-10 sm:-inset-12 rounded-[44px] blur-3xl opacity-80 ${modalGlow.radialBgClass}`}
        />

        <div
          className={`pointer-events-auto relative z-10 w-full max-h-[85vh] flex flex-col overflow-hidden rounded-2xl border ${
            isDarkMode
              ? `bg-[#0B101B] text-slate-100 ${modalGlow.cardBorderClass} ${modalGlow.cardShadowClass}`
              : `bg-white text-slate-900 ${modalGlow.lightBorderClass} ${modalGlow.lightShadowClass}`
          }`}
        >
          {/* Header */}
          <div
            className={`px-5 py-4 border-b flex items-start justify-between gap-4 ${
              isDarkMode
                ? `${modalGlow.headerBgClass} ${modalGlow.headerBorderClass}`
                : 'bg-amber-50/60 border-slate-200'
            }`}
          >
            <div className="flex items-start gap-3.5 min-w-0">
              <ModalSpellIcon spell={spell} isDarkMode={isDarkMode} />

              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`font-mono text-xs font-bold ${
                      isDarkMode ? 'text-amber-400' : 'text-amber-700'
                    }`}
                  >
                    #{String(spell.number).padStart(3, '0')}
                  </span>

                  {isLearned ? (
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold cursor-default select-none ${
                        isDarkMode ? 'text-teal-300' : 'text-teal-700'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />
                      <span>Learned</span>
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium text-slate-500 cursor-default select-none">
                      Not Learned
                    </span>
                  )}

                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-semibold ${
                      spell.partyRequired
                        ? isDarkMode
                          ? 'bg-rose-500/15 text-rose-200 border-rose-400/35'
                          : 'bg-rose-50 text-rose-700 border-rose-300'
                        : isDarkMode
                        ? 'bg-teal-500/15 text-teal-200 border-teal-400/35'
                        : 'bg-teal-50 text-teal-700 border-teal-300'
                    }`}
                  >
                    {spell.partyRequired ? (
                      <>
                        <Users className="w-3 h-3" />
                        <span>Party Req.</span>
                      </>
                    ) : (
                      <>
                        <User className="w-3 h-3" />
                        <span>Soloable</span>
                      </>
                    )}
                  </span>
                </div>

                <h2
                  id="blu-spell-modal-title"
                  className={`text-lg font-bold leading-tight ${
                    isDarkMode ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {spell.name}
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close spell details"
              className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                isDarkMode
                  ? 'text-slate-400 hover:text-white hover:bg-white/10'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/70'
              }`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="p-5 overflow-y-auto space-y-5">
            {/* Acquisition Sources */}
            <section className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <MapPin className="w-3.5 h-3.5 text-amber-400" />
                <span>Acquisition Sources</span>
              </div>
              <div className="space-y-2">
                {sources.map((entry, idx) => (
                  <div
                    key={`${entry.kind}-${idx}-${entry.title}`}
                    className={`rounded-xl border px-3.5 py-2.5 space-y-0.5 ${
                      entry.kind === 'primary'
                        ? isDarkMode
                          ? 'bg-[#070A12] border-amber-500/35'
                          : 'bg-amber-50/40 border-amber-200'
                        : isDarkMode
                        ? 'bg-[#070A12]/80 border-slate-800/90'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div
                      className={`text-[10px] font-bold uppercase tracking-wider ${
                        entry.kind === 'primary'
                          ? isDarkMode
                            ? 'text-amber-400'
                            : 'text-amber-700'
                          : 'text-slate-500'
                      }`}
                    >
                      {entry.label}
                    </div>
                    <div
                      className={`text-sm font-semibold ${
                        isDarkMode ? 'text-slate-100' : 'text-slate-900'
                      }`}
                    >
                      {entry.title}
                    </div>
                    {entry.detail && (
                      <div
                        className={`text-xs ${
                          isDarkMode ? 'text-slate-400' : 'text-slate-600'
                        }`}
                      >
                        {entry.detail}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* Unlock & Sync Notes */}
            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <Info className="w-3.5 h-3.5 text-amber-400" />
                  <span>Unlock &amp; Sync Notes</span>
                </div>
                <span
                  className={`font-mono text-[11px] ${
                    isDarkMode ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  Patch {spell.patch}
                </span>
              </div>
              <div
                className={`rounded-xl border px-3.5 py-3 space-y-1.5 text-xs leading-relaxed ${
                  isDarkMode
                    ? 'bg-[#070A12] border-slate-800/90 text-slate-300'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <p>{syncTip}</p>
                {spell.notes && (
                  <p className={isDarkMode ? 'text-slate-400' : 'text-slate-600'}>
                    {spell.notes}
                  </p>
                )}
              </div>
            </section>

            {/* Spell Details */}
            <section className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <Award className="w-3.5 h-3.5 text-amber-400" />
                <span>Spell Details</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <div
                  className={`rounded-xl border px-3 py-2.5 ${
                    isDarkMode
                      ? 'bg-[#070A12] border-slate-800/90'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Rank
                  </div>
                  <div className="flex items-center gap-1 mt-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < spell.rank
                            ? 'text-amber-400 fill-amber-400'
                            : isDarkMode
                            ? 'text-slate-800'
                            : 'text-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div
                  className={`rounded-xl border px-3 py-2.5 ${
                    isDarkMode
                      ? 'bg-[#070A12] border-slate-800/90'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Aspect / Type
                  </div>
                  <div
                    className={`text-sm font-semibold mt-0.5 ${
                      isDarkMode ? 'text-slate-100' : 'text-slate-900'
                    }`}
                  >
                    {spell.aspect}
                  </div>
                  <div className="text-[10.5px] text-slate-500">{spell.spellType}</div>
                </div>

                <div
                  className={`rounded-xl border px-3 py-2.5 col-span-2 sm:col-span-1 ${
                    isDarkMode
                      ? 'bg-[#070A12] border-slate-800/90'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Source Type
                  </div>
                  <div
                    className={`text-sm font-semibold mt-0.5 ${
                      isDarkMode ? 'text-slate-100' : 'text-slate-900'
                    }`}
                  >
                    {sourceTypeLabel}
                  </div>
                  {spell.dutyLevel && (
                    <div className="text-[10.5px] font-mono text-slate-500">
                      Duty Lv. {spell.dutyLevel}
                    </div>
                  )}
                </div>

                {(typeof spell.carnivaleStage === 'number' || spell.totemRequirement) && (
                  <div
                    className={`rounded-xl border px-3 py-2.5 col-span-2 sm:col-span-3 flex items-start gap-2.5 ${
                      isDarkMode
                        ? 'bg-[#070A12] border-amber-500/30'
                        : 'bg-amber-50/50 border-amber-200'
                    }`}
                  >
                    <Trophy
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        isDarkMode ? 'text-amber-300' : 'text-amber-700'
                      }`}
                    />
                    <div className="min-w-0">
                      <div
                        className={`text-[10px] font-bold uppercase tracking-wider ${
                          isDarkMode ? 'text-amber-300' : 'text-amber-700'
                        }`}
                      >
                        {typeof spell.carnivaleStage === 'number'
                          ? `Masked Carnivale · ${spell.carnivaleStage} Unique Stages`
                          : 'Whalaqee Totem Achievement'}
                      </div>
                      <div
                        className={`text-xs mt-0.5 ${
                          isDarkMode ? 'text-slate-200' : 'text-slate-800'
                        }`}
                      >
                        {spell.totemRequirement || spell.sourceLabel}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

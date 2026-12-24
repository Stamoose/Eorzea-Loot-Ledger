import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Clock,
  CloudSun,
  Info,
  MapPin,
  PawPrint,
  Shield,
  Swords,
  X,
} from 'lucide-react';
import {
  BEASTMASTER_META,
  BeastSourceType,
  BeastmasterBeastDef,
  getBeastmasterBeastFallbackIconUrl,
  getBeastmasterBeastIconUrl,
} from '../data/limitedJobsData';
import { getTabModalGlowPreset } from '../utils/modalThemeGlow';

interface BeastmasterBeastModalProps {
  beast: BeastmasterBeastDef | null;
  isCaught: boolean;
  isAbilityUnlocked: boolean;
  onClose: () => void;
  isDarkMode?: boolean;
}

const BEAST_SOURCE_LABELS: Record<BeastSourceType, string> = {
  quest: 'Job Quest',
  overworld: 'Overworld',
  duty: 'Duty',
  fate: 'Boss FATE',
  gourd: 'Duty / Gourd',
};

function buildUnlockGuidance(beast: BeastmasterBeastDef): string {
  switch (beast.sourceType) {
    case 'quest':
      return `Granted through the Beastmaster job unlock questline ("${BEASTMASTER_META.unlockQuest}") via ${BEASTMASTER_META.npcLocation}.`;
    case 'fate':
      return `Encountered as a boss FATE target. You can also obtain it via a Kornago Gourd exchanged with Remnants of Resilience at ${BEASTMASTER_META.arenaName}.`;
    case 'gourd':
      return `Rare familiar available from its duty encounter or unlocked via the ${BEASTMASTER_META.shortcutItem} shortcut at ${BEASTMASTER_META.arenaName}.`;
    case 'duty':
      return `Found inside the listed instanced duty. Tame it during the encounter or unlock it via a Kornago Gourd shortcut if preferred.`;
    default:
      return `Tameable in the open world once you meet the minimum level requirement (Lv. ${beast.minLevel}+). Check the habitat zone, weather, and time window above.`;
  }
}

function getSourceEncounterName(beast: BeastmasterBeastDef): string | null {
  if (beast.sourceType === 'fate' && beast.timeCondition.toLowerCase().includes('fate:')) {
    return beast.timeCondition;
  }
  if (beast.sourceType === 'quest') {
    return `Quest: "${BEASTMASTER_META.unlockQuest}"`;
  }
  if (beast.sourceType === 'duty' || beast.sourceType === 'gourd') {
    return beast.zone;
  }
  return null;
}

const ModalBeastIcon: React.FC<{
  beast: BeastmasterBeastDef;
  isDarkMode: boolean;
}> = ({ beast, isDarkMode }) => {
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
        className={`w-16 h-16 p-0 rounded-xl flex items-center justify-center shrink-0 overflow-hidden border ${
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
      className={`w-16 h-16 p-0 rounded-xl overflow-hidden shrink-0 border shadow-[0_4px_14px_rgba(0,0,0,0.5)] ${
        isDarkMode ? 'bg-slate-950 border-slate-700/60' : 'bg-slate-200 border-slate-300'
      }`}
    >
      <img
        src={activeSrc}
        alt={beast.name}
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

export const BeastmasterBeastModal: React.FC<BeastmasterBeastModalProps> = ({
  beast,
  isCaught,
  isAbilityUnlocked,
  onClose,
  isDarkMode = true,
}) => {
  useEffect(() => {
    if (!beast) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [beast, onClose]);

  if (!beast || typeof document === 'undefined') return null;

  const modalGlow = getTabModalGlowPreset('limited_jobs');
  const sourceLabel = BEAST_SOURCE_LABELS[beast.sourceType];
  const encounterName = getSourceEncounterName(beast);
  const unlockGuidance = buildUnlockGuidance(beast);

  return createPortal(
    <div
      id="bst-beast-detail-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bst-beast-modal-title"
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
              <ModalBeastIcon beast={beast} isDarkMode={isDarkMode} />

              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`font-mono text-xs font-bold ${
                      isDarkMode ? 'text-amber-400' : 'text-amber-700'
                    }`}
                  >
                    #{String(beast.number).padStart(2, '0')}
                  </span>

                  {isCaught ? (
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold cursor-default select-none ${
                        isDarkMode ? 'text-teal-300' : 'text-teal-700'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />
                      <span>Tamed</span>
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium text-slate-500 cursor-default select-none">
                      Untamed
                    </span>
                  )}
                </div>

                <h2
                  id="bst-beast-modal-title"
                  className={`text-lg font-bold leading-tight ${
                    isDarkMode ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {beast.name}
                </h2>

                <p
                  className={`text-xs ${
                    isDarkMode ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  <span>{beast.family}</span>
                  <span className="mx-1.5 opacity-50">·</span>
                  <span className="font-mono text-[11px]">Lv. {beast.minLevel}+</span>
                  <span className="mx-1.5 opacity-50">·</span>
                  <span>{sourceLabel}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close beast details"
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
            {/* Habitat & Capture Conditions */}
            <section className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <MapPin className="w-3.5 h-3.5 text-amber-400" />
                <span>Habitat &amp; Capture Conditions</span>
              </div>

              <div
                className={`rounded-xl border px-3.5 py-3 space-y-2.5 ${
                  isDarkMode
                    ? 'bg-[#070A12] border-amber-500/35'
                    : 'bg-amber-50/40 border-amber-200'
                }`}
              >
                <div className="space-y-0.5">
                  <div
                    className={`text-[10px] font-bold uppercase tracking-wider ${
                      isDarkMode ? 'text-amber-400' : 'text-amber-700'
                    }`}
                  >
                    Zone &amp; Coordinates
                  </div>
                  <div
                    className={`text-sm font-semibold ${
                      isDarkMode ? 'text-slate-100' : 'text-slate-900'
                    }`}
                  >
                    {beast.zone}
                    {beast.coords ? ` (${beast.coords})` : ''}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-800/70 text-xs">
                  <div className="flex items-center gap-2">
                    <CloudSun className="w-3.5 h-3.5 text-amber-300/85 shrink-0" />
                    <div className="min-w-0">
                      <span className="text-slate-500 mr-1.5">Weather:</span>
                      <span className={isDarkMode ? 'text-slate-200 font-medium' : 'text-slate-800 font-medium'}>
                        {beast.weatherCondition}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-sky-300/85 shrink-0" />
                    <div className="min-w-0">
                      <span className="text-slate-500 mr-1.5">Time:</span>
                      <span className={isDarkMode ? 'text-slate-200 font-medium' : 'text-slate-800 font-medium'}>
                        {beast.timeCondition}
                      </span>
                    </div>
                  </div>
                </div>

                {encounterName && (
                  <div className="pt-2 border-t border-slate-800/70 text-xs">
                    <span className="text-slate-500 mr-1.5">{sourceLabel} Source:</span>
                    <span className={isDarkMode ? 'text-slate-200 font-semibold' : 'text-slate-900 font-semibold'}>
                      {encounterName}
                    </span>
                  </div>
                )}
              </div>
            </section>

            {/* Unlock & Gourd Notes */}
            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <Info className="w-3.5 h-3.5 text-amber-400" />
                  <span>Unlock &amp; Gourd Notes</span>
                </div>
                <span
                  className={`font-mono text-[11px] ${
                    isDarkMode ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  Patch {beast.patch}
                </span>
              </div>
              <div
                className={`rounded-xl border px-3.5 py-3 space-y-1.5 text-xs leading-relaxed ${
                  isDarkMode
                    ? 'bg-[#070A12] border-slate-800/90 text-slate-300'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <p>{unlockGuidance}</p>
                {beast.unlockNote && (
                  <p className={isDarkMode ? 'text-amber-200/85' : 'text-amber-700'}>
                    {beast.unlockNote}
                  </p>
                )}
              </div>
            </section>

            {/* Companion Ability & Kinship Trait */}
            <section className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <Swords className="w-3.5 h-3.5 text-amber-400" />
                <span>Companion Ability &amp; Kinship Trait</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div
                  className={`rounded-xl border px-3.5 py-3 space-y-1.5 ${
                    isDarkMode
                      ? 'bg-[#070A12] border-slate-800/90'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Ability · {beast.damageElement}
                    </span>
                    {isAbilityUnlocked ? (
                      <span
                        className={`inline-flex items-center gap-1 text-[10.5px] font-semibold cursor-default select-none ${
                          isDarkMode ? 'text-teal-300' : 'text-teal-700'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3 text-teal-400" />
                        <span>Unlocked</span>
                      </span>
                    ) : (
                      <span className="text-[10.5px] font-medium text-slate-500 cursor-default select-none">
                        Locked
                      </span>
                    )}
                  </div>
                  <div
                    className={`text-sm font-semibold ${
                      isDarkMode ? 'text-amber-200' : 'text-amber-800'
                    }`}
                  >
                    {beast.companionAbility}
                  </div>
                </div>

                <div
                  className={`rounded-xl border px-3.5 py-3 space-y-1.5 ${
                    isDarkMode
                      ? 'bg-[#070A12] border-slate-800/90'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <Shield className="w-3 h-3 text-slate-500" />
                    <span>Kinship Trait</span>
                  </div>
                  <div
                    className={`text-sm font-semibold ${
                      isDarkMode ? 'text-slate-100' : 'text-slate-900'
                    }`}
                  >
                    {beast.kinshipTrait}
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

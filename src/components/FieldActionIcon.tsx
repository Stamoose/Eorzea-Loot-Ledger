import React, { useEffect, useMemo, useState } from 'react';
import {
  Atom,
  ChevronsDown,
  ChevronsUp,
  Compass,
  FlaskConical,
  Gem,
  HeartPulse,
  Package,
  Shield,
  Swords,
} from 'lucide-react';
import {
  LogosActionCategory,
  LostActionCategory,
} from '../utils/fieldOperationsData';
import {
  FIELD_ACTION_ICON_IDS,
  buildXivIconUrlChain,
  getFieldMaterialMetaByName,
} from '../utils/fieldActionIcons';
import { buildIconLoadOrder, failedItemIconUrls } from '../utils/iconUrlResolver';
import { getCachedItemIconAndIdByName } from '../services/ffxivApiService';

const permanentlyFailedActionUrls = failedItemIconUrls;

interface FieldActionIconProps {
  actionId: string;
  name: string;
  category: LostActionCategory | LogosActionCategory;
  cornerMaterialName?: string;
  cornerOwned?: boolean;
  sizeClassName?: string;
  cornerSizeClassName?: string;
  showCornerBadge?: boolean;
}

function getCategoryFallbackStyle(category: LostActionCategory | LogosActionCategory) {
  switch (category) {
    case 'Offensive':
      return {
        Icon: Swords,
        iconClass: 'text-rose-400',
        bgClass: 'from-rose-950/85 to-[#0B101B]',
        borderClass: 'border-rose-500/45',
      };
    case 'Defensive':
      return {
        Icon: Shield,
        iconClass: 'text-sky-400',
        bgClass: 'from-sky-950/85 to-[#0B101B]',
        borderClass: 'border-sky-500/45',
      };
    case 'Restorative':
      return {
        Icon: HeartPulse,
        iconClass: 'text-emerald-400',
        bgClass: 'from-emerald-950/85 to-[#0B101B]',
        borderClass: 'border-emerald-500/45',
      };
    case 'Beneficial':
      return {
        Icon: ChevronsUp,
        iconClass: 'text-cyan-400',
        bgClass: 'from-cyan-950/85 to-[#0B101B]',
        borderClass: 'border-cyan-500/45',
      };
    case 'Wisdom':
      return {
        Icon: Atom,
        iconClass: 'text-amber-300',
        bgClass: 'from-amber-950/85 to-[#0B101B]',
        borderClass: 'border-amber-500/45',
      };
    case 'Tactical':
      return {
        Icon: Compass,
        iconClass: 'text-amber-300',
        bgClass: 'from-amber-950/85 to-[#0B101B]',
        borderClass: 'border-amber-500/45',
      };
    case 'Detrimental':
      return {
        Icon: ChevronsDown,
        iconClass: 'text-purple-400',
        bgClass: 'from-purple-950/85 to-[#0B101B]',
        borderClass: 'border-purple-500/45',
      };
    case 'Item-Related':
    default:
      return {
        Icon: FlaskConical,
        iconClass: 'text-teal-400',
        bgClass: 'from-teal-950/80 to-[#0B101B]',
        borderClass: 'border-teal-500/45',
      };
  }
}

export const FieldActionIcon: React.FC<FieldActionIconProps> = React.memo(
  ({
    actionId,
    name,
    category,
    cornerMaterialName,
    cornerOwned = false,
    sizeClassName = 'w-10 h-10',
    cornerSizeClassName = 'w-4 h-4',
    showCornerBadge = true,
  }) => {
    const actionChain = useMemo(() => {
      const iconId = FIELD_ACTION_ICON_IDS[actionId];
      return iconId ? buildXivIconUrlChain(iconId) : [];
    }, [actionId]);

    const cornerChain = useMemo(() => {
      if (!cornerMaterialName) return [];
      const urls: string[] = [];
      const dbCached = getCachedItemIconAndIdByName(cornerMaterialName);
      if (dbCached?.iconUrl) {
        for (const u of buildIconLoadOrder(dbCached.iconUrl)) {
          if (!urls.includes(u)) urls.push(u);
        }
      }
      const meta = getFieldMaterialMetaByName(cornerMaterialName);
      if (meta) {
        for (const u of buildXivIconUrlChain(meta.iconId)) {
          if (!urls.includes(u)) urls.push(u);
        }
      }
      return urls;
    }, [cornerMaterialName]);

    const [actionIdx, setActionIdx] = useState<number>(() => {
      const idx = actionChain.findIndex((u) => !permanentlyFailedActionUrls.has(u));
      return idx === -1 ? actionChain.length : idx;
    });

    const [cornerIdx, setCornerIdx] = useState<number>(() => {
      const idx = cornerChain.findIndex((u) => !permanentlyFailedActionUrls.has(u));
      return idx === -1 ? cornerChain.length : idx;
    });

    useEffect(() => {
      const idx = actionChain.findIndex((u) => !permanentlyFailedActionUrls.has(u));
      setActionIdx(idx === -1 ? actionChain.length : idx);
    }, [actionChain]);

    useEffect(() => {
      const idx = cornerChain.findIndex((u) => !permanentlyFailedActionUrls.has(u));
      setCornerIdx(idx === -1 ? cornerChain.length : idx);
    }, [cornerChain]);

    const activeActionUrl =
      actionIdx < actionChain.length && !permanentlyFailedActionUrls.has(actionChain[actionIdx])
        ? actionChain[actionIdx]
        : null;

    const activeCornerUrl =
      cornerIdx < cornerChain.length && !permanentlyFailedActionUrls.has(cornerChain[cornerIdx])
        ? cornerChain[cornerIdx]
        : null;

    const fallback = getCategoryFallbackStyle(category);
    const FallbackIcon = fallback.Icon;

    const handleActionError = () => {
      if (activeActionUrl) permanentlyFailedActionUrls.add(activeActionUrl);
      const next = actionChain.findIndex(
        (u, idx) => idx > actionIdx && !permanentlyFailedActionUrls.has(u)
      );
      setActionIdx(next === -1 ? actionChain.length : next);
    };

    const handleCornerError = () => {
      if (activeCornerUrl) permanentlyFailedActionUrls.add(activeCornerUrl);
      const next = cornerChain.findIndex(
        (u, idx) => idx > cornerIdx && !permanentlyFailedActionUrls.has(u)
      );
      setCornerIdx(next === -1 ? cornerChain.length : next);
    };

    return (
      <div className={`relative shrink-0 ${sizeClassName}`}>
        {activeActionUrl ? (
          <img
            src={activeActionUrl}
            alt={name}
            onError={handleActionError}
            className="w-full h-full rounded-lg object-cover bg-[#05080F] border border-slate-700/80 shadow-sm"
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div
            className={`w-full h-full rounded-lg bg-gradient-to-br ${fallback.bgClass} border ${fallback.borderClass} flex items-center justify-center shadow-sm select-none`}
            title={`${name} (${category})`}
          >
            <FallbackIcon className={`w-1/2 h-1/2 ${fallback.iconClass}`} />
          </div>
        )}

        {showCornerBadge && cornerMaterialName && (
          <div
            title={cornerMaterialName}
            className={`absolute -bottom-1 -right-1 ${cornerSizeClassName} rounded-[5px] bg-[#070A12] border overflow-hidden flex items-center justify-center shadow-md ${
              cornerOwned ? 'border-lime-400/80' : 'border-slate-700/90'
            }`}
          >
            {activeCornerUrl ? (
              <img
                src={activeCornerUrl}
                alt={cornerMaterialName}
                onError={handleCornerError}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
                loading="lazy"
                decoding="async"
              />
            ) : cornerMaterialName.includes('Logogram') ? (
              <Gem className="w-2.5 h-2.5 text-lime-300" />
            ) : (
              <Package className="w-2.5 h-2.5 text-lime-300" />
            )}
          </div>
        )}
      </div>
    );
  }
);

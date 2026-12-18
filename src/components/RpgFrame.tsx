import React, { useId } from 'react';

export interface RpgFrameProps {
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
  isDarkMode?: boolean;
  id?: string;
}

/**
 * Solid filled metallic gold L-bracket with beveled facets and a seated cyan diamond gem.
 * Mirrored symmetrically across all 4 corners via scale-x-[-1] / scale-y-[-1].
 */
const CornerBracketSvg: React.FC<{
  className: string;
  goldGradId: string;
  goldSheenId: string;
  cyanGemId: string;
  cyanGlowId: string;
}> = ({ className, goldGradId, goldSheenId, cyanGemId, cyanGlowId }) => (
  <svg
    viewBox="0 0 44 44"
    fill="none"
    aria-hidden="true"
    className={`pointer-events-none absolute w-11 h-11 z-50 ${className}`}
  >
    {/* Dark recessed gunmetal backing behind the corner elbow & socket */}
    <path
      d="M1 1 H20 L16 11 L11 16 L1 20 Z"
      fill="#0d1620"
      stroke="#101924"
      strokeWidth="1"
    />

    {/* Solid filled metallic gold L-bracket body */}
    <path
      d="M1.5 1.5 H42.5 L37.5 6.5 H22 L19.5 8.5 H10.5 L8.5 10.5 V19.5 L6.5 22 V37.5 L1.5 42.5 V1.5 Z"
      fill={`url(#${goldGradId})`}
      stroke="#101924"
      strokeWidth="1.25"
      strokeLinejoin="miter"
    />

    {/* Secondary stepped inner gold molding collar around the corner socket */}
    <path
      d="M2.5 2.5 H19.5 L17 6 H10.5 L6 10.5 V17 L2.5 19.5 Z"
      fill={`url(#${goldSheenId})`}
      stroke="#101924"
      strokeWidth="1"
      strokeLinejoin="miter"
    />

    {/* Beveled top/left specular ridge highlight */}
    <path
      d="M3 38.5 V3 H38.5"
      stroke="#faeab4"
      strokeOpacity="0.65"
      strokeWidth="1"
      strokeLinecap="square"
    />

    {/* Inner shadow chamfer along the bracket's inner fold */}
    <path
      d="M6.2 35.5 V21.5 L8.5 19 V10.5 L10.5 8.5 H19 L21.5 6.2 H35.5"
      stroke="#593f10"
      strokeOpacity="0.85"
      strokeWidth="1"
      strokeLinejoin="miter"
    />

    {/* Dark gunmetal bevel socket cradling the cyan corner gem */}
    <polygon
      points="11.5,3.5 19.5,11.5 11.5,19.5 3.5,11.5"
      fill="#0b131c"
      stroke="#101924"
      strokeWidth="1.2"
    />
    <polygon
      points="11.5,4.6 18.4,11.5 11.5,18.4 4.6,11.5"
      fill="none"
      stroke="#c8a24a"
      strokeWidth="0.9"
    />

    {/* Faceted beveled cyan diamond gem */}
    <g filter={`url(#${cyanGlowId})`}>
      <polygon
        points="11.5,5.8 17.2,11.5 11.5,17.2 5.8,11.5"
        fill={`url(#${cyanGemId})`}
        stroke="#101924"
        strokeWidth="0.8"
      />
      <polygon points="11.5,5.8 11.5,11.5 5.8,11.5" fill="#bae6fd" fillOpacity="0.9" />
      <polygon points="11.5,5.8 17.2,11.5 11.5,11.5" fill="#7dd3fc" fillOpacity="0.75" />
      <polygon points="11.5,11.5 17.2,11.5 11.5,17.2" fill="#0284c7" fillOpacity="0.9" />
      <polygon points="5.8,11.5 11.5,11.5 11.5,17.2" fill="#0369a1" fillOpacity="0.85" />
      <polygon
        points="11.5,5.8 17.2,11.5 11.5,17.2 5.8,11.5"
        fill="none"
        stroke="#e0f2fe"
        strokeOpacity="0.65"
        strokeWidth="0.55"
      />
    </g>
  </svg>
);

/**
 * Centered top-border brass/gold diamond filigree crest with cyan diamond core.
 */
const TopCenterCrestSvg: React.FC<{
  goldGradId: string;
  goldSheenId: string;
  cyanGemId: string;
  cyanGlowId: string;
}> = ({ goldGradId, goldSheenId, cyanGemId, cyanGlowId }) => (
  <svg
    viewBox="0 0 80 20"
    fill="none"
    aria-hidden="true"
    className="pointer-events-none absolute -top-[4px] left-1/2 -translate-x-1/2 z-50 w-20 h-5"
  >
    {/* Flanking stepped solid metallic gold filigree wings */}
    <path
      d="M2 10 L9 6.5 H27.5 L31.5 3.5 H48.5 L52.5 6.5 H71 L78 10 L71 13.5 H52.5 L48.5 16.5 H31.5 L27.5 13.5 H9 Z"
      fill={`url(#${goldGradId})`}
      stroke="#101924"
      strokeWidth="1.2"
      strokeLinejoin="miter"
    />

    {/* Specular bevel highlights along the top edges of the wings */}
    <path
      d="M8.5 8 H28 L31.5 5.2 H48.5 L52 8 H71.5"
      stroke="#faeab4"
      strokeOpacity="0.7"
      strokeWidth="0.85"
    />
    <path
      d="M11 12 H28 L31.5 14.8 H48.5 L52 12 H69"
      stroke="#593f10"
      strokeOpacity="0.85"
      strokeWidth="0.85"
    />

    {/* Central beveled gold diamond housing */}
    <polygon
      points="40,1.2 49.5,10 40,18.8 30.5,10"
      fill={`url(#${goldSheenId})`}
      stroke="#101924"
      strokeWidth="1.2"
    />
    <polygon
      points="40,3.2 47,10 40,16.8 33,10"
      fill="#0b131c"
      stroke="#8d6822"
      strokeWidth="0.75"
    />

    {/* Faceted cyan diamond gem core */}
    <g filter={`url(#${cyanGlowId})`}>
      <polygon
        points="40,4.5 45.5,10 40,15.5 34.5,10"
        fill={`url(#${cyanGemId})`}
        stroke="#101924"
        strokeWidth="0.7"
      />
      <polygon points="40,4.5 40,10 34.5,10" fill="#bae6fd" fillOpacity="0.92" />
      <polygon points="40,4.5 45.5,10 40,10" fill="#7dd3fc" fillOpacity="0.78" />
      <polygon points="40,10 45.5,10 40,15.5" fill="#0284c7" fillOpacity="0.9" />
      <polygon points="34.5,10 40,10 40,15.5" fill="#0369a1" fillOpacity="0.85" />
      <polygon
        points="40,4.5 45.5,10 40,15.5 34.5,10"
        fill="none"
        stroke="#e0f2fe"
        strokeOpacity="0.7"
        strokeWidth="0.5"
      />
    </g>
  </svg>
);

/**
 * Ornate layered metallic FFXIV Adventurer Plate window shell:
 * - Thick beveled gunmetal outer perimeter (p-[7px])
 * - Inner antique-gold filigree rail with subtle cyan hairline & deep inner vignette
 * - 4 solid metallic SVG corner brackets with cyan diamond gems
 * - Top-center brass/gold diamond filigree crest
 */
export const RpgFrame: React.FC<RpgFrameProps> = ({
  children,
  className = '',
  contentClassName = '',
  isDarkMode = true,
  id,
}) => {
  const uid = useId().replace(/:/g, '');
  const goldGradId = `rpg-gold-grad-${uid}`;
  const goldSheenId = `rpg-gold-sheen-${uid}`;
  const cyanGemId = `rpg-cyan-gem-${uid}`;
  const cyanGlowId = `rpg-cyan-glow-${uid}`;

  return (
    <div
      id={id}
      className={`relative p-[7px] transition-colors ${
        isDarkMode
          ? 'bg-[linear-gradient(135deg,#2a3f54_0%,#131f2d_45%,#1d2f42_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),inset_0_0_0_1px_#0a1017,0_20px_52px_rgba(0,0,0,0.82)]'
          : 'bg-[linear-gradient(135deg,#cbd5e1_0%,#94a3b8_45%,#cbd5e1_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.65),inset_0_0_0_1px_#64748b,0_14px_34px_rgba(15,23,42,0.16)]'
      } ${className}`}
    >
      {/* Shared SVG metallic gold & faceted cyan gem definitions */}
      <svg className="pointer-events-none absolute w-0 h-0 overflow-hidden" aria-hidden="true">
        <defs>
          <linearGradient id={goldGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f3d98b" />
            <stop offset="50%" stopColor="#b88b2e" />
            <stop offset="100%" stopColor="#6e5018" />
          </linearGradient>
          <linearGradient id={goldSheenId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#f7e3a1" />
            <stop offset="48%" stopColor="#c89a38" />
            <stop offset="100%" stopColor="#7c5b1b" />
          </linearGradient>
          <linearGradient id={cyanGemId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7dd3fc" />
            <stop offset="100%" stopColor="#0284c7" />
          </linearGradient>
          <filter id={cyanGlowId} x="-60%" y="-60%" width="220%" height="220%">
            <feDropShadow dx="0" dy="0" stdDeviation="1.4" floodColor="#38bdf8" floodOpacity="0.8" />
          </filter>
        </defs>
      </svg>

      {/* 4 Solid Filled Metallic Gold Corner Brackets (mirrored cleanly via CSS scale) */}
      <CornerBracketSvg
        className="-top-[1px] -left-[1px]"
        goldGradId={goldGradId}
        goldSheenId={goldSheenId}
        cyanGemId={cyanGemId}
        cyanGlowId={cyanGlowId}
      />
      <CornerBracketSvg
        className="-top-[1px] -right-[1px] scale-x-[-1]"
        goldGradId={goldGradId}
        goldSheenId={goldSheenId}
        cyanGemId={cyanGemId}
        cyanGlowId={cyanGlowId}
      />
      <CornerBracketSvg
        className="-bottom-[1px] -left-[1px] scale-y-[-1]"
        goldGradId={goldGradId}
        goldSheenId={goldSheenId}
        cyanGemId={cyanGemId}
        cyanGlowId={cyanGlowId}
      />
      <CornerBracketSvg
        className="-bottom-[1px] -right-[1px] scale-x-[-1] scale-y-[-1]"
        goldGradId={goldGradId}
        goldSheenId={goldSheenId}
        cyanGemId={cyanGemId}
        cyanGlowId={cyanGlowId}
      />

      {/* Centered Top-Border Brass/Gold Diamond Filigree Crest */}
      <TopCenterCrestSvg
        goldGradId={goldGradId}
        goldSheenId={goldSheenId}
        cyanGemId={cyanGemId}
        cyanGlowId={cyanGlowId}
      />

      {/* Inner Gold Filigree Rail & Content Shell */}
      <div
        className={`relative flex-1 min-h-0 flex flex-col overflow-hidden border-[1.5px] border-[#c8a24a] shadow-[0_0_0_1px_#090f16,inset_0_0_0_1px_rgba(56,189,248,0.22),inset_0_0_24px_rgba(0,0,0,0.75)] ${
          isDarkMode ? 'bg-[#0b131d]' : 'bg-slate-50'
        } ${contentClassName}`}
      >
        {/* Persistent inner cyan hairline & vignette bevel over opaque header/footer edges */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-40 shadow-[inset_0_0_0_1px_rgba(56,189,248,0.22),inset_0_0_24px_rgba(0,0,0,0.75)]"
        />

        {children}
      </div>
    </div>
  );
};

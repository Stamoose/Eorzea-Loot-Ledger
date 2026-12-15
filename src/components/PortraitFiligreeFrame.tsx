import React, { useId } from 'react';

/**
 * Ornate sculpted metallic emerald-and-silver filigree frame overlay matching
 * a fixed 3:4 portrait container with double inner rails, corner scroll
 * flourishes, and 4 glowing faceted Aether Cyan diamond gems on each edge.
 */
export const PortraitFiligreeFrame: React.FC = React.memo(() => {
  const uid = useId().replace(/:/g, '');
  const emeraldLightId = `pf-em-l-${uid}`;
  const emeraldDarkId = `pf-em-d-${uid}`;
  const silverBevelId = `pf-sil-${uid}`;
  const railGradId = `pf-rail-${uid}`;
  const cyanGlowId = `pf-glow-${uid}`;

  const CornerScroll: React.FC<{ transform?: string }> = ({ transform }) => (
    <g transform={transform}>
      {/* Sculpted outer emerald-and-silver corner spearhead & outer crest */}
      <path
        d="M 4 56 L 4 12 Q 4 4 12 4 L 56 4 L 50 9.5 L 18 9.5 L 9.5 18 L 9.5 50 Z"
        fill={`url(#${emeraldDarkId})`}
        stroke="#041E17"
        strokeWidth="0.9"
      />
      <path
        d="M 4.5 46 L 4.5 12 Q 4.5 4.5 12 4.5 L 46 4.5 L 41 8.5 L 17 8.5 L 8.5 17 L 8.5 41 Z"
        fill={`url(#${emeraldLightId})`}
        opacity="0.92"
      />

      {/* Pointed diagonal corner barb pointing toward portrait corner */}
      <path
        d="M 7.5 7.5 L 25 13.5 L 17 17 L 13.5 25 Z"
        fill={`url(#${silverBevelId})`}
        stroke="#064E3B"
        strokeWidth="0.85"
      />
      <path
        d="M 7.5 7.5 L 23 13.2 L 16.5 16.5 Z"
        fill="#A7F3D0"
        opacity="0.85"
      />

      {/* Sweeping horizontal scroll tendril along top rail */}
      <path
        d="M 18 9.5 C 28 9.5 34 15.5 42 15.5 C 50 15.5 58 10 66 9.5 L 60 13 C 52 14.5 47 20 39 18.5 C 32 17 28 12.5 20 13.5 Z"
        fill={`url(#${emeraldLightId})`}
        stroke="#064E3B"
        strokeWidth="0.75"
      />
      {/* Curled inward upper filigree barb */}
      <path
        d="M 22 14.5 C 29 14.5 32 21.5 26 24.5 C 22 26.5 19 23 22 20.5 C 24 19 25 21.5 23.5 22 C 26 21 25.5 17 20.5 17 Z"
        fill={`url(#${silverBevelId})`}
        stroke="#047857"
        strokeWidth="0.7"
      />

      {/* Sweeping vertical scroll tendril along left rail */}
      <path
        d="M 9.5 18 C 9.5 28 15.5 34 15.5 42 C 15.5 50 10 58 9.5 66 L 13 60 C 14.5 52 20 47 18.5 39 C 17 32 12.5 28 13.5 20 Z"
        fill={`url(#${emeraldLightId})`}
        stroke="#064E3B"
        strokeWidth="0.75"
      />
      {/* Curled inward left filigree barb */}
      <path
        d="M 14.5 22 C 14.5 29 21.5 32 24.5 26 C 26.5 22 23 19 20.5 22 C 19 24 21.5 25 22 23.5 C 21 26 17 25.5 17 20.5 Z"
        fill={`url(#${silverBevelId})`}
        stroke="#047857"
        strokeWidth="0.7"
      />

      {/* Subtle corner bevel rivet / specular dot */}
      <circle cx="11.5" cy="11.5" r="1.5" fill="#ECFDF5" opacity="0.9" />
    </g>
  );

  const CyanGem: React.FC<{ cx: number; cy: number; size?: number }> = ({
    cx,
    cy,
    size = 11.5,
  }) => {
    const o = size + 3.2;
    return (
      <g>
        {/* Sculpted emerald & silver diamond bezel */}
        <polygon
          points={`${cx},${cy - o} ${cx + o},${cy} ${cx},${cy + o} ${cx - o},${cy}`}
          fill="#062820"
          stroke={`url(#${emeraldLightId})`}
          strokeWidth="1.35"
        />
        <polygon
          points={`${cx},${cy - (o - 1.8)} ${cx + (o - 1.8)},${cy} ${cx},${cy + (o - 1.8)} ${cx - (o - 1.8)},${cy}`}
          fill="none"
          stroke="#CBD5E1"
          strokeWidth="0.65"
          strokeOpacity="0.65"
        />
        {/* Faceted glowing Aether Cyan crystal */}
        <g filter={`url(#${cyanGlowId})`}>
          <polygon
            points={`${cx},${cy - size} ${cx + size},${cy} ${cx},${cy + size} ${cx - size},${cy}`}
            fill="#0891B2"
          />
          <polygon
            points={`${cx},${cy - size} ${cx},${cy} ${cx - size},${cy}`}
            fill="#CFFAFE"
          />
          <polygon
            points={`${cx},${cy - size} ${cx + size},${cy} ${cx},${cy}`}
            fill="#22D3EE"
          />
          <polygon
            points={`${cx},${cy} ${cx + size},${cy} ${cx},${cy + size}`}
            fill="#0E7490"
          />
          <polygon
            points={`${cx},${cy} ${cx},${cy + size} ${cx - size},${cy}`}
            fill="#06B6D4"
          />
          {/* Inner crisp facet shine */}
          <polygon
            points={`${cx},${cy - size * 0.45} ${cx + size * 0.45},${cy} ${cx},${cy + size * 0.45} ${cx - size * 0.45},${cy}`}
            fill="#ECFEFF"
            fillOpacity="0.45"
          />
          <polygon
            points={`${cx},${cy - size} ${cx + size},${cy} ${cx},${cy + size} ${cx - size},${cy}`}
            fill="none"
            stroke="#A5F3FC"
            strokeWidth="0.8"
          />
        </g>
      </g>
    );
  };

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 300 394"
      preserveAspectRatio="none"
      fill="none"
      className="pointer-events-none absolute -inset-[10px] w-[calc(100%+20px)] h-[calc(100%+20px)] z-30 overflow-visible"
    >
      <defs>
        <linearGradient id={emeraldLightId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#A7F3D0" />
          <stop offset="40%" stopColor="#34D399" />
          <stop offset="80%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
        <linearGradient id={emeraldDarkId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="60%" stopColor="#065F46" />
          <stop offset="100%" stopColor="#022C22" />
        </linearGradient>
        <linearGradient id={silverBevelId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F1F5F9" />
          <stop offset="50%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#34D399" />
        </linearGradient>
        <linearGradient id={railGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6EE7B7" />
          <stop offset="28%" stopColor="#94A3B8" />
          <stop offset="50%" stopColor="#34D399" />
          <stop offset="76%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
        <filter id={cyanGlowId} x="-60%" y="-60%" width="220%" height="220%">
          <feDropShadow dx="0" dy="0" stdDeviation="3.4" floodColor="#22D3EE" floodOpacity="0.92" />
        </filter>
      </defs>

      {/* Outer dark bevel shadow backing */}
      <rect
        x="8.5"
        y="8.5"
        width="283"
        height="377"
        rx="4"
        fill="none"
        stroke="#040811"
        strokeWidth="5"
        strokeOpacity="0.88"
      />

      {/* Primary outer sculpted emerald-silver rail */}
      <rect
        x="9.5"
        y="9.5"
        width="281"
        height="375"
        rx="3.5"
        fill="none"
        stroke={`url(#${railGradId})`}
        strokeWidth="2.8"
      />

      {/* Dark recessed channel + Inner double metallic hairline rail */}
      <rect
        x="13.5"
        y="13.5"
        width="273"
        height="367"
        rx="2.5"
        fill="none"
        stroke="#0B1320"
        strokeWidth="2.2"
      />
      <rect
        x="15.5"
        y="15.5"
        width="269"
        height="363"
        rx="2"
        fill="none"
        stroke="#94A3B8"
        strokeWidth="1"
        strokeOpacity="0.72"
      />
      <rect
        x="18"
        y="18"
        width="264"
        height="358"
        rx="1.5"
        fill="none"
        stroke="#34D399"
        strokeWidth="0.7"
        strokeOpacity="0.52"
      />

      {/* 4 Sculpted Metallic Emerald & Silver Corner Scroll Brackets */}
      <CornerScroll />
      <CornerScroll transform="translate(300, 0) scale(-1, 1)" />
      <CornerScroll transform="translate(0, 394) scale(1, -1)" />
      <CornerScroll transform="translate(300, 394) scale(-1, -1)" />

      {/* 4 Glowing Faceted Aether Cyan Diamond Gems (Top, Bottom, Left, Right) */}
      <CyanGem cx={150} cy={11} size={10.5} />
      <CyanGem cx={150} cy={383} size={10.5} />
      <CyanGem cx={11} cy={197} size={10} />
      <CyanGem cx={289} cy={197} size={10} />
    </svg>
  );
});

PortraitFiligreeFrame.displayName = 'PortraitFiligreeFrame';

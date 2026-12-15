import React, { useId } from 'react';

/**
 * Ornate metallic brushed-gold & Aether Cyan outer viewport trim.
 * Matches the stepped diagonal corner brackets, glowing cyan edge medallions,
 * and inner cyan hairline rail while staying strictly pointer-events-none.
 */
export const ViewportFiligreeFrame: React.FC = React.memo(() => {
  const uid = useId().replace(/:/g, '');
  const goldGradId = `vp-gold-${uid}`;
  const cyanGradId = `vp-cyan-${uid}`;
  const glowId = `vp-glow-${uid}`;

  const CornerBracket: React.FC<{
    className: string;
    transform?: string;
  }> = ({ className, transform }) => (
    <svg
      viewBox="0 0 84 84"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <g transform={transform}>
        {/* Corner mask over square rail intersection */}
        <path d="M0 0 H24 L4 20 Z" fill="#12202E" />

        {/* Outer brushed metallic gold stepped diagonal corner bracket */}
        <path
          d="M6.5 78 V25 L10 21.5 V14 L14 10 H21.5 L25 6.5 H78"
          stroke={`url(#${goldGradId})`}
          strokeWidth="1.65"
          strokeLinejoin="miter"
        />
        {/* Outer diagonal chamfer finial & accent notch */}
        <path
          d="M2.5 34 V16 L16 2.5 H34"
          stroke={`url(#${goldGradId})`}
          strokeWidth="1.2"
          strokeOpacity="0.88"
        />
        <polygon
          points="10,10 15,6.5 19,10 15,13.5"
          fill="#12202E"
          stroke="#C8A96E"
          strokeWidth="1"
        />
        <polygon points="15,7.8 17.2,10 15,12.2 12.8,10" fill="#22D3EE" fillOpacity="0.9" />

        {/* Inner Aether Cyan hairline bevel */}
        <path
          d="M11.5 76 V27 L27 11.5 H76"
          stroke={`url(#${cyanGradId})`}
          strokeWidth="1.05"
          strokeOpacity="0.72"
        />
      </g>
    </svg>
  );

  const EdgeMedallion: React.FC<{
    className: string;
    rotate?: number;
  }> = ({ className, rotate = 0 }) => (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <g transform={`rotate(${rotate} 20 20)`}>
        {/* Outer brushed gold chevron housing + dark backing */}
        <polygon
          points="20,4 32,20 20,36 10,20"
          fill="#12202E"
          stroke={`url(#${goldGradId})`}
          strokeWidth="1.4"
        />
        <polyline
          points="14,1.5 20,7 26,1.5"
          stroke={`url(#${goldGradId})`}
          strokeWidth="1.15"
          fill="none"
          opacity="0.85"
        />
        <polyline
          points="14,38.5 20,33 26,38.5"
          stroke={`url(#${goldGradId})`}
          strokeWidth="1.15"
          fill="none"
          opacity="0.85"
        />
        {/* Faceted glowing Aether Cyan diamond gem */}
        <g filter={`url(#${glowId})`}>
          <polygon points="20,9 29,20 20,31 11,20" fill="#0E7490" />
          <polygon points="20,9 20,20 11,20" fill="#A5F3FC" />
          <polygon points="20,9 29,20 20,20" fill="#22D3EE" />
          <polygon points="20,20 29,20 20,31" fill="#0891B2" />
          <polygon points="20,20 20,31 11,20" fill="#06B6D4" />
          <polygon
            points="20,9 29,20 20,31 11,20"
            stroke="#CFFAFE"
            strokeWidth="0.75"
            strokeOpacity="0.9"
          />
        </g>
      </g>
    </svg>
  );

  return (
    <div
      id="viewport-filigree-frame"
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[45] overflow-hidden"
    >
      {/* Shared SVG Gradient & Glow Definitions */}
      <svg className="absolute w-0 h-0 overflow-hidden" aria-hidden="true">
        <defs>
          <linearGradient id={goldGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E6CE9A" />
            <stop offset="45%" stopColor="#C8A96E" />
            <stop offset="85%" stopColor="#8C6D3F" />
            <stop offset="100%" stopColor="#C8A96E" />
          </linearGradient>
          <linearGradient id={cyanGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#67E8F9" />
            <stop offset="50%" stopColor="#22D3EE" />
            <stop offset="100%" stopColor="#0891B2" />
          </linearGradient>
          <filter id={glowId} x="-60%" y="-60%" width="220%" height="220%">
            <feDropShadow dx="0" dy="0" stdDeviation="2.6" floodColor="#22D3EE" floodOpacity="0.9" />
          </filter>
        </defs>
      </svg>

      {/* Outer Brushed Gold Perimeter Rail */}
      <div
        className="absolute inset-[6px] border border-[#C8A96E]/80 shadow-[0_0_0_1px_rgba(140,109,63,0.3),inset_0_0_18px_rgba(34,211,238,0.05)]"
      />
      {/* Inner Aether Cyan Hairline Rail */}
      <div className="absolute inset-[11px] border border-cyan-400/35" />

      {/* 4 Stepped Diagonal Corner Filigree Brackets */}
      <CornerBracket className="absolute top-0 left-0 w-[84px] h-[84px]" />
      <CornerBracket
        className="absolute top-0 right-0 w-[84px] h-[84px]"
        transform="translate(84,0) scale(-1,1)"
      />
      <CornerBracket
        className="absolute bottom-0 left-0 w-[84px] h-[84px]"
        transform="translate(0,84) scale(1,-1)"
      />
      <CornerBracket
        className="absolute bottom-0 right-0 w-[84px] h-[84px]"
        transform="translate(84,84) scale(-1,-1)"
      />

      {/* 4 Cardinal Edge Glowing Cyan Diamond Medallions */}
      <EdgeMedallion
        className="absolute -top-[8px] left-1/2 -translate-x-1/2 w-[30px] h-[30px]"
        rotate={90}
      />
      <EdgeMedallion
        className="absolute -bottom-[8px] left-1/2 -translate-x-1/2 w-[30px] h-[30px]"
        rotate={270}
      />
      <EdgeMedallion
        className="hidden sm:block absolute top-1/2 -left-[8px] -translate-y-1/2 w-[30px] h-[30px]"
        rotate={0}
      />
      <EdgeMedallion
        className="hidden sm:block absolute top-1/2 -right-[8px] -translate-y-1/2 w-[30px] h-[30px]"
        rotate={180}
      />
    </div>
  );
});

ViewportFiligreeFrame.displayName = 'ViewportFiligreeFrame';

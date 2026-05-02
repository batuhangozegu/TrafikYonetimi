// src/components/ui/PlateSVG.tsx
// Renders a license plate as a pure SVG — no image dependency.
// Use JetBrains Mono (loaded via Google Fonts or local font).

import React from 'react';

interface Props {
  text: string;
  width?: number;
  /** Highlight mode: dark blue background (used in plate search detail panel) */
  highlight?: boolean;
}

export function PlateSVG({ text, width = 160, highlight = false }: Props) {
  const height = Math.round(width * 0.375);

  return (
    <svg
      viewBox="0 0 160 60"
      width={width}
      height={height}
      style={{ filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.5))' }}
    >
      {/* Outer border */}
      <rect
        x="1" y="1" width="158" height="58" rx="7"
        fill={highlight ? '#1e3a8a' : '#f1f5f9'}
        stroke={highlight ? '#3b82f6' : '#94a3b8'}
        strokeWidth="2"
      />
      {/* Inner plate */}
      <rect
        x="4" y="4" width="152" height="52" rx="5"
        fill={highlight ? '#1d4ed8' : 'white'}
        stroke={highlight ? '#60a5fa' : '#cbd5e1'}
        strokeWidth="1"
      />
      {/* Left bolt */}
      <circle cx="13" cy="30" r="4" fill={highlight ? '#60a5fa' : '#3b82f6'} />
      {/* Right bolt */}
      <circle cx="147" cy="30" r="4" fill={highlight ? '#60a5fa' : '#3b82f6'} />
      {/* Plate text */}
      <text
        x="80" y="39"
        textAnchor="middle"
        fill={highlight ? '#dbeafe' : '#1e293b'}
        fontSize="21"
        fontWeight="800"
        fontFamily="'JetBrains Mono', monospace"
        letterSpacing="2"
      >
        {text}
      </text>
    </svg>
  );
}
